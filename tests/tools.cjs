const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium",args:["--no-sandbox"]});
 try{
 const p=await b.newPage({viewport:{width:360,height:800}}),errors=[];p.on("pageerror",e=>errors.push(e.message));p.on("dialog",d=>d.accept());
 await p.goto("file://"+path.resolve(__dirname,"../app/src/main/assets/index.html"));
 await p.evaluate(()=>{S=fresh();S.setup=true;S.accounts=[{id:"b",name:"Cash",type:"cash",opening:1000000,since:day(),sinceMs:Date.now(),last4:"",sender:""}];P=packageProfiles(S);save();render()});
 p.setDefaultTimeout(4000);
 const click=a=>p.locator('[data-action="'+a+'"]').first().click();
 await click("newTx:expense");await p.locator("#modalForm [name=note]").fill("Draft preserved");await click("calculatorFor:amount");await p.locator("#calcInput").fill("(120+80)/2");await click("calcKey:equals");await click("calcApply");
 assert.equal(await p.locator("#modalForm [name=amount]").inputValue(),"100.00");assert.equal(await p.locator("#modalForm [name=note]").inputValue(),"Draft preserved");await click("close");
 await click("nav:payments");await click("nav:receivables");await click("newPlan:lent");await p.locator("#modalForm [name=name]").fill("Example");await p.locator("#modalForm [name=amount]").fill("5000");await click("dueIn:7");await p.locator("#modalForm [name=reminderTime]").fill("10:30");await p.locator("#modalForm button[type=submit]").click();
 let id=await p.evaluate(()=>planning().items[0].id);assert.equal(await p.evaluate(()=>planning().items[0].date),await p.evaluate(()=>addDays(day(),7)));assert.equal(await p.evaluate(()=>total()),1000000);
 await click("sharePlan:"+id);assert.ok((await p.locator("#modalForm [name=shareMessage]").inputValue()).includes("5,000"));await click("close");
 await click("nav:more");await click("nav:settings");await click("nav:theme");await click("chooseAccent:ocean");assert.ok(await p.locator("body").evaluate(el=>el.classList.contains("accent-ocean")));
 await click("design:mode");await p.locator("#modalForm [name=theme]").selectOption("dark");await p.locator("#modalForm [type=submit]").click();assert.ok(await p.locator("body").evaluate(el=>el.classList.contains("dark")));await p.reload();assert.ok(await p.locator("body").evaluate(el=>el.classList.contains("accent-ocean")));
 await click("nav:more");await click("nav:settings");await click("nav:guide");await click("guideNext");assert.ok((await p.locator(".guideCard").innerText()).includes("Set up accounts"));await click("guideVisit:accounts");await click("guideResume");await click("guideDone");
 for(const w of [320,360,430]){await p.setViewportSize({width:w,height:800});for(const route of ["profile","more","theme","tools","calculator","payments","receivables"]){await p.evaluate(route=>navigate(route),route);let overflow=await p.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);assert.equal(overflow,false,route+" "+w)}}
 assert.deepEqual(errors,[]);console.log("PASS: calculator retains draft, reminder creation/calendar/share preview, theme persistence, guided walkthrough and responsive page width.");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
