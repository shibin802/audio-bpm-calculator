import {renderCopy} from './renderCopy';
import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Container,Points,Faq} from '../Layout';
import {uiStringsFor} from '@/lib/ui-strings';

export default function PrivacyPage({config,route,content}:NativeRouteProps){
 const u=uiStringsFor(config.language);
 return <><SiteHeader config={config} path={route.path}/><main id="main" className="inside"><article>
 <Container><div className="insideTitle"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></div></Container>
 <div className="policyIndex">{content.sections.map(s=><a key={s.id} href={'#'+s.id}>{s.title}</a>)}</div>
{content.sections.map(s=><Section id={s.id} key={s.id} title={s.title} band={s.id==='your-files'}>{s.body}</Section>)}
 </article></main><SiteFooter config={config}/></>;
}
