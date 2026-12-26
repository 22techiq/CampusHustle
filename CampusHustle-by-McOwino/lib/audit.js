const {db}=require("./db"); const {ipHash}=require("./http");
async function audit(req,actor,action,targetType=null,targetId=null,details={}) {
 await db()`INSERT INTO audit_logs(actor_id,action,target_type,target_id,ip_hash,details) VALUES(${actor?.id||null},${action},${targetType},${targetId},${ipHash(req)},${JSON.stringify(details)}::jsonb)`;
}
module.exports={audit};
