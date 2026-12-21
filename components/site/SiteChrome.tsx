"use client";
import {AccountArea} from "@/components/AccountArea";
import {usePathname} from "next/navigation";
import {Header,Footer} from '@/components/Layout';
import {uiStringsFor} from '@/lib/ui-strings';
import type {SiteConfig} from '@/lib/site-config';
export function SiteHeader({config,currentPath}:{config:SiteConfig;currentPath?: string}){
 const pathname=usePathname();
 const path=currentPath || pathname;
 const t=uiStringsFor(config.language);
 return <><a className="skip" href="#main">{t.skip}</a><Header actions={<AccountArea labels={{signIn:"Sign in with Google"}}/>} menuLabel={t.menu} brand={<a href="/" className="brand">{config.brandLogo&&<img src={config.brandLogo} alt="" width={36} height={36}/>}{config.brandName}</a>} links={config.nav.map(n=><a key={n.href} href={n.href} aria-current={n.href===path?'page':undefined}>{n.label}</a>)}/></>;
}
export function SiteFooter({config}:{config:SiteConfig}){
 const t=uiStringsFor(config.language);
 return <Footer smallprint={<>{config.footerNote} <a href="https://shipsite.ai/">{t.credit}</a></>}>{config.footerGroups?.map(g=><div className="foot" key={g.title}><strong>{g.title}</strong>{g.links.map(l=><a href={l.href} key={l.href}>{l.label}</a>)}</div>)}</Footer>;
}
