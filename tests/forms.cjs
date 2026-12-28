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
  assert.deepEqual(errors,[]);
  console.log("PASS: responsive forms, Activity actions and amount shortcuts");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
