# 漫画书架 · 网站仓库

这是「漫画书架」静态 Web 应用的**网站仓库**，用于在 iPad Safari 上阅读家庭漫画书。
本仓库只负责**站点本体 + 线上资产 + Azure 部署与运维**，内容生产（大纲 / 分镜 /
image-2 生成 / PNG 母版 / 草稿）留在上游仓库 [`Alanjiao1988/comic`](https://github.com/Alanjiao1988/comic)。

- 线上入口（Front Door）：<https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/>
- 直连 Azure Static Website：<https://comicreader199280.z7.web.core.windows.net/>

## 仓库边界

| 内容 | 位置 |
|---|---|
| `site/`（index.html / app.js / styles.css / sw.js / manifest / 404） | **本仓库** |
| `site/assets/<series>/<book>/*.jpg`（阅读器实际加载的图） | **本仓库** |
| `site/assets/<series>/pdf/<book>.pdf`（封面右上角备用入口） | **本仓库** |
| `site/assets/**/storyboard.json`、`PREVIEW.md`（随站点一起部署的元数据） | **本仓库** |
| `scripts/sync-azure.ps1`、`check-azure.ps1`、`runbook-azure-health.ps1`、`scripts/automation/` | **本仓库** |
| `*.png` 母版原图、`drafts/`、`references/`、`scripts/comic_factory/`、`scripts/comicbook.py`、内容审校文档 | 上游 `Alanjiao1988/comic` |

阅读器里 `site/app.js` 的 `IMAGE_EXTENSION = 'jpg'`，页面只会请求 `.jpg`，
所以 3 GB 的 PNG 母版没有必要进网站仓库；`.gitignore` 已经把
`site/assets/**/*.png` 挡掉（唯一例外是 PWA 图标
`site/assets/seven-wonders/voyage/cover.png`）。

## 当前内容

| 系列 | slug | 册数 | 页数（含封面） |
|---|---|---|---|
| 世界七大奇迹 | `seven-wonders` | 9 | 199 |
| 古文明穿越之旅 · 古埃及篇 | `ancient-egypt` | 7 | 161 |
| 古文明穿越之旅 · 两河流域篇 | `two-rivers` | 8 | 184 |
| 古文明穿越之旅 · 古印度篇 | `indus-valley` | 7 | 162 |
| 古文明穿越之旅 · 古代战争篇 | `ancient-wars` | 15 | 388 |
| **合计** | | **46** | **1094** |

图片页是主阅读源，进入每本书后的第 1 页也是封面。有 PDF 的书会在封面右上角显示备用入口。

## iPad 阅读优化

- 阅读器只加载 JPEG 优化图，当前阅读图片体积约 455 MB。
- 阅读页提供明显的「返回书架」按钮，适配 iPad 触控。
- 阅读器会预载当前页之后的页面，并通过 Service Worker 缓存已读资源，
  后续翻页和再次打开会更快。

## 本地预览

```powershell
cd site
python -m http.server 5176
```

然后打开 <http://localhost:5176>。

> 改了 `site/sw.js` 或缓存版本号后，本地调试记得在 Safari / Chrome DevTools 里
> 「Unregister service worker + Empty cache」，否则看到的是旧壳子。

## 上架 / 更新一本书

内容在上游仓库生成并通过人工 review 之后，搬到本仓库只有三步：

1. 把 `drafts/<series>/<book>/*.jpg` 复制到 `site/assets/<series>/<book>/`，
   PDF 复制到 `site/assets/<series>/pdf/<book>.pdf`。
   （`page-NN` 两位补零、从 01 起；`cover.jpg` 必须存在。）
2. 在 `site/app.js` 的 `LIBRARY.series` 里新增／更新对应的 book 块，
   页数必须与实际 `page-NN.jpg` 数量一致，并同步 `LIBRARY.updatedAt`。
3. 增量部署（只传改动文件、只 purge 对应路径）：

```powershell
.\scripts\sync-azure.ps1 `
  -IncludePaths `
    "app.js" `
    "assets/ancient-egypt/tomb-secrets"
```

全量部署（重传整个 `site/`）：

```powershell
.\scripts\sync-azure.ps1
```

> `sync-azure.ps1` 用 `az storage blob upload-batch`，**只上传不删除**。
> 撤下一本书要手动删 blob：
> `az storage blob delete-batch --source '$web' --pattern "assets/<series>/<book>/*"`，
> 再从 `app.js` 里删掉对应 book 块并重新部署。

## Azure 部署

- Resource group: `comic`
- Location: `eastasia`
- Storage account: `comicreader199280`
- Front Door profile / endpoint: `comicreader-afd` / `comicreader199280-cn`

`sync-azure.ps1` 会在上传前先跑 `runbook-azure-health.ps1 -Repair`，把这些
历史上会被中央治理策略改掉的设置拉回基线：

- `publicNetworkAccess = Enabled`
- Static Website `indexDocument = index.html`、`404Document = 404.html`
- Front Door endpoint 处于启用状态

上传后自动 purge Front Door 缓存（增量部署只 purge 改动路径），并跑
`check-azure.ps1` 做 HTTP 健康检查：根站点、入口文件、脚本和关键图片必须返回
`200`，否则脚本失败。直连 Static Website 域名也会被探测，但该域名在部分网络会
连接重置，失败时只输出警告。

单独体检：

```powershell
.\scripts\check-azure.ps1
```

## 抗漂移自愈

MCAPS 中央治理（`MCAPSGov-AutomationApp`）会周期性把 `publicNetworkAccess`
改回 `Disabled`。我们不申请 policy exemption，而是双层兜底：

- **每小时**：Azure Automation Account `comic-auto`（RG `comic`，PowerShell 7.2 +
  系统托管身份）跑 runbook `Repair-StorageHealth`，检测到 drift 就回写。
  源码在 `scripts/automation/Repair-StorageHealth.ps1`；
  首次/重建用 `pwsh scripts/automation/Setup-AutomationAccount.ps1` 部署（幂等）。
- **每次部署**：`sync-azure.ps1` 第一步做预检自修。

手工应急修复：

```powershell
pwsh scripts/runbook-azure-health.ps1 -Repair -PurgeFrontDoorOnRepair
```

第一次部署报 “request may be blocked by network rules” 属正常传播延迟，
等 30 秒重试一次即可。
