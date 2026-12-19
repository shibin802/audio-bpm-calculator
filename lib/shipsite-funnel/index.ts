// Directory fallback for exports with declarations but no kit JS. The generated
// sibling .js takes precedence whenever present. SiteEvents owns all task events.
export const eventAliases: Readonly<Record<string,string>> = {task_success:'task_complete', task_failed:'task_error'};
let installed=false;
export function installShipsiteFunnel(track:(name:string,props:Record<string,string|boolean|number>)=>void,mayReport=()=>true){
 if(installed || typeof document==='undefined')return;
 installed=true;
 function report(name:string,el:HTMLElement){
  if(!mayReport())return;
  const d=el.dataset;
  track(name,{where:d.shipsiteMoment||d.shipsitePaywall||'page',offer:d.shipsiteOffer||'',product:d.product||'',variant:d.variant||'',experiment:d.experiment||''});
 }
 document.addEventListener('click',event=>{
  const el=event.target instanceof Element && event.target.closest<HTMLElement>('[data-shipsite-cta]');
  if(el && !el.matches(':disabled,[aria-disabled=true]'))report('cta_click',el);
 },true);
 const visible=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){visible.unobserve(entry.target);report('paywall_shown',entry.target as HTMLElement)}
 }));
 const seen=new WeakSet<Element>();
 const watch=()=>document.querySelectorAll('[data-shipsite-paywall]').forEach(el=>{if(!seen.has(el)){seen.add(el);visible.observe(el)}});
 new MutationObserver(watch).observe(document.documentElement,{subtree:true,childList:true});
 watch();
}
