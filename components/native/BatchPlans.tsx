"use client";
import {useEffect,useState,type ReactNode} from 'react';
import {Plans,PlanCard} from '../Layout';

export function BatchPlans({children}:{children:ReactNode}) {
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();
  fetch('/api/pay/status',{cache:'no-store',signal:controller.signal})
   .then(r=>r.ok?r.json():null)
   .then(s=>setReady(s?.ready===true && s.keysBound===true && ['live','test'].includes(s.mode)))
   .catch(()=>setReady(false));
  return ()=>controller.abort();
 },[]);
 return <Plans periods={{month:'Monthly',year:'Annual'}}>
  {children}
  {(['month','year'] as const).map(period=>{
   const yearly=period==='year';
   const tier=yearly?'batch-annual':'batch';
   return <PlanCard key={tier} name="Batch" featured billing={period}
     price={yearly?'$79.90':'$7.99'} period={` / ${period}`}
     terms={yearly?'Billed annually in USD.':'Billed monthly in USD.'}
     features={['Review up to 25 recordings at a time','250 recordings per month','10 CSV exports per month']}
     action={<>{!ready && <span>Checkout unavailable</span>}
      <a className="ss-primary" hidden={!ready} inert={!ready} aria-disabled={!ready}
       data-shipsite-checkout="" data-product={tier} href={`/api/pay/checkout?plan=${tier}`}
       onClick={e=>{if(!ready)e.preventDefault()}}>Subscribe to Batch</a></>}/>;
  })}
 </Plans>;
}
