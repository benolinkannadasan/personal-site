import {syncWorkbook} from './content-workbook.mjs';
import {refreshSubstack} from './substack.mjs';
import {cp,mkdir,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
await syncWorkbook();
await refreshSubstack();
const out=path.join(root,'dist');
await mkdir(out,{recursive:true});
for(const file of ['index.html','styles.css','theme.css','app.js','assets','content'])await cp(path.join(root,file),path.join(out,file),{recursive:true});
// Publish reader assets and current feed only; exclude agent instructions, plans and audit logs.
const feedOut=path.join(out,'feed');
await mkdir(feedOut,{recursive:true});
for(const file of ['index.html','reader.css','reader.js','feed-config.json','feed.json','following.csv'])await cp(path.join(root,'feed',file),path.join(feedOut,file));
console.log('Built static website in '+out);
