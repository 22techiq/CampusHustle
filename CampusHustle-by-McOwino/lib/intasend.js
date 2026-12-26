const BASE=()=>process.env.INTASEND_BASE_URL||"https://payment.intasend.com/api/v1";
async function createCheckout({amount,email,phone,contractId,reference}) {
 if(!process.env.INTASEND_API_KEY) throw Object.assign(new Error("Payments are not configured yet"),{status:503});
 const body={public_key:process.env.INTASEND_PUBLISHABLE_KEY,amount,currency:"KES",email,phone_number:phone,api_ref:reference,comment:"CampusHustle contract "+contractId,redirect_url:(process.env.APP_URL||"").replace(/\/$/,"")+"/?payment=return"};
 const r=await fetch(BASE()+"/checkout/",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+process.env.INTASEND_API_KEY},body:JSON.stringify(body)});
 const data=await r.json().catch(()=>({}));
 if(!r.ok||!data.url) throw Object.assign(new Error(data.detail||data.message||"Unable to create checkout session"),{status:502});
 return data;
}
async function verifyInvoice(invoiceId) {
 const r=await fetch(BASE()+"/payment/status/"+encodeURIComponent(invoiceId)+"/",{headers:{"Authorization":"Bearer "+process.env.INTASEND_API_KEY}});
 const data=await r.json().catch(()=>({}));
 if(!r.ok) throw new Error("Unable to verify payment with provider");
 return data;
}
module.exports={createCheckout,verifyInvoice};
