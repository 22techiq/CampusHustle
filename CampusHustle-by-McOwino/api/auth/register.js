const bcrypt=require("bcryptjs");const {db}=require("../../lib/db");const {send,method,asyncHandler}=require("../../lib/http");const {cleanText,emailValid,phoneValid,randomToken,hash,rateLimit}=require("../../lib/security");const {sendEmail}=require("../../lib/email");
module.exports=asyncHandler(async(req,res)=>{
 if(!method(req,res,["POST"])||!rateLimit(req,res,8))return;
 const name=cleanText(req.body?.name,120),email=String(req.body?.email||"").trim().toLowerCase(),password=String(req.body?.password||""),role=req.body?.role;
 if(name.length<2||!emailValid(email)||password.length<10||!/[A-Za-z]/.test(password)||!/[0-9]/.test(password)||!["student","client"].includes(role))return send(res,400,{error:"Enter a valid name, email, password (at least 10 characters with letters and numbers), and account type."});
 const phone=cleanText(req.body?.phone,25);if(phone&&!phoneValid(phone))return send(res,400,{error:"Enter a valid phone number."});
 const sql=db();const exists=await sql`SELECT id FROM users WHERE email=${email} LIMIT 1`;if(exists.length)return send(res,409,{error:"An account with this email already exists."});
 const pass=await bcrypt.hash(password,12);
 const rows=await sql`INSERT INTO users(name,email,phone,password_hash,role,institution,course,location) VALUES(${name},${email},${phone||null},${pass},${role},${cleanText(req.body?.institution,180)||null},${cleanText(req.body?.course,180)||null},${cleanText(req.body?.location,120)||null}) RETURNING id,name,email,role`;
 const user=rows[0],token=randomToken();await sql`INSERT INTO email_tokens(user_id,token_hash,purpose,expires_at) VALUES(${user.id},${hash(token)},'verify',NOW()+INTERVAL '24 hours')`;
 const link=(process.env.APP_URL||"").replace(/\/$/,"")+"/?verify="+token;
 try{await sendEmail(email,"Verify your CampusHustle account",`<p>Hello ${name.replace(/[<>&"]/g,"")},</p><p>Verify your email to activate your CampusHustle account.</p><p><a href="${link}">Verify email address</a></p><p>This link expires in 24 hours.</p>`);}catch(e){console.error(e.message);}
 return send(res,201,{message:"Account created. Check your email for a verification link.",emailVerificationRequired:true});
});
