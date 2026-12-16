// Real navigation, normal browser cache and disposable database; no real providers.
import {MongoMemoryServer} from 'mongodb-memory-server';
import {MongoClient} from 'mongodb';
import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const mongo=await MongoMemoryServer.create({instance:{ip:'127.0.0.1',dbName:'quote_insight_test'}}),dbClient=new MongoClient(mongo.getUri());await dbClient.connect();
let browser,server,output='';
try{
 const db=dbClient.db(),vehicle={registration:'TEST123',make:'BMW',model:'Example',year:2020,fuelType:'PETROL'};
 await db.collection('vehicles').insertOne({...vehicle,lookupSource:'regcheck'});
 await db.collection('goshorty_manufacturer_logos').insertOne({_id:'BMW',nextAttempt:new Date(Date.now()+3600000)});
 const port=19834,base=`http://127.0.0.1:${port}`;
 server=spawn('node',['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port',String(port)],{env:{...process.env,NODE_ENV:'development',MONGODB_URI:mongo.getUri(),GOSHORTY_AUTH_SECRET:'ab'.repeat(32),REGCHECK_USERNAME:'',REGCHECK_USERNAMES:'',VEHICLE_REGISTRY_OWNER_ID:'',NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});
 server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
 await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(timeout);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:390,height:844}}),dropped=[];
 page.on('console',m=>{if(m.type()==='error'&&m.text().includes('dropped from rendering'))dropped.push(m.text())});
 page.on('pageerror',e=>{if(e.message.includes('dropped from rendering'))dropped.push(e.message)});
 await page.goto(base+'/');await page.locator('.startup-gate .splash').waitFor();await page.getByLabel('Vehicle registration').fill('TEST123');await page.getByRole('button',{name:'Continue with registration'}).click();await page.waitForURL('**/quote');
 await page.getByRole('heading',{name:'Get your quote'}).waitFor();assert(await page.getByText('BMW Example').isVisible());assert.equal(await page.locator('.startup-gate').count(),0);
 await page.waitForTimeout(1200);assert.deepEqual(dropped,[]);assert(!(await page.locator('nextjs-portal').locator('button').allTextContents()).some(t=>/\d+ Insight/.test(t)));
 await page.reload();await page.locator('.startup-gate .splash').waitFor();await page.getByRole('heading',{name:'Get your quote'}).waitFor();assert(await page.getByText('BMW Example').isVisible());assert.deepEqual(dropped,[]);
 await page.getByRole('button',{name:'Go back'}).click();await page.waitForURL(base+'/');await page.getByRole('link',{name:'Already have an account? Sign in'}).waitFor();await page.getByRole('link',{name:'Already have an account? Sign in'}).click();await page.waitForURL('**/sign-in');await page.getByRole('heading',{name:'Be on your way'}).waitFor();assert.deepEqual(dropped,[]);
 console.log('PASS real in-app quote navigation, reload, sibling routes and Next.js development insights');
}finally{if(browser)await browser.close();if(server)server.kill('SIGTERM');await dbClient.close();await mongo.stop()}
