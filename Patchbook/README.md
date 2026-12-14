# 峡谷档案 · 联网版

双击上一级目录的 **英雄版本查询.exe**。每次启动时会读取[腾讯英雄联盟公告](https://lol.qq.com/news/index.shtml)和[英雄名单](https://game.gtimg.cn/images/lol/act/img/js/heroList/hero_list.js)，然后用默认浏览器显示结果。分享给其他 Windows 用户只需要发这一个 EXE。程序使用 Windows 自带的 .NET Framework 4.x 和默认浏览器，不连接游戏客户端。

页面顶端显示本次核对时间、已收录版本或无法确认更新的提示。浏览器刷新不会启动新一轮核对。需要再次检查时，请重新打开 EXE。目录中的 HTML 是打包时的静态资料。

- 搜索中文名称、称号、外号、拼音或英文 ID。按 / 定位搜索框，回车选择第一项。
- 同时统计该英雄的全部历史和最近 10 次改动。每个版本只记一次，合并发布按一条公告统计。点击统计数字可跳到对应范围和类型，重复点击取消类型筛选。技能筛选保留整段原文。导出 CSV 包含当前结果和来源。
- 程序启动时会检查 GitHub Releases。发布更高版本的正式版后，旧版界面顶部会出现新版提示。也可以在“更新与来源”中手动检查。确认下载后自行替换 EXE。程序不自动运行下载文件。
- 国服公告保留英雄段落里的文字、限制条件和数值。段落按小标题截取，仅做 HTML 显示处理，如去除图片、标签、首尾缩进和解码转义字符。点击“国服公告原文”核对。合并公告计为一条，时间优先采用国服维护日，找不到时标出公告日期。
- “资料站记录”来自 [Soongi](https://soongi.top/zh-cn/patch-notes)，原始字段不做繁简或术语替换。增削标签来自资料站，无法匹配时保留“未分类”。国际服日期取自 [Riot 版本安排](https://support.riotgames.com/en-us/league-of-legends/gameplay/patch-schedule-league-of-legends)及[历年版本表](https://wiki.leagueoflegends.com/en-us/Patch)。
- 2026-12-14 验证时收录 173 位英雄的 4,477 条记录，其中 3,060 条带国服公告段落。旧版、热修复、特殊模式和部分缺乏清晰标题的改动可能遗漏。新英雄需有可以匹配的官方名单与公告段落。官方调整网页结构或接口时可能需要更新程序。

## 开发与维护

程序每次查询目录中自 2026-12-09 起的公告，重新读取最近两篇符合条件的正文，获取新增公告，其余已下载的公告可复用。数据写入当前用户的 %LOCALAPPDATA%\RiftPatchbook。只加载文字和资料站分类，程序本身不会自动下载安装新的可执行文件。若提示连接或解析失败，请以国服官网为准。

在本目录用 Python 3.10+ 运行 `python build.py`，再在 PowerShell 运行 `.\build.ps1`。构建使用 history.json、template.html、official.js、online.js、release.js、Update.cs、上级目录的 Portraits 和 Icons，无需联网或下载缓存。独立的 HTML 文件只用作渲染模板。

发布新版时，提升 release.js 中的 appVersion，重新构建，在 GitHub 发布同版本号的正式 Release（例如 v1.0.1），附上 RiftPatchbook.exe 和使用说明并设为最新版本。只提交源码不会触发更新提示。

开发缓存位于 cache。若需要重新生成已有历史归档，可用 collect.py 读取资料站历史，维护 dates.json 并更新英雄资料，然后运行 prepare.py 生成 cache/base.json，再运行 `node archive.cjs`。后者使用 cache/news.json 中的公告编号、标题、发布日期、链接及 cache/news 下以公告编号命名的国服 HTML。运行时的增量更新不依赖此目录。构建历史资料所需工具为 Python、lxml、pypinyin、curl.exe 和 Node.js。

测试用 `node test.cjs` 检查全部英雄，需 Playwright 和 Chrome。联网验证用 `..\英雄版本查询.exe --verify`，完成后运行 `node test.cjs --online`。UpdateTests.cs 提供隔离的模拟更新与断网测试，使用 UpdateTests 为入口与 Update.cs 及同一 viewer 资源一起编译，从本目录运行后可用 `node test.cjs --simulate` 验证模拟结果。
