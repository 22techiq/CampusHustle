const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const cookie = require("cookie");
function send(res, status, data) { res.status(status).json(data); }
function method(req, res, allowed) {
  if (!allowed.includes(req.method)) { res.setHeader("Allow", allowed.join(", ")); send(res,405,{error:"Method not allowed"}); return false; }
  return true;
}
function tokenFrom(req) {
  const parsed = cookie.parse(req.headers.cookie || "");
  return parsed.ch_session || (req.headers.authorization || "").replace(/^Bearer\s+/i,"");
}
function auth(req, roles=[]) {
  const token=tokenFrom(req);
  if (!token || !process.env.JWT_SECRET) throw Object.assign(new Error("Please sign in"),{status:401});
  let user;
  try { user=jwt.verify(token,process.env.JWT_SECRET,{issuer:"campushustle"}); }
  catch { throw Object.assign(new Error("Session expired. Please sign in again."),{status:401}); }
  if (roles.length && !roles.includes(user.role)) throw Object.assign(new Error("You do not have permission to perform this action"),{status:403});
  return user;
}
function setSession(res,user) {
  const token=jwt.sign({sub:user.id,role:user.role,email:user.email,name:user.name},process.env.JWT_SECRET,{expiresIn:"7d",issuer:"campushustle"});
  res.setHeader("Set-Cookie",cookie.serialize("ch_session",token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60*24*7}));
}
function clearSession(res) { res.setHeader("Set-Cookie",cookie.serialize("ch_session","",{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:0})); }
function safeEqual(a,b) { const aa=Buffer.from(String(a||"")); const bb=Buffer.from(String(b||"")); return aa.length===bb.length && crypto.timingSafeEqual(aa,bb); }
function ipHash(req) { return crypto.createHash("sha256").update(String(req.headers["x-forwarded-for"]||"unknown")+String(process.env.JWT_SECRET||"")).digest("hex"); }
function asyncHandler(fn) { return async (req,res)=>{ try { await fn(req,res); } catch(e) { console.error("API error:",e.message); send(res,e.status||500,{error:e.status?e.message:"An unexpected server error occurred"}); } }; }
module.exports={send,method,auth,setSession,clearSession,safeEqual,ipHash,asyncHandler};
