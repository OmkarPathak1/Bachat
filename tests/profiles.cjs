const {chromium}=require("playwright");
const assert=require("node:assert/strict"),path=require("node:path");
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium",args:["--no-sandbox"]});
 try{
 const p=await b.newPage({viewport:{width:360,height:800}}),errors=[];
 p.on("pageerror",e=>errors.push(e.message));
 const file="file://"+path.resolve(__dirname,"../app/src/main/assets/index.html");
 await p.goto(file);
 // Simulate a v4 install with a real legacy storage key.
 await p.evaluate(()=>{const l=fresh();l.setup=true;l.accounts=[{id:"bank1",name:"HDFC",type:"bank",opening:150000,since:addDays(day(),-5),sinceMs:Date.now()-432000000,last4:"1234",sender:"HDFCBK"}];l.transactions=[{id:"t1",type:"expense",amount:5000,account:"bank1",to:null,date:day(),category:"Other",note:"Example",sms:"known-fingerprint"}];localStorage.removeItem(PROFILE_KEY);localStorage.setItem(KEY,JSON.stringify(l))});
 await p.reload();assert.equal(await p.evaluate(()=>total()),145000);assert.equal(await p.evaluate(()=>localStorage.getItem(KEY)),null);
 const click=a=>p.locator('[data-action="'+a+'"]').first().click();
 const submit=()=>p.locator("#modalForm button[type=submit]").click();
 await click("nav:profile");assert.equal(await p.locator("h1").innerText(),"Profile");await p.screenshot({path:"/tmp/bachat-profile.png",fullPage:true});
 const original=await p.evaluate(()=>P.active);
 await click("newProfile");await p.locator("[name=name]").fill("Business");await p.locator("[name=kind]").selectOption("business");await submit();
 assert.equal(await p.evaluate(()=>S.accounts.length),0);
 await p.locator("#customCount").fill("0");await p.locator("#setupForm button[type=submit]").click();await p.locator('[name=cash]').fill("250");await p.locator("#setupForm button[type=submit]").click();await p.locator("#setupForm button[type=submit]").click();
 assert.equal(await p.evaluate(()=>total()),25000);
 assert.equal(await p.evaluate(()=>acrossProfileSeen({fingerprint:"known-fingerprint"})),true);
 assert.equal(await p.evaluate(()=>otherProfileMatches({last4:"1234",sender:"HDFCBK"})),true);
 await click("nav:profile");await click("language");await p.locator("[name=lang]").selectOption("hi");await submit();assert.equal(await p.locator("h1").innerText(),"प्रोफ़ाइल");
 await click("switchProfile:"+original);assert.equal(await p.evaluate(()=>total()),145000);
 await click("nav:profile");await click("reset");assert.equal(await p.locator("#modalForm button[type=submit]").isDisabled(),true);await p.locator("#deleteName").fill("personal");assert.equal(await p.locator("#modalForm button[type=submit]").isDisabled(),true);await click("close");
 const business=await p.evaluate(()=>P.profiles.find(x=>x.name==="Business").id);
 await click("switchProfile:"+business);await click("nav:profile");await click("reset");await p.locator("#deleteName").fill("Business");assert.equal(await p.locator("#modalForm button[type=submit]").isDisabled(),false);await submit();
 assert.equal(await p.evaluate(()=>P.profiles.length),1);assert.equal(await p.evaluate(()=>total()),145000);
 await p.reload();assert.equal(await p.evaluate(()=>total()),145000);assert.equal(await p.evaluate(()=>P.language),"hi");assert.deepEqual(errors,[]);
 console.log("PASS: v4 storage migration, independent profile setup and balances, cross-profile SMS guards, Hindi rendering, exact-name deletion, retained records and settings after reload.");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
