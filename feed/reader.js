const $=id=>document.getElementById(id);
const labels={all:'All posts',sports:'Football',politics:'Politics & society',tech:'AI & data',econ:'Economics & markets',startups:'Indian startups',elsewhere:'Elsewhere'};
let config,feed,topic='all',limit=30,accountLimit=60;
const date=new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'numeric',minute:'2-digit'});
function node(tag,text,cls){const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;}
function safePost(p){try{const u=new URL(p.url);return u.protocol==='https:'&&u.hostname==='x.com'&&/^\/[A-Za-z0-9_]+\/status\/\d+$/.test(u.pathname);}catch{return false;}}
function link(text,url){const e=node('a',text);e.href=url;e.target='_blank';e.rel='noopener noreferrer';return e;}
function render(){
  const q=$('search').value.trim().toLowerCase().replace(/^@/,'');
  const filtered=feed.items.filter(p=>safePost(p)&&(topic==='all'||p.topics.includes(topic))&&(!q||(p.summary+' '+p.handle).toLowerCase().includes(q)));
  $('feed-heading').textContent=labels[topic];$('posts').replaceChildren();let unknown=false;
  for(const p of filtered.slice(0,limit)){
    if(!p.published_at&&!unknown){$('posts').append(node('h3','Publication date not verified','date-heading'));unknown=true;}
    const article=node('article',null,'card'),head=node('div',null,'card-head'),who=link('@'+p.handle,'https://x.com/'+p.handle);who.className='handle';
    head.append(who,node('span',p.published_at?date.format(new Date(p.published_at)):'Found '+date.format(new Date(p.retrieved_at)),'post-time'));
    article.append(head,node('p',p.summary));
    const foot=node('div',null,'card-footer');for(const t of p.topics)foot.append(node('span',labels[t],'tag'));
    foot.append(link('Read original',p.url),node('span',p.post_type==='unknown'?'Post type unverified':p.post_type));article.append(foot);
    const evidence=node('details',null,'evidence');evidence.append(node('summary','Source & evidence'),node('p',p.evidence.excerpt),node('p','Retrieved via '+p.evidence.method+'. '+(p.timestamp_evidence||'Publication date unavailable.')));article.append(evidence);$('posts').append(article);
  }
  $('empty').hidden=filtered.length>0;
  $('empty').replaceChildren(node('p',feed.items.length?'No posts match this view.':'Your circle is ready. The first collection isn’t.','empty-title'),node('p',feed.items.length?'Try another topic or search.':'All '+config.accounts.length+' accounts are registered. The first retrieval test was blocked, so there are no posts to show yet.','empty-body'));
  $('load-more').hidden=filtered.length<=limit;$('end-note').hidden=!filtered.length||filtered.length>limit;
  for(const b of document.querySelectorAll('[data-topic]'))b.setAttribute('aria-pressed',String(b.dataset.topic===topic));
}
function accounts(){
  const q=$('account-search').value.toLowerCase().replace(/^@/,'');const rows=config.accounts.filter(a=>a.handle.toLowerCase().includes(q));
  $('account-grid').replaceChildren(...rows.slice(0,accountLimit).map(a=>link('@'+a.handle,'https://x.com/'+a.handle)));
  $('directory-count').textContent=rows.length+' accounts'+(q?' matching your search':' · '+config.accounts.filter(a=>a.enabled).length+' enabled for collection');$('accounts-more').hidden=rows.length<=accountLimit;
}
async function boot(){
  const responses=await Promise.all(['feed-config.json','feed.json'].map(x=>fetch(x,{cache:'no-store'})));
  if(responses.some(r=>!r.ok))throw Error('Feed files could not be loaded');
  [config,feed]=await Promise.all(responses.map(r=>r.json()));
  $('account-count').textContent=config.accounts.filter(a=>a.enabled).length;$('post-count').textContent=feed.items.length;
  $('last-update').textContent=feed.updated_at?date.format(new Date(feed.updated_at)):'Not collected yet';
  const run=feed.last_run;$('status-note').textContent=run.note;$('coverage-text').textContent=run.attempted_accounts+' of '+run.total_accounts+' accounts included in retrieval attempts. This is not a complete timeline check.';
  for(const s of run.checks||[])$('coverage-notes').append(node('li',s));
  $('search').addEventListener('input',()=>{limit=30;render();});$('load-more').addEventListener('click',()=>{limit+=30;render();});
  $('topics').addEventListener('click',e=>{if(e.target.dataset.topic){topic=e.target.dataset.topic;limit=30;render();}});
  for(const [button,panel] of [['coverage-toggle','coverage'],['directory-toggle','directory']])$(button).addEventListener('click',()=>{$(panel).hidden=!$(panel).hidden;$(button).setAttribute('aria-expanded',String(!$(panel).hidden));if(panel==='directory'&&!$(panel).hidden){accounts();$(panel).scrollIntoView({behavior:'smooth',block:'start'});}});
  $('account-search').addEventListener('input',()=>{accountLimit=60;accounts();});$('accounts-more').addEventListener('click',()=>{accountLimit+=60;accounts();});render();
}
boot().catch(e=>{$('error').hidden=false;$('error').textContent='The feed could not be loaded. '+e.message;});
