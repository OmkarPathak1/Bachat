const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const {resolve}=require("node:path");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium"});
 try {
  const page=await browser.newPage({viewport:{width:360,height:740}});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  await page.goto(pathToFileURL(resolve(__dirname,"../app/src/main/assets/index.html")).href);
  await page.evaluate(()=>{demo();S.settings.demo=false;S.settings.still=true;P=packageProfiles(S);save();navigate("home")});
  const click=a=>page.locator('[data-action="'+a+'"]').first().click();
  const submit=()=>page.locator("#modalForm [type=submit]").click();
  const field=name=>page.locator('#modalForm [name="'+name+'"]');
  const current=()=>page.locator('.balanceCard .bigmoney').textContent();
  const start=await current();
  await click("cycleAccount:next");
  assert.notEqual(await current(),start);
  await page.locator(".balanceCard .bigmoney").click();
  assert.ok((await current()).includes("•"));
  await page.locator(".balanceCard .bigmoney").click();
  await click("nav:more");await click("nav:settings");await click("nav:theme");
  await click("chooseAccent:navy");
  await click("design:hex");await field("hex").fill("#050010");await submit();
  assert.equal(await page.evaluate(()=>accentName()),"custom");
  await click("design:mode");await field("theme").selectOption("amoled");await submit();
  await click("design:scene");await page.locator('[data-choice=contours]').click();
  await field("strength").fill("55");await submit();
  await click("design:finish");await page.locator('[data-choice=prism]').click();await submit();
  await click("design:layout");await field("layout").selectOption("compact");await field("weight").selectOption("900");await submit();
  await click("design:nav");await page.locator('[data-tab="0"][data-move="1"]').click();await field("gestures").check();await submit();
  await click("design:icons");await field("symbol").fill("🥑");await submit();
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[accentName(),document.body.dataset.scene,document.body.dataset.finish,orderedNav()[0][0],S.settings.strength,S.settings.theme]),["custom","contours","prism","ledger",55,"amoled"]);
  const contrast=await page.evaluate(()=>{
   const failures=[];
   for(const theme of ["light","dark","amoled"])for(const [accent,customHex] of [...palette13(),["custom","#000000"],["custom","#ffffff"],["custom","#FF0000"]]){
    Object.assign(S.settings,{theme,accent,customHex});
    const {primary,deep,blend}=designColors();
    for(const [bg,fg] of [[primary,"#191a17"],[blend,"#191a17"],[theme==="light"?"#F6F6F3":"#282B2E",deep]]){
     const a=luminosity(bg),b=luminosity(fg);
     if((Math.max(a,b)+.05)/(Math.min(a,b)+.05)<4.5)failures.push([accent,theme]);
    }
   }
   return failures;
  });
  assert.deepEqual(contrast,[]);
  for(const [width,height] of [[320,620],[740,360],[900,1030]]){
   await page.setViewportSize({width,height});
   const overflow=await page.evaluate(()=>{
    const bad=[];
    Object.assign(S.settings,{large:true,theme:"dark",face:"device"});
    for(const screen of ["theme","more","accounts","home","ledger","settings"]){
     navigate(screen);
     if(document.body.scrollWidth>innerWidth+1)bad.push(screen);
    }
    return bad;
   });
   assert.deepEqual(overflow,[]);
  }
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.setViewportSize({width:360,height:740});
  const motion=await page.evaluate(()=>{
   Object.assign(S.settings,{still:false,speed:70,theme:"amoled"});
   navigate("home");
   const states=scenes.map(([scene])=>{
    S.settings.scene=scene;applyDesign();
    const style=getComputedStyle(document.body,"::before");
    return [scene,style.animationName,style.animationDuration];
   });
   S.settings.scene="aurora";applyDesign();
   const card=document.querySelector(".balanceCard");
   for(const [name,x] of [["touchstart",250],["touchend",80]]){
    const touch=new Touch({identifier:1,target:card,clientX:x,clientY:100});
    card.dispatchEvent(new TouchEvent(name,{bubbles:true,touches:x===250?[touch]:[],changedTouches:[touch]}));
   }
   return {states,account:heroAccount};
  });
  assert.ok(motion.account);
  for(const [scene,name,time] of motion.states){
   if(scene==="grain"||scene==="plain")continue;
   assert.equal(name,"auroraFlow");
   assert.equal(time,"70s");
  }
  await page.emulateMedia({reducedMotion:"reduce"});
  assert.equal(await page.evaluate(()=>{S.settings.still=false;navigate("home");return getComputedStyle(document.body,"::before").animationName}),"none");
  assert.deepEqual(errors,[]);
  console.log("PASS: themes, balance swipe controls, masks, appearance persistence, contrast, responsive layout and reduced motion.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
