const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"../app/src/main/assets/index.html"),"utf8"),source=html.split("<script>")[1].split("</script>")[0];
let store=new Map(),stub={innerHTML:"",classList:{add(){},remove(){}},textContent:"",focus(){},setSelectionRange(){},addEventListener(){},elements:{}};
const context=vm.createContext({console, TextEncoder, TextDecoder, Uint8Array, btoa, atob, Intl, Date, Math, JSON, Number, String, Array, Set, Map, Object, Error, RegExp, crypto:require("node:crypto").webcrypto, setTimeout:()=>0,clearTimeout:()=>{},alert:()=>{},confirm:()=>true,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},window:{scrollTo(){}},document:{getElementById:()=>stub,addEventListener(){}}});
vm.runInContext(source,context);
const run=code=>vm.runInContext(code,context),same=(x,y)=>assert.deepEqual(JSON.parse(JSON.stringify(x)),y);
run(`{
 S=fresh();S.setup=true;
 S.accounts=[{id:"idfc",name:"IDFC",type:"bank",opening:251022,since:day(),sinceMs:Date.now()+60000,last4:"6455",sender:"IDFCFB"}];
 candidates=[];
 const debit=parseSMS("Your A/c XX6455 debited by Rs. 3.00 ; recipient credited. Available balance Rs. 2,507.22. Team IDFC FIRST Bank","IDFCFB");
 if(!debit)throw Error("Missing debit");
 debit.date=day();debit.explicitDate=true;
 if(historical(debit,S.accounts[0]))throw Error("Opening day incorrectly historical");
 recordReviewedSMS(debit,S.accounts[0],"Other","Bank SMS");
 if(balance(S.accounts[0])!==250722||S.accounts[0].opening!==251022)throw Error("Incorrect debit");
 if(S.transactions[0].openingOffset)throw Error("Unexpected opening adjustment");
}`);
console.log("PASS: opening-day debit subtracts without changing opening balance.");
