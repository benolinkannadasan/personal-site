import {readFile,writeFile,rename,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {validateConfig,makePlan,applyCollection,normalizePost} from './feed-core.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),dir=path.join(root,'feed');
const json=async name=>JSON.parse(await readFile(name,'utf8'));
const config=validateConfig(await json(path.join(dir,'feed-config.json')));
const [cmd,...args]=process.argv.slice(2);
try{
  if(cmd==='plan'){
    const output=args[0]||path.join(dir,'collection-plan.json'),plan=makePlan(config);
    await writeFile(output,JSON.stringify(plan,null,2)+'\n');
    console.log(plan.account_count+' accounts in '+plan.groups.length+' discovery groups: '+output);
  }else if(cmd==='check'){
    const feed=await json(path.join(dir,'feed.json'));
    if(feed.version!==1||!Array.isArray(feed.items)||!feed.last_run)throw Error('Invalid feed');
    for(const post of feed.items)normalizePost(post,config);
    if(new Set(feed.items.map(p=>p.id)).size!==feed.items.length)throw Error('Duplicate post IDs');
    console.log('Feed valid: '+config.accounts.length+' accounts; '+feed.items.length+' verified posts');
  }else if(cmd==='ingest'){
    if(args.length!==2)throw Error('Usage: feed.mjs ingest collection.json plan.json');
    const input=await json(args[0]),plan=await json(args[1]),old=await json(path.join(dir,'feed.json'));
    const next=applyCollection(old,input,plan,config);
    await mkdir(path.join(dir,'runs'),{recursive:true});
    const stamp=new Date().toISOString().replace(/[:.]/g,'-');
    await writeFile(path.join(dir,'runs',stamp+'.json'),JSON.stringify({plan,input},null,2)+'\n',{flag:'wx'});
    const temp=path.join(dir,'feed.next.json');
    await writeFile(temp,JSON.stringify(next,null,2)+'\n');await rename(temp,path.join(dir,'feed.json'));
    console.log('Saved '+next.items.length+' posts; run status '+next.last_run.status);
  }else throw Error('Commands: plan, check, ingest');
}catch(e){console.error(e.message);process.exitCode=1;}
