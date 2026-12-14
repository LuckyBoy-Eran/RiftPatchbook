using System;
using System.IO;
using System.Linq;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;
using System.Reflection;

internal static class Update {
    public class Notice { public string sTitle {get;set;} public string sCreated {get;set;} public string sRedirectURL {get;set;} }
    public class Page { public Notice[] result {get;set;} }
    public class Feed { public Page data {get;set;} }
    public class Champion { public string alias {get;set;} public string name {get;set;} public string title {get;set;} public string keywords {get;set;} }
    public class Catalog { public Champion[] hero {get;set;} }
    static JavaScriptSerializer Json() { return new JavaScriptSerializer { MaxJsonLength=32*1024*1024 }; }
    internal static string Home=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"RiftPatchbook");
    static readonly Encoding Text=new UTF8Encoding(false);
    const string Baseline="2026-12-09";
    const string FeedUrl="https://apps.game.qq.com/cmc/zmMcnTargetContentList?page={0}&num=100&target=24&source=web_pc";
    const string HeroUrl="https://game.gtimg.cn/images/lol/act/img/js/heroList/hero_list.js";
    static byte[] Request(string url){
        var req=(HttpWebRequest)WebRequest.Create(url);
        req.AllowAutoRedirect=false;
        req.Timeout=9500;req.ReadWriteTimeout=9500;
        req.UserAgent="RiftPatchbook/1.0";
        req.AutomaticDecompression=DecompressionMethods.GZip|DecompressionMethods.Deflate;
        req.CachePolicy=new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
        using(var res=(HttpWebResponse)req.GetResponse()){
            if(res.StatusCode!=HttpStatusCode.OK)throw new IOException();
            using(var s=res.GetResponseStream())using(var m=new MemoryStream()){
                byte[] b=new byte[8192];int n;
                while((n=s.Read(b,0,b.Length))>0){
                    if(m.Length+n>2000000)throw new IOException();
                    m.Write(b,0,n);
                }
                return m.ToArray();
            }
        }
    }
    static string Article(byte[] b){
        string html=Text.GetString(b);
        if(!html.Contains("版本"))html=Encoding.GetEncoding(54936).GetString(b);
        int pos=html.IndexOf("art-time",StringComparison.Ordinal);
        if(pos<0||!html.Contains("<h3")||!html.Contains("版本"))throw new IOException();
        return html.Substring(pos);
    }
    // Only read the optional category badges. Never substitute third-party text for a notice.
    static Dictionary<string,string> Tags(string title,string body,Func<string,byte[]> get){
        var tags=new Dictionary<string,string>();
        if(body==null||Regex.IsMatch(title,@"\d[&＆+]\d"))return tags;
        var m=Regex.Match(title,@"^(\d+\.\d+)版本");
        if(!m.Success)m=Regex.Match(body,@"发布(\d+\.\d+)版本");
        if(!m.Success)return tags;
        string v=m.Groups[1].Value;
        try{
            string page=Text.GetString(get("https://soongi.top/zh-cn/patch-notes/"+v));
            if(!page.Contains("<title>"+v+" "))return tags;
            foreach(Match item in Regex.Matches(page,"id=\"patch-([a-zA-Z0-9]+)\".{0,1200}?>(增强|削弱|调整)</span></header>",RegexOptions.Singleline))
                tags[item.Groups[1].Value]=item.Groups[2].Value;
        }catch{ /* Category labels are optional. */ }
        return tags;
    }
    static void Save(string path,string text){
        string tmp=path+"."+Guid.NewGuid().ToString("N")+".tmp";
        File.WriteAllText(tmp,text,Text);
        if(File.Exists(path))File.Replace(tmp,path,null);else File.Move(tmp,path);
    }
    static string ReleaseTag(){
        const string path="https://github.com/LuckyBoy-Eran/RiftPatchbook/releases/";
        try{
            var req=(HttpWebRequest)WebRequest.Create(path+"latest");
            req.Method="HEAD";req.AllowAutoRedirect=false;
            req.UserAgent="RiftPatchbook/1.0";req.Timeout=4500;
            using(var res=(HttpWebResponse)req.GetResponse()){
                var location=new Uri(req.RequestUri,res.Headers["Location"]??"").AbsoluteUri;
                if(location.StartsWith(path+"tag/",StringComparison.OrdinalIgnoreCase)){
                    var tag=location.Substring((path+"tag/").Length);
                    if(Regex.IsMatch(tag,@"^v?\d+\.\d+\.\d+$"))return tag;
                }
            }
        }catch{ /* The browser can still check the public release API. */ }
        return null;
    }
    internal static string Render(Func<string,byte[]> get,bool checkSoftware=false){
        var release=Task.Run(()=>checkSoftware?ReleaseTag():null);
        var issues=new List<string>();
        var heroTask=Task.Run(()=>Json().Deserialize<Catalog>(Text.GetString(get(HeroUrl))).hero);
        var articles=new List<Notice>();
        bool complete=false;
        try {
            for(int i=1;i<=30;i++){
                var list=Json().Deserialize<Feed>(Text.GetString(get(String.Format(FeedUrl,i)))).data.result;
                if(list==null||list.Length==0)break;
                foreach(var item in list){
                    if(item.sCreated==null||item.sCreated.Length<10||String.CompareOrdinal(item.sCreated.Substring(0,10),Baseline)<0)continue;
                    if(!Regex.IsMatch(item.sTitle??"","版本(更新|公告)")||Regex.IsMatch(item.sTitle,"云顶|不停机|手游|预告|预览"))continue;
                    if(!Regex.IsMatch(item.sRedirectURL??"",@"^https?://lol\.qq\.com/gicp/news/410/\d+\.html$")){
                        if(Regex.IsMatch(item.sTitle,@"^\d+\.\d+版本"))issues.Add("有新公告地址无法识别");
                        continue;
                    }
                    item.sRedirectURL="https://lol.qq.com/gicp/news/410/"+Path.GetFileName(item.sRedirectURL);
                    articles.Add(item);
                }
                if(list.Any(n=>n.sCreated!=null&&n.sCreated.Length>=10&&String.CompareOrdinal(n.sCreated.Substring(0,10),Baseline)<0)){complete=true;break;}
            }
            if(!complete||articles.Count==0)issues.Add("未能核实完整版本目录");
        }catch{issues.Add("官网目录连接失败，无法确认最新版本");}
        var docs=articles.GroupBy(n=>n.sRedirectURL).Select(g=>g.First()).OrderByDescending(n=>n.sCreated).ToList();
        var result=new object[docs.Count];
        Parallel.For(0,docs.Count,new ParallelOptions {MaxDegreeOfParallelism=3},i=>{
            var item=docs[i]; string url=item.sRedirectURL;
            string file=Path.Combine(Home,Path.GetFileNameWithoutExtension(url)+".txt");
            string body=null;
            try{
                if(i>=2&&File.Exists(file))body=File.ReadAllText(file,Text);
                else {body=Article(get(url)); Save(file,body);}
            }catch{
                lock(issues)issues.Add("公告读取失败，部分内容可能未更新");
                if(File.Exists(file))body=File.ReadAllText(file,Text);
            }
            var tags=new Dictionary<string,string>();
            if(String.CompareOrdinal(item.sCreated.Substring(0,10),Baseline)>0){
                string saved=Path.ChangeExtension(file,"tags");
                try{
                    if(i>=2&&File.Exists(saved))tags=Json().Deserialize<Dictionary<string,string>>(File.ReadAllText(saved,Text));
                    else {
                        tags=Tags(item.sTitle,body,get);
                        if(tags.Count>0)Save(saved,Json().Serialize(tags));
                    }
                }catch{tags=new Dictionary<string,string>();}
            }
            result[i]=new {title=item.sTitle,posted=item.sCreated.Substring(0,10),url,body,tags};
        });
        Champion[] roster=null;
        try{roster=heroTask.Result;if(roster==null||roster.Length<170)throw new IOException();}
        catch{issues.Add("英雄名单未能刷新");}
        string payload=Json().Serialize(new {issues=issues.Distinct().ToArray(),docs=result,roster,releaseTag=release.Result,checkedAt=DateTime.Now.ToString("yyyy-MM-dd HH:mm")});
        string page;
        using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("viewer"))
        using(var rd=new StreamReader(stream,Text))page=rd.ReadToEnd();
        page=page.Replace("/*ONLINE*/null",payload.Replace("<",@"\u003c").Replace("\u2028",@"\u2028").Replace("\u2029",@"\u2029"));
        string dest=Path.Combine(Home,"英雄版本查询.html");
        Save(dest,page);
        return dest;
    }
    [STAThread]
    static int Main(string[] args){
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        if(args.Length==1&&args[0]=="--verify"){
            Home=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Patchbook","cache","online");
            Directory.CreateDirectory(Home);
            Render(Request,true);return 0;
        }
        Application.EnableVisualStyles();
        using(var form=new Form {Text="峡谷档案",Width=400,Height=135,StartPosition=FormStartPosition.CenterScreen,MaximizeBox=false,FormBorderStyle=FormBorderStyle.FixedDialog}){
            form.Controls.Add(new Label {Dock=DockStyle.Fill,TextAlign=System.Drawing.ContentAlignment.MiddleCenter,Text="正在核对腾讯英雄联盟公告，加载英雄改动…"});
            form.Controls.Add(new ProgressBar {Dock=DockStyle.Bottom,Style=ProgressBarStyle.Marquee,Height=8});
            form.Shown+=async delegate{
                try{
                    Directory.CreateDirectory(Home);
                    var path=await Task.Run(()=>Render(Request,true));
                    if(!form.IsDisposed)Process.Start(new ProcessStartInfo(path){UseShellExecute=true});
                }catch(Exception ex){MessageBox.Show("无法打开查询页面。"+ex.Message,"峡谷档案");}
                finally{if(!form.IsDisposed)form.Close();}
            };
            Application.Run(form);
        }
        return 0;
    }
}
