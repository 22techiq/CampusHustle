const crypto=require("crypto");
function hash(value){return crypto.createHash("sha256").update(String(value)).digest("hex");}
function randomToken(){return crypto.randomBytes(32).toString("hex");}
function cleanText(value,max=2000){return String(value||"").trim().slice(0,max);}
function emailValid(v){return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v||"")) && String(v).length<=254;}
function phoneValid(v){return /^\+?[0-9]{9,15}$/.test(String(v||"").replace(/\s/g,""));}
function money(v){const n=Number(v); if(!Number.isFinite(n)||n<=0||n>10000000) throw Object.assign(new Error("Enter a valid amount"),{status:400}); return Math.round(n*100)/100;}
function rateLimit(req,res,limit=20,windowMs=60000){
 const {ipHash}=require("./http"); const key=hash(ipHash(req)+String(req.url)); const now=Date.now();
 globalThis.__chRate ||= new Map(); const old=globalThis.__chRate.get(key)||{count:0,start:now};
 if(now-old.start>windowMs){old.count=0;old.start=now;} old.count++;globalThis.__chRate.set(key,old);
 if(old.count>limit){res.status(429).json({error:"Too many requests. Please try again shortly."});return false;} return true;
}
module.exports={hash,randomToken,cleanText,emailValid,phoneValid,money,rateLimit};
