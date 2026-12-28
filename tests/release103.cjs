const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const path=require("node:path");
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME||"/usr/bin/chromium"});
 try{
  const p=await b.newPage({viewport:{width:360,height:800}}),errors=[];
  p.on("pageerror",e=>errors.push(e.message));
  p.on("dialog",d=>d.accept());
  p.setDefaultTimeout(4000);
  await p.goto("file://"+path.resolve(__dirname,"../app/src/main/assets/index.html"));
  const click=a=>p.locator('[data-action="'+a+'"]').first().click();
  const input=k=>p.locator('#modalForm [name="'+k+'"]');
  const submit=()=>p.locator("#modalForm button[type=submit]").click();
  await p.evaluate(()=>{
   S=fresh();S.setup=true;S.accounts=[{id:"bank",name:"Bank",type:"bank",opening:2000000,since:addDays(day(),-2),sinceMs:Date.now()-172800000,last4:"1234",sender:"HDFCBK"}];
   P=packageProfiles(S);save();navigate("accounts")
  });
  await click("newAccount");await input("name").fill("Card");await input("type").selectOption("card");
  await input("opening").fill("-10000");await input("creditLimit").fill("50000");
  await input("statement").fill("9000");await input("minimum").fill("500");
  await input("statementDate").fill(await p.evaluate(()=>day()));
  await input("dueDate").fill(await p.evaluate(()=>addDays(day(),10)));
  await submit();
  assert.equal(await p.evaluate(()=>total()),1000000);
  assert.equal(await p.evaluate(()=>reminderJobs().length),3);
  await click("repayCard:"+await p.evaluate(()=>S.accounts[1].id));await input("amount").fill("2000");await submit();
  assert.deepEqual(await p.evaluate(()=>[total(),balance(S.accounts[1]),cardStatus(S.accounts[1]).due,sum(S.transactions,"expense")]),[1000000,-800000,700000,0]);
  await p.evaluate(()=>toolForm8("emi"));
  assert.equal(await p.locator(".sheetFooter").count(),0);
  assert.equal(await p.locator(".fab:visible").count(),0);await click("close");
  await p.evaluate(()=>formTx());assert.equal(await p.locator('[data-action="removeReceipt"]:visible').count(),0);
  await input("amount").pressSequentially("0174");assert.equal(await input("amount").inputValue(),"174");await click("close");
  await click("nav:profile");await click("editProfile");await input("avatar").fill("🐷");await p.locator(".profileExtras summary").click();await input("avatarColor").selectOption("jade");await submit();
  await click("nav:more");await click("nav:settings");await click("currencies");await input("currency").selectOption("USD");await input("rateUSD").fill("80");await submit();
  await p.evaluate(()=>navigate("accounts"));await click("newAccount");await input("name").fill("Dollar");await input("opening").fill("10");await submit();
  await p.evaluate(()=>formTx());await input("account").selectOption(await p.evaluate(()=>S.accounts[2].id));await input("amount").fill("2");await submit();
  await p.evaluate(()=>currencySettings());await input("rateUSD").fill("85");await submit();await p.reload();
  assert.deepEqual(await p.evaluate(()=>[initials(activeProfile()),total(),nativeBalance(S.accounts[2]),rateFor("USD"),currencies.length]),["🐷",1064000,800,85,20]);
  const cancelled=p.evaluate(()=>themedConfirm("Cancel test"));
  await p.locator(".confirmCard .outline").click();assert.equal(await cancelled,false);
  const accepted=p.evaluate(()=>themedConfirm("Confirm test"));
  await p.locator(".confirmCard .primary").click();assert.equal(await accepted,true);
  await p.evaluate(()=>{
   S.settings.autoApply=true;
   let msg={id:"1",body:"INR 100 debited from A/c XX1234",sender:"HDFCBK",date:Date.now()-5*86400000};
   importMessages([msg],true,true);navigate("sms")
  });
  const id=await p.evaluate(()=>candidates[0].fingerprint);
  await click("reviewSMS:"+id);await input("confirm").check();await submit();await p.locator(".confirmCard .primary").click();
  assert.deepEqual(await p.evaluate(()=>[total(),S.transactions.at(-1).openingOffset]),[1064000,10000]);
  await p.evaluate(()=>{deleteTransaction(S.transactions.at(-1));undoDelete()});await p.reload();
  assert.equal(await p.evaluate(()=>total()),1064000);
  assert.deepEqual(await p.evaluate(()=>{
   let msg={id:"2",body:"INR 101 debited from A/c XX1234",sender:"HDFCBK",date:Date.now()-1000};
   return [importMessages([msg],true).auto,importMessages([msg],true).duplicates,importMessages([{...msg,id:"3",date:msg.date+1}],true).newCount]
  }),[0,1,1]);
  assert.deepEqual(errors,[]);console.log("PASS: card partial payment, reminders, controls, avatar, frozen FX amounts, SMS reconciliation, rescan and distinct alerts.");
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
