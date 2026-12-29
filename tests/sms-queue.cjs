const {chromium}=require("playwright"),assert=require("node:assert/strict"),{pathToFileURL}=require("node:url"),path=require("node:path");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium"});
 try{
  const page=await browser.newPage({viewport:{width:360,height:740},reducedMotion:"reduce"});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(__dirname,"../app/src/main/assets/index.html")).href);
  await page.evaluate(()=>{demo();S.settings.demo=false;navigate("home");openSmsQueue()});
  await page.waitForFunction(()=>document.activeElement?.id==="smsReviewQueue");
  const top=await page.locator("#smsReviewQueue").evaluate(el=>el.getBoundingClientRect().top);
  assert.ok(top>=0&&top<600,"Review queue should be visible after navigation: "+top);
  await page.evaluate(()=>{
   S.accounts=[{id:"bank",name:"IDFC FIRST",type:"bank",opening:251022,since:addDays(day(),-2),last4:"6455",sender:"IDFCFB"}];
   candidates=[parseSMS("Your A/c XX6455 debited by Rs. 2.00. Available balance Rs. 2,500.22.","IDFCFB")];
   navigate("sms");
  });
  for(const width of [320,360,412]){
   await page.setViewportSize({width,height:740});
   const dimensions=await page.locator(".smsTicketActions>.primary").first().evaluate(el=>({
    width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,
    parent:el.parentElement.getBoundingClientRect().width,scroll:el.scrollWidth,client:el.clientWidth
   }));
   assert.ok(dimensions.width>=dimensions.parent-1&&dimensions.height<90&&dimensions.scroll<=dimensions.client+1);
  }
  await page.locator(".smsMore summary").click();
  assert.ok(await page.getByRole("button",{name:"Ignore",exact:true}).isVisible());
  assert.deepEqual(errors,[]);
  console.log("PASS: Bank SMS opens at the review queue.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
