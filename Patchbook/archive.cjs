const fs=require('node:fs'),{parseOfficial,mergeOfficial,sortHistory}=require('./official.js');
process.chdir(__dirname);
const db=JSON.parse(fs.readFileSync('cache/base.json','utf8'));
const news=JSON.parse(fs.readFileSync('cache/news.json','utf8'));
const decoder=new TextDecoder('gb18030');
const used=new Set();
for(const [key,[title,posted,url]] of Object.entries(news)){
 const body=decoder.decode(fs.readFileSync('cache/news/'+key+'.html'));
 try {
  const report=parseOfficial({title,posted,url,body},db.heroes);
  if(report.unmatched.length)console.log(report.v,report.unmatched.join(' '));
  if(used.has(report.v))throw Error('重复版本 '+report.v);
  used.add(report.v);
  mergeOfficial(db,report);
 }catch(e){console.log(title.slice(0,10),e.message)}
}
sortHistory(db);
const records=Object.values(db.heroes).flatMap(h=>h.history);
console.log(used.size,records.length,records.filter(p=>p.original).length,records.filter(p=>p.original&&!p.rows.length).length);
fs.writeFileSync('history.json',JSON.stringify(db));
