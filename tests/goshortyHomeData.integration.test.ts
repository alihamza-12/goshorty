import {test} from 'node:test';import assert from 'node:assert/strict';import {MongoMemoryServer} from 'mongodb-memory-server';import {MongoClient,ObjectId} from 'mongodb';import {createHash,randomBytes} from 'node:crypto';import {NextRequest} from 'next/server';import mongoose from 'mongoose';
import {GET} from '../src/app/api/customer/home/route';import {GET as GET_POLICIES} from '../src/app/api/customer/policies/route';
const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
test('home endpoint uses GoShorty session and only returns owned policy and loyalty data',async()=>{
 const mongod=await MongoMemoryServer.create({instance:{ip:'127.0.0.1',dbName:'home_isolated'}});const client=new MongoClient(mongod.getUri());await client.connect();const db=client.db();process.env.MONGODB_URI=mongod.getUri();
 try{
  const a=new ObjectId(),b=new ObjectId(),veh=new ObjectId(), token=randomBytes(32).toString('base64url');
  await db.collection('goshorty_users').insertMany([{_id:a,fullName:'Alex Example',project:'goshorty',role:'Customer',status:'Active',password:'hash-one',authVersion:0},{_id:b,fullName:'Other',project:'goshorty',role:'Customer',status:'Active',password:'hash-two',authVersion:0}]);
  await db.collection('goshorty_sessions').insertOne({_id:hash(token) as never,userId:a,passwordVersion:hash('hash-one'),authVersion:0,expiresAt:new Date(Date.now()+60000),createdAt:new Date()});
  await db.collection('vehicles').insertOne({_id:veh,registration:'TEST123',make:'Ford',model:'Focus',vehicleIdentificationNumber:'SECRET'});
  const policy={project:'goshorty',customerId:a,vehicleId:veh,status:'Upcoming',startDate:new Date('2030-01-01'),endDate:new Date('2030-01-01'),startTime:'10:00',endTime:'11:00',premiumAmount:10,quoteReference:'Q123',cardLast4:'1111',internalNotes:'private'};
  await db.collection('goshorty_policies').insertMany([policy,{...policy,customerId:b,quoteReference:'OTHER'},{...policy,project:'cuvva',quoteReference:'CUVVA'}]);
  await db.collection('goshorty_loyalty').insertMany([{_id:a,project:'goshorty',points:234},{_id:b,project:'goshorty',points:999}]);
  const req=(t:string)=>new NextRequest('http://localhost/api/customer/home',{headers:{cookie:`goshorty_session=${t}`}});
  assert.equal((await GET(req('bad'))).status,401);
  const response=await GET(req(token));assert.equal(response.status,200);assert.match(response.headers.get('cache-control')||'',/no-store/);
  const body=await response.json();assert.equal(body.user.fullName,'Alex Example');assert.equal(body.points,234);assert.equal(body.policies.length,1);assert.equal(body.policies[0].vehicle.registration,'TEST123');assert.equal(body.policies[0].quoteReference,'Q123');
  assert.doesNotMatch(JSON.stringify(body),/SECRET|1111|private|OTHER|CUVVA|999/);const pol=await GET_POLICIES(req(token));assert.equal(pol.status,200);const polBody=await pol.json();assert.equal(polBody.policies.length,1);assert.equal(polBody.policies[0].quoteReference,'Q123');assert.doesNotMatch(JSON.stringify(polBody),/SECRET|1111|private|OTHER|CUVVA|999/);assert.equal((await GET_POLICIES(req('bad'))).status,401);
  await db.collection('goshorty_users').updateOne({_id:a},{$inc:{authVersion:1}});assert.equal((await GET(req(token))).status,401);assert.equal((await GET_POLICIES(req(token))).status,401);
 }finally{await mongoose.disconnect();await client.close();await mongod.stop()}
});
