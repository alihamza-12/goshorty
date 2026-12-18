import {test} from 'node:test';
import assert from 'node:assert/strict';
import {MongoMemoryServer} from 'mongodb-memory-server';
import {MongoClient,ObjectId} from 'mongodb';
import {createHash,randomBytes} from 'node:crypto';
import mongoose from 'mongoose';
import {NextRequest} from 'next/server';
import {localLogo,makeKey} from '../src/lib/vehicle-logos/catalog';
import {requestLogo,resolveLogo,resolveLogos,validLogoUrl} from '../src/lib/vehicle-logos/service';
import {POST} from '../src/app/api/customer/logos/route';

const bmwUrl='https://cdn.goshorty.co.uk/Strata/Manufacturer_logos/BMW.png?123';
const ok=(make:string,url:string=bmwUrl)=>new Response(JSON.stringify({success:true,data:{vehicle:{make,logo:url,description:'ignored'}}}),{status:200,headers:{'Content-Type':'application/json'}});
const fakeFetch=(fn:(url:RequestInfo|URL,init?:RequestInit)=>Promise<Response>)=>fn as typeof fetch;

test('local catalogue resolves exact names and aliases, with no unrelated guesses',()=>{
 for(const make of ['BMW','Toyota','Vauxhall','Ford','Volkswagen','Mercedes-Benz','Škoda','Citroën'])assert.ok(localLogo(make),make);
 assert.equal(localLogo('VW'),localLogo('Volkswagen'));assert.equal(localLogo('MERCEDES'),localLogo('Mercedes-Benz'));assert.equal(localLogo('NOT A MAKE'),null);assert.equal(makeKey('  Lánd-Rover '),'LANDROVER');
 assert.equal(validLogoUrl('https://evil.example/Strata/Manufacturer_logos/BMW.png'),null);
 assert.equal(validLogoUrl('http://cdn.goshorty.co.uk/Strata/Manufacturer_logos/BMW.png'),null);
 assert.equal(validLogoUrl('https://cdn.goshorty.co.uk/other/BMW.png'),null);
 assert.equal(validLogoUrl(bmwUrl),bmwUrl);
});

test('provider request sends supplied payload and only accepts matching make and allowlisted image',async()=>{
 let calls=0;const f=fakeFetch(async(url,init)=>{calls++;assert.equal(url,'https://buy.v4.goshorty.co.uk/api/vehicle/get/registration');assert.equal(init?.method,'POST');assert.deepEqual(JSON.parse(String(init?.body)),{session_id:'V3-3324-1234567891012-1234567891012131',registration_number:'TEST123',client_ip:'67.999.812.222'});return ok('BMW')});
 assert.equal(await requestLogo({make:'Bmw',registration:'test 123'},f),bmwUrl);assert.equal(calls,1);
 assert.equal(await requestLogo({make:'Ford',registration:'TEST123'},f),null);
 assert.equal(await requestLogo({make:'BMW',registration:'TEST123'},fakeFetch(async()=>ok('BMW','https://attacker.test/x.png'))),null);
 assert.equal(await requestLogo({make:'BMW',registration:'TEST123'},fakeFetch(async()=>{throw Error('offline')})),null);
 assert.equal(await requestLogo({make:'BMW',registration:'TEST123'},fakeFetch(async()=>new Response('oops',{status:500}))),null);
 assert.equal(await requestLogo({make:'BMW',registration:'BAD/INPUT'},f),null);
 assert.equal(await requestLogo({make:'BMW',registration:'TEST123'},fakeFetch(async()=>new Response('x'.repeat(65537)))),null);
});

test('cache, concurrency, fallback, auth and owner isolation (disposable DB, mocked provider)',async()=>{
 const mongod=await MongoMemoryServer.create({instance:{ip:'127.0.0.1',dbName:'gs_logo_test'}});const client=new MongoClient(mongod.getUri());await client.connect();const db=client.db();process.env.MONGODB_URI=mongod.getUri();
 const originalFetch=globalThis.fetch;
 try{
  let calls=0;const f=fakeFetch(async()=>{calls++;await new Promise(r=>setTimeout(r,40));return ok('BMW')});
  const v={make:'BMW',registration:'TEST123'};
  const concurrent=await Promise.all(Array.from({length:10},()=>resolveLogo(db,v,f)));
  assert.equal(calls,1);assert.ok(concurrent.includes(bmwUrl));assert.equal(await resolveLogo(db,v,f),bmwUrl);assert.equal(calls,1);
  const rows=await db.collection('goshorty_manufacturer_logos').find().toArray();assert.equal(rows.length,1);assert.doesNotMatch(JSON.stringify(rows),/TEST123|registration|session_id|description/i);
  await db.collection('goshorty_manufacturer_logos').deleteMany({});calls=0;
  const multiple=await resolveLogos(db,[{id:'a',vehicle:v},{id:'b',vehicle:{make:'bmw',registration:'TEST456'}},{id:'c',vehicle:null}],f);
  assert.equal(calls,1);assert.deepEqual(multiple,{a:bmwUrl,b:bmwUrl});
  await db.collection('goshorty_manufacturer_logos').deleteMany({});calls=0;
  const fail=fakeFetch(async()=>{calls++;throw Error('offline')});assert.equal(await resolveLogo(db,v,fail),null);assert.equal(await resolveLogo(db,v,fail),null);assert.equal(calls,1,'failure cooldown');
  await db.collection('goshorty_manufacturer_logos').updateOne({_id:'BMW' as never},{$set:{url:bmwUrl,validUntil:new Date(0),nextAttempt:new Date(0)}});
  assert.equal(await resolveLogo(db,v,fail),bmwUrl,'stale cached logo retained on failure');
  // Real route authenticates and fetches only the customer's policies.
  await db.collection('goshorty_manufacturer_logos').deleteMany({});const a=new ObjectId(),other=new ObjectId(),va=new ObjectId(),vb=new ObjectId(),pa=new ObjectId(),pb=new ObjectId(),token=randomBytes(32).toString('base64url');const hash=(s:string)=>createHash('sha256').update(s).digest('hex');
  await db.collection('goshorty_users').insertMany([{_id:a,fullName:'Alex Example',project:'goshorty',role:'Customer',status:'Active',password:'hash',authVersion:0},{_id:other,fullName:'Other Example',project:'goshorty',role:'Customer',status:'Active',password:'other',authVersion:0}]);
  await db.collection('goshorty_sessions').insertOne({_id:hash(token) as never,userId:a,passwordVersion:hash('hash'),authVersion:0,expiresAt:new Date(Date.now()+60000),createdAt:new Date()});
  await db.collection('vehicles').insertMany([{_id:va,registration:'TEST123',make:'BMW',model:'Example'},{_id:vb,registration:'TEST999',make:'TOYOTA',model:'Example'}]);
  const policy={project:'goshorty',startDate:new Date(),endDate:new Date(),startTime:'10:00',endTime:'11:00',status:'Upcoming'};
  await db.collection('goshorty_policies').insertMany([{...policy,_id:pa,customerId:a,vehicleId:va},{...policy,_id:pb,customerId:other,vehicleId:vb}]);
  const sent:string[]=[];globalThis.fetch=fakeFetch(async(_url,init)=>{sent.push(JSON.parse(String(init?.body)).registration_number);return ok('BMW')});
  const req=(cookie:string,header=true)=>new NextRequest('http://localhost/api/customer/logos',{method:'POST',headers:{cookie:`goshorty_session=${cookie}`,...(header?{'x-goshorty-logo-request':'1'}:{})}});
  assert.equal((await POST(req(token,false))).status,403);assert.equal((await POST(req('bad'))).status,401);
  const response=await POST(req(token));assert.equal(response.status,200);const json=await response.json();assert.deepEqual(json.logos,{[pa.toString()]:bmwUrl});assert.deepEqual(sent,['TEST123']);assert.doesNotMatch(JSON.stringify(json),/TEST123|TEST999/);
  await db.collection('goshorty_users').updateOne({_id:a},{$inc:{authVersion:1}});assert.equal((await POST(req(token))).status,401);
 }finally{globalThis.fetch=originalFetch;await mongoose.disconnect();await client.close();await mongod.stop()}
});
