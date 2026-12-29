// Run with Playwright and CHROME pointing to a local Chromium executable.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");

(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium"});
 try{
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,"../app/src/main/assets/index.html")).href);
  await page.evaluate(()=>{demo();S.settings.demo=false;S.settings.still=true});
  await page.setViewportSize({width:320,height:620});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.evaluate(()=>{S.settings.still=false;navigate("home")});
  for(const kind of ["expense","income","transfer"]){
   const frames=await page.evaluate(async kind=>{
    document.querySelector('.quick[data-action="newTx:'+kind+'"]').click();
    const sheet=document.querySelector(".sheet"),form=modal(),seen=new Set();
    for(let i=0;i<15;i++){
     await new Promise(requestAnimationFrame);
     const top=form.elements.type.getBoundingClientRect().top;
     seen.add([top,getComputedStyle(sheet).opacity,getComputedStyle(sheet.parentElement).opacity,form.querySelector(".sheetContent").scrollTop].join("/"));
    }
    return [...seen];
   },kind);
   assert.equal(frames.length,1,kind+" sheet shifted during opening");
   assert.ok(frames[0].endsWith("/1/1/0"),kind+" fields must start opaque and at the top");
   await page.locator('#modalForm [name=amount]').fill("123");
   await page.setViewportSize({width:320,height:360});
   await page.setViewportSize({width:320,height:620});
   assert.equal(await page.locator('#modalForm [name=amount]').inputValue(),"123");
   await page.evaluate(()=>closeSheet());
  }
  await page.evaluate(()=>{S.settings.still=true;navigate("home")});
  assert.deepEqual(await page.locator(".nav button").evaluateAll(items=>items.map(el=>el.dataset.action)),["nav:home","nav:ledger","nav:intelligence","nav:more"]);
  await page.locator('.nav [data-action="nav:more"]').click();
  await page.locator('.moreTile[data-action="nav:accounts"]').click();
  assert.equal(await page.evaluate(()=>page),"accounts");
  assert.equal(await page.locator(".nav .active").getAttribute("data-action"),"nav:more");
  await page.evaluate(()=>window.bachatBack());
  assert.equal(await page.evaluate(()=>page),"more");
  for(const [width,height,theme,accent,large,language] of [
   [320,620,"light","sun",false,"en"],[360,740,"amoled","ocean",false,"en"],
   [390,844,"dark","rose",false,"en"],[320,570,"dark","iris",true,"hi"],
   [740,350,"light","jade",true,"en"],[800,1024,"dark","sun",false,"en"]
  ]){
   await page.setViewportSize({width,height});
   const problems=await page.evaluate(({theme,accent,large,language})=>{
    closeSheet();Object.assign(S.settings,{theme,accent,large});P.language=language;navigate("ledger");
    const issues=[];
    for(const action of ["advanced","clearFilters","filteredCSV","bulkEdit","newTx:expense"]){
     const button=document.querySelector('main [data-action="'+action+'"]');
     if(!button||!button.offsetWidth||button.getBoundingClientRect().right>innerWidth)issues.push(action);
    }
    const forms=[advanced,bulkEdit,formTx,()=>formTx("transfer"),()=>formTx("expense",S.transactions[0]),
     formAccount,()=>formAccount(S.accounts[0]),formBudget,formGoal,formPay,profileEditor,financialSettings,
     plannerForm,ruleForm,categoryForm,customReportForm,historySMS,currencySettings,statementImport,checkForm8,
     ()=>refundForm(S.transactions[0].id),()=>splitForm(S.transactions[0].id)];
    for(const open of forms){
     closeSheet();open();
     const title=document.querySelector(".sheetTop h2").textContent;
     for(const el of document.querySelectorAll("main,.activityControls,.sheetContent,.sheetTop,.sheetFooter,.rail,.field,.setting,.fields2")){
      if(el.offsetWidth&&el.scrollWidth>el.clientWidth+2)issues.push([title,el.className]);
     }
    }
    closeSheet();return issues;
   },{theme,accent,large,language});
   assert.deepEqual(problems,[],width+"px "+theme+" "+JSON.stringify(problems));
  }
  const click=a=>page.locator('main [data-action="'+a+'"]').click();
  await click("advanced");
  await page.locator('[name=cat]').selectOption("Groceries");
  await page.locator("#modalForm button[type=submit]").click();
  assert.equal(await page.evaluate(()=>filtered.length),1);
  await click("clearFilters");
  assert.equal(await page.evaluate(()=>filtered.length),8);
  await click("newTx:expense");
  await page.locator('[data-action="bump:200"]').click();
  assert.equal(await page.locator('[name=amount]').inputValue(),"200");
  page.setDefaultTimeout(3500);
  const submit=()=>page.locator("#modalForm [type=submit]").click();
  const field=name=>page.locator('#modalForm [name="'+name+'"]');
  await field("note").fill("Coffee");
  assert.equal(await field("category").inputValue(),"Food & dining");
  await field("category").selectOption("Other");
  await field("note").fill("Fresh fruit");
  assert.equal(await field("category").inputValue(),"Other");
  await field("amount").fill("");
  await submit();
  assert.equal(await field("amount").getAttribute("aria-invalid"),"true");
  assert.equal(await field("note").inputValue(),"Fresh fruit");
  await field("amount").fill("300");
  await submit();
  await page.evaluate(()=>navigate("home"));
  await page.locator(".daybar").last().click();
  assert.equal(await page.evaluate(()=>filters.start===day()&&filterType==="expense"),true);
  await page.evaluate(()=>deleteTransaction(S.transactions.at(-1)));
  await page.locator("#toast button").click();
  assert.equal(await page.evaluate(()=>S.transactions.at(-1).amount),30000);
  await page.locator(".header [data-action=globalSearch]").click();
  await field("q").fill("Groceries");await submit();
  await page.locator('[data-action^="searchCategory:"]').first().click();
  assert.equal(await page.evaluate(()=>filters.cat),"Groceries");
  await page.evaluate(()=>{S.settings.noDue=true;S.settings.noRecent=true;navigate("home")});
  assert.equal(await page.getByText("Recent activity",{exact:true}).count(),0);
  for(const mode of ["week","month","year"]){
   await page.evaluate(mode=>{period=mode;navigate("reports")},mode);
   const col=page.locator(".chartCol").first();
   const [,start,end]=(await col.getAttribute("data-action")).split(":");
   await col.click();await submit();
   assert.deepEqual(await page.evaluate(()=>[filters.start,filters.end]),[start,end]);
  }
  await page.evaluate(()=>{navigate("ledger");formTx("expense",S.transactions.at(-1))});
  await page.locator('[data-action^="expectRefund:"]').first().click();
  await submit();
  await page.evaluate(()=>navigate("receivables"));
  await page.locator('[data-action^="refund:"]').first().click();
  await field("amount").fill("20");
  await submit();
  assert.equal(await page.evaluate(()=>expectedRefunds()[0].remaining),28000);
  await page.evaluate(()=>{period="fy";reportAnchor=day();navigate("reports")});
  await page.locator('[data-action^="summaryPeriod:quarter:"]').last().click();
  assert.equal(await page.evaluate(()=>period),"quarter");
  await page.evaluate(()=>{
   S=fresh();S.setup=true;S.settings.still=true;
   S.accounts=[{id:"bank",name:"Bank",type:"bank",opening:100000,since:addDays(day(),-2),last4:"1111",sender:"IDFCFB"}];
   candidates=[parseSMS("A/c XX1111 credited by Rs. 200. Available balance Rs. 1250.","IDFCFB")];
   navigate("sms");reviewSMS(candidates[0].fingerprint);
  });
  assert.equal(await field("amount").inputValue(),"200");
  assert.equal(await field("smsBalanceMode").inputValue(),"transaction");
  await field("smsBalanceMode").selectOption("both");
  await field("confirm").check();
  await submit();
  await page.locator(".confirmActions .outline").click();
  assert.equal(await page.evaluate(()=>S.transactions.length),0);
  await submit();
  await page.locator(".confirmActions .primary").click();
  await page.waitForFunction(()=>S.transactions.length===2);
  assert.equal(await page.evaluate(()=>balance(S.accounts[0])),125000);
  const openSmsInbox=async body=>page.evaluate(body=>{
   S=fresh();S.setup=true;S.settings.still=true;
   S.accounts=[{id:"bank",name:"Bank",type:"bank",opening:1500,since:addDays(day(),-2),last4:"1111",sender:"IDFCFB"}];
   candidates=[parseSMS(body,"IDFCFB")];navigate("sms");
  },body);
  const credit="Your A/c XX1111 credited by Rs. 10.";
  await openSmsInbox(credit+" Available balance Rs. 25.");
  await page.locator(".smsMore summary").click();
  await page.getByRole("button",{name:"Approve",exact:true}).click();
  await page.getByText("Balances match",{exact:true}).waitFor();
  await submit();
  assert.deepEqual(await page.evaluate(()=>[S.transactions.length,balance(S.accounts[0])]),[1,2500]);

  await openSmsInbox(credit+" Available balance Rs. 27.");
  await page.locator(".smsMore summary").click();
  await page.getByRole("button",{name:"Approve",exact:true}).click();
  await field("adjustBalance").check();
  await submit();
  assert.deepEqual(await page.evaluate(()=>[sum(S.transactions,"income"),S.transactions.length,balance(S.accounts[0])]),[1000,2,2700]);

  await openSmsInbox(credit);
  await page.locator(".smsMore summary").click();
  await page.getByRole("button",{name:"Approve",exact:true}).click();
  assert.equal(await page.locator("#modalForm").count(),0);
  assert.deepEqual(await page.evaluate(()=>[S.transactions.length,balance(S.accounts[0])]),[1,2500]);
  await openSmsInbox("A/c XX1111 debited Rs 10. Fee Rs 2. Available balance Rs 5.");
  await page.locator(".smsMore summary").click();
  await page.locator('[data-action^="approveSMS:"]').first().click();
  assert.equal(await field("choice").inputValue(),"");
  await field("choice").selectOption("1000");
  await submit();
  assert.equal(await field("amount").inputValue(),"10");
  assert.ok(await page.locator("#modalForm mark").count()>=3);
  await field("confirm").check();
  await submit();
  assert.equal(await page.evaluate(()=>balance(S.accounts[0])),500);
  const native=await browser.newPage();
  native.setDefaultTimeout(4000);
  native.on("pageerror",e=>errors.push(e.message));
  await native.addInitScript(()=>{
   window.Android=new Proxy({
    ledgerRead:()=>"",
    ledgerWrite:()=>true,
    securityInfo:()=>"{}",
    startRoute:()=>"home"
   },{get:(target,key)=>target[key]||(()=>false)});
  });
  await native.goto(pathToFileURL(path.resolve(__dirname,"../app/src/main/assets/index.html")).href);
  await native.evaluate(()=>{
   S=fresh();S.setup=true;
   S.accounts=[{id:"test",type:"bank",name:"Test",opening:15000,since:day()}];
   navigate("home");
  });
  for(const digits of ["0123456789","1234567890","15.50"]){
   await native.locator('[data-action="newTx:expense"]').first().click();
   await native.locator('#modalForm [name="amount"]').fill(digits);
   await native.locator('#modalForm [type="submit"]').click();
   await native.locator('#modalForm').waitFor({state:"detached"});
  }
  assert.deepEqual(await native.evaluate(()=>S.transactions.map(t=>t.amount)),[12345678900,123456789000,1550]);
  await native.close();
  assert.deepEqual(errors,[]);
  console.log("PASS: responsive forms, Activity actions and amount shortcuts");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
