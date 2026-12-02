import {writeFile} from 'node:fs/promises';
const urls=['https://example.com','https://x.com/KartiPC','https://x.com/karpathy','https://x.com/KartiPC/status/2128085308658860094'];
const results=[];
for(const url of urls){
  const started=Date.now();
  try{
    const response=await fetch(url,{signal:AbortSignal.timeout(20000),redirect:'follow'});
    const html=await response.text(),decoded=html.replaceAll('\\"','"');
    results.push({url,server:response.headers.get('server'),cf_mitigated:response.headers.get('cf-mitigated'),has_cloudflare_challenge:html.includes('/cdn-cgi/challenge-platform/')||html.includes('_cf_chl_opt'),status:response.status,final_url:response.url,bytes:Buffer.byteLength(html),elapsed_ms:Date.now()-started,title:html.match(/<title>([\s\S]*?)<\/title>/i)?.[1]||null,has_post_text:decoded.includes('"full_text"'),has_expected_post:html.includes('2128085308658860094'),has_expected_text:html.includes('Devakottai'),has_challenge:/captcha|verify you are human|access denied|just a moment/i.test(html)});
  }catch(error){results.push({url,error:error.message,cause:error.cause?.message||null,elapsed_ms:Date.now()-started});}
}
const report={tested_at:new Date().toISOString(),environment:process.env.GITHUB_ACTIONS?'github-actions':'local',authenticated:false,results};
await writeFile('x-access-probe.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
console.log('PUBLIC_X_CONTENT_ACCESS='+String(results.filter(r=>r.url.includes('x.com/')).every(r=>r.status===200&&r.has_post_text)));
