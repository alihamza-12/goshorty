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
  console.log('PASS: Cuvva Super Admin created an isolated GoShorty Customer and the same real Cuvva bcrypt record signed in through GoShorty.');
 }finally{if(next){next.kill('SIGTERM');await new Promise(resolve=>next.once('exit',resolve))}if(api)await new Promise(resolve=>api.close(resolve));await mongoose.disconnect();await mongo.stop()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
