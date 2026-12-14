const live=/*ONLINE*/null;
function update(){
 const status=document.getElementById('sync');
 const header=Object.keys(db.patches)[0];
 if(!live){
  status.textContent='内置资料截至 '+header+'　·　请打开「英雄版本查询.exe」联网更新';
  return;
 }
 const warnings=new Set(live.issues),pending=[];
 const roster={...db.heroes};
 for(const c of live.roster||[]){
  if(!/^[a-zA-Z][a-zA-Z0-9]{1,35}$/.test(c.alias)||!c.name||!c.title||Object.hasOwn(roster,c.alias))continue;
  if(Object.keys(roster).some(id=>id.toLowerCase()===c.alias.toLowerCase()))continue;
  roster[c.alias]={name:c.name,title:c.title,initials:'',keys:[c.alias,c.title,c.name,...(c.keywords||'').split(',')],history:[]};
 }
 let hits=0;
 for(const doc of [...live.docs].reverse()){
  try{
   const report=parseOfficial(doc,roster);
   const previous=Object.entries(db.heroes).filter(([,h])=>h.history.some(p=>p.v===report.v&&p.original));
   if(previous.some(([id])=>!report.entries[id]))warnings.add('新版正文与已收录名单有差异，请核对公告');
   if(report.unmatched.length)warnings.add('有未匹配的小标题，请核对公告');
   for(const id in report.entries)if(!Object.hasOwn(db.heroes,id))db.heroes[id]=roster[id];
   mergeOfficial(db,report);hits++;
  }catch{
   warnings.add('公告未能完整解析');
   if(/^https:\/\/lol\.qq\.com\/gicp\/news\/410\/\d+\.html$/.test(doc.url))pending.push(doc);
  }
 }
 sortHistory(db);
 if(!hits)warnings.add('尚未确认最新版本');
 status.className=warnings.size?'warn':'ok';
 status.textContent=(warnings.size?[...warnings].join(' · '):'已核对腾讯官网')+'　·　当前收录 '+Object.keys(db.patches)[0]+'　·　'+live.checkedAt;
 for(const doc of pending){
  const a=document.createElement('a');a.href=doc.url;a.textContent=' 查看 '+doc.title+' ↗';a.rel='noopener noreferrer';a.target='_blank';status.append(a);
 }
}
update();
