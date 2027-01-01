# P0 优化记录（2027-01-01，基线 main 91ba443 / v98）

## P0-1 缓存与 Service Worker + P0-2 版本号自动化（v99）
- 改动文件：`vercel.json`（新增）、`sw.js`、`index.html`、`js/app.js`（仅 ?v=）、`scripts/bump.mjs`（新增）、`version.json`（新增）、`package.json`。
- 缓存头：带 `?v=` 的资源 `immutable, max-age=31536000`；`/data/*` max-age=3600 + stale-while-revalidate=86400；`/assets/*` max-age=2592000；HTML/sw.js/manifest `no-cache`。
  取舍：css/js 本身无内容哈希，靠 `?v=<build>` 做版本化 URL 才敢 immutable；无 ?v= 的请求不给长缓存，更新不会被挡。
- SW：HTML network-first；CSS/JS/data/图片 stale-while-revalidate；install 预缓存去掉两个食物库 JSON（运行时按需缓存，首次访问不再重复下载 3.3MB）和 ?v= 重复变体，ASSETS 20→14 条。
- 版本号：`version.json` 的 build 是唯一来源，`node scripts/bump.mjs` 自动同步 sw CACHE、index/app 的 ?v=、package.json version。发布前只跑这一条。
