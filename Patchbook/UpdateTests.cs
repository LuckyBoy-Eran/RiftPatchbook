using System;
using System.IO;
using System.Text;
using System.Web.Script.Serialization;
class UpdateTests{
    static byte[] Fake(string url){
        Encoding utf=Encoding.UTF8;
        if(url.Contains("hero_list"))return utf.GetBytes(new JavaScriptSerializer().Serialize(new {hero=new object[173]}).Replace("null","{}"));
        if(url.Contains("soongi.top"))return utf.GetBytes("<title>27.1 test</title><div id=\"patch-Kennen\"><header><span>增强</span></header></div>");
        if(url.Contains("TargetContentList"))return utf.GetBytes(new JavaScriptSerializer().Serialize(new {data=new {result=new[]{
            new {sCreated="2027-01-06 12:00:00",sTitle="27.1版本更新公告",sRedirectURL="https://lol.qq.com/gicp/news/410/99999999.html"},
            new {sCreated="2027-01-06 12:00:00",sTitle="27.1云顶之弈版本更新公告",sRedirectURL="https://lol.qq.com/gicp/news/662/99999998.html"},
            new {sCreated="2026-12-08 12:00:00",sTitle="其他",sRedirectURL=""}
        }}}));
        if(url.EndsWith("99999999.html"))return utf.GetBytes("art-time LOL将在1月7日发布27.1版本<h3>英雄</h3><h4>狂暴之心 凯南</h4><p>测试：<b>40</b> &rArr; 50</p><p>Q - 试验</p><h3>装备</h3><p>不得并入</p>");
        throw new Exception(url);
    }
    public static void Main(){
        Update.Home="cache/simulation";
        Directory.CreateDirectory(Update.Home);
        string normal=Update.Render(Fake);
        var text=File.ReadAllText(normal);
        if(!text.Contains("\"Kennen\":\"增强\"")||text.Contains("99999998.html"))throw new Exception("feed or classification");
        Update.Home="cache/disconnected";
        Directory.CreateDirectory(Update.Home);
        var bad=File.ReadAllText(Update.Render(url=>{throw new IOException();}));
        if(!bad.Contains("官网目录连接失败"))throw new Exception("stale status");
        Console.WriteLine("PASS simulated update, source tags, filtering and network error");
    }
}
