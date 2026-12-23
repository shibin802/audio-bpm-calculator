import site from '../lib/site-config.json' with {type:'json'};
import {auth} from './google.mjs';
const id = prefix => prefix + Array.from(crypto.getRandomValues(new Uint8Array(8)), n=>n.toString(16).padStart(2,'0')).join('');
const reply = (value, status=200) => Response.json(value,{status, headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const error = (status,code) => reply({ok:false,error:code},status);
const free = {tier:'free',delivery:'none',limits:{files_per_run:1,files_per_month:0,csv_exports_per_month:0},remaining:{files:0,csv_exports:0},paid_until:null,reset_at:null,renews:false,can_manage:false};
async function contact(req,db,data) {
  const {email,message,subject='Tempo check',name=''}=data;
  const key=req.headers.get('Idempotency-Key');
  if ((key && !/^[a-f\d-]{36}$/i.test(key)) || typeof email!=='string'||email.length>254||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email)||typeof message!=='string'||!message.trim()||message.length>5000||typeof subject!=='string'||!subject.trim()||subject.length>160||typeof name!=='string'||name.length>120) return error(400,'invalid_contact');
  const payload=JSON.stringify({name,email,subject,message});
  const now=Math.floor(Date.now()/60000);
  const bucket=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(`${now}:${req.headers.get('CF-Connecting-IP')}`)))).join('.');
  await db.prepare('DELETE FROM contact_limits WHERE expires <= ?').bind(now).run();
  const limit=await db.prepare('INSERT INTO contact_limits VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count').bind(bucket,now+1).first();
  if(limit.count>12) return error(429,'rate_limited');
  const result=await db.prepare('INSERT INTO shipsite_contact_messages (id,path,payload,created_at,request_key) VALUES (?,?,?,?,?) ON CONFLICT(request_key) DO NOTHING').bind(id('msg_'),'/contact/',payload,new Date().toISOString(),key).run();
  if(!result.meta.changes){
    const stored=await db.prepare('SELECT payload FROM shipsite_contact_messages WHERE request_key=?').bind(key).first();
    if(stored?.payload!==payload)return error(409,'idempotency_conflict');
  }
  return reply({ok:true});
}
async function event(req,db,{name,path,props}) {
  if(typeof name!=='string'||!/^[a-z][a-z0-9_]{1,39}$/.test(name)||typeof path!=='string'||!/^\/(?:[a-z0-9-]+\/)*$/.test(path)||path.length>180)return error(400,'invalid_event');
  const tags={};
  for(const [k,v] of Object.entries(props||{})){
    if(!/^(entrance|tool|tool_id|capability|operation|reason|error|code|error_code|retry|probe|format|duration|step|state|where|source|tier|plan|product|offer|moment|variant|experiment|utm_source|utm_medium|utm_campaign|utm_content|action|method|device|kind|language|count|elapsed_ms|value)$/.test(k))continue;
    if(typeof v==='boolean'||typeof v==='number'||(typeof v==='string'&&/^[\w .:+/-]{1,80}$/.test(v)))tags[k]=v;
  }
  if(req.headers.get('x-shipsite-probe')==='1'||req.headers.has('x-shipsite-qa-visit'))tags.probe=1;
  await db.prepare('INSERT INTO shipsite_events (id,name,path,props,occurred_at,sid) VALUES (?,?,?,?,?,?)').bind(id('evt_'),name,path,JSON.stringify(tags),new Date().toISOString(),'').run();
  return reply({ok:true});
}
export async function api(req,env){
  const {pathname:path,origin}=new URL(req.url);
  const post=['/api/_site/contact','/api/_site/events','/api/auth/logout','/api/pay/webhook','/api/batch/authorize','/api/batch/export'].includes(path);
  if(req.method!==(post?'POST':'GET'))return error(405,'method_not_allowed');
  const previewAuth=env.SHIPSITE_ENVIRONMENT==='preview' && site.runtimeRequirements?.requiresAuth && !site.freeFirstLaunch;
  if(previewAuth && ['/api/auth/config','/api/auth/me','/api/auth/logout','/api/auth/google/start','/api/auth/google/callback'].includes(path))return auth(req,env,free);
  // The public release is free-first: no account sessions, purchases or batch grants.
  switch(path){
    case '/api/pay/status':return reply({ready:false,keysBound:false,mode:'setup',products:[],project:env.SHIPSITE_PROJECT_ID});
    case '/api/pay/plan':return reply(free);
    case '/api/auth/config':return reply({enabled:false,google:false,configured:false});
    case '/api/auth/me':return reply({authenticated:false,user:null,plan:free});
    case '/api/auth/logout':return reply({ok:true});
    case '/api/auth/google/start':case '/api/auth/google/callback':return error(503,'sign_in_unavailable');
    case '/api/pay/checkout':case '/api/pay/portal':case '/api/pay/webhook':case '/api/pay/return':return error(503,'sales_disabled');
    case '/api/batch/authorize':case '/api/batch/export':return error(403,'plan_required');
    case '/api/_site/contact':case '/api/_site/events':break;
    default:return error(404,'not_found');
  }
  const originHeader=req.headers.get('Origin');
  if((originHeader && originHeader!==origin)||req.headers.get('Sec-Fetch-Site')==='cross-site')return error(403,'invalid_origin');
  if(!env.DB)return error(503,'storage_unavailable');
  if(Number(req.headers.get('Content-Length'))>32000)return error(413,'too_large');
  const data=await req.json().catch(()=>null);
  if(!data||typeof data!=='object')return error(400,'invalid_body');
  try{return await (path==='/api/_site/contact'?contact:event)(req,env.DB,data)}catch{return error(503,'storage_unavailable')}
}
