# 漫画书架 · 网站仓库

这是「漫画书架」静态 Web 应用的**网站仓库**，用于在 iPad Safari 上阅读家庭漫画书。
本仓库负责**站点本体 + 线上资产 + 发布流水线**，内容生产（大纲 / 分镜 /
image-2 生成 / PNG 母版 / 草稿）留在上游仓库 [`Alanjiao1988/comic`](https://github.com/Alanjiao1988/comic)。

## 网址

**正式入口（GitHub Pages）：** <https://alanjiao1988.github.io/comic-webisite/>

iPad 上请用这个。发布方式就是 **`git push` 到 `main`** —— 推上去自动部署，约 2 分钟生效。

<details>
<summary>为什么从 Azure 换到了 GitHub Pages</summary>

Azure 那套的**发布通道被治理策略堵死了**：MCAPS `Azure_Security_Baseline` 在
**写入请求上**就把存储账号的 `publicNetworkAccess` 改写成 `Disabled`
（`az storage account update --public-network-access Enabled` 的返回值本身就是
`Disabled`，没有任何时间窗），于是 `az storage blob ...` 一律被拒，
`sync-azure.ps1` 传不上去任何东西。既然这个站要**持续更新**，发布不了就是死局。

顺带解决的其它问题：

| | Azure（旧） | GitHub Pages（新） |
|---|---|---|
| 发布 | ❌ 被策略阻断 | ✅ `git push` 即上线 |
| 成本 | AFD **Premium**，list price ≈ $330/月，且是硬约束（公网源被封 → 必须 private link → 仅 Premium 支持） | **$0** |
| URL 归属 | Azure 自动生成的 hash 主机名，重建不保证拿得回 | 绑在你自己的 GitHub 账号上 |
| 订阅风险 | MCAPS 申请制订阅，回收即全没 | 无 |

站点代码**一行都没改**：`index.html` / `manifest.webmanifest` / `sw.js` 本来就全是
相对路径（`./assets/...`、`register('./sw.js')`、`APP_SHELL` 用 `./`），
`sw.js` 又是用 `pathname.includes('/assets/')` 匹配而不是绝对前缀，
所以直接挂在项目站子路径 `/comic-webisite/` 下就能跑。

</details>

## PDF 下载站

PDF 合订本**不在本仓库**，放在独立的 [`Alanjiao1988/comic-pdf`](https://github.com/Alanjiao1988/comic-pdf)：

**下载页：** <https://alanjiao1988.github.io/comic-pdf/>

阅读器里每本书的「PDF」按钮、以及侧边栏底部的「PDF 下载」入口都指向那里，
功能没变，只是 378 MB 的文件不再占用本仓库的配额。拆分的原因就是下面这个上限。

### ⚠️ 唯一要盯的指标：1 GB 上限

GitHub Pages 对**已发布站点**有 **1 GB 硬上限**。

| | 大小 | 占比 | 还能加几本 |
|---|---|---|---|
| 拆分前（含 PDF） | 845 MB | 83% ⚠️ | ~9 本 |
| **拆分后（当前）** | **467 MB** | **46%** ✅ | **~50+ 本** |

按每本新书约 10 MB（纯 JPG）算。CI 里的 `verify-site.mjs` 会在**超过 85% 时告警、
超过 100% 直接让部署失败**，所以不会突然踩线。真顶到了就**换 Cloudflare Pages**：
限制是 20,000 文件 / 单文件 25 MiB，我们 1145 文件、最大 3.1 MB，余量极大；
同样免费、带宽不限。搬过去很简单——站点就是一个纯静态目录且全相对路径。

<details>
<summary>旧 Azure 地址与那个 404 之谜（仅存档，排障时可能用到）</summary>

旧入口：`https://comicreader199280-cn-fwa9hjdpdpbkdpb0.b02.azurefd.net/`（Front Door，仍然活着）
旧 origin：`https://comicreader199280.z7.web.core.windows.net/`（**公网 404**）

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

## 旧 Azure 站点怎么处理

Front Door 那个入口**目前还活着**，所以已经发出去的家人书签暂时不会断。
但它每月在烧 AFD **Premium** 的钱（list price ≈ $330），而且**已经没有用处**——
新内容只会发到 GitHub Pages，Azure 上的内容从此不再更新。

建议按这个顺序收尾：

1. 把新地址 <https://alanjiao1988.github.io/comic-webisite/> 发给家人，让 iPad 重新加书签
   / 重装 PWA（旧的 PWA 装的是旧域名，不会自动跟过来）。
2. 确认大家都切过去之后，**拆掉 Azure 那套省钱**：

   ```powershell
   az lock delete --name comic-protect --resource-group comic
   az group delete --name comic --yes          # ⚠️ 不可逆
   ```

   > `comic` 这个 RG 里还有 `comic-image2-wus3` / `comic-image2-sweden`
   > 两个出图用的资源，**删 RG 会一起删掉**。如果还在用它们生成漫画，
   > 就只删站点相关的部分（storage `comicreader199280` + AFD `comicreader-afd`），
   > 不要整组删。

3. 内容本身不用担心：**本仓库就是完整副本**，`cd site; python -m http.server 5176`
   随时能独立起站。

> 在你确认切换完成之前，我没有动 Azure 上的任何东西——旧链接仍然可用。

## 仓库边界

| 内容 | 位置 |
|---|---|
| `site/`（index.html / app.js / styles.css / sw.js / manifest / 404） | **本仓库** |
| `site/assets/<series>/<book>/*.jpg`（阅读器实际加载的图） | **本仓库** |
| PDF 合订本 | **独立仓库** [`comic-pdf`](https://github.com/Alanjiao1988/comic-pdf) |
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
   **PDF 不放这里** —— 传到 [`comic-pdf`](https://github.com/Alanjiao1988/comic-pdf) 仓库（见该仓库 README）。
   （`page-NN` 两位补零、从 01 起；`cover.jpg` 必须存在。）
2. 在 `site/app.js` 的 `LIBRARY.series` 里新增／更新对应的 book 块，
   页数必须与实际 `page-NN.jpg` 数量一致，并同步 `LIBRARY.updatedAt`。
3. **本地自检 → 推上去就完事**：

```powershell
node .github/scripts/verify-site.mjs site   # 引用完整性 + 体积上限
cd site; python -m http.server 5176         # 肉眼过一遍
```

```powershell
git add site
git commit -m "Add <series>/<book>"
git push                                    # ← 推到 main 即上线，约 2 分钟
```

**撤下一本书**：从 `app.js` 删掉 book 块、删掉 `site/assets/<series>/<book>/`
和对应 PDF，然后 push。GitHub Pages 每次发布的是整个 `site/` 快照，
**不需要**像 Azure 那样单独去删远端文件。

### 发布流水线做了什么

`.github/workflows/deploy-pages.yml` 在推到 `main` 且 `site/**` 有变化时触发：

1. **verify** —— 跑 `.github/scripts/verify-site.mjs`，任何一条不过就**拒绝发布**：
   - `app.js` 引用了仓库里不存在的图（当年 `kalinga-ashoka` 整本丢失就是这样溜过去的）
   - 声明页数 ≠ 磁盘上 `page-NN.jpg` 数量
   - 有没被任何地方引用的孤儿资源
   - `site/` 超过 GitHub Pages **1 GB 硬上限**（超 85% 先告警）
2. **deploy** —— 打包 `site/` 上传并发布。

并发组是 `pages` 且 `cancel-in-progress: false`，两次部署不会互相打架，
也不会把只传了一半的站点发上去。

## 附录：旧 Azure 运维脚本（已停用）

`scripts/` 下的 `sync-azure.ps1` / `check-azure.ps1` / `runbook-azure-health.ps1` /
`automation/` 是给旧 Azure 站点用的，**现在已经不是发布路径**，保留仅为存档和
万一需要回滚。它们仍然可以只读体检旧站：

```powershell
pwsh scripts\runbook-azure-health.ps1     # 只读，不改任何东西
```

旧栈的事实表：RG `comic` / eastasia、storage `comicreader199280`、
AFD `comicreader-afd` + endpoint `comicreader199280-cn`、
回源走 **shared private link**（`groupId = web`）、
Automation Account `comic-auto` 每小时跑 `Repair-StorageHealth`、
RG 上有 `CanNotDelete` 锁 `comic-protect`。

> `sync-azure.ps1` 现在会在数据面预检处**立刻失败**——这是对的，因为发布通道
> 确实被策略堵死了。不要再试图"修好它"，用 GitHub Pages。


