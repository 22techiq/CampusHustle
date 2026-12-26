const {db}=require("../../lib/db");const {send,method,auth,asyncHandler}=require("../../lib/http");const {verifyInvoice}=require("../../lib/intasend");
module.exports=asyncHandler(async(req,res)=>{
 if(!method(req,res,["POST"]))return;
 const u=auth(req,["client"]),invoice=String(req.body?.invoice_id||""),sql=db();
 const rows=await sql`SELECT * FROM payments WHERE provider_invoice_id=${invoice} AND client_id=${u.sub}`;
 if(!rows.length)return send(res,404,{error:"Payment not found"});
 const p=rows[0],remote=await verifyInvoice(invoice);
 const status=String(remote.invoice?.state||remote.state||remote.status||"").toLowerCase();
 const paid=["complete","completed","paid"].includes(status);
 if(paid&&p.status!=="paid"){
   // One atomic SQL statement: only the request that changes pending -> paid may create the ledger entry.
   const result=await sql`WITH paid_payment AS (
     UPDATE payments SET status='paid',raw_response=${JSON.stringify(remote)}::jsonb,updated_at=NOW()
     WHERE id=${p.id} AND status IN ('initiated','pending') RETURNING id,contract_id,student_id,amount
   ), activated AS (
     UPDATE contracts SET status='in_progress',updated_at=NOW()
     WHERE id IN (SELECT contract_id FROM paid_payment) AND status='awaiting_payment' RETURNING id
   ), earning AS (
     INSERT INTO ledger(user_id,contract_id,payment_id,entry_type,amount,description)
     SELECT student_id,contract_id,id,'earning',ROUND(amount*0.90,2),'Net contract earning after 10% platform commission'
     FROM paid_payment RETURNING id
   ) SELECT (SELECT COUNT(*) FROM paid_payment)::int AS processed,(SELECT COUNT(*) FROM earning)::int AS ledger_entries`;
   if(!result[0].processed){const latest=await sql`SELECT status FROM payments WHERE id=${p.id}`;if(latest[0]?.status!=='paid')return send(res,409,{error:"Payment could not be reconciled. Contact support."});}
 }
 send(res,200,{paid,status:paid?"paid":status||"pending"});
});
