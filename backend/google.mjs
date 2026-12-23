import {createRemoteJWKSet,jwtVerify} from 'jose';
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'));
const token=()=>crypto.randomUUID()+crypto.randomUUID();
async function digest(value){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('');
}
const cookie=(key,value,age)=>`__Host-${key}=${value}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${age}`;
const hint=age=>`shipsite_session_hint=${age?'1':''}; Path=/; Secure; SameSite=Lax; Max-Age=${age}`;
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer'};
const fail=(status,error)=>Response.json({error},{status,headers});
const redirect=(location,set)=>new Response(null,{status:302,headers:{...headers,Location:location,'Set-Cookie':set}});
export async function auth(req,env,plan){
  const {origin,pathname,searchParams:q}=new URL(req.url);
  const read=k=>req.headers.get('Cookie')?.split(/;\s*/).find(v=>v.startsWith(`__Host-${k}=`))?.split('=')[1];
  const {DB:db,GOOGLE_CLIENT_ID:client_id,GOOGLE_CLIENT_SECRET:client_secret}=env;
  const configured=Boolean(client_id&&client_secret);
  const enabled=configured&&Boolean(db)&&origin===env.NEXT_PUBLIC_SITE_URL;
  const now=Math.floor(Date.now()/1000);
  const redirect_uri=origin+'/api/auth/google/callback';
  try{
    if(pathname==='/api/auth/config')return Response.json({enabled,google:enabled,sign_in_ready:enabled,googleEnabled:enabled,configured},{headers});
    const sid=read('session');
    if(pathname==='/api/auth/logout'){
      if(req.headers.get('Origin')!==origin)return fail(403,'invalid_origin');
      if(sid&&db)await db.prepare('DELETE FROM google_sessions WHERE digest=?').bind(await digest(sid)).run();
      const result=Response.json({ok:true},{headers:{...headers,'Set-Cookie':cookie('session','',0)}});
      result.headers.append('Set-Cookie',hint(0));
      result.headers.append('Set-Cookie',cookie('flow','',0));
      return result;
    }
    if(pathname==='/api/auth/me'){
      const user=sid&&db?await db.prepare('SELECT id,email,name FROM google_users JOIN google_sessions ON user_id=id WHERE digest=? AND expires>?').bind(await digest(sid),now).first():null;
      if(!user)return fail(401,'not_signed_in');
      return Response.json({signedIn:true,authenticated:true,user,plan:plan.tier},{headers});
    }
    if(!configured)return fail(409,'google_auth_not_configured');
    if(!enabled)return fail(503,'sign_in_unavailable');
    if(pathname==='/api/auth/google/start'){
      const state=token(), nonce=token(),browser=token();
      await db.batch([db.prepare('DELETE FROM google_flows WHERE expires<=?').bind(now),db.prepare('DELETE FROM google_sessions WHERE expires<=?').bind(now),db.prepare('INSERT INTO google_flows VALUES (?,?,?,?,?)').bind(state,await digest(browser),nonce,origin,now+600)]);
      const params=new URLSearchParams({client_id,redirect_uri,response_type:'code',scope:'openid email profile',state,nonce});
      return redirect('https://accounts.google.com/o/oauth2/v2/auth?'+params,cookie('flow',browser,600));
    }
    const code=q.get('code'),state=q.get('state'),browser=read('flow');
    if(!code||!state||!browser||q.has('error'))return fail(400,'invalid_callback');
    const flow=await db.prepare('DELETE FROM google_flows WHERE state=? AND browser=? AND origin=? AND expires>? RETURNING nonce').bind(state,await digest(browser),origin,now).first();
    if(!flow)return fail(400,'invalid_state');
    let claims;
    try{
      const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',redirect:'manual',body:new URLSearchParams({client_id,client_secret,redirect_uri,code,grant_type:'authorization_code'})});
      if(!response.ok)return fail(401,'google_exchange_failed');
      const {id_token}=await response.json();
      const {payload}=await jwtVerify(id_token,keys,{algorithms:['RS256'],issuer:['https://accounts.google.com','accounts.google.com'],audience:client_id,requiredClaims:['exp','iat','sub'],maxTokenAge:'10m'});
      if(payload.nonce!==flow.nonce||payload.email_verified!==true||!payload.email||typeof payload.email!=='string'||!payload.sub||typeof payload.sub!=='string'||(payload.azp!==undefined&&payload.azp!==client_id))return fail(401,'invalid_identity');
      claims=payload;
    }catch{return fail(401,'invalid_token')}
    const user=await db.prepare('INSERT INTO google_users VALUES (?,?,?,?) ON CONFLICT(subject) DO UPDATE SET email=excluded.email,name=excluded.name RETURNING id').bind(crypto.randomUUID(),claims.sub,claims.email,typeof claims.name==='string'?claims.name:'').first();
    const session=token(),ttl=30*86400;
    await db.prepare('INSERT INTO google_sessions VALUES (?,?,?)').bind(await digest(session),user.id,now+ttl).run();
    const result=redirect(origin+'/',cookie('session',session,ttl));
    result.headers.append('Set-Cookie',hint(ttl));
    result.headers.append('Set-Cookie',cookie('flow','',0));
    return result;
  }catch{return fail(503,'storage_unavailable')}
}
