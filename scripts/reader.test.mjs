import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
const script=await readFile(new URL('../feed/reader.js',import.meta.url),'utf8');
const html=await readFile(new URL('../feed/index.html',import.meta.url),'utf8');
const config=JSON.parse(await readFile(new URL('../feed/feed-config.json',import.meta.url),'utf8'));
class Element{
  constructor(tag='div'){this.tag=tag;this.children=[];this.attributes={};this.events={};this.dataset={};this.hidden=false;this.value='';this._text='';}
  set textContent(v){this._text=String(v);this.children=[];}
  get textContent(){return this._text+this.children.map(c=>c.textContent).join('');}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this._text='';this.children=children;}
  setAttribute(k,v){this.attributes[k]=v;}
  addEventListener(k,fn){this.events[k]=fn;}
  scrollIntoView(){}
  emit(k,event={}){this.events[k]?.(event);}
}
function fixture(id='123',summary='A synthetic AI test fixture',topics=['tech']){
 return {id,handle:'karpathy',url:'https://x.com/karpathy/status/'+id,summary,topics,published_at:'2026-12-02T10:00:00Z',retrieved_at:'2026-12-02T12:00:00Z',timestamp_evidence:'synthetic test timestamp',post_type:'unknown',evidence:{method:'browser',excerpt:'synthetic fixture'}};
}
async function boot(items=[]){
 const elements=new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
 for(const m of html.matchAll(/<[^>]*\bid="([^"]+)"[^>]*\bhidden[^>]*>/g))elements.get(m[1]).hidden=true;
 const buttons=['all','sports','politics','tech','econ','startups','elsewhere'].map(topic=>{const e=new Element('button');e.dataset.topic=topic;return e;});
 const feed={items,updated_at:null,last_run:{note:'Synthetic blocked fixture',attempted_accounts:3,total_accounts:639,checks:['Synthetic check']}};
 const context={document:{getElementById:id=>elements.get(id),createElement:tag=>new Element(tag),querySelectorAll:()=>buttons},URL,Intl,fetch:async url=>({ok:true,json:async()=>JSON.parse(JSON.stringify(url==='feed-config.json'?config:feed))})};
 vm.runInNewContext(script,context);
 for(let i=0;i<4;i++)await new Promise(resolve=>setImmediate(resolve));
 assert.equal(elements.get('error').hidden,true,elements.get('error').textContent);
 return {get:id=>elements.get(id),buttons};
}
test('empty feed shows honest blocked status and all 639 registered accounts',async()=>{const ui=await boot();assert.equal(ui.get('account-count').textContent,'639');assert.equal(ui.get('post-count').textContent,'0');assert.match(ui.get('empty').textContent,/first collection/i);assert.equal(ui.get('end-note').hidden,true);});
test('coverage panel toggles with accessible state',async()=>{const ui=await boot();ui.get('coverage-toggle').emit('click');assert.equal(ui.get('coverage').hidden,false);assert.equal(ui.get('coverage-toggle').attributes['aria-expanded'],'true');assert.match(ui.get('coverage-text').textContent,/3 of 639/);});
test('handle search accepts @handle and bare handle',async()=>{const ui=await boot([fixture()]);for(const query of ['@karpathy','karpathy']){ui.get('search').value=query;ui.get('search').emit('input');assert.equal(ui.get('posts').children.length,1);assert.equal(ui.get('empty').hidden,true);}});
test('topic selection filters posts while All posts preserves them',async()=>{const ui=await boot([fixture(),fixture('456','Coffee fixture',['elsewhere'])]);ui.get('topics').emit('click',{target:ui.buttons.find(b=>b.dataset.topic==='tech')});assert.equal(ui.get('posts').children.length,1);assert.equal(ui.buttons.find(b=>b.dataset.topic==='tech').attributes['aria-pressed'],'true');ui.get('topics').emit('click',{target:ui.buttons[0]});assert.equal(ui.get('posts').children.length,2);});
test('finite post pagination loads the next page',async()=>{const ui=await boot(Array.from({length:31},(_,i)=>fixture(String(100+i))));assert.equal(ui.get('posts').children.length,30);assert.equal(ui.get('load-more').hidden,false);ui.get('load-more').emit('click');assert.equal(ui.get('posts').children.length,31);assert.equal(ui.get('load-more').hidden,true);});
test('account directory searches and paginates all 639 accounts',async()=>{const ui=await boot();ui.get('directory-toggle').emit('click');assert.equal(ui.get('account-grid').children.length,60);ui.get('accounts-more').emit('click');assert.equal(ui.get('account-grid').children.length,120);ui.get('account-search').value='@KartiPC';ui.get('account-search').emit('input');assert.equal(ui.get('account-grid').children.length,1);assert.equal(ui.get('account-grid').children[0].textContent,'@KartiPC');});
test('post contents stay text and off-site post URLs are excluded',async()=>{const dangerous=fixture('123','<img src=x onerror=alert(1)>');const ui=await boot([dangerous,{...fixture('456'),url:'https://evil.test/karpathy/status/456'}]);assert.equal(ui.get('posts').children.length,1);const article=ui.get('posts').children[0];assert.equal(article.children[1].tag,'p');assert.equal(article.children[1].textContent,dangerous.summary);});
