# 漫画书架 · 网站仓库

这是「漫画书架」静态 Web 应用的**网站仓库**，用于在 iPad Safari 上阅读家庭漫画书。
本仓库只负责**站点本体 + 线上资产 + Azure 部署与运维**，内容生产（大纲 / 分镜 /
image-2 生成 / PNG 母版 / 草稿）留在上游仓库 [`Alanjiao1988/comic`](https://github.com/Alanjiao1988/comic)。

## 网址

**唯一对外入口（Azure Front Door）：**
<https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/>

> 旧文档里那个直连地址 `https://comicreader199280.z7.web.core.windows.net/`
> **已经不再对公网开放**。Front Door 通过 **shared private link** 回源，
> 存储账号的 `publicNetworkAccess` 被治理策略强制设为 `Disabled`，
> 所以直连域名从公网访问一律 404 —— 这是**预期行为，不是故障**。
> iPad 上请只用上面的 Front Door 地址。

<details>
<summary>为什么直连域名是 404 而不是 403？（排障时会用到）</summary>

同一个存储账号，两个 endpoint 对同一个网络层拒绝的表现完全不同：

| endpoint | 返回 |
|---|---|
| `*.blob.core.windows.net` | **403** `AuthorizationFailure` —— 老实报"没权限" |
| `*.web.core.windows.net` | **404** `WebContentNotFound` —— 把拒绝**伪装成**"内容不存在" |

静态网站端点是面向**匿名**访问的，不会向匿名调用者暴露鉴权/网络细节；底层读
`$web` 被网络规则挡掉后，它没有"未授权"可回，只能落到"内容不存在"这条路。

**排障判据 —— 看 404 是谁发的，不要只看状态码：**

- 收到 `x-ms-error-code: WebContentNotFound` + 321 字节的 Azure 内置页
  （`Server: Windows-Azure-Web/1.0`）→ 卡在**内容解析之前的网络闸门**，文件还在。
- 收到**站点自己的 `404.html`** → 请求真的走到了内容解析，那才是文件缺失。

文件是否还在，永远用 Front Door 入口取一次来验证。AFD 侧有一条 **Approved 的
private endpoint 连接**（`web` subresource），走 Azure 内网，绕开公网闸门。

</details>

## ⚠️ 这个地址能长期用吗——不能保证

当前 URL 是 **Azure 自动生成**的 endpoint 主机名，且**没有配置自定义域名**
（`az afd custom-domain list` 返回空）。`fwa9hjdpdpbkdpb0` 那段 hash 是绑在
endpoint 资源上的防劫持后缀，**不是我们能控制的资产**。已核实的风险，按严重度：

| # | 风险 | 已核实的事实 | 后果 |
|---|---|---|---|
| 1 | **订阅回收** | 订阅是 `MCAPS-Hybrid-REQ-100515-2024-alanjiao`，内部申请制；RG / 订阅上**没有任何到期或 owner 标签**可供追踪 | 到期即全部资源消失，站点和 URL 一起没 |
| 2 | **成本 / SKU 锁死** | AFD profile 是 `Premium_AzureFrontDoor`。**这是架构硬约束**：公网源被策略封 → 必须走 shared private link → private link **仅 Premium 支持** | Premium 基础费 list price 约 **$330/月**，为一个家庭漫画站长期挂着不合理（实际账单被订阅屏蔽，读不到） |
| 3 | **治理只会更严** | 已有先例：策略把 `publicNetworkAccess` 关了，直接打断发布通道 | 下一条策略可能连 AFD 或匿名访问一起关 |
| 4 | ~~**无删除保护**~~ ✅ 已修 | 原本 `az lock list -g comic` 返回空；现已加 `CanNotDelete` 锁 `comic-protect` | ~~任何人或清理脚本删掉 RG，URL + 内容一起没~~ |
| 5 | **URL 不可移植** | 无自定义域名，地址即基础设施 | 一旦重建 endpoint / 换云，家人的 iPad 书签、PWA 安装、已分发链接**全部失效** |

### 建议的缓解措施（按性价比排序）

| 状态 | 措施 |
|---|---|
| ✅ **已做** | **删除锁**。RG `comic` 上已加 `CanNotDelete` 锁 `comic-protect`（风险 #4 已消除）。<br>解锁：`az lock delete --name comic-protect --resource-group comic`。<br>只挡 ARM 删除操作，不影响部署、blob 读写、Front Door purge 和健康检查——已实测验证。 |
| ⏳ **待你拍板** | **绑自定义域名**（最重要）。让 URL 变成自己的（如 `comic.<你的域名>`），后端随便换——AFD、别的 CDN、别的云都行，家人的书签永远不失效。这是把「地址」和「基础设施」解耦的**唯一**办法，能一次解掉 5 条里的 4 条。**需要你已持有一个域名。** |
| ⏳ **待你拍板** | **搬离 Azure**。这批内容是给小孩看的公开漫画，**没有任何敏感数据**，却因为治理策略被迫用上 Premium CDN + private link 这套企业级组合，还把发布通道给堵死了。内容现在**全部在本仓库里**（`site/` 845 MB / 1190 文件，去掉 PDF 是 467 MB，最大单文件 10.9 MB），搬走是可行的：<br>· **Cloudflare Pages**：限制 20,000 文件 / 单文件 25 MiB → **完全放得下**；免费、带宽不限、无治理策略干扰、发布通道也不会被封。<br>· **GitHub Pages**：仓库软上限 1 GB，845 MB 能进但很紧；去掉 PDF 后 467 MB 就宽松了。 |

> **最强的兜底其实已经到位了**：站点内容不再被锁在 Azure 里——本仓库自身就是一份
> 完整、可独立起站的副本（`cd site; python -m http.server 5176` 即可验证）。
> 就算订阅被回收、RG 被删，**内容不会丢**，只是需要换个地方部署。

> 结论：**现在这个地址随时可能失效，且失效时无法自行恢复成同一个 URL。**
> 在绑上自定义域名之前，不要把它当成稳定地址往外发。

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
- 回源方式：**shared private link**（`groupId = web`），不走公网

`sync-azure.ps1` 会在上传前先跑 `runbook-azure-health.ps1 -Repair` 做控制面预检
（静态网站开关、index/404 文档、Front Door endpoint 状态），然后做一次**数据面
可达性预检**，再上传。上传后自动 purge Front Door 缓存（增量部署只 purge 改动
路径），并跑 `check-azure.ps1` 做 HTTP 健康检查。

单独体检：

```powershell
.\scripts\check-azure.ps1                 # 逐资源 HTTP 探测
pwsh scripts\runbook-azure-health.ps1     # 控制面 + 关键路径，只读
```

## ⚠️ Deploy path（当前发布是被阻断的）

存储账号的 `publicNetworkAccess` 被 MCAPS 治理策略 `Azure_Security_Baseline`
**在每次写入时重写成 `Disabled`**——不是定时任务事后翻，而是写请求本身被改：
`az storage account update --public-network-access Enabled` 返回的就是
`Disabled`，所以**没有任何“改完赶紧部署”的时间窗**。

后果分两层，别混淆：

| | 状态 |
|---|---|
| **站点是否可访问** | ✅ 正常。Front Door 走 private link 回源，不受影响 |
| **能否发布新内容** | ❌ 阻断。`az storage blob ...` 从普通网络一律被拒 |

`sync-azure.ps1` 已经加了数据面预检，会**立刻**报错并给出下面两条出路，而不是
跑到一半才失败：

1. 给存储账号 `comicreader199280` 申请 **Azure Policy exemption**，让
   `publicNetworkAccess=Enabled` 能保住；
2. 或者从**VNet 内、且有指向该存储账号 private endpoint 的机器**上执行部署。

> 历史文档说的“不申请 policy exemption，用每小时自愈兜底”已经失效：策略从
> 事后补偿变成了写入时改写，`Repair-StorageHealth` 那条自愈路径对
> `publicNetworkAccess` 不再起作用（其余检查项仍然有效）。
> `runbook-azure-health.ps1` 现在会**回读校验**，改不动就如实报 `fail`，
> 不再谎报 `[fixed]`。

手工体检 / 修复其余漂移项：

```powershell
pwsh scripts/runbook-azure-health.ps1 -Repair -PurgeFrontDoorOnRepair
```
