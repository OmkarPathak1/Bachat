// Simulate Android callbacks and delayed provider delivery without a real inbox.
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const html=fs.readFileSync(__dirname+"/../app/src/main/assets/index.html","utf8");
const timers=new Map(),events=[],store=new Map();
let saved="",fail=false,seq=0;
const el={innerHTML:"",classList:{add(){},remove(){}},addEventListener(){}};
const Android={
 ledgerRead:()=>saved,ledgerWrite:s=>{if(fail)return false;saved=s;events.push("save");return true},
 smsGranted:()=>true,receiveGranted:()=>true,appLockEnabled:()=>false,lockLanguage(){},setLive(){},
 widget(){},scheduleReminders(){},startRoute:()=>"",notificationsGranted:()=>false,
 scanAsync:()=>events.push("scan"),acknowledgeInbox:()=>events.push("ack")
};
const context=vm.createContext({Android,window:{scrollTo(){}},document:{getElementById:()=>el,addEventListener(){}},
 localStorage:{getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k),setItem:(k,v)=>store.set(k,v)},
 setTimeout:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq},clearTimeout:id=>timers.delete(id),
 crypto:require("node:crypto").webcrypto,TextEncoder,TextDecoder,console,alert:()=>{},confirm:()=>true});
const run=s=>vm.runInContext(s,context);
run(html.split("<script>")[1].split("</script>")[0]);
// One explicit permission request. Discovery must never import payments.
let requests=0;
Android.requestSms=()=>requests++;
Android.smsGranted=()=>false;
run('setupCurrency="USD";findAccounts();setupCurrency="INR";renderSetup()');
assert.equal(requests,0);
run('findAccounts();findAccounts();window.nativeSmsPermission(false)');
assert.equal(requests,1);
assert.equal(run("scanning"),false);
assert.equal(events.includes("scan"),false);
const snapshot=saved;
Android.smsGranted=()=>true;
run('findAccounts();window.smsProgress(100);window.smsDone(0)');
assert.match(run("setupNotice"),/No matching/);
run('findAccounts();window.smsFailed("reader unavailable")');
assert.equal(run("scanning"),false);
run('findAccounts();window.smsBatch([["A/c XX1234","VM-HDFCBK-S"],["A/c XX1234","AD-HDFCBK"],["Card XX5678","HDFCBK"],["A/c XX9999","UNKNOWN"],["A/c XX1111","HDFCBK",91],["OTP A/c XX2222","HDFCBK"]].map(([prefix,sender,days=0])=>({sender,body:prefix+" debited by INR 50",date:Date.now()-days*86400000})))');
assert.equal(run("discovery.found.size"),1);
assert.deepEqual(JSON.parse(run("JSON.stringify([...discovery.found.values()][0],['name','last4','sender','balance'])")),{name:"HDFC ••1234",last4:"1234",sender:"HDFCBK",balance:""});
const now=Date.now();
function batch(...rows){
 const messages=rows.map(([sender,body,age=0])=>({sender,body,date:now-age}));
 run("window.smsBatch("+JSON.stringify(messages)+")")
}
const hints=()=>JSON.parse(run("JSON.stringify(Object.fromEntries([...discovery.found.values()].map(a=>[a.name,a.balance])))"));
batch(["VM-CENTBK-T","A/c XX4958 credited by Rs. 100.00 via UPI. Avl. Bal: Rs. 1,23,456.78 Cr",100],
 ["VM-WEALTH-S","Your AC No. **5499 debited by INR120 via debit card XX6777. Avbl Bal: INR0.00",100],
 ["AD-SBITXN","Available balance in your A/c XX1234 is Rs. 700.50",100],
 ["AD-SBITXN","A/c XX1234 debited Rs.150. Balance: Rs.850.50",500],
 ["VM-CENTBK-T","A/c XX4958 debited Rs.100. Avl Bal: Rs.20",300],
 ["VM-HDFCBK-S","A/c XX1234 debited by INR 500. Avl Bal: INR 99",500],
 ["VM-CENTBK-T","A/c XX4958 failed to debit INR 900. Avl Bal: INR 123",10],
 ["AD-SBITXN","Your account XX8888 will be credited INR 200",10],
 ["AD-SBITXN","A/c XX1111 debited INR 50 to A/c XX2222. Bal: INR 400",10]);
assert.deepEqual(hints(),{"HDFC ••1234":"","Central Bank of India ••4958":"123456.78","WEALTH ••5499":"0.00","SBI ••1234":"700.50"});
batch(["VM-SBIN-S","A/C XX1234 debited Rs.10",20],
 ["VM-CENTBK-T","A/c XX4958 debited by INR 20. Avl Bal: INR 123",100],
 ["VM-WEALTH-S","A/c XX5499 Dr. INR 15 Avl Bal: Rs. 15.00 Dr",10]);
assert.deepEqual(hints(),{"HDFC ••1234":"","Central Bank of India ••4958":"","WEALTH ••5499":"-15.00","SBI ••1234":""});
assert.equal(run("smsAnalysis('A/c XX1234 Available balance 20.00','SBIN').c"),null);
assert.equal(run("smsAnalysis('A/c XX1234 Available balance 20.00','SBIN').balanceOnly.reported"),2000);
for(const bad of ["Avl Bal: unavailable. Fee Rs.30","Minimum balance Rs.50","Balance 2.123","Balance 20/05/2026","Bal 45%","Balance INR 20. Avl Bal INR 10","Available credit limit INR 500","Bal: 12,2,000","Available balance 20 USD"]){
 assert.equal(run("smsBalance("+JSON.stringify(bad)+").reported"),null,bad)
}
run("window.smsDone(18)");
run("findAccounts(365)");
batch(["VM-CENTBK-T","A/c XX4958 credited by Rs. 50.00. Avail Bal Rs. 30.50",150*86400000]);
assert.deepEqual(hints(),{"Central Bank of India ••4958":"30.50"});
run("window.smsDone(6)");
assert.equal(requests,1);
assert.equal(saved,snapshot);
assert.equal(run("candidates.length+draft.length+S.accounts.length"),0);
assert.equal(run("discovery"),null);
console.log("PASS: opt-in account discovery, denial, failure, deduplication and no ledger writes.");
run('S.setup=true;S.settings.smsLive=true;S.settings.autoApply=true;S.accounts=[{id:"b",type:"bank",name:"Bank",last4:"1234",sender:"HDFCBK",opening:0,since:addDays(day(),-1)}];save();page="accounts";window.smsArrived();window.smsArrived()');
function fire(delay){
 const list=[...timers.values()].filter(t=>t.delay===delay);
 assert.equal(list.length,1);list[0].fn()
}
fire(900);assert.equal(events.at(-1),"scan");
run("window.smsDone(0)");assert.deepEqual(events.slice(-2),["save","ack"]);
fire(5000);
run('let msg={date:Date.now(),id:"1",sender:"HDFCBK",body:"INR 25 credited to A/c XX1234"};window.smsBatch([msg]);window.smsDone(1)');
assert.equal(run("total()"),0);
run("window.nativeResume();window.smsBatch([msg]);window.smsDone(1)");
assert.equal(run("total()"),0);
const queued=run("candidates.length");
run("scan(true)");
batch(["VM-CENTBK-T","A/c XX4958 Available balance INR 220.50"]);
run("window.smsDone(1)");
assert.equal(run("candidates.length"),queued);
assert.match(run("discoverAccounts()"),/mapBalance:CENTBK:4958/);
assert.equal(run("latestBankAlerts.get('Central Bank of India ••4958').balance"),"220.50");
assert.equal(run("total()"),0);
assert.equal(saved.includes("220.50"),false);
const before=events.filter(x=>x==="ack").length;
fail=true;
assert.throws(()=>run('scan(true);window.smsBatch([{...msg,id:"2",body:"INR 40 credited to A/c XX1234"}]);window.smsDone(2)'),/Could not save/);
assert.equal(run("total()"),0);
assert.equal(events.filter(x=>x==="ack").length,before);
console.log("PASS: overlapping signals, late inbox delivery, durable acknowledgement, resume deduplication, failed write rollback.");
