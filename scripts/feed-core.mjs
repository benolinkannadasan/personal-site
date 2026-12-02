export const TOPICS=['sports','politics','tech','econ','startups','elsewhere'];
export function validateConfig(c){
  if(c.version!==1||!Array.isArray(c.accounts)||!c.accounts.length||c.filtering!=='none')throw Error('Invalid registry or filtering');
  const seen=new Set();
  for(const a of c.accounts){const key=a.handle?.toLowerCase();if(!/^[A-Za-z0-9_]{1,15}$/.test(a.handle)||seen.has(key)||typeof a.enabled!=='boolean')throw Error('Invalid or duplicate handle');seen.add(key);}
  if(!Number.isInteger(c.lookback_hours)||c.lookback_hours<1||c.lookback_hours>168||!Number.isInteger(c.retention_days)||c.retention_days<1)throw Error('Invalid time window');
  if(c.topics.length!==5||new Set(c.topics.map(t=>t.id)).size!==5)throw Error('Invalid topics');
  for(const t of c.topics)if(!TOPICS.includes(t.id)||t.id==='elsewhere'||!Array.isArray(t.terms))throw Error('Invalid topic');
  return c;
}
export function canonicalPost(value){
  const u=new URL(value);
  if(u.protocol!=='https:'||!['x.com','www.x.com','twitter.com','www.twitter.com'].includes(u.hostname.toLowerCase())||u.username||u.password)throw Error('Expected an HTTPS X post');
  const m=u.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:\/(?:photo|video)\/\d+)?\/?$/);
  if(!m)throw Error('Expected author-specific permalink');
  return {id:m[2],handle:m[1],url:'https://x.com/'+m[1]+'/status/'+m[2]};
}
export function iso(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(value)||!Number.isFinite(Date.parse(value)))throw Error('Expected ISO timestamp with timezone');
  return new Date(value).toISOString();
}
export function classify(text,c){
  const words=text.toLowerCase();
  const tags=c.topics.filter(t=>t.terms.some(term=>{
    const escaped=term.toLowerCase().replace(/[.*+?^$()|[\]\\{}]/g,'\\$&');
    return new RegExp('(^|[^a-z0-9])'+escaped+'([^a-z0-9]|$)','u').test(words);
  })).map(t=>t.id);
  return tags.length?tags:['elsewhere'];
}
export function normalizePost(r,c,now=new Date()){
  const p=canonicalPost(r.url);
  if(typeof r.handle!=='string'||r.handle.toLowerCase()!==p.handle.toLowerCase()||!c.accounts.some(a=>a.enabled&&a.handle.toLowerCase()===p.handle.toLowerCase()))throw Error('Unknown author or author mismatch');
  if(typeof r.summary!=='string'||!r.summary.trim()||r.summary.length>2500)throw Error('Missing or excessive summary');
  if(!['original','reply','quote','repost','unknown'].includes(r.post_type))throw Error('Invalid post type');
  const e=r.evidence;
  if(!e||!['browser','public-web-search'].includes(e.method)||typeof e.excerpt!=='string'||!e.excerpt.trim()||e.excerpt.length>10000)throw Error('Supporting evidence required');
  const ep=canonicalPost(e.source_url);
  if(ep.id!==p.id||ep.handle.toLowerCase()!==p.handle.toLowerCase())throw Error('Evidence permalink mismatch');
  if(e.method==='public-web-search'&&(!e.query||!e.source_ref))throw Error('Search query and reference required');
  const retrieved=iso(r.retrieved_at),published=r.published_at==null?null:iso(r.published_at);
  if(Date.parse(retrieved)>+now+300000||(published&&Date.parse(published)>+now+300000))throw Error('Future timestamp');
  if(published&&(typeof r.timestamp_evidence!=='string'||!r.timestamp_evidence.trim()))throw Error('Publication date requires evidence');
  return {...p,summary:r.summary.trim(),published_at:published,retrieved_at:retrieved,post_type:r.post_type,
    timestamp_evidence:r.timestamp_evidence||null,topics:classify(r.summary+' '+e.excerpt,c),
    evidence:{method:e.method,source_url:ep.url,excerpt:e.excerpt,query:e.query||null,source_ref:e.source_ref||null}};
}
export function registryKey(c){return c.accounts.filter(a=>a.enabled).map(a=>a.handle.toLowerCase()).sort().join(',');}
export function makePlan(c,now=new Date()){
  validateConfig(c);const active=c.accounts.filter(a=>a.enabled).map(a=>a.handle),groups=[];
  for(let i=0;i<active.length;i+=8){const handles=active.slice(i,i+8);groups.push({id:'group-'+String(groups.length+1).padStart(3,'0'),handles,query:'('+handles.map(h=>'site:x.com/'+h+'/status').join(' OR ')+')',recency_days:Math.ceil(c.lookback_hours/24)+1});}
  return {version:1,created_at:now.toISOString(),since:new Date(+now-c.lookback_hours*3600000).toISOString(),until:now.toISOString(),registry_key:registryKey(c),account_count:active.length,groups};
}
export function validateRun(run,plan){
  if(!run||!['partial','completed','blocked'].includes(run.status)||!Array.isArray(run.groups)||typeof run.note!=='string'||!run.note.trim())throw Error('Invalid run');
  const ids=new Set(plan.groups.map(g=>g.id)),seen=new Set();
  for(const g of run.groups){if(!ids.has(g.id)||seen.has(g.id)||!['searched','failed'].includes(g.status)||typeof g.evidence_ref!=='string'||!g.evidence_ref)throw Error('Invalid group result');seen.add(g.id);}
  if(run.status==='completed'&&(seen.size!==ids.size||run.groups.some(g=>g.status==='failed')))throw Error('Cannot claim all queries attempted');
  return run;
}
export function mergeFeed(previous,records,c,now=new Date()){
  const incoming=records.map(r=>normalizePost(r,c,now));
  const existing=(previous.items||[]).map(r=>normalizePost(r,c,now));
  const byId=new Map(existing.map(p=>[p.id,p]));
  for(const p of incoming)byId.set(p.id,p);
  const floor=+now-c.retention_days*86400000;
  const items=[...byId.values()].filter(p=>Date.parse(p.published_at||p.retrieved_at)>=floor);
  items.sort((a,b)=>a.published_at&&b.published_at?Date.parse(b.published_at)-Date.parse(a.published_at):a.published_at?-1:b.published_at?1:Date.parse(b.retrieved_at)-Date.parse(a.retrieved_at));
  return {...previous,version:1,timezone:c.timezone,updated_at:now.toISOString(),items};
}
export function applyCollection(previous,input,plan,c,now=new Date()){
  if(plan.registry_key!==registryKey(c))throw Error('Stale collection plan');
  const fresh=makePlan(c,new Date(iso(plan.created_at)));
  if(JSON.stringify(plan)!==JSON.stringify(fresh))throw Error('Altered collection plan');
  if(+now-Date.parse(plan.created_at)>24*3600000||Date.parse(plan.created_at)>+now+300000)throw Error('Expired collection plan');
  const run=validateRun(input.run,plan);
  if(!Array.isArray(input.items))throw Error('Missing items');
  const attempted=new Set(run.groups.flatMap(g=>plan.groups.find(x=>x.id===g.id).handles.map(h=>h.toLowerCase())));
  const checked=input.items.map(r=>normalizePost(r,c,now));
  if(checked.some(p=>!attempted.has(p.handle.toLowerCase())))throw Error('Post author not in attempted groups');
  if(checked.some(p=>p.published_at&&Date.parse(p.published_at)<Date.parse(plan.since)))throw Error('Post outside lookback window');
  if(run.status==='blocked'&&input.items.length)throw Error('Blocked collections cannot contain new posts');
  const next=run.status==='blocked'?JSON.parse(JSON.stringify(previous)):mergeFeed(previous,input.items,c,now);
  next.last_run={...run,attempted_at:now.toISOString(),attempted_accounts:attempted.size,total_accounts:plan.account_count,accounts_with_posts:new Set(checked.map(p=>p.handle.toLowerCase())).size,exhaustive:false};
  return next;
}
