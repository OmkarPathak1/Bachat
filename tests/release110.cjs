const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium"});
 try{
  const p=await b.newPage(),errors=[];p.on("pageerror",e=>errors.push(e.message));p.setDefaultTimeout(6000);
  await p.goto("file://"+path.resolve(__dirname,"../app/src/main/assets/index.html"));
  await p.evaluate(()=>{
   S=fresh();S.setup=true;S.accounts=[{id:"a",name:"Bank",type:"bank",opening:100000,since:addDays(day(),-10),last4:"1234",sender:"HDFCBK"}];
   S.transactions=[{id:"e",type:"expense",account:"a",amount:10000,date:day(),category:"Other",note:"Lunch"}];P=packageProfiles(S);save();navigate("ledger")
  });
  await p.evaluate(()=>splitForm("e"));
  await p.locator('[name=amt0]').fill("60");await p.locator('[name=amt1]').fill("40");
  await p.locator('#modalForm [type=submit]').click();
  assert.equal(await p.evaluate(()=>S.transactions[0].splits.length),2);
  await p.evaluate(()=>splitForm("e"));
  await p.locator('#removeItem').click();
  await p.evaluate(()=>refundForm("e"));
  await p.locator('[name=amount]').fill("20");await p.locator('#modalForm [type=submit]').click();
  assert.deepEqual(await p.evaluate(()=>[sum(S.transactions,"expense"),balance(S.accounts[0])]),[8000,92000]);
  await p.evaluate(()=>{
   importMessages([{id:"1",sender:"HDFCBK",body:"INR 100 debited from A/c XX1234",date:Date.now()}]);reviewSMS(candidates[0].fingerprint)
  });
  await p.locator('#modalForm [type=submit]').click();
  await p.locator('.confirmCard .primary').click();
  assert.equal(await p.evaluate(()=>S.transactions.length),2);
  assert.equal(await p.evaluate(()=>!!S.transactions[0].sms),true);
  assert.equal(await p.evaluate(()=>cashForecast().liquid),92000);
  assert.deepEqual(errors,[]);console.log("PASS: split, refund, SMS match without double posting and forecast.");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
