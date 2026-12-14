// Shared by archive builder and offline viewer. All remote content stays plain text.
function parseOfficial(doc,heroes) {
 const {title,posted,url,body}=doc;
 if(!/^https:\/\/lol\.qq\.com\/gicp\/news\/410\/\d+\.html$/.test(url)||!/^\d{4}-\d\d-\d\d$/.test(posted))throw Error('公告地址或日期异常');
 const entities={nbsp:' ',emsp:'　',rarr:'→',rArr:'⇒',ndash:'–',ldquo:'“',rdquo:'”',mdash:'—',amp:'&',middot:'·',bull:'•',copy:'©',hellip:'…',gt:'>',times:'×',divide:'÷',rsquo:'’',deg:'°',lt:'<',le:'≤',beta:'β'};
 function plain(html){
  return html.replace(/<!--[\s\S]*?-->/g,'').replace(/<br\b[^>]*>|<\/(?:p|li|div|blockquote|h[1-6]|tr)>/gi,'\n')
    .replace(/<[^>]+>/g,'').replace(/&(#x[\da-fA-F]+|#\d+|[a-zA-Z]+);/g,(m,s)=>s[0]==='#'?String.fromCodePoint(Number(s.slice(1).replace(/^x/,'0x'))):Object.hasOwn(entities,s)?entities[s]:m)
    .split(/\r?\n/).map(x=>x.trim()).filter(Boolean).join('\n');
 }
 const intro=plain(body.slice(Math.max(0,body.indexOf('art-time')),body.search(/<h3\b/i))).replace(/\s+/g,'');
 const versionText=intro.includes('发布25.3+4版本')?'25.3+25.4':title.match(/^(\d+\.\d+b?(?:[+&＆]\d+\.\d+)?)版/)?.[1] || intro.match(/发布(\d+\.\d+)版本/)?.[1];
 if(!versionText)throw Error('无法识别版本');
 const numbers=versionText.split(/[+&＆]/).map(v=>v.replace(/^15\./,'25.').replace(/\.0+(\d)/,'.$1'));
 const v=numbers.at(-1);
 const maintenance=intro.match(/(?:将在|将于)(\d{1,2})月(\d{1,2})日/);
 const date=maintenance?[posted.slice(0,4),...maintenance.slice(1).map(n=>n.padStart(2,'0'))].join('-'):'';
 const validDate=date&&Math.abs(Date.parse(date)-Date.parse(posted))<=7*86400000;
 const meta={date:validDate?date:posted,kind:validDate?'国服更新':'国服公告',url,posted,versionText,numbers};
 const entries={},unmatched=[];
 const names=Object.entries(heroes).map(([id,h])=>[id,h.name,h.title.replace(/[\s·]/g,'')]);
 const sections=body.replace(/<p\b[^>]*>\s*<img[^>]+width="60"[^>]*>([^<]{1,25})<\/p>/gi,'<h4>$1</h4>').split(/<h3\b[^>]*>/i).slice(1);
 for(const section of sections){
  const heading=plain(section.split(/<\/h3>/i)[0]);
  const single=names.find(([,a,b])=>[a+b,b+'大型更新'].includes(heading.replace(/[\s·]/g,'')));
  if(single&&!section.includes('<h4')&&plain(section).length>heading.length+10){
   entries[single[0]]=plain(section);
   continue;
  }
  if(!['英雄','打野英雄','大型玩法改动','小型玩法改动','单纯增强','单纯削弱','阿卡丽&派克',
   '简单改动','攻击速度改动','简单改动(纯增强&削弱)','季前赛英雄调整','纯英雄数值改动','近战辅助调整',
   '其它英雄改动','打野英雄改动','惩戒和终极技能召唤物','10.3版本内更新','卡莉丝塔，奥恩& 瑟庄妮',
   '中型更新跟进调整'].includes(heading))continue;
  const chunks=section.split(/<h4\b[^>]*>/i).slice(1);
  for(const chunk of chunks){
   const [head,content]=chunk.split(/<\/h4>/i);
   if(!content)continue;
   const name=plain(head).replace(/[\s·]/g,'');
   const found=names.filter(([,a,b])=>name.includes(a)||name===b||b.length>1&&name.endsWith(b));
   const id=found.length===1?found[0][0]:found.find(([,a,b])=>name.includes(a+b))?.[0];
   if(!id){unmatched.push(name);continue}
   const text=plain(content.split(/<\/article>|<script\b|<!--\s*文章结束/i)[0]);
   if(!text||text.length>7000||text.includes('\ufffd'))continue;
   const block=plain(head)+'\n'+text;
   entries[id]=entries[id]?entries[id]+'\n'+block:block;
  }
 }
 if(!Object.keys(entries).length)throw Error('没有识别出英雄段落');
 return {v,meta,entries,unmatched,tags:doc.tags||{}};
}
function mergeOfficial(db,report){
 const {v,meta,entries}=report;
 db.patches[v]={...db.patches[v],...meta};
 for(const [id,original] of Object.entries(entries)){
  const history=db.heroes[id].history;
  const matches=history.filter(p=>meta.numbers.includes(p.v));
  const rows=matches.flatMap(p=>p.rows);
  const tag=report.tags[id];
  const type=['增强','削弱','调整'].includes(tag)?tag:matches.length===1?matches[0].type:'未分类';
  db.heroes[id].history=history.filter(p=>!matches.includes(p));
  db.heroes[id].history.push({v,type,rows,original});
 }
}
function sortHistory(db){
 const date=v=>db.patches[v].date;
 const byVersion=(a,b)=>date(b).localeCompare(date(a))||b.localeCompare(a,undefined,{numeric:true});
 db.patches=Object.fromEntries(Object.keys(db.patches).sort(byVersion).map(v=>[v,db.patches[v]]));
 for(const h of Object.values(db.heroes))h.history.sort((a,b)=>byVersion(a.v,b.v));
}
if(typeof module!=='undefined')module.exports={parseOfficial,mergeOfficial,sortHistory};
