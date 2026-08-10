# AGENTS.md — 漫画书架「网站仓库」的 agent 操作手册

> 这份文件给任何 AI 编程 agent（Copilot CLI、Codex、Claude Code、Cursor…）读。
> **本仓库是网站仓库，不是内容生产仓库。**

## 这个 repo 是什么

`comic-webisite` 是给小孩看的漫画书阅读站的**站点本体 + 线上资产 + Azure 部署运维**，
已部署到 <https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/>。

内容生产（主题 → 主大纲 → 单本分镜 → image-2 生成 → PNG 母版 → 人工 review）
在上游仓库 [`Alanjiao1988/comic`](https://github.com/Alanjiao1988/comic) 的
`scripts/comic_factory/` 工厂里做，**不要在本仓库里做**。

## 🛑 硬性规则（违反就是 bug）

1. **本仓库不生成图片**。用户说「再画一本 / 重画封面 / 第 3 页重生成」时，
   告诉他这要去上游 `Alanjiao1988/comic` 跑 `scripts/comicbook.py`，
   本仓库只接收 review 通过之后的 JPG / PDF 产物。
2. **不要把 PNG 母版 commit 进来**。阅读器 `IMAGE_EXTENSION = 'jpg'`，只请求
   `.jpg`；PNG 有 3 GB，留在上游。`.gitignore` 已挡掉
   `site/assets/**/*.png`，唯一例外是 PWA 图标
   `site/assets/seven-wonders/voyage/cover.png`。**不要为了「方便」去掉这条规则。**
3. **`app.js` 里的页数必须和磁盘上真实的 `page-NN.jpg` 数量一致**。
   改完跑一次一致性检查（见下）再部署，页数写多了线上会出 404 白页。
4. **部署前必须先本地预览**（`cd site; python -m http.server 5176`），
   确认书架和新书能正常翻页。
5. **默认用增量部署**（`-IncludePaths`），不要动不动全量重传 900 MB
   并 purge `/*`。全量部署只在改了站点骨架（index/app/styles/sw/manifest）
   或大批量资产时才做。
6. **不要 commit 任何密钥**。`az` 登录态、订阅信息都走本机 CLI，不进仓库。

## 目录布局

```
site/
├── index.html            书架 + 阅读器外壳
├── app.js                ★ LIBRARY 书目数据 + 阅读器逻辑（新增书要改这里）
├── styles.css
├── sw.js                 Service Worker（改缓存策略要顺手升版本号）
├── manifest.webmanifest  PWA
├── 404.html
└── assets/<series>/
    ├── <book>/cover.jpg、page-01.jpg … page-NN.jpg、storyboard.json、PREVIEW.md
    └── pdf/<book>.pdf

scripts/
├── sync-azure.ps1              部署（先自修 → 上传 → purge → 健康检查）
├── check-azure.ps1             只做 HTTP / 配置体检
├── runbook-azure-health.ps1    配置漂移检测 + -Repair 自修
└── automation/
    ├── Repair-StorageHealth.ps1     Azure Automation 每小时跑的 runbook 源码
    └── Setup-AutomationAccount.ps1  幂等部署上面那个 runbook
```

## 标准流程：上架 / 更新一本书

```powershell
# 1) 从上游仓库拿 review 通过的产物（只要 jpg + pdf）
#    -> site/assets/<series>/<book>/cover.jpg, page-01.jpg ...
#    -> site/assets/<series>/pdf/<book>.pdf

# 2) 改 site/app.js：在对应 series 的 books[] 里加/改 book 块
#    { id, title, subtitle?, cover: './assets/<series>/<book>/cover.jpg',
#      pdf: './assets/<series>/pdf/<book>.pdf',
#      pages: pagesWithCover('./assets/<series>/<book>/cover.jpg', '<book>', <N>, '<series>') }
#    并同步 LIBRARY.updatedAt

# 3) 一致性自检：app.js 声明的页数 == 磁盘 page-NN.jpg 数量
Get-ChildItem site\assets\<series>\<book> -Filter 'page-*.jpg' | Measure-Object

# 4) 本地预览
cd site; python -m http.server 5176      # http://localhost:5176

# 5) 增量部署
.\scripts\sync-azure.ps1 -IncludePaths "app.js" "assets/<series>/<book>" "assets/<series>/pdf/<book>.pdf"
```

## 撤下一本书

```powershell
# 1) 删 app.js 里的 book 块（必要时整个 series 块）
# 2) 删线上 blob（upload-batch 只上传不删除，必须手动删）
az storage blob delete-batch --account-name comicreader199280 --auth-mode login `
  --source '$web' --pattern "assets/<series>/<book>/*"
# 3) 重新部署 app.js 并 purge
.\scripts\sync-azure.ps1 -IncludePaths "app.js" -PurgePaths "/*"
```

## Azure 事实表

| 项 | 值 |
|---|---|
| Resource group | `comic` |
| Location | `eastasia` |
| Storage account | `comicreader199280` |
| 容器 | `$web`（Static Website） |
| Front Door profile / endpoint | `comicreader-afd` / `comicreader199280-cn` |
| **唯一对外入口** | `https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/` |
| origin（**仅 private link，公网 404**） | `https://comicreader199280.z7.web.core.windows.net/` |
| 回源方式 | AFD shared private link（`groupId = web`） |
| Automation Account | `comic-auto`（每小时跑 `Repair-StorageHealth`） |
| 删除保护 | RG `comic` 上有 `CanNotDelete` 锁 `comic-protect` |

> **注意锁**：RG 上有 `CanNotDelete` 锁。它只挡 ARM 删除操作，不影响部署、
> blob 读写、Front Door purge、健康检查。如果确实需要删除某个 Azure 资源，
> 先 `az lock delete --name comic-protect --resource-group comic`，**删完记得加回来**。
> （撤下一本漫画走的是 blob 数据面 `delete-batch`，**不受这个锁影响**。）

## 关键运维约束

1. **`sync-azure.ps1` 用 `az storage blob upload-batch`：只上传、不删除。**
   删内容必须显式 `delete-batch`。
2. **发布当前是被阻断的（重要）**。MCAPS 治理策略 `Azure_Security_Baseline`
   在**写入时**就把存储账号的 `publicNetworkAccess` 改写成 `Disabled`——
   `az storage account update --public-network-access Enabled` 的返回值本身
   就是 `Disabled`，**不存在任何时间窗**可以趁机部署。
   - **站点本身不受影响**：Front Door 走 private link 回源，照常 200。
   - **但 `az storage blob ...` 一律被拒**，所以 `sync-azure.ps1` 传不上去。
   - `sync-azure.ps1` 已加数据面预检，会立刻抛出可执行的错误信息。
   - 要恢复发布只有两条路：给该存储账号申请 **Azure Policy exemption**，
     或从 **VNet 内带 private endpoint 的机器**上部署。
   - **不要再去写“重试 30 秒就好了”这种指引**，那是旧策略行为，已经不成立。
3. **`runbook-azure-health.ps1` 会回读校验**：修不动就如实报 `fail`，
   不会谎报 `[fixed]`。它也能识别 private link 拓扑——此时
   `publicNetworkAccess=Disabled` 记为 `ok`（预期状态），并跳过公网 origin 探测。
4. **公网直连 `*.z7.web.core.windows.net` 返回 404 是预期行为**，不是故障，
   不要试图去"修"它。判断站点死活只看 Front Door 入口。

   **怎么区分「被网络挡住」和「文件真的没了」**——看 404 的来源，别只看状态码：

   | 观察到 | 含义 |
   |---|---|
   | `x-ms-error-code: WebContentNotFound`，321 字节的 Azure 内置页，`Server: Windows-Azure-Web/1.0` | **网络闸门**挡在内容解析之前。文件还在，别动 |
   | 站点自己的 `404.html`（我们写的那个） | 请求真的走到了内容解析，**这才**是文件缺失 |

   同一个账号上两个 endpoint 的表现还不一样，别被误导：

   - `*.blob.core.windows.net` → **403 `AuthorizationFailure`**（老实报"没权限"）
   - `*.web.core.windows.net` → **404 `WebContentNotFound`**（静态网站端点面向匿名访问，
     不向匿名调用者暴露鉴权/网络细节，于是把网络层拒绝**伪装成**"内容不存在"）

   一句话：同一份文件两条路——private link 那条是 Approved 的，公网那条被策略关了。
   验证内容是否真的还在，永远用 Front Door 入口取一次，而不是看直连域名。

   **⚠️ 绝对不要**因为直连域名 404 就断定"线上内容丢了"进而全量重传——
   发布通道本来就是断的（见约束 2），你既传不上去，也没有东西需要修。
5. **Front Door 有缓存**：只改了 `app.js` 却看不到变化，先确认 purge 路径覆盖到了
   改动文件（增量部署会按上传文件自动生成 purge 路径）。

## 用户经常会问的事 — 直接照做

| 用户说 | 你做什么 |
|---|---|
| 「网址是多少」 | 只给 Front Door 那个：`https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/`。**不要**再给 `z7.web.core.windows.net`，那个公网已经 404。若对方要往外分发链接，提醒这地址**没有长期保证**（见 README「这个地址能长期用吗」） |
| 「这地址稳吗 / 会不会失效」 | 照实说不能保证：无自定义域名、无删除锁、MCAPS 申请制订阅、被迫锁在 AFD Premium 上。首要建议是**绑自定义域名** |
| 「书架上少了一本 / 页数不对」 | 对 `app.js` 的页数和 `site/assets/.../page-*.jpg` 做一致性检查，修 `app.js` 后增量部署 |
| 「换个配色 / 调阅读器交互」 | 改 `site/styles.css`、`site/app.js`，本地预览后全量或按文件增量部署 |
| 「网站打不开 / 图裂了」 | 先 `pwsh scripts/runbook-azure-health.ps1`（只读）；只看 Front Door 探测结果，origin 公网 404 是正常的 |
| 「上线新书」 | 走上面「标准流程」，产物来自上游仓库。**注意发布当前被策略阻断，见「关键运维约束 2」** |
| 「再画一本 / 重画某页」 | **不在本仓库做**，引导到上游 `Alanjiao1988/comic` |
