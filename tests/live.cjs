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
const before=events.filter(x=>x==="ack").length;
fail=true;
assert.throws(()=>run('scan(true);window.smsBatch([{...msg,id:"2",body:"INR 40 credited to A/c XX1234"}]);window.smsDone(2)'),/Could not save/);
assert.equal(run("total()"),0);
assert.equal(events.filter(x=>x==="ack").length,before);
console.log("PASS: overlapping signals, late inbox delivery, durable acknowledgement, resume deduplication, failed write rollback.");
