// Never run a download or use a remote URL from the response.
const appVersion='1.0.0';
const repository='LuckyBoy-Eran/RiftPatchbook';
const releasePage='https://github.com/'+repository+'/releases/latest';
function newer(tag){
 const m=/^v?(\d{1,6})\.(\d{1,6})\.(\d{1,6})$/.exec(tag);
 if(!m)return false;
 const local=appVersion.split('.').map(Number);
 for(let i=0;i<3;i++){
  const delta=Number(m[i+1])-local[i];
  if(delta)return delta>0;
 }
 return false;
}
async function checkRelease(initial=false){
 const status=$('software'),button=$('checkRelease'),banner=$('upgrade');
 if(button.disabled)return;
 button.disabled=true;
 status.textContent='正在检查软件更新…';
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),6500);
 try{
  let release;
  if(initial===true&&live?.releaseTag)release={tag_name:live.releaseTag};
  else{
  const res=await fetch('https://api.github.com/repos/'+repository+'/releases/latest',
    {cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:abort.signal});
  if(!res.ok)throw Error();
  release=await res.json();
  }
  if(release.draft||release.prerelease||!/^v?\d{1,6}\.\d{1,6}\.\d{1,6}$/.test(release.tag_name))throw Error();
  const available=newer(release.tag_name);
  status.textContent=available?'有新版 '+release.tag_name:'已是最新版';
  banner.hidden=!available;
  if(available)$('updateText').textContent='发现软件新版 '+release.tag_name+'，当前 v'+appVersion;
 }catch{banner.hidden=true;status.textContent='软件版本检查失败，可前往 GitHub 查看'}
 finally{clearTimeout(timer);button.disabled=false}
}
$('checkRelease').onclick=checkRelease;
$('dismiss').onclick=()=>$('upgrade').hidden=true;
$('program').textContent='峡谷档案 v'+appVersion;
$('version').textContent='软件 v'+appVersion;
$('releaseLink').href=$('goUpdate').href=releasePage;
checkRelease(true);
