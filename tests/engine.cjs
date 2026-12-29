const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/index.html"),"utf8"),source=html.split("<script>")[1].split("</script>")[0];
let store=new Map(),stub={innerHTML:"",classList:{add(){},remove(){}},textContent:"",focus(){},setSelectionRange(){},addEventListener(){},elements:{}};
const context=vm.createContext({console, TextEncoder, TextDecoder, Uint8Array, btoa, atob, Intl, Date, Math, JSON, Number, String, Array, Set, Map, Object, Error, RegExp, crypto:require("node:crypto").webcrypto, setTimeout:()=>0,clearTimeout:()=>{},alert:()=>{},confirm:()=>true,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},window:{scrollTo(){}},document:{getElementById:()=>stub,addEventListener(){}}});
vm.runInContext(source,context);
const run=code=>vm.runInContext(code,context),same=(x,y)=>assert.deepEqual(JSON.parse(JSON.stringify(x)),y);
run(`S=fresh();S.setup=true;S.accounts=[{id:"hdfc",name:"HDFC",type:"bank",opening:1000000,since:day(),sinceMs:Date.now()-60000,last4:"1234",sender:"HDFCBK"},{id:"sbi",name:"SBI",type:"bank",opening:500000,since:day(),sinceMs:Date.now()-60000,last4:"5678",sender:"SBIN"},{id:"cash",name:"Cash",type:"cash",opening:200000,since:day(),sinceMs:Date.now()-60000,last4:"",sender:""}];`);
assert.equal(run("total()"),1700000);
run(`S.transactions=[{id:"one",type:"expense",amount:35025,account:"hdfc",to:null,date:day(),category:"Groceries",note:"Groceries"},{id:"two",type:"income",amount:500000,account:"hdfc",to:null,date:day(),category:"Salary",note:"Salary"},{id:"three",type:"transfer",amount:100000,account:"hdfc",to:"sbi",date:day(),category:"Transfer",note:"Transfer"}]`);
assert.equal(run("total()"),2164975);assert.equal(run("balance(acct('sbi'))"),600000);
assert.equal(run("sum(inRange(...range('month',day())),'expense')"),35025);
assert.equal(run("sum(inRange(...range('month',day())),'income')"),500000);
assert.equal(run("paise('1,234.50')"),123450);assert.throws(()=>run("paise('10.001')"));assert.throws(()=>run("paise('Infinity')"));
same(run("range('week','2026-12-26')"),["2026-12-21","2026-12-27"]);
same(run("range('month','2027-02-05')"),["2027-02-01","2027-02-28"]);
same(run("occurrences({start:'2027-01-31',end:'2027-04-30',frequency:'monthly'},'2027-01-01','2027-04-30')"),["2027-01-31","2027-02-28","2027-03-31","2027-04-30"]);
same(run("occurrences({start:'2028-02-29',end:'2032-02-29',frequency:'yearly'},'2029-01-01','2032-12-31')"),["2029-02-28","2030-02-28","2031-02-28","2032-02-29"]);
same(run("occurrences({start:'2027-01-01',end:'2027-01-15',frequency:'weekly'},'2027-01-01','2027-02-01')"),["2027-01-01","2027-01-08","2027-01-15"]);
run(`S.autopays=[{id:"plan",name:"Internet",amount:59900,account:"hdfc",category:"Bills & utilities",start:addDays(day(),10),end:addDays(day(),100),frequency:"monthly",paid:[]}]`);
assert.ok(run("reminderJobs().length")>=4);
assert.equal(run("reminderJobs().filter(x=>x.id.endsWith('-7')).length"),run("reminderJobs().filter(x=>x.id.endsWith('-1')).length"));
run("S.autopays[0].paid.push(S.autopays[0].start)");
assert.ok(run("reminderJobs().every(x=>!x.id.includes(S.autopays[0].start))"));
let parsed=run(`parseSMS("Rs. 1,234.50 credited to A/c XX5678. Avl Bal Rs. 10,000","SBIN")`);
assert.equal(parsed.amount,123450);assert.equal(parsed.type,"income");assert.equal(parsed.safe,true);
assert.equal(run(`parseSMS("OTP for INR 300 debited from A/c XX1234","HDFCBK")`),null);
assert.equal(run(`parseSMS("INR 300 will be debited from A/c XX1234","HDFCBK")`),null);
assert.equal(run(`parseSMS("INR 300 debited from A/c XX1234","FAKEBANK").safe`),false);
const msg="INR 250.50 debited from A/c XX1234. Avl Bal INR 9999.50. UPI Ref 123456789012";
assert.equal(run(`importMessages([{body:${JSON.stringify(msg)},sender:"AD-HDFCBK-S",date:Date.now()}],false).newCount`),1);
assert.equal(run("candidates[0].amount"),25050);assert.equal(run("candidates[0].safe"),true);
run("recordSMS(candidates[0],'hdfc','Other','Bank SMS');candidates=[]");
assert.equal(run("total()"),2139925);
assert.equal(run(`importMessages([{body:${JSON.stringify(msg)},sender:"HDFCBK",date:Date.now()}],false).newCount`),0);
assert.equal(run(`importMessages([{body:"INR 70 debited from A/c XX1234",sender:"HDFCBK",date:Date.now()-86400000}],false).newCount`),0);
run("S.settings.autoApply=true");
assert.equal(run(`importMessages([{body:"INR 750 credited to A/c XX1234",sender:"HDFCBK",date:Date.now()}],true).auto`),0);
assert.equal(run(`importMessages([{body:"INR 750 credited to A/c XX1234. Thank you.",sender:"HDFCBK",date:Date.now()}],true).auto`),0);
assert.equal(run("total()"),2139925);
run("S.settings.autoApply=false;save()");assert.equal(run("JSON.stringify(load())"),run("JSON.stringify(S)"));
assert.throws(()=>run("validate({...S,accounts:[...S.accounts,{...S.accounts[0]}]})"));
assert.throws(()=>run("validate({...S,transactions:[...S.transactions,{...S.transactions[0],id:'bad',account:'missing'}]})"));
for(const p of ["home","ledger","accounts","reports","payments","settings","sms","budgets"]){run(`page="${p}";render()`);assert.ok(stub.innerHTML.includes("<main"),p);assert.ok(stub.innerHTML.length>500,p)}
assert.equal(run("csvCell('=HYPERLINK(1)')"),'"\'=HYPERLINK(1)"');
console.log("PASS: 31+ engine assertions (integer-paise balance and transfer; report periods; monthly, weekly, yearly recurrence; 7/1-day reminders and paid exclusion; SMS match and duplicate controls; backup validation and local storage round-trip; all screen render functions; CSV injection guard).");
run("S.transactions=Array.from({length:10000},(_,i)=>({...S.transactions[0],id:String(i)}));page='ledger';render()");
assert.equal((stub.innerHTML.match(/data-action="editTx:/g)||[]).length,40);
run("handle('more')");assert.equal((stub.innerHTML.match(/data-action="editTx:/g)||[]).length,80);
run("page='home';render()");assert.ok(stub.innerHTML.includes("Spent in 7 days"));assert.equal((stub.innerHTML.match(/class="daybar"/g)||[]).length,7);
run("step=0;renderSetup()");assert.ok(stub.innerHTML.includes('id="customCount"'));
console.log("PASS: 10,000-entry ledger pagination, dashboard chart, onboarding markup");
const savedBeforeDemo=run("load().transactions.length");
run("S=fresh();demo();save()");
assert.ok(stub.innerHTML.includes("Exit without saving"));
assert.equal(run("S.transactions.length"),8);
assert.equal(run("load().transactions.length"),savedBeforeDemo);
assert.equal(run("widgetData().amount"),"₹ •••••");
run("S.settings.shareWidget=true");assert.equal(run("widgetData().amount"),run("money(total())"));
run("S.settings.mask=true");assert.equal(run("widgetData().amount"),"₹ •••••");
run("S.settings.mask=false;S.settings.nick='A&B';S.settings.noChart=true;render()");
assert.ok(stub.innerHTML.includes("A&amp;B"));
assert.ok(!stub.innerHTML.includes('daybar'));
assert.equal(run("validate(JSON.parse(JSON.stringify(S))).settings.nick"),"A&B");
run("filters={star:true};ledger()");assert.equal(run("filtered.length"),1);
run("filters={order:'high',max:50000};ledger()");assert.equal(run("filtered[0].amount"),42000);
run("resetFilters();searchText='commute';ledger()");assert.equal(run("filtered.length"),1);
run("resetFilters();filters={cat:'Food & dining'};ledger()");assert.equal(run("filtered.length"),2);
assert.equal(run("pic({photo:'javascript:foo'})"),"");
assert.equal(run("tint({tint:'red;'})"),"#ffffff");
assert.ok(run("appearance(S.accounts[0],true)").includes("photoInput"));
assert.ok(run("insights(...range('month',day()),inRange(...range('month',day())))").includes('Daily average'));
console.log("PASS: sample isolation, widget masking, preferences, filters, appearance and report summaries");
// All values synthetic. Structural patterns based on user examples (redacted) and public test formats.
run(`S=fresh();S.setup=true;S.accounts=[
 {id:"idfc",name:"IDFC FIRST",type:"bank",opening:1000000,since:addDays(day(),-10),sinceMs:Date.now()-10*86400000,last4:"1111",sender:"IDFCFB"},
 {id:"hdfc",name:"HDFC",type:"bank",opening:2000000,since:addDays(day(),-10),sinceMs:Date.now()-10*86400000,last4:"2222",sender:"HDFCBK"},
 {id:"wallet",name:"Digital Rupee",type:"wallet",opening:50000,since:addDays(day(),-10),sinceMs:Date.now()-10*86400000,last4:"",sender:"HDFCBK"}
 ];candidates=[];S.settings.autoApply=true`);
const date=run("addDays(day(),-2)"),[y,m,d]=date.split("-"),numDate=d+"/"+m+"/"+y.slice(-2),dashDate=d+"-"+m+"-"+y.slice(-2);
const fixture=[
 ["Your A/c XX1111 debited by Rs. 1,250.00 on "+numDate+"; Example Merchant credited. RRN 900000000001. Available balance Rs. 8,750.00. Team IDFC FIRST Bank","JD-IDFCFB-S","expense",125000,875000,"idfc"],
 ["Credit Alert! Rs.1,250.00 credited to HDFC Bank A/c XX2222 on "+dashDate+" from VPA example@okhdfcbank (UPI 900000000001)","AD-HDFCBK-S","income",125000,null,"hdfc"],
 ["Your A/C XXXXX1111 is credited with INR 2,350.00 on "+numDate+" 14:10. Your new balance is INR 11,100.00. Team IDFC FIRST Bank","IDFCFB","income",235000,1110000,"idfc"],
 ["Rs. 45.25 withdrawn from your Digital Rupee wallet *****abcd@drhdfcbank on "+dashDate+", *****xyz@drhdfcbank credited. eINR Ref. no.:900000000003. HDFC Bank","AD-HDFCBK-S","expense",4525,null,"wallet"],
 ["ICICI Bank Acct XX3333 debited for Rs 240.00 on "+dashDate+"; ZOMATO credited. UPI:900000000004.","ICICIB","expense",24000,null,""],
 ["Your A/c X4444 debited by Rs.350.00 on "+d+"Dec"+y.slice(-2)+". Info: AMAZON. Avl Bal Rs.10000.00","SBIN","expense",35000,1000000,""],
 ["Rs. 500 credited to A/c XX5555. Available Balance: INR 12,000","AXISBK","income",50000,1200000,""],
 ["INR 100 debited from A/c XX6666. Avl Bal Rs 400","KOTAKB","expense",10000,40000,""],
 ["Rs.150 spent using your Credit Card ending 7777 for Flight Ticket at MakeMyTrip","ICICIB","expense",15000,null,""]
];
for(const [body,sender,type,amount,reported,account] of fixture){
 let c=run(`parseSMS(${JSON.stringify(body)},${JSON.stringify(sender)})`);
 assert.ok(c,"Should parse "+sender);
 assert.equal(c.type,type);assert.equal(c.amount,amount);assert.equal(c.reported,reported);assert.equal(c.account,account);
}
const x=fixture[0],q=fixture[1];
let p=run(`parseSMS(${JSON.stringify(x[0])},${JSON.stringify(x[1])})`);assert.equal(p.date,date);assert.equal(p.safe,true);assert.ok(p.refKey);
let inp=run(`parseSMS(${JSON.stringify(q[0])},${JSON.stringify(q[1])})`);assert.equal(inp.refKey,p.refKey);assert.equal(inp.safe,true);
assert.equal(run(`importMessages(${JSON.stringify([x,q].map(([body,sender])=>({body,sender,date:Date.now()})))},true).newCount`),2);
assert.ok(run("transferMatch(candidates[0])===candidates[1]"));
let starting=run("total()");run("recordTransfer(candidates[0],candidates[1])");
assert.equal(run("total()"),starting);
assert.equal(run("S.transactions[0].type"),"transfer");assert.equal(run("sum(S.transactions,'expense')"),0);
assert.equal(run(`importMessages(${JSON.stringify([x,q].map(([body,sender])=>({body,sender,date:Date.now()})))},true).duplicates`),2);
assert.equal(run("validate(JSON.parse(JSON.stringify(S))).transactions.length"),1);
for(const body of ["OTP 100 for Rs 200 debited","Payment request for INR 300","INR 250 will be debited","Rs. 100 failed to be credited","Available balance Rs 2500","Rs 500 debited and Rs 900 credited","Your mandate registered for INR 500"]){assert.equal(run(`parseSMS(${JSON.stringify(body)},"HDFCBK")`),null)}
assert.ok(run(`smsAnalysis("Autopay mandate registered for INR 500","HDFCBK").reason.includes("Mandate")`));
let old=run("addDays(day(),-12)").split("-").reverse().join("/");
let result=run(`importMessages([{body:"Your A/c XX1111 debited by Rs 123 on ${old}; Example credited. RRN 999999999991.",sender:"IDFCFB",date:Date.now()}],true,true)`);
assert.equal(result.old,1);assert.equal(result.auto,0);assert.throws(()=>run("recordSMS(candidates[0],'idfc','Other','old')"));
run("candidates=[]");
assert.equal(run(`importMessages([{body:"INR 765 credited to A/c XX2222",sender:"FAKEBANK",date:Date.now()}],true).auto`),0);
assert.equal(run("candidates[0].safe"),false);
assert.ok(run("smsPage()").includes("Scan details"));
assert.ok(run("smsPage()").includes("Smart SMS"));
console.log("PASS: 9 anonymised bank/wallet templates; exact IDFC/HDFC reference pairing, historical protection, rejected message reasons, spoofed sender review, migration-safe duplicate fingerprints");
// Profile registry regression: migrate legacy storage and keep separate ledgers.
run(`S=fresh();S.setup=true;S.accounts=[{id:"b1",name:"HDFC",type:"bank",opening:150000,since:addDays(day(),-5),sinceMs:Date.now()-432000000,last4:"1234",sender:"HDFCBK"}];S.transactions=[{id:"t1",type:"expense",amount:5000,account:"b1",to:null,date:day(),category:"Other",note:"Synthetic",sms:"known-fingerprint"}];S.autopays=[{id:"plan1",name:"Test",amount:2000,account:"b1",category:"Other",start:addDays(day(),10),end:addDays(day(),20),frequency:"monthly",paid:[]}];P=packageProfiles(S)`);
const legacy=run("JSON.stringify(S)");store.delete("bachat.profiles.v1");store.set("bachat.v1",legacy);
run("P=loadProfiles();S=activeProfile().ledger;save();page='profile';render()");
assert.equal(run("total()"),145000);assert.ok(stub.innerHTML.includes("Your profiles"));assert.ok(!stub.innerHTML.includes("Refresh &amp; scan"));
const initialId=run("P.active");
run(`let business=newProfile("Business","business");P.profiles.push(business);switchProfile(business.id)`);
assert.equal(run("S.accounts.length"),0);assert.equal(run("acrossProfileSeen({fingerprint:'known-fingerprint'})"),true);
assert.equal(run("otherProfileMatches({last4:'1234',sender:'HDFCBK'})"),true);
assert.ok(run("allReminderJobs().length")>=2);
run(`S.setup=true;S.accounts=[{id:"cash2",name:"Cash",type:"cash",opening:25000,since:day(),sinceMs:Date.now(),last4:"",sender:""}];save();page='profile';render()`);
assert.equal(run("total()"),25000);assert.ok(stub.innerHTML.includes("Business"));
assert.throws(()=>run("deleteSelectedProfile('business')"));assert.equal(run("P.profiles.length"),2);
run("P.language='hi';save()");assert.equal(run("tr('Profile')"),"प्रोफ़ाइल");
assert.equal(run("localeName()"),"hi-IN");assert.equal(run("tr('Food & dining')"),"खाना-पीना");
run("deleteSelectedProfile('Business')");assert.equal(run("P.profiles.length"),1);assert.equal(run("P.active"),initialId);assert.equal(run("total()"),145000);
assert.equal(run("validateProfiles(JSON.parse(JSON.stringify(P))).language"),"hi");
assert.throws(()=>run("validateProfiles({...P,profiles:[...P.profiles,{...P.profiles[0]}]})"));
assert.equal(run("load().transactions.length"),1);
console.log("PASS: legacy data migration, profile isolation and render, cross-profile SMS duplicate and account checks, all-profile reminders, case-sensitive deletion, retained ledger and Hindi preferences.");
// Financial intelligence / additive schema / exports / planner.
run(`S=fresh();S.setup=true;S.accounts=[
{id:"b",name:"Bank",type:"bank",opening:1000000,since:"2026-01-01",sinceMs:0,last4:"1234",sender:"HDFCBK"},
{id:"cc",name:"Card",type:"card",opening:-200000,since:"2026-01-01",sinceMs:0,last4:"4321",sender:"HDFCBK"}];
P=packageProfiles(S);planning().payday=0;planning().reserve=100000;
S.autopays=[{id:"a",name:"Bill",amount:50000,account:"b",category:"Bills & utilities",frequency:"once",start:addDays(day(),3),end:"",paid:[]}];
planning().items=[{id:"p",kind:"card",name:"Statement",amount:200000,dueAmount:200000,date:addDays(day(),10),paid:false,include:true,note:""},
{id:"l",kind:"loan",name:"Loan",amount:300000,dueAmount:25000,date:addDays(day(),10),paid:false,include:true,note:""},
{id:"i",kind:"asset",name:"Asset",amount:700000,dueAmount:0,date:"",paid:false,include:true,note:""}];save()`);
assert.equal(run("financePosition().liquid"),1000000);
assert.equal(run("financePosition().due"),275000);
assert.equal(run("financePosition().safe"),625000);
assert.equal(run("financePosition().net"),1200000);
assert.equal(run("total()"),800000);
assert.equal(run("plannerReminderJobs(new Date()).length"),4);
run("planning().items[0].paid=true");
assert.equal(run("financePosition().due"),75000);assert.equal(run("total()"),800000);
run("planning().payday=31");
assert.equal(run("salaryDate('2027-02-01')"),"2027-02-28");
same(run("range('fy','2027-02-01')"),["2026-04-01","2027-03-31"]);
same(run("range('fy','2027-05-01')"),["2027-04-01","2028-03-31"]);
assert.equal(run("calcExpression('(120+80)/2')"),"100.00");
assert.throws(()=>run("calcExpression('1/0')"));assert.throws(()=>run("calcExpression('alert(1)')"));
run(`planning().categories.expense.push("Pet care");planning().rules.push({id:"rule",type:"expense",match:"Example",category:"Pet care"})`);
assert.equal(run("applyMerchantRule('Example store','expense','Other')"),"Pet care");
assert.ok(run("cats('expense').includes('Pet care')"));
run(`S.transactions=[0,1,2].map((n)=>({id:"r"+n,account:"b",type:"expense",amount:49900,date:monthDate(monthOf(day()),-n)+"-01",category:"Subscriptions",note:"Example stream"}))`);
assert.equal(run("recurringSuggestions().length"),1);
run("deleteTransaction(S.transactions[0])");assert.equal(run("S.transactions.length"),2);run("undoDelete()");assert.equal(run("S.transactions.length"),3);
for(const p of ["home","ledger","reports","planner","subscriptions","more","intelligence","rules","search","backup","profile"]){run(`page="${p}";render()`);assert.ok(stub.innerHTML.includes("<main"),p);assert.ok(stub.innerHTML.length>500,p)}
run("period='fy';page='reports';render()");assert.ok(stub.innerHTML.includes("Spending calendar"));
run("period='custom';customRange=[day(),day()];render()");assert.ok(stub.innerHTML.includes("Export PDF"));
assert.equal(run("validate(JSON.parse(JSON.stringify(S))).finance.items.length"),3);
assert.throws(()=>run("validate({...S,finance:{...S.finance,reserve:-1}})"));
let pdf=run("makePDF(['Bachat','Synthetic report','INR 12.50'])");assert.ok(pdf.startsWith("%PDF-1.4"));assert.ok(pdf.endsWith("%%EOF\n"));fs.writeFileSync("/tmp/bachat6-test-report.pdf",pdf);
console.log("PASS: cash reserve and due calculation; no double posting; net worth; calendar clamping; financial year; calculator; custom rules; recurring detection; undo; all new screens; PDF structure; validation.");
// v7: unified calendar, configurable lending reminders, share preview, calculator, five palettes.
run(`S=fresh();S.setup=true;S.accounts=[{id:"b",name:"Bank",type:"bank",opening:1000000,since:"2026-01-01",sinceMs:0,last4:"1234",sender:"HDFCBK"}];P=packageProfiles(S);
S.autopays=[{id:"payment-plan",name:"Internet",amount:50000,account:"b",category:"Bills & utilities",start:"2027-01-08",end:"2027-01-08",frequency:"once",paid:[]}];
planning().items=[{id:"lent-1",kind:"lent",name:"Example person",amount:500000,dueAmount:0,date:"2027-01-08",paid:false,include:true,note:"",reminderOffsets:[7,1,0],reminderTime:"10:30"},{id:"loan-1",kind:"loan",name:"Loan",amount:300000,dueAmount:25000,date:"2027-01-09",paid:false,include:false,note:"",reminderOffsets:[],reminderTime:"09:00"}];save()`);
const ev=run("calendarEvents('2027-01-01','2027-01-31')");assert.equal(ev.length,4);assert.equal(ev.find(x=>x.item?.id==="lent-1").direction,"in");assert.equal(ev.find(x=>x.item?.id==="lent-1").amount,500000);assert.equal(ev.find(x=>x.type==="autopay").amount,50000);assert.equal(ev.find(x=>x.type==="end").direction,"other");
assert.equal(run("calendarEvents('2027-01-08','2027-01-08').length"),3);
let jobs7=run("plannerReminderJobs(new Date(2027,0,1,8))");assert.equal(jobs7.length,3);assert.ok(jobs7.every(x=>new Date(x.at).getHours()===10&&new Date(x.at).getMinutes()===30));assert.ok(jobs7.some(x=>x.id.endsWith("-0")));assert.ok(jobs7.some(x=>x.id.endsWith("-7")));
assert.equal(run("plannerReminderJobs(new Date(2027,0,8,11)).length"),0);
assert.equal(run("plannerEventAmount(planning().items[0])"),500000);
let msg7=run("buildReminderMessage(planning().items[0])");(async()=>{
context.themedConfirm=async()=>true;
await run("settlePlanner('lent-1')");assert.equal(run("planning().items[0].paid"),true);assert.equal(run("plannerReminderJobs(new Date(2027,0,1,8)).length"),0);assert.equal(run("total()"),1000000);assert.equal(run("S.transactions.length"),0);await run("settlePlanner('lent-1',true)");assert.equal(run("plannerReminderJobs(new Date(2027,0,1,8)).length"),3);
assert.ok(msg7.includes("Example person")&&msg7.includes("5,000")&&msg7.includes("2027"));assert.ok(!msg7.includes("1234")&&!msg7.includes("10000"));

assert.throws(()=>run("validate({...S,finance:{...S.finance,items:[{...planning().items[0],reminderOffsets:[99]}]}})"));
assert.throws(()=>run("validate({...S,finance:{...S.finance,items:[{...planning().items[0],reminderTime:'29:70'}]}})"));
same(run("reminderOffsets({kind:'lent'})"),[7,1,0]);same(run("reminderOffsets({kind:'loan'})"),[7,1]);
assert.equal(run("evaluateCalc('2+3*4')"),14);assert.equal(run("evaluateCalc('(2+3)*4')"),20);assert.equal(run("evaluateCalc('2.5%')"),.025);assert.equal(run("evaluateCalc('2-5')"),-3);assert.equal(run("calcExpression('10/3')"),"3.33");assert.throws(()=>run("calcExpression('2-5')"));assert.throws(()=>run("evaluateCalc('5/0')"));assert.throws(()=>run("evaluateCalc('globalThis')"));
run(`let originalInput={value:"3"},originalForm={isConnected:true,elements:{namedItem:()=>originalInput}};calcState.target={form:originalForm,field:"amount",profile:P.active};calcState.expression="(120+80)/2";calcApply()`);assert.equal(run("originalInput.value"),"100.00");assert.equal(run("calcState.target"),null);
assert.equal(run("accentOptions().length"),10);run("S.settings.accent='ocean';S.settings.theme='dark';save()");assert.equal(run("widgetData().accent"),"ocean");assert.equal(run("load().settings.accent"),"ocean");assert.equal(run("load().settings.theme"),"dark");
for(const p of ["payments","planner","receivables","tools","calculator","guide","theme","more","profile","home"]){run(`page="${p}";calMonth="2027-01";calDay="2027-01-08";render()`);assert.ok(stub.innerHTML.includes("<main"),p);assert.ok(stub.innerHTML.length>500,p)}
run("page='payments';render()");assert.ok(stub.innerHTML.includes("Example person"));assert.ok(stub.innerHTML.includes("Internet"));assert.ok(stub.innerHTML.includes("sharePlan:lent-1"));assert.ok(stub.innerHTML.includes("Mark received"));assert.ok(stub.innerHTML.includes("calDots"));
run("page='tools';render()");assert.ok(stub.innerHTML.includes("Calculator"));assert.ok(stub.innerHTML.includes("EMI estimate"));
run("page='guide';guideIndex=9;render()");assert.ok(stub.innerHTML.includes("Step 10 of 10"));assert.ok(stub.innerHTML.includes("Finish"));assert.equal(run("guideSteps().length"),10);
run("page='theme';render()");assert.ok(stub.innerHTML.includes("Arctic Blue"));assert.ok(stub.innerHTML.includes("Rose Quartz"));
console.log("PASS: combined calendar dates and direction, lending due-day/time alerts, settlement without ledger posting, sharing message, legacy reminder defaults, invalid backup validation, calculator input return, ten persisted palettes and walkthrough screen rendering.");
// v8 refinement: isolated personal profile, linked repayments and balance corrections.
run(`S=fresh();S.setup=true;S.accounts=[{id:"bank8",name:"Bank",type:"bank",opening:1000000,since:"2020-01-01",sinceMs:0,last4:"1234",sender:"HDFCBK"}];P=packageProfiles(S);
planning().items=[{id:"l8",kind:"lent",name:"Example person",amount:200000,dueAmount:0,date:addDays(day(),7),paid:false,include:false,note:""}];save()`);
run("loanEvent8('l8','principal','record',200000,day(),'bank8','')");
assert.equal(run("total()"),800000);assert.equal(run("sum(S.transactions,'expense')"),0);assert.equal(run("financePosition().net"),1000000);
run("loanEvent8('l8','repayment','record',50000,day(),'bank8','')");
assert.equal(run("total()"),850000);assert.equal(run("planning().items[0].amount"),150000);assert.equal(run("sum(S.transactions,'income')"),0);assert.equal(run("financePosition().net"),1000000);
assert.throws(()=>run("loanEvent8('l8','repayment','record',200000,day(),'bank8','')"));
run("validate(JSON.parse(JSON.stringify(S)))");
run("undoLoan8('l8')");assert.equal(run("total()"),800000);assert.equal(run("planning().items[0].amount"),200000);
run(`S.transactions.push({id:"existing8",account:"bank8",date:day(),type:"income",amount:75000,category:"Other",note:"Repayment",sms:"fixture8"});save()`);
assert.throws(()=>run("loanEvent8('l8','repayment','record',75000,day(),'bank8','')"));
run("loanEvent8('l8','repayment','link',75000,day(),'bank8','existing8')");
assert.equal(run("S.transactions.length"),2);assert.equal(run("total()"),875000);assert.equal(run("sum(S.transactions,'income')"),0);
run("undoLoan8('l8')");assert.equal(run("S.transactions.length"),2);assert.equal(run("sum(S.transactions,'income')"),75000);
run("recordCheck8('bank8',900000,false)");assert.equal(run("total()"),875000);assert.equal(run("data8().checks[0].resolved"),false);
run("recordCheck8('bank8',900000,true)");assert.equal(run("total()"),900000);assert.equal(run("sum(S.transactions,'income')"),75000);
assert.equal(run("inboxItems8().some(x=>x[0]==='Balance differences')"),true);assert.equal(run("compute8('emi',12000,0,12)"),1000);assert.equal(run("compute8('discount',1000,20,0)"),800);assert.equal(run("compute8('unit',120,3,0)"),40);assert.equal(run("compute8('currency',10,83,0)"),830);
run("S.settings.dashboardOrder=['recent'];save()");assert.equal(run("dashOrder()[0]"),"recent");assert.equal(run("dashOrder().length"),7);
run("deleteTransaction(S.transactions.find(t=>t.id==='existing8'))");assert.equal(run("data8().trash.length"),1);run("undoTx=null;handle('restore8:existing8')");assert.equal(run("data8().trash.length"),0);assert.equal(run("total()"),900000);
run("validate(JSON.parse(JSON.stringify(S)))");assert.throws(()=>run("validate({...S,refinement:{...data8(),loans:[]}})"));
for(const p of ["appearance","dashboard","inbox","health","reconcile","loans","recycle","widgets","quality","home","tools"]){run(`page="${p}";render()`);assert.ok(stub.innerHTML.includes("<main"),p);assert.ok(stub.innerHTML.length>500,p)}
console.log("PASS: principal/repayment accounting, duplicate prevention, linked SMS preservation, undo, reconciliation, structural validation, personal tools, widget and dashboard settings, recovery and screen rendering.");
run(`S=fresh();S.setup=true;S.accounts=[{id:"a",name:"Bank",type:"bank",opening:100000,since:addDays(day(),-30),last4:"1234",sender:"HDFCBK"}];
S.transactions=[{id:"e",type:"expense",amount:10000,account:"a",date:day(),category:"Food & dining",note:"Lunch",splits:[{category:"Groceries",amount:6000},{category:"Other",amount:4000}]}];`);
assert.equal(run("categorySpend(S.transactions,'Groceries')"),6000);
assert.equal(run("sum(S.transactions,'expense')"),10000);
run(`S.transactions.push({id:"r",type:"income",amount:2000,account:"a",date:day(),category:"Other",note:"Refund",refundOf:"e"})`);
assert.equal(run("sum(S.transactions,'expense')"),8000);assert.equal(run("sum(S.transactions,'income')"),0);
assert.equal(run("balance(acct('a'))"),92000);
context.csv="date,type,amount,category,description\n"+run("day()")+',expense,12.50,Other,"Shop, local"';
assert.equal(run("parseStatementCSV(csv)[0].amount"),1250);
context.badCSV="date,type,amount,category,description\n"+run("day()")+",expense,-1,Other,Shop";
assert.throws(()=>run("parseStatementCSV(badCSV)"));
assert.equal(run("cashForecast().liquid"),92000);
console.log("PASS: split allocation, refund totals, CSV validation and forecast.");
let encrypted=await run("encryptBackup(JSON.stringify(P),'test-passphrase-only')");assert.equal(JSON.parse(encrypted).format,"bachat-encrypted-1");assert.ok(!encrypted.includes("Example stream"));context.enc=encrypted;assert.equal(await run("decryptBackup(enc,'test-passphrase-only')"),run("JSON.stringify(P)"));await assert.rejects(run("decryptBackup(enc,'wrong-passphrase')"));console.log("PASS: encrypted backup round-trip, wrong-passphrase rejection, ciphertext does not expose test merchant.")
// Recovery must validate the complete prospective ledger before changing balances or history.
run(`S=fresh();S.setup=true;S.accounts=[{id:"a",name:"Bank",type:"bank",opening:100000,since:day()}];
 data8().trash=[{profile:P.active,tx:{id:"bad",type:"income",amount:500,account:"a",date:day(),category:"Other",note:"Bad refund",refundOf:"missing"},keys:[],at:Date.now()}];`);
const beforeRestore=run("JSON.stringify(S)");
assert.throws(()=>run("undoDelete({...data8().trash[0],profile:P.active})"));
assert.equal(run("JSON.stringify(S)"),beforeRestore);
run('delete data8().trash[0].tx.refundOf;undoDelete({...data8().trash[0],profile:P.active})');
assert.equal(run("S.transactions.length"),1);assert.equal(run("data8().trash.length"),0);
run('S.settings.autoApply=true;candidates=[]');
assert.equal(run('importMessages([{body:"INR 20 credited to A/c XX1234",sender:"HDFCBK",date:Date.now()}],true).auto'),0);
console.log("PASS: invalid recovery is atomic and legacy SMS auto-add cannot post.");
same(run("monthlyDays(31,'2028-01-01','2028-03-31')"),["2028-01-31","2028-02-29","2028-03-31"]);
same(run("monthlyDays(0,'2028-01-01','2028-03-31')"),[]);
assert.equal(run("currencyText(123450,'USD')"),"$1,234.50");
run("S.settings.currency='USD';S.settings.rates={USD:80}");
assert.equal(run("money(800000)"),"$100");
assert.throws(()=>run("validateCard({statementDay:32})"));
assert.equal(run("calendarEvents('2028-02-01','2028-02-29',{...S,accounts:[{id:'card',name:'Card',type:'card',statementDay:31,dueDay:15}],transactions:[]}).filter(e=>e.type==='cardCycle').length"),2);
console.log("PASS: monthly card cycles, short months and currency display.");
run(`S=fresh();S.setup=true;S.settings.baseCurrency="USD";S.settings.currency="USD";S.settings.rates={EUR:1.1};
 S.accounts=[{id:"usd",name:"US",type:"bank",opening:10000,since:day()},{id:"eur",name:"Europe",type:"bank",currency:"EUR",opening:11000,openingUnits:10000,openingRate:1.1,since:day()}];`);
assert.equal(run("rateFor('USD')"),1);assert.equal(run("foreign(S.accounts[0])"),false);
assert.equal(run("foreign(S.accounts[1])"),true);assert.equal(run("money(total())"),"$210");
assert.equal(run("validate(JSON.parse(JSON.stringify(S))).settings.baseCurrency"),"USD");
assert.equal(run("rateFor('EUR')"),1.1);
assert.equal(run("baseCurrency({settings:{currency:'USD'}})"),"INR");
console.log("PASS: independent USD base, foreign rates and legacy INR compatibility.");




run('S=fresh();S.setup=true;S.accounts=[{id:"bank",name:"Bank",type:"bank",opening:100000,since:addDays(day(),-2),last4:"1111",sender:"IDFCFB"}];candidates=[]');
const balanceFirst = "Available balance Rs. 1250.00. Your A/c XX1111 credited by Rs. 200.00.";
assert.equal(run('parseSMS('+JSON.stringify(balanceFirst)+',"IDFCFB").amount'),20000);
assert.equal(run('parseSMS('+JSON.stringify(balanceFirst)+',"IDFCFB").reported'),125000);
assert.equal(run('parseSMS("Available balance Rs. 1250.00. A/c XX1111 credited.","IDFCFB")'),null);
run('var balanceAlert=parseSMS('+JSON.stringify(balanceFirst)+',"IDFCFB");candidates=[balanceAlert]');
assert.equal(run('canApplySmsBalance(balanceAlert,S.accounts[0])'),true);
assert.equal(run('canApplySmsBalance({...balanceAlert,reported:null},S.accounts[0])'),false);
assert.equal(run('canApplySmsBalance({...balanceAlert,date:addDays(day(),-1)},S.accounts[0])'),false);
run('candidates.push({...balanceAlert,when:balanceAlert.when+1})');
assert.equal(run('canApplySmsBalance(balanceAlert,S.accounts[0])'),false);
run('candidates.pop();recordReviewedSMS(balanceAlert,S.accounts[0],"Other","SMS credit",true)');
assert.equal(run('balance(S.accounts[0])'),125000);
assert.equal(run('sum(S.transactions,"income")'),20000);
assert.equal(run('S.accounts[0].opening'),100000);
assert.equal(run('data8().checks[0].observed'),125000);
assert.doesNotThrow(()=>run('validate(JSON.parse(JSON.stringify(S)))'));
assert.throws(()=>run('recordReviewedSMS(balanceAlert,S.accounts[0],"Other","SMS credit",true)'));
run('var txnOnly=parseSMS("Your A/c XX1111 debited by Rs. 10.00.","IDFCFB");recordReviewedSMS(txnOnly,S.accounts[0],"Other","SMS debit")');
assert.equal(run('balance(S.accounts[0])'),124000);
assert.equal(run('data8().checks.length'),1);
console.log("PASS: SMS amount and balance separation, transaction-only posting and explicit balance adjustment.");

// Synthetic fixtures model the supplied templates without identifiable SMS content.
const parseSample=(body,sender)=>run('smsAnalysis('+JSON.stringify(body)+','+JSON.stringify(sender)+',new Date(2026,11,30).getTime())');
const twin='A/c XX4242 debited by Rs. 15.25 via UPI with Ref No. 900000000019 Total Bal Rs. 101.75 Clr Bal Rs. 101.75. -CBoI';
let sample=parseSample(twin,'VM-CENTBK-T').c;
assert.equal(sample.amount,1525);
assert.equal(sample.reported,10175);
assert.equal(sample.balances.length,2);
sample=parseSample(twin.replace('Clr Bal Rs. 101.75','Clr Bal Rs. 91.75'),'CENTBK').c;
assert.equal(sample.amount,1525);
assert.equal(sample.reported,null);
same(sample.balances.map(x=>x.amount),[10175,9175]);
const compact='A/c XX4242 credited by Rs. 45.00 on 06112026 via UPI from EXAMPLE PAYER. 900000000021. -CBoI';
sample=parseSample(compact,'CENTBK').c;
assert.equal(sample.date,'2026-11-06');
assert.equal(sample.ref,'900000000021');
assert.equal(sample.priorKeys.length,3);
assert.equal(parseSample(compact.replace('06112026','31112026'),'CENTBK').c.invalidDate,true);
const txnDate=Date.parse('2026-11-06T10:00:00Z');
run('S=fresh();S.setup=true;candidates=[]');
run('S.ignored=[parseSMS('+JSON.stringify(compact)+',"CENTBK",'+txnDate+').priorKeys[1]]');
assert.equal(run('importMessages([{id:"42",body:'+JSON.stringify(compact)+',sender:"CENTBK",date:'+txnDate+'}]).duplicates'),1);
sample=parseSample('Your A/c XX3333 debited by Rs. 35.00 on 03/09/26; Example Pay Balance credited. RRN 900000000022. Available balance Rs. 199.75. Team IDFC FIRST Bank','IDFCFB').c;
assert.equal(sample.amount,3500);
assert.equal(sample.reported,19975);
sample=parseSample('Rs.12.50 deposited in your Digital Rupee wallet *****example@drhdfcbank on 15-12-26 from *****test@drhdfcbank eINR:900000000023. HDFC Bank','HDFCBK').c;
assert.equal(sample.amount,1250);
assert.equal(sample.ref,'900000000023');
assert.equal(sample.wallet,true);
assert.equal(parseSample('Mandate Set Rs.37.44 For Example Store From HDFC Bank A/c x4242 UMN: example@bank','HDFCBK').c,null);
assert.equal(parseSample('Rs. 20 Digital Money is credited to your HDFC Bank Digital Rupee Wallet! Use by 28/12/2026 before it expires.','HDFCBK').c,null);
assert.equal(parseSample('Alert! HDFC Bank A/c XXXX4242 Avg. bal. maintained as on 10-NOV-26: Rs 1234.50','HDFCBK').balanceOnly,undefined);
assert.equal(parseSample('Sent Rs.30.00 From HDFC Bank A/C *4242 To EXAMPLE STORE On 22/12/26 Ref 900000000024','HDFCBK').c.amount,3000);
run('S.accounts=[{id:"wrong",name:"Wrong bank",type:"bank",opening:0,since:"2020-01-01",last4:"4242",sender:"HDFCBK"}]');
assert.equal(parseSample(twin,'CENTBK').c.account,'');
console.log("PASS: bank sample formats, balance conflicts, old SMS deduplication, account collisions and wallet notices.");

run(`S=fresh();S.setup=true;S.accounts=[{id:"one",name:"One",type:"bank",opening:10000,since:"2024-01-01",last4:"1111",sender:"HDFCBK"},
 {id:"two",name:"Two",type:"bank",opening:10000,since:"2024-01-01",last4:"2222",sender:"HDFCBK"}]; candidates=[];`);
const example=body=>parseSample(body,"HDFCBK").c;
const card=example("Rs. 120 spent using credit card ending 4242. Outstanding balance INR 750. Credit limit Rs 3000. Available credit Rs 2250.");
assert.equal(card.amount,12000);
assert.equal(card.figures.length,3);
assert.equal(card.reported,null);
assert.match(run('smsProof('+JSON.stringify(card)+')'),/<mark>Credit limit Rs 3000<\/mark>/);
assert.equal(example("A/c XX1111 ATM fee debited Rs 20. Avl bal INR 400").category,"Bills & utilities");
assert.equal(example("Transaction reversed Rs 89 for A/c XX1111").category,"Refund");
assert.equal(example("A/c XX1111 debited Rs 25 for card repayment").cardPayment,true);
assert.equal(parseSample("Available balance INR 300 in account XX1111","HDFCBK").balanceOnly.reported,30000);
const multi=example("A/c XX1111 debited Rs 15. Fee INR 4. Available balance INR 100.");
same(multi.amounts,[1500,400]);
assert.equal(multi.amount,null);
const delayed=example("A/c XX1111 credited INR 25 on 02/03/2025 10:45 AM. New balance Rs 105.");
assert.equal(new Date(delayed.eventAt).getHours(),10);
run('var delayedExample='+JSON.stringify(delayed));
run(`S.transactions=[{account:"one",date:"2025-03-02",type:"expense",amount:1000,smsTime:delayedExample.eventAt+60000},
 {account:"two",to:"one",date:"2025-03-03",type:"transfer",amount:5000}]`);
same(run('smsSnapshot(delayedExample,acct("one"))'),{before:10000,after:12500,difference:-2000,later:2,uncertain:false});
run('candidates=[{...delayedExample,type:"expense",fingerprint:"missing",amount:2000,eventAt:delayedExample.eventAt-60000}]');
assert.match(run('balanceComparison(delayedExample,acct("one"))'),/reviewSMS:missing/);
run("delete S.transactions[0].smsTime");
assert.equal(run('smsSnapshot(delayedExample,acct("one")).uncertain'),true);
run('S.transactions=[];candidates=[]');
const refMessages=["A/c XX1111 debited Rs 100 RRN 900000009991","Sent INR 100 from A/c XX1111 UPI Ref No. 900000009991","A/c XX2222 debited Rs 100 RRN 900000009991","A/c XX1111 debited Rs 100 RRN 900000009992"].map(body=>({body,sender:"HDFCBK",date:Date.now()}));
assert.equal(run('importMessages('+JSON.stringify(refMessages)+').newCount'),3);
assert.equal(run('candidates[0].pairedAlert'),true);
run('rememberSender(acct("one"),"MYBANK","1111")');
assert.equal(run('parseSMS("A/c XX1111 debited Rs 10","MYBANK").safe'),true);
run('S.accounts.push({...acct("one"),id:"three"})');
assert.equal(example("A/c XX1111 debited Rs 10").account,"");
assert.equal(example("A/c XX1111 debited Rs 10").ambiguous,true);
console.log("PASS: SMS evidence, historical ordering, missing payments, account-scoped references and ambiguous mappings.");
})().catch(e=>{console.error(e);process.exitCode=1});
// Imported diagnostic values must never become executable markup.
run(`{
 const prior=S.settings.smsLast,priorDiagnostics=diagnostics;
 diagnostics={};
 S.settings.smsLast={time:123,read:"<b>untrusted</b>",review:3,
  reasons:{"<i>reason</i>":"<b>untrusted</b>","Skipped":2},error:"<img>"};
 const normalized=normalizeSmsStats(S.settings.smsLast),markup=smsStats();
 if(normalized.read!==0||normalized.reasons.Skipped!==2||markup.includes("<b>untrusted</b>")||
    markup.includes("<img>")||!markup.includes("&lt;img&gt;"))throw Error("Unsafe SMS diagnostics");
 const copy=fresh();copy.settings.smsLast=S.settings.smsLast;validate(copy);
 if(copy.settings.smsLast.read!==0||Object.hasOwn(copy.settings.smsLast.reasons,"<i>reason</i>"))
   throw Error("Unsafe imported diagnostics");
 S.settings.smsLast=prior;diagnostics=priorDiagnostics;
}`);
assert.throws(()=>run(`validateRefundTotals([
 {id:"e",type:"expense",amount:100},
 {id:"r1",type:"income",amount:60,refundOf:"e"},
 {id:"r2",type:"income",amount:41,refundOf:"e"}])`));
assert.throws(()=>run(`validateRefundTotals([{id:"r",type:"income",amount:1,refundOf:"missing"}])`));
run(`validateRefundTotals([{id:"r",type:"income",amount:100,refundOf:"e"},{id:"e",type:"expense",amount:100}])`);
run(`{
 const entries=[];
 for(let i=0;i<20000;i++){
  entries.push({id:"e"+i,type:"expense",amount:100});
  entries.push({id:"r"+i,type:"income",amount:100,refundOf:"e"+i});
 }
 validateRefundTotals(entries);
}`);
console.log("PASS: untrusted SMS diagnostics, refund link validation and 40,000-entry refund indexing.");
