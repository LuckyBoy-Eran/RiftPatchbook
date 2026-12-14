# 峡谷档案 · RiftPatchbook

在 Windows 上查看《英雄联盟》英雄的版本改动、国服公告原文和增强、削弱次数。

**[下载 Windows 版](https://github.com/LuckyBoy-Eran/RiftPatchbook/releases/latest/download/RiftPatchbook.exe)** · [发布页与更新记录](https://github.com/LuckyBoy-Eran/RiftPatchbook/releases/latest)

## 开始使用

1. 下载 `RiftPatchbook.exe`，保存在方便查找的位置。使用 Windows 10 或 11、系统自带的 .NET Framework 和新版 Chrome 或 Edge。无需安装游戏或 Akari。
2. 联网双击 EXE，等待默认浏览器打开。顶部显示公告核对状态和时间。若提示连接失败，请稍后重新启动程序。
3. 按 `/` 搜索名称、称号、拼音、英文或外号。例如输入“青钢影”“卡蜜尔”或“qgy”，按回车选中首个结果。
4. 点击任一统计数字查看对应的改动。用技能或类型进一步筛选，点击“国服公告原文”可核对出处。“导出 CSV”保存当前显示的记录，可用 Excel 打开。

## 怎样看统计

| 范围 | 统计方式 |
| --- | --- |
| 全部历史 | 统计当前英雄已收录的所有版本记录。 |
| 最近 10 次 | 取该英雄最新 10 条记录，不足 10 条时按实际数量统计。与游戏全局最近 10 个版本可能不同。 |

每条记录只计一次。合并公告按一次计，多个技能同时改动也只算一次。调整和未分类独立列出。筛选仅影响下方明细，两组统计保持不变。比如要看近期被削弱的内容，点击“最近 10 次”中的“削弱”即可。

## 两种更新

- **公告数据**在每次启动 EXE 时核对。浏览器刷新只重新显示本次结果。
- **软件版本**在打开时自动对比 GitHub 最新正式版，也可以在“更新与来源”里手动检查。看到新版提示后，点击“查看新版并下载”，下载新的 EXE 替换旧文件即可。程序不会自动安装软件。

## 数据与限制

优先显示[腾讯英雄联盟公告](https://lol.qq.com/news/index.shtml)按英雄提取的正文和国服日期。没有对应原文的历史记录会注明[资料站来源](https://soongi.top/zh-cn/patch-notes)。增削分类来自资料站，不能代替公告原文。早期版本、热修复与特殊模式可能有缺漏。本站为玩家制作的非官方工具，与 Riot Games、腾讯无隶属关系。英雄图像、名称和公告内容归各自权利人所有。

程序联网访问腾讯、Soongi 和 GitHub。在本机的 `%LOCALAPPDATA%\RiftPatchbook` 保存公告缓存和查询页面。英雄筛选在本机完成。

## 从源码构建

进入 Patchbook 目录，运行 python build.py，再运行 .\build.ps1。参阅[构建、测试与发布说明](Patchbook/README.md)。
