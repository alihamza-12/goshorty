/* Cross-project integration against one temporary local MongoDB. Requires the
 * sibling Cuvva backend project with npm dependencies installed. Never runs
 * server.js, connects an existing database, seeds accounts, or starts jobs. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {MongoMemoryServer} from 'mongodb-memory-server';
const cuvva = createRequire(new URL('../../cuvva-backend/package.json', import.meta.url));
const mongoose = cuvva('mongoose'), jwt = cuvva('jsonwebtoken');
async function main(){
 process.env.NODE_ENV='production';process.env.JWT_SECRET='isolated-cuvva-signing-secret';process.env.JWT_REFRESH_SECRET='isolated-cuvva-refresh-secret';
 const mongo=await MongoMemoryServer.create({instance:{ip:'127.0.0.1',dbName:'isolated_cross_auth'}});let api,next;
 try{
  await mongoose.connect(mongo.getUri(),{dbName:'isolated_cross_auth',autoIndex:true});
  const User=cuvva('./models/User'),GoShortyUser=cuvva('./models/GoShortyUser');await Promise.all([User.init(),GoShortyUser.init()]);
  const admin=await User.create({fullName:'Isolated Admin',email:'admin@example.test',password:'password-test',role:'Super Admin'});
  const token=jwt.sign({id:admin._id.toString()},process.env.JWT_SECRET);
  const app=cuvva('./app');api=await new Promise(resolve=>{const s=app.listen(0,'127.0.0.1',()=>resolve(s))});
  const payload={project:'goshorty',fullName:'Isolated Customer',email:'person@example.test',password:'password-test',role:'Customer',dateOfBirth:'1990-01-01',gender:'Other',drivingLicenceNumber:'TESTLICENCE1',address:{line1:'1 Example Road',city:'London',postcode:'SW1A 1AA'}};
  let response=await fetch(`http://127.0.0.1:${api.address().port}/api/auth/register`,{method:'POST',headers:{'Content-Type':'application/json',Cookie:`accessToken=${token}`},body:JSON.stringify(payload)});assert.equal(response.status,201);const created=await response.json();assert.equal(created.message,'GoShorty Customer account created.');
  const stored=await GoShortyUser.findById(created.user.id);assert.equal(stored.createdBy.toString(),admin._id.toString());assert.equal(stored.password.startsWith('$2a$'),true);assert.equal(await User.findById(stored._id),null);
  next=spawn(process.execPath,['node_modules/next/dist/bin/next','start','--hostname','127.0.0.1','--port','3196'],{cwd:process.cwd(),env:{...process.env,MONGODB_URI:mongo.getUri()+'isolated_cross_auth',GOSHORTY_AUTH_SECRET:randomBytes(32).toString('hex')},stdio:['ignore','pipe','pipe']});
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error('Next timeout')),30000);next.stdout.on('data',x=>{if(x.toString().includes('Ready')){clearTimeout(t);resolve()}});next.on('exit',code=>reject(Error(`Next exited ${code}`)))});
  const base='http://127.0.0.1:3196';response=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:payload.email,password:payload.password})});assert.equal(response.status,200);const cookie=response.headers.get('set-cookie').split(';')[0];
  response=await fetch(base+'/api/auth/session',{headers:{Cookie:cookie}});assert.equal(response.status,200);assert.equal((await response.json()).user.id,stored._id.toString());
  const mgmt=`http://127.0.0.1:${api.address().port}/api/management/goshorty-users/${stored._id}`;
  const management=async (url=mgmt, method='GET', body, actor=token)=>{const r=await fetch(url,{method,headers:{Cookie:`accessToken=${actor}`,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status, body:await r.json()};};
  const other=await User.create({fullName:'Other Admin',email:'other@example.test',password:'password-test',role:'Super Admin'});
  const sub=await User.create({fullName:'Other Sub',email:'sub@example.test',password:'password-test',role:'Sub Admin'});
  const jwtFor=u=>jwt.sign({id:u._id.toString()},process.env.JWT_SECRET);
  assert.equal((await management(mgmt,'GET',null,jwtFor(other))).status,404);
  assert.equal((await management(mgmt,'PATCH',{fullName:'Not Allowed'},jwtFor(other))).status,404);
  assert.equal((await management(mgmt,'DELETE',null,jwtFor(other))).status,404);
  assert.equal((await management(mgmt,'GET',null,jwtFor(sub))).status,403);
  assert.equal((await management(mgmt.replace(String(stored._id),String(admin._id)))).status,404);
  assert.equal((await management(mgmt.replace(String(stored._id),'invalid'))).status,400);
  const details=await management();assert.equal(details.status,200);assert.equal(details.body.user.email,payload.email);assert.equal(details.body.user.password,undefined);assert.equal(details.body.user.resetToken,undefined);
  assert.equal((await management(mgmt,'PATCH',{project:'cuvva'})).status,400);
  assert.equal((await management(mgmt,'PATCH',{role:'Super Admin'})).status,400);
  assert.equal((await management(mgmt,'PATCH',{createdBy:String(other._id)})).status,400);
  assert.equal((await management(mgmt,'PATCH',{password:'x'.repeat(73)})).status,400);
  assert.equal((await management(mgmt,'PATCH',{fullName:'new name',phone:'07123456789',address:{line1:'2 new road',city:'london',postcode:'ab1 2cd'},lastFourDigits:'1234'})).status,200);
  assert.equal((await GoShortyUser.findById(stored._id)).fullName,'New Name');assert.equal((await User.findById(admin._id)).fullName,'Isolated Admin');
  assert.equal((await management(mgmt+'/status','PATCH',{status:'Suspended',suspensionDays:0})).status,400);
  assert.equal((await management(mgmt+'/status','PATCH',{status:'Suspended',suspensionDays:1})).status,200);
  assert.equal((await fetch(base+'/api/auth/session',{headers:{Cookie:cookie}})).status,401);
  assert.equal((await management(mgmt+'/status','PATCH',{status:'Active'})).status,200);
  assert.equal((await fetch(base+'/api/auth/session',{headers:{Cookie:cookie}})).status,401, 'reactivation must never revive an old session');
  response=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:payload.email,password:payload.password})});assert.equal(response.status,200);const cookie2=response.headers.get('set-cookie').split(';')[0];
  assert.equal((await management(mgmt+'/status','PATCH',{status:'Suspended',suspensionDays:1})).status,200);
  await GoShortyUser.updateOne({_id:stored._id},{$set:{suspendedUntil:new Date(Date.now()-1000)}});
  response=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:payload.email,password:payload.password})});assert.equal(response.status,200, 'timed suspension must expire on login');
  assert.equal((await fetch(base+'/api/auth/session',{headers:{Cookie:cookie2}})).status,401, 'timed reactivation must not revive old sessions');
  const cookie3=response.headers.get('set-cookie').split(';')[0];
  assert.equal((await management(mgmt,'PATCH',{password:'new-password'})).status,200);
  assert.equal((await fetch(base+'/api/auth/session',{headers:{Cookie:cookie3}})).status,401);
  response=await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json',Origin:base},body:JSON.stringify({email:payload.email,password:'new-password'})});assert.equal(response.status,200);const cookie4=response.headers.get('set-cookie').split(';')[0];
  const gsSub=await GoShortyUser.create({project:'goshorty',fullName:'GS Sub',email:'gs-sub@example.test',password:'password-test',role:'Sub Admin',createdBy:admin._id});
  assert.equal((await management(mgmt.replace(String(stored._id),String(gsSub._id)),'DELETE')).status,400);
  assert.equal((await management(mgmt.replace(String(stored._id),String(gsSub._id))+'/status','PATCH',{status:'Suspended'})).status,200);
  const subStored=await GoShortyUser.findById(gsSub._id);assert.equal(subStored.status,'Suspended');assert.equal(subStored.suspendedUntil,null);
  const policies=mongoose.connection.db.collection('policies');const inserted=await policies.insertOne({customerId:stored._id,policyNumber:'isolated-ambiguous'});
  assert.equal((await management(mgmt,'DELETE')).status,409);assert.ok(await GoShortyUser.findById(stored._id));assert.ok(await policies.findOne({_id:inserted.insertedId}));
  await policies.deleteOne({_id:inserted.insertedId});
  assert.equal((await management(mgmt,'DELETE')).status,200);assert.equal(await GoShortyUser.findById(stored._id),null);
  assert.equal((await fetch(base+'/api/auth/session',{headers:{Cookie:cookie4}})).status,401);assert.ok(await User.findById(admin._id));
  console.log('PASS: real Cuvva GoShorty management, role and creator isolation, direct IDs, update validation, timed and manual suspension, permanent session revocation, password change and customer deletion.');
 }finally{if(next){next.kill('SIGTERM');await new Promise(resolve=>next.once('exit',resolve))}if(api)await new Promise(resolve=>api.close(resolve));await mongoose.disconnect();await mongo.stop()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
