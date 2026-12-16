import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MongoMemoryServer} from 'mongodb-memory-server';
import {MongoClient} from 'mongodb';
import mongoose from 'mongoose';
import {POST} from '../src/app/api/vehicle-logo/route';

const url='https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/BMW.png';
test('quote logo endpoint accepts only verified cached vehicle and never overwrites it',async()=>{
 const mongod=await MongoMemoryServer.create({instance:{ip:'127.0.0.1',dbName:'gs_quote_logo_test'}}),client=new MongoClient(mongod.getUri());await client.connect();const db=client.db();process.env.MONGODB_URI=mongod.getUri();const originalFetch=globalThis.fetch;
 try {
  const now=new Date(),vehicle={registration:'TEST123',make:'BMW',model:'Example',year:2020,fuelType:'PETROL'};
  await db.collection('vehicles').insertMany([{...vehicle,goShortyVerifiedLookup:{verified:true,provider:'regcheck',verifiedAt:now,vehicle}},{registration:'MANUAL1',make:'BMW',model:'Manual',year:2020,fuelType:'PETROL',lookupSource:'manual'}]);
  const before=await db.collection('vehicles').find().toArray();let calls=0;
  globalThis.fetch=(async(_u,init)=>{calls++;assert.equal(JSON.parse(String(init?.body)).registration_number,'TEST123');return new Response(JSON.stringify({success:true,data:{vehicle:{make:'BMW',logo:url,model:'UNTRUSTED',year:1900}}}))}) as typeof fetch;
  const req=(body:string,extra:Record<string,string>={})=>new Request('http://localhost/api/vehicle-logo',{method:'POST',headers:{host:'localhost',origin:'http://localhost','content-type':'application/json','x-goshorty-logo-request':'1',...extra},body});
  assert.equal((await POST(req('{}',{origin:'https://attacker.test'}))).status,403);
  assert.equal((await POST(req('{}',{'x-goshorty-logo-request':''}))).status,403);
  assert.equal((await POST(req('not json'))).status,400);
  assert.equal((await POST(req(JSON.stringify({registration:'TEST123',make:'evil'})))).status,400);
  assert.equal((await POST(req(JSON.stringify({registration:'BAD/INPUT'})))).status,400);
  assert.equal((await POST(req(JSON.stringify({registration:'UNKNOWN'})))).status,404);
  assert.equal((await POST(req(JSON.stringify({registration:'MANUAL1'})))).status,404);
  assert.equal(calls,0);
  const r=await POST(req(JSON.stringify({registration:'test 123'})));assert.equal(r.status,200);assert.deepEqual(await r.json(),{success:true,logo:url});assert.equal(calls,1);
  assert.deepEqual(await db.collection('vehicles').find().toArray(),before);
  const r2=await POST(req(JSON.stringify({registration:'TEST123'})));assert.equal(r2.status,200);assert.equal(calls,1,'manufacturer logo is cached');
  let throttled=false;for(let i=0;i<65;i++)if((await POST(req('{}'))).status===429){throttled=true;break}assert.ok(throttled);
 } finally {globalThis.fetch=originalFetch;await mongoose.disconnect();await client.close();await mongod.stop()}
});
