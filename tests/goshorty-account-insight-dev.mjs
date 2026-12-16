// Synthetic, disposable account/database only; no browser routing, so Next's cache and insights remain enabled.
import {MongoMemoryServer} from 'mongodb-memory-server';import {MongoClient,ObjectId} from 'mongodb';import bcrypt from 'bcryptjs';import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const mongo=await MongoMemoryServer.create({instance:{ip:'127.0.0.1',dbName:'account_insight_test'}}),client=new MongoClient(mongo.getUri());await client.connect();let server,browser,output='';
try{
 const db=client.db(),password='temporary-test-password';await db.collection('goshorty_users').insertOne({_id:new ObjectId(),fullName:'Casey Example',email:'casey@example.test',password:await bcrypt.hash(password,10),role:'Customer',status:'Active',project:'goshorty',authVersion:0});
 const port=19835,base=`http://127.0.0.1:${port}`;
 server=spawn('node',['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,NODE_ENV:'development',MONGODB_URI:mongo.getUri(),GOSHORTY_AUTH_SECRET:'cd'.repeat(32),REGCHECK_USERNAME:'',REGCHECK_USERNAMES:'',VEHICLE_REGISTRY_OWNER_ID:'',NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(timer);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}}),issues=[];
 page.on('console',m=>{const s=m.text();if(s.includes('dropped from rendering')||s.includes('goshare-photo.jpg')&&s.includes('Largest Contentful Paint'))issues.push(s)});
 page.on('pageerror',e=>{if(e.message.includes('dropped from rendering'))issues.push(e.message)});
 await page.goto(base+'/sign-in');await page.locator('.startup-gate .splash').waitFor();await page.getByPlaceholder('Enter your email address').fill('casey@example.test');await page.getByPlaceholder('Enter your password').fill(password);await page.getByRole('button',{name:'Sign In',exact:true}).click();await page.waitForURL('**/account');await page.getByText('Hello Casey!').waitFor();
 const image=page.locator('img[src="/account/goshare-photo.jpg"]');await image.waitFor();await page.waitForTimeout(1500);console.log('account image loading:',await image.getAttribute('loading'),'issues:',issues.length,issues.map(x=>x.slice(0,250)));
 assert.equal(await image.getAttribute('loading'),'eager');assert.deepEqual(issues,[])
 await page.reload();await page.locator('.startup-gate .splash').waitFor();await page.getByText('Hello Casey!').waitFor();assert(await image.isVisible());await page.waitForTimeout(1200);
 assert.deepEqual(issues,[]);
 await page.getByRole('button',{name:'Menu',exact:true}).click();await page.getByRole('dialog',{name:'Menu'}).getByRole('button',{name:'Sign out'}).click();await page.waitForURL(base+'/');await page.getByRole('link',{name:'Already have an account? Sign in'}).waitFor();
 assert.deepEqual(issues,[]);
 console.log('PASS synthetic account login, reload, image and sign-out');
}finally{if(browser)await browser.close();if(server)server.kill('SIGTERM');await client.close();await mongo.stop()}
