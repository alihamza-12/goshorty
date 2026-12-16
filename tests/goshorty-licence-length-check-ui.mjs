// Synthetic user and vehicle data only. No live lookups, customer database or provider.
import {chromium} from 'playwright';import {spawn} from 'node:child_process';import assert from 'node:assert/strict';
const port=19827,base=`http://127.0.0.1:${port}`,env={...process.env,NODE_ENV:'production'};delete env.MONGODB_URI;
const server=spawn('node',['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',String(port)],{env,stdio:['ignore','pipe','pipe']});let output='',browser;server.stdout.on('data',d=>output+=d);server.stderr.on('data',d=>output+=d);
try{
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error(output)),30000);server.stdout.on('data',d=>{if(String(d).includes('Ready')){clearTimeout(t);resolve()}});server.on('exit',()=>reject(Error(output)))});
 browser=await chromium.launch({headless:true});
 for(const signed of [false,true]){
  const context=await browser.newContext({viewport:{width:390,height:844}});await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const page=await context.newPage(),id='111111111111111111111111';
  const user={id,fullName:'Test Person',firstName:'Test',lastName:'Person',dateOfBirth:'1990-01-01',email:'test@example.test',phone:'07123456789',drivingLicenceNumber:'',address:{line1:'1 Example Road',line2:'',city:'London',postcode:'AA1 1AA'}};
  await page.route('**/api/auth/session',r=>r.fulfill({status:signed?200:401,contentType:'application/json',body:JSON.stringify(signed?{success:true,user}:{success:false})}));
  await page.route('**/api/customer/quote-profile',r=>r.fulfill({status:signed?200:401,contentType:'application/json',body:JSON.stringify(signed?{success:true,user}:{success:false})}));
  await page.route('**/api/customer/recent-vehicles',r=>r.fulfill({status:200,contentType:'application/json',body:'{"success":true,"vehicles":[]}'}));
  await page.route('**/api/customer/home',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({success:true,user,policies:[],points:null,recentVehicles:[]})}));
  await page.route('**/api/customer/logos',r=>r.fulfill({status:200,contentType:'application/json',body:'{"success":true,"logos":{}}'}));
  await page.route('**/api/vehicle-logo',r=>r.fulfill({status:200,contentType:'application/json',body:'{"success":true,"logo":null}'}));
  const draft={vehicle:{registration:'TEST123',make:'BMW',model:'Example',year:2020,fuelType:'PETROL'},vehicleAnswers:{value:'£1,001 to £2,000',reason:'Test Drive',usage:'Social domestic pleasure (SDP)',owner:'Proposer/Policyholder',motorhome:'No'},...(!signed?{driver:{title:'Mr',first:'Test',last:'Person',dob:'01/01/1990',postcode:'AA1 1AA',address1:'1 Example Road',town:'London',addressConfirmed:true,country:'UK',held:'',licence:'',occupation:'Not employed',otherOccupation:'',issueCountry:'',ukParts:['','','']},cover:{email:'test@example.test',confirmEmail:'test@example.test',mobile:'07123456789'}}:{})};
  await page.addInitScript(({key,draft})=>sessionStorage.setItem(key,JSON.stringify(draft)),{key:signed?'goshorty-account-quote-v1:'+id:'goshorty-quote-draft-v1',draft});
  await page.goto(base+(signed?'/quote?account=1':'/quote'));await page.getByRole('heading',{name:'Get your quote'}).waitFor();const inFlowLoading=page.locator('.loading-overlay:visible').first().waitFor();await page.locator('.q-bottom button').click();await inFlowLoading;assert.equal(await page.locator('.startup-gate').count(),0);await page.getByRole('button',{name:'Enter details manually'}).click();
  if(signed){await page.getByRole('button',{name:'Mr',exact:true}).click();const field=page.locator('.q-field').filter({hasText:'Occupation'}).first();await field.locator('.q-select').click();await field.getByRole('button',{name:'Not employed',exact:true}).click()}
  const button=page.locator('.q-bottom button'),a=page.getByLabel('Licence number part 1'),b=page.getByLabel('Licence number part 2'),c=page.getByLabel('Licence number part 3');assert(await button.isDisabled());assert(await page.getByText(/licence number \(5, 6 and 5 characters\)/).isVisible());
  await a.fill('ABCD');await b.fill('737377');await c.fill('H4H5G');assert(await button.isDisabled());await a.fill('ABCDE');assert(await button.isEnabled());
  for(const [field,tooLong,valid] of [[a,'abcdef','ABCDE'],[b,'7373777','737377'],[c,'h4h5gg','H4H5G']]){
   await field.fill('');await field.pressSequentially(tooLong);assert.equal(await field.inputValue(),valid,'typing must stop at the limit');assert(await button.isEnabled());
   await field.fill('');await field.focus();await page.keyboard.insertText(tooLong);assert.equal(await field.inputValue(),valid,'pasted text must stop at the limit');
   await field.press('Backspace');assert(await button.isDisabled());await field.fill(valid);assert(await button.isEnabled());
  }
  await b.fill('000130');await c.fill('4MH9E');assert(await button.isEnabled(),'matching lengths must not be rejected by old date/initial rules');assert.equal(await page.getByText(/Check your licence number|valid licence number/).count(),0);
  await page.getByPlaceholder('DD/MM/YYYY').fill('');assert(await button.isDisabled());await page.getByPlaceholder('DD/MM/YYYY').fill('01011990');assert(await button.isEnabled());await button.click();await page.getByRole('heading',{name:'Cover details'}).waitFor();await page.getByRole('button',{name:'Get Quotes'}).click();
  await page.getByRole('heading',{name:'Checking Vehicle Information'}).waitFor();assert.equal(await page.locator('.loading-overlay').count(),0);assert.equal(await page.locator('.q-vehicle-art').count(),1);assert.equal(await page.locator('.q-scan-bar').count(),1);assert.match(await page.locator('.q-vehicle-art').evaluate(e=>getComputedStyle(e).backgroundImage),/quote-car\.png/);
  await page.getByRole('heading',{name:'Checking Driver Details'}).waitFor({timeout:6000});assert.equal(await page.locator('.q-driver-ring').count(),2);assert.match(await page.locator('.q-driver-portrait').evaluate(e=>getComputedStyle(e).backgroundImage),/quote-driver\.png/);await page.getByRole('heading',{name:'No quotes available'}).waitFor({timeout:5000});
  await page.getByRole('button',{name:'Try a Different Car'}).click();if(signed){await page.waitForURL('**/account');await page.getByText('Hello Test!').waitFor()}else{await page.waitForURL(base+'/');await page.getByRole('link',{name:'Already have an account? Sign in'}).waitFor()}
  await context.close();console.log(`PASS ${signed?'signed-in':'guest'}: exact 5/6/5, no semantic validation, old vehicle & driver checking UI and back destination`);
 }
}finally{if(browser)await browser.close();server.kill('SIGTERM')}
