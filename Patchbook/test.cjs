const {chromium}=require('playwright');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const data=require('./history.json');
fs.mkdirSync(path.join(__dirname,'cache'),{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try{
 const ctx=await browser.newContext({offline:true,viewport:{width:1366,height:850}});
 const p=await ctx.newPage(),errors=[];
 p.setDefaultTimeout(4500);
 p.on('pageerror',e=>errors.push(e.message));
 const online=process.argv.includes('--online');
 await p.goto(pathToFileURL(path.resolve(__dirname,online?'cache/online/英雄版本查询.html':'../英雄版本查询.html')).href);
 assert.deepEqual(errors,[]);
 if(online)assert.match(await p.innerText('#sync'),/已核对腾讯官网/);
 assert.equal(await p.locator('.raw').first().textContent(),data.heroes.Camille.history[0].original.replaceAll('\n',''));
 const shot=name=>p.screenshot({path:path.join(__dirname,'cache',name+'.png')});
 await shot('desktop');
 assert.equal(await p.locator('.pick').count(),173);
 const results=await p.evaluate(()=>{
 const out=[];
 for(const id of Object.keys(heroes)){
  choose(id);
  const check=()=>[...document.querySelectorAll('article')].map(a=>[a.querySelector('h2').innerText,a.querySelector('time').innerText,a.querySelector('.raw')?.textContent||a.querySelectorAll('.row').length]);
  const stats=[...document.querySelectorAll('.totals strong')].map(el=>Number(el.textContent));
  const first=check();$('all').click();out.push([id,first,check(),stats]);
 }
 return out;
 });
 for(const [id,first,all,stats] of results){
 const history=data.heroes[id].history;
 assert.deepEqual(stats,[history,history.slice(0,10)].flatMap(items=>['增强','削弱','调整','未分类'].map(t=>items.filter(p=>p.type===t).length)));
 const expected=data.heroes[id].history.map(r=>[r.original&&data.patches[r.v].numbers?.length>1?data.patches[r.v].numbers.join(' + '):r.v,data.patches[r.v].date,r.original?.replaceAll('\n','')||r.rows.length]);
 assert.deepEqual(first,expected.slice(0,10));assert.deepEqual(all,expected);
 }
 for(const [q,title] of [['诺手','诺克萨斯之手'],['ys','疾风剑豪'],['kaisa','虚空之女'],['烈娜塔','炼金男爵'],['qgy','青钢影']]){
  await p.fill('#search',q);await p.press('#search','Enter');
  assert.ok((await p.innerText('h1')).startsWith(title),q+': '+await p.innerText('h1'));
 }
 await p.click('[data-range="1"][data-t="削弱"]');
 assert.equal(await p.locator('article').count(),data.heroes.Camille.history.slice(0,10).filter(p=>p.type==='削弱').length);
 await p.click('[data-range="0"][data-t="削弱"]');
 assert.equal(await p.locator('article').count(),data.heroes.Camille.history.filter(p=>p.type==='削弱').length);
 await p.selectOption('#skill','W');await p.selectOption('#type','削弱');
 const count=await p.locator('article').count();
 assert.ok(count>0);
 assert.equal(count,await p.locator('article:has(.badge[data-t="削弱"])').count());
 assert.equal(await p.evaluate(()=>result.every(r=>hasSkill(r,'W'))),true);
 const dl=p.waitForEvent('download');await p.click('#download');
 const file=await dl,txt=fs.readFileSync(await file.path(),'utf8');
 assert.equal(txt.trim().split('\r\n').length,1+await p.locator('.row,.raw').count());
 assert.ok(txt.includes('国服公告原文'));
 await p.click('.top .info');assert.ok(await p.isVisible('dialog'));await p.press('body','Escape');
 await p.setViewportSize({width:390,height:844});
 await p.click('#mobile');await p.fill('#search','卡莎');await p.locator('.pick').first().click();
 await shot('mobile');
 for(const width of [320,390,600,625,880,900,1080,1366]){
 await p.setViewportSize({width,height:810});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),String(width));
 }
 if(process.argv.includes('--simulate')){
  await p.goto(pathToFileURL(path.resolve(__dirname,'cache/simulation/英雄版本查询.html')).href);
  await p.evaluate(()=>choose('Kennen'));
  assert.match(await p.innerText('#sync'),/已核对腾讯官网.*27\.1/);
  assert.equal(await p.locator('h2').first().textContent(),'27.1');
  assert.equal(await p.locator('time').first().textContent(),'2027-01-07');
  assert.equal(await p.locator('.badge').first().textContent(),'增强');
  assert.equal(await p.locator('.raw').first().textContent(),'狂暴之心 凯南测试：40 ⇒ 50Q - 试验');
  await p.goto(pathToFileURL(path.resolve(__dirname,'cache/disconnected/英雄版本查询.html')).href);
  assert.match(await p.innerText('#sync'),/官网目录连接失败/);
  assert.equal(await p.locator('#sync').getAttribute('class'),'warn');
 }
 await p.evaluate(async()=>{
  for(const [tag,show] of [['v1.0.0',false],['v0.9.9',false],['v1.10.0',true],['v2.0.0-beta',false]]){
   window.fetch=async()=>({ok:true,json:async()=>({tag_name:tag})});
   await checkRelease();
   if(show===$('upgrade').hidden)throw Error(tag);
  }
 });
 assert.deepEqual(errors,[]);console.log('PASS',results.length,'heroes, totals, recent and full history, search, filter, export, dialog, mobile, software updates.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
