const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/index.html'),'utf8');
const src=html.slice(html.indexOf('const nativeLedger='),html.indexOf('function profileKind('));
const prefix=`const NATIVE=true,PROFILE_KEY='profiles',KEY='legacy';let storageBlocked=false;function validation(ok,msg){if(!ok)throw Error(msg)};function validateProfiles(x){if(!x.profiles)throw Error('invalid');return x};function validate(x){return x};function packageProfiles(x={}){return {profiles:[{ledger:x}]}};`;
function run(initial, encrypted, fail=false){const store=new Map(Object.entries(initial));let saved=encrypted;const ctx=vm.createContext({Android:{ledgerRead:()=>saved,ledgerWrite:v=>{if(fail)return false;saved=v;return true}},localStorage:{getItem:k=>store.get(k)||null,removeItem:k=>store.delete(k),setItem:(k,v)=>store.set(k,v)},alert:()=>{},setTimeout:()=>0});vm.runInContext(prefix+src,ctx);return {store,saved:()=>saved,blocked:()=>vm.runInContext('storageBlocked',ctx),ctx}}
const raw=JSON.stringify({profiles:[{ledger:{value:123}}]});let a=run({profiles:raw},'');assert.equal(a.saved(),raw);assert.equal(a.store.has('profiles'),false);assert.equal(a.blocked(),false);
a=run({profiles:raw},'',true);assert.equal(a.store.get('profiles'),raw);assert.equal(a.blocked(),true);
a=run({profiles:raw},null);assert.equal(a.store.get('profiles'),raw);assert.equal(a.blocked(),true);
a=run({},raw);assert.equal(vm.runInContext('P.profiles[0].ledger.value',a.ctx),123);
a=run({legacy:'{"value":456}'},'');assert.equal(JSON.parse(a.saved()).profiles[0].ledger.value,456);assert.equal(a.store.has('legacy'),false);
console.log('PASS: mocked native migration, failed-write preservation, failed-read preservation, encrypted reload, legacy migration');
