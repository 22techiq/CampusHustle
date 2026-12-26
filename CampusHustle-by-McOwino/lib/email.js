async function sendEmail(to,subject,html){
 if(!process.env.RESEND_API_KEY) return false;
 const {Resend}=require("resend"); const resend=new Resend(process.env.RESEND_API_KEY);
 const result=await resend.emails.send({from:process.env.EMAIL_FROM||"CampusHustle <onboarding@resend.dev>",to,subject,html});
 if(result.error) throw new Error("Email delivery failed");
 return true;
}
module.exports={sendEmail};
