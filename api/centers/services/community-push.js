import {randomUUID} from 'node:crypto';
import {communityRun} from './community.js';
import {applicationAccess} from './application-access.js';
import {communityPushCopy} from '../domain/community-push-copy.js';
import {achievementMetrics} from '../domain/community.js';

const SYSTEM='system_community_push';
const system=(database,work)=>database.platformTransaction(SYSTEM,work);
const url=(centerId,pane,id)=>'#/community?'+new URLSearchParams({centerId,pane,...(id?{id}:{})});

// Recheck the recipient's current RLS context immediately before sending. Private
// conversations use generic lock-screen copy, never the message or workout context.
export async function communityPushPayload(ctx,event){
 return communityRun(ctx,event.center_id,async(client,c)=>{
  if(event.kind==='notice'){
   const {rows:[n]}=await client.query(`SELECT title,body,image_key,version FROM centers.community_notices WHERE center_id=$1 AND id=$2 AND state='published' AND starts_on<=$3::date AND (ends_on IS NULL OR ends_on>=$3::date)`,[c.id,event.target_id,c.today]);
   if(!n||n.version!==event.revision)return null;
   return {title:n.title,body:n.body.slice(0,240),...(n.image_key?{image:'api/community/push-image?key='+n.image_key}:{}),url:url(c.id,'news')};
  }
  if(event.kind==='thread'){
   const {rows:[row]}=await client.query('SELECT id,recipient_uid FROM centers.community_threads WHERE center_id=$1 AND id=$2',[c.id,event.target_id]);
   if(!row)return null;
   return {title:c.name,body:communityPushCopy(ctx.lang,event.kind),url:url(c.id,row.recipient_uid===c.uid?'own':'team',row.id)};
  }
  const {rows:[p]}=await client.query(`SELECT p.id,p.recipient_uid,p.version,b.badge FROM centers.community_publications p CROSS JOIN LATERAL centers.community_badge(p.center_id,p.achievement_id,p.id) b WHERE p.center_id=$1 AND p.id=$2 AND centers.community_public(p.center_id,p.id) AND NOT EXISTS(SELECT 1 FROM centers.community_hidden h WHERE h.publication_id=p.id AND h.account_uid=$3 AND h.hidden)`,[c.id,event.target_id,c.uid]);
  if(!p||event.kind==='publication'&&p.version!==event.revision||event.kind==='congratulation'&&p.recipient_uid!==c.uid)return null;
  const owner=ctx.lookupAccount(p.recipient_uid);if(!owner||owner.disabled)return null;
  if(ctx.readOwnTraining&&!achievementMetrics(ctx.readOwnTraining(p.recipient_uid),c.today).earned[p.badge])return null;
  return {title:c.name,body:communityPushCopy(ctx.lang,event.kind),url:url(c.id,'feed')};
 });
}

export function createCommunityPushWorker({database,config,lookupAccount,accountDirectory,sendPush,hasPush=()=>true,readOwnTraining,readLang=()=> 'es'}){
 let running=false;
 return async function tick(){
  if(running||!config.enabled)return;running=true;
  const claim=randomUUID();
  try{
   // A lease survives process failure; no queue row is removed before delivery.
   const events=await system(database,async client=>(await client.query(`UPDATE centers.community_push_events SET claim_token=$1,claimed_until=clock_timestamp()+interval '10 minutes',attempts=attempts+1 WHERE id IN (SELECT id FROM centers.community_push_events WHERE completed_at IS NULL AND available_at<=clock_timestamp() AND (claimed_until IS NULL OR claimed_until<clock_timestamp()) ORDER BY available_at,id LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *`,[claim])).rows);
   for(const event of events){
    let failed=false;
    try{
     const candidates=await system(database,async client=>(await client.query(`SELECT account_uid FROM centers.members WHERE center_id=$1 AND state<>'ended' AND account_uid IS NOT NULL UNION SELECT account_uid FROM centers.role_assignments WHERE center_id=$1 AND revoked_at IS NULL AND valid_from<=clock_timestamp() AND (valid_until IS NULL OR valid_until>clock_timestamp())`,[event.center_id])).rows.map(r=>r.account_uid));
     const done=new Set(await system(database,async client=>(await client.query('SELECT account_uid FROM centers.community_push_deliveries WHERE event_id=$1',[event.id])).rows.map(r=>r.account_uid)));
     const disabledAccountIds=accountDirectory().filter(a=>a.disabled).map(a=>a.id);
     for(const id of new Set([...candidates,...(config.superadminUids||[])])){
      const user=lookupAccount(id);if(id===event.actor_uid||done.has(id)||!user||user.disabled||!hasPush(id))continue;
      let payload;
      try{if((await applicationAccess(database,config,user)).blocked)continue;payload=await communityPushPayload({database,config,user,lookupAccount,disabledAccountIds,readOwnTraining,lang:readLang(id),checkSession:()=>{if(lookupAccount(id)!==user||user.disabled)throw Object.assign(new Error('account unavailable'),{status:403})}},event)}
      catch(error){if([401,403,404].includes(error.status))continue;throw error}
      if(payload){
       const lease=await system(database,client=>client.query("UPDATE centers.community_push_events SET claimed_until=clock_timestamp()+interval '10 minutes' WHERE id=$1 AND claim_token=$2",[event.id,claim]));
       if(!lease.rowCount)throw new Error('lease lost');
       try{
        await sendPush(id,{...payload,tag:'community-'+event.id,accountUid:id});
        await system(database,client=>client.query('INSERT INTO centers.community_push_deliveries(event_id,account_uid) VALUES($1,$2) ON CONFLICT DO NOTHING',[event.id,id]));
       }catch{failed=true}
      }
     }
    }catch{failed=true}
    await system(database,client=>client.query(`UPDATE centers.community_push_events SET completed_at=CASE WHEN $2 THEN NULL ELSE clock_timestamp() END,claimed_until=NULL,claim_token=NULL,available_at=clock_timestamp()+interval '1 minute' WHERE id=$1 AND claim_token=$3`,[event.id,failed,claim]));
   }
  }finally{running=false}
 };
}
