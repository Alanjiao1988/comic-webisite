# AGENTS.md — 漫画书架「网站仓库」的 agent 操作手册

> 这份文件给任何 AI 编程 agent（Copilot CLI、Codex、Claude Code、Cursor…）读。
> **本仓库是网站仓库，不是内容生产仓库。**

## 这个 repo 是什么

`comic-webisite` 是给小孩看的漫画书阅读站的**站点本体 + 线上资产 + 发布流水线**，
已部署到 <https://alanjiao1988.github.io/comic-webisite/>（GitHub Pages，
push 到 `main` 即上线）。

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
   （这条现在还多了一层意义：Pages 有 1 GB 上限，PNG 进来直接爆。）
3. **`app.js` 里的页数必须和磁盘上真实的 `page-NN.jpg` 数量一致**。
   CI 会拦，但推之前先本地跑 `node .github/scripts/verify-site.mjs site` 更省事。
4. **推之前必须先本地预览**（`cd site; python -m http.server 5176`），
   确认书架和新书能正常翻页。
5. **保持全相对路径**。站点挂在子路径 `/comic-webisite/` 下，
   任何一处改成以 `/` 开头的绝对路径都会当场把线上打挂（详见「关键运维约束 4」）。
6. **不要 commit 任何密钥**。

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
    （PDF 已迁出，见 comic-pdf 仓库）

.github/
├── workflows/deploy-pages.yml   ★ 发布流水线：verify → deploy 到 GitHub Pages
└── scripts/verify-site.mjs      ★ 发布门禁：引用完整性 / 页数 / 孤儿 / 1GB 上限

scripts/                          ⚠️ 旧 Azure 运维脚本，已停用，仅存档
├── sync-azure.ps1              （数据面被策略堵死，会立刻失败——这是对的）
├── check-azure.ps1
├── runbook-azure-health.ps1    （只读体检旧站还能用）
└── automation/
    ├── Repair-StorageHealth.ps1
    └── Setup-AutomationAccount.ps1
```

## 标准流程：上架 / 更新一本书

```powershell
# 1) 从上游仓库拿 review 通过的产物（只要 jpg + pdf）
#    -> site/assets/<series>/<book>/cover.jpg, page-01.jpg ...
#    PDF 不放本仓库 -> 传到 Alanjiao1988/comic-pdf

# 2) 改 site/app.js：在对应 series 的 books[] 里加/改 book 块
#    { id, title, subtitle?, cover: './assets/<series>/<book>/cover.jpg',
#      pdf: pdfUrl('<series>', '<book>'),   // 指向 comic-pdf 站，别写成本地路径
#      pages: pagesWithCover('./assets/<series>/<book>/cover.jpg', '<book>', <N>, '<series>') }
#    并同步 LIBRARY.updatedAt

# 3) 本地自检（和 CI 跑的是同一个脚本，先跑一遍省得来回推）
node .github/scripts/verify-site.mjs site

# 4) 本地预览
cd site; python -m http.server 5176      # http://localhost:5176

# 5) 推上去就是发布
git add site; git commit -m "Add <series>/<book>"; git push
```

推到 `main` 后 `.github/workflows/deploy-pages.yml` 自动跑 verify → deploy，
约 2 分钟后 <https://alanjiao1988.github.io/comic-webisite/> 生效。

## 撤下一本书

从 `app.js` 删掉 book 块、删掉 `site/assets/<series>/<book>/` 和对应 PDF，然后 push。
GitHub Pages 每次发布整个 `site/` 快照，**不需要**单独去删远端文件
（Azure 时代那套 `az storage blob delete-batch` 已经不适用了）。

## 关键运维约束

1. **发布 = `git push` 到 `main`**。不要再去碰 `scripts/sync-azure.ps1`——
   那是旧 Azure 路径，且**已经被治理策略堵死**（见下）。
2. **CI 有硬门禁**，`.github/scripts/verify-site.mjs` 不过就发不出去：
   引用缺失、页数对不上、孤儿资源、PDF URL 拼错、超 1 GB。
   **不要为了让它过而放宽检查**，它拦住的正是历史上真出过的事故
   （`kalinga-ashoka` 整本丢失）。
3. **⚠️ 体积天花板**：GitHub Pages 已发布站点上限 **1 GB**，当前 **467 MB（46%）**，
   按每本 ~10 MB 算大约还能再加 **50+ 本**。超 85% CI 会告警。
   真顶到了就换 Cloudflare Pages（20,000 文件 / 单文件 25 MiB，余量极大）。
4. **PDF 不进本仓库**。合订本在独立仓库
   [`Alanjiao1988/comic-pdf`](https://github.com/Alanjiao1988/comic-pdf)
   （378 MB，正是它把本仓库从 83% 压到 46% 的）。
   `app.js` 里必须写 `pdf: pdfUrl('<series>', '<book>')`，
   **不要**改回 `'./assets/.../pdf/...'` —— CI 会拦，而且会把配额吃回去。
   新书的 PDF 传到那个仓库，两边 slug 必须一致。
5. **站点必须保持全相对路径**。它挂在项目站子路径 `/comic-webisite/` 下，
   靠的是 `./assets/...`、`register('./sw.js')`、`APP_SHELL` 用 `./`、
   以及 `sw.js` 用 `pathname.includes('/assets/')` 而不是绝对前缀。
   **任何一处改成以 `/` 开头的绝对路径都会当场把线上站点打挂。**
   （`pdf:` 是有意的例外——它是跨站绝对 URL。）
6. **旧 Azure 站点仍然活着但已停更**，见 README「旧 Azure 站点怎么处理」。
   `scripts/*.ps1` 仅存档；`runbook-azure-health.ps1`（只读）还能体检旧站。
   RG `comic` 上有 `CanNotDelete` 锁 `comic-protect`。

## 用户经常会问的事 — 直接照做

| 用户说 | 你做什么 |
|---|---|
| 「网址是多少」 | <https://alanjiao1988.github.io/comic-webisite/>。**不要**再给任何 Azure 地址（`*.azurefd.net` 已停更、`z7.web.core.windows.net` 公网 404） |
| 「这地址稳吗」 | 比之前稳得多：绑在用户自己的 GitHub 账号上、免费、无订阅回收风险。唯一要盯的是 **1 GB 上限（当前 83%）**。想更保险就绑自定义域名 |
| 「上线新书 / 发布」 | 走「标准流程」：拿产物 → 改 `app.js` → `verify-site.mjs` → 本地预览 → **`git push`**。不要碰 `sync-azure.ps1` |
| 「书架上少了一本 / 页数不对」 | `node .github/scripts/verify-site.mjs site` 一跑就知道；修 `app.js` 或补图后 push |
| 「换个配色 / 调阅读器交互」 | 改 `site/styles.css`、`site/app.js`，本地预览后 push。**别引入绝对路径** |
| 「网站打不开 / 图裂了」 | 先看 Actions 里最近一次 deploy 是否成功，再看 `verify` job 的报错；旧 Azure 站的 404 与此无关 |
| 「Azure 那边还要留着吗」 | 见 README「旧 Azure 站点怎么处理」：确认家人都切到新地址后再拆，能省 AFD Premium 的钱 |
| 「再画一本 / 重画某页」 | **不在本仓库做**，引导到上游 `Alanjiao1988/comic` |




