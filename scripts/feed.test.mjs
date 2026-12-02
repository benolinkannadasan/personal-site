import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {canonicalPost,normalizePost,makePlan,validateConfig,classify,mergeFeed,applyCollection} from './feed-core.mjs';
const c=JSON.parse(await readFile(new URL('../feed/feed-config.json',import.meta.url),'utf8'));
const now=new Date('2026-12-02T14:00:00Z');
const old={version:1,updated_at:'2026-12-02T12:00:00.000Z',items:[]};
function fixture(changes={}){
  return {url:'https://x.com/karpathy/status/123',handle:'karpathy',summary:'Synthetic test fixture about AI, not a real post.',published_at:'2026-12-02T10:00:00Z',timestamp_evidence:'Synthetic test fixture date',retrieved_at:'2026-12-02T12:00:00Z',post_type:'unknown',evidence:{method:'browser',source_url:'https://x.com/karpathy/status/123',excerpt:'Synthetic test fixture about AI.'},...changes};
}
function input(plan,record=fixture(),status='partial'){
 const group=plan.groups.find(g=>g.handles.includes('karpathy'));
 return {items:[record],run:{status,note:'Synthetic fixture collection',groups:[{id:group.id,status:'searched',evidence_ref:'test-fixture'}]}};
}
test('registry and plan preserve every one of the 639 accounts',()=>{
 assert.equal(validateConfig(c).accounts.length,639);
 const p=makePlan(c,now);assert.equal(p.groups.length,80);
 assert.equal(new Set(p.groups.flatMap(g=>g.handles)).size,639);
});
test('duplicate handles rejected case-insensitively',()=>{const copy=structuredClone(c);copy.accounts.push({...copy.accounts[0],handle:copy.accounts[0].handle.toUpperCase()});assert.throws(()=>validateConfig(copy));});
test('normalise X and Twitter links to one post identity',()=>{assert.equal(canonicalPost('https://twitter.com/karpathy/status/123?s=20').url,'https://x.com/karpathy/status/123');});
test('reject lookalike hosts, credentials and non-post URLs',()=>{for(const u of ['javascript:alert(1)','https://x.com.evil.test/karpathy/status/123','https://user@x.com/karpathy/status/123','https://x.com/karpathy'])assert.throws(()=>canonicalPost(u));});
test('publication date requires evidence; retrieval is not publication',()=>{assert.throws(()=>normalizePost(fixture({timestamp_evidence:null}),c,now));const p=normalizePost(fixture({published_at:null,timestamp_evidence:null}),c,now);assert.equal(p.published_at,null);});
test('author and evidence must match the verified permalink',()=>{assert.throws(()=>normalizePost(fixture({handle:'sama'}),c,now));assert.throws(()=>normalizePost(fixture({evidence:{method:'browser',source_url:'https://x.com/karpathy/status/456',excerpt:'fixture'}}),c,now));});
test('search records need query and retrieval reference',()=>{const p=fixture();p.evidence.method='public-web-search';assert.throws(()=>normalizePost(p,c,now));});
test('future dates are rejected',()=>{assert.throws(()=>normalizePost(fixture({published_at:'2030-01-01T10:00:00Z'}),c,now));});
test('casual content is preserved in Elsewhere',()=>{assert.deepEqual(classify('My coffee went cold.',c),['elsewhere']);assert.equal(mergeFeed(old,[fixture({summary:'My coffee went cold.',evidence:{method:'browser',source_url:'https://x.com/karpathy/status/123',excerpt:'My coffee went cold.'}})],c,now).items.length,1);});
test('AI matches a word, not a substring in ordinary words',()=>{assert.ok(!classify('train rain chair',c).includes('tech'));assert.ok(classify('AI systems',c).includes('tech'));});
test('duplicate URL variants merge and undated posts sort separately',()=>{const a=fixture(),b=fixture({url:'https://twitter.com/karpathy/status/123'}),u=fixture({url:'https://x.com/karpathy/status/456',published_at:null,timestamp_evidence:null,evidence:{method:'browser',source_url:'https://x.com/karpathy/status/456',excerpt:'fixture'}});const f=mergeFeed(old,[u,a,b],c,now);assert.equal(f.items.length,2);assert.equal(f.items[1].published_at,null);});
test('blocked collection preserves last good content and update time',()=>{const plan=makePlan(c,now);const previous=mergeFeed(old,[fixture()],c,now);const f=applyCollection(previous,{items:[],run:{status:'blocked',note:'Source unavailable',groups:[]}},plan,c,now);assert.deepEqual(f.items,previous.items);assert.equal(f.updated_at,previous.updated_at);});
test('partial collection cannot claim complete coverage',()=>{const plan=makePlan(c,now);assert.throws(()=>applyCollection(old,input(plan,fixture(),'completed'),plan,c,now));const f=applyCollection(old,input(plan),plan,c,now);assert.equal(f.last_run.attempted_accounts,8);assert.equal(f.last_run.exhaustive,false);});
test('old posts outside lookback, altered plans and expired plans are rejected',()=>{const plan=makePlan(c,now);assert.throws(()=>applyCollection(old,input(plan,fixture({published_at:'2026-11-20T10:00:00Z'})),plan,c,now));const altered=structuredClone(plan);altered.groups[0].handles=[];assert.throws(()=>applyCollection(old,input(plan),altered,c,now));assert.throws(()=>applyCollection(old,input(plan),plan,c,new Date('2026-12-05T14:00:00Z')));});
test('invalid batch leaves the old feed object unchanged',()=>{const plan=makePlan(c,now),before=JSON.stringify(old),bad=input(plan,fixture({handle:'notinregistry'}));assert.throws(()=>applyCollection(old,bad,plan,c,now));assert.equal(JSON.stringify(old),before);});
test('reader markup and script agree on referenced element IDs',async()=>{const html=await readFile(new URL('../feed/index.html',import.meta.url),'utf8'),js=await readFile(new URL('../feed/reader.js',import.meta.url),'utf8');const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);for(const m of js.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1]),'Missing element '+m[1]);});
