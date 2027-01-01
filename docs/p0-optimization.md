# P0 优化记录（2027-01-01，基线 main 91ba443 / v98）

## P0-1 缓存与 Service Worker + P0-2 版本号自动化（v99）
- 改动文件：`vercel.json`（新增）、`sw.js`、`index.html`、`js/app.js`（仅 ?v=）、`scripts/bump.mjs`（新增）、`version.json`（新增）、`package.json`。
- 缓存头：带 `?v=` 的资源 `immutable, max-age=31536000`；`/data/*` max-age=3600 + stale-while-revalidate=86400；`/assets/*` max-age=2592000；HTML/sw.js/manifest `no-cache`。
  取舍：css/js 本身无内容哈希，靠 `?v=<build>` 做版本化 URL 才敢 immutable；无 ?v= 的请求不给长缓存，更新不会被挡。
- SW：HTML network-first；CSS/JS/data/图片 stale-while-revalidate；install 预缓存去掉两个食物库 JSON（运行时按需缓存，首次访问不再重复下载 3.3MB）和 ?v= 重复变体，ASSETS 20→14 条。
- 版本号：`version.json` 的 build 是唯一来源，`node scripts/bump.mjs` 自动同步 sw CACHE、index/app 的 ?v=、package.json version。发布前只跑这一条。

## P0-3 食物库中文数据质量（v100）
- 改动文件：`scripts/enrich_zh.py`（新增）、`data/foods-usda.json`、`data/foods-tw.json`、`js/app.js`、`js/calc.js`、`scripts/build_usda.py`。
- zh：词边界匹配扩充关键词表（约 190 词，含部位/烹饪状态），修掉 steak 含 tea 的子串误匹配（旧「牛肉 茶」340 条）。
  实测：空 zh 2160 -> 350；不同 zh 454 -> 2156。剩余空 zh 的 UI 标注「仅英文名」；结果显示英文名+最多 3 个中文别名+来源。
- 缺值：原始 CSV 不在本地，无法逐条区分真 0 与缺失，保守规则（见 enrich_zh.py 头注）：
  USDA 0->null 5267 处（钙 178/铁 191/维C 3934/钾 265/纤维 463/糖 236），台湾库 3273 处（糖全 null，源未提供）。
  null 在 UI 显示「—」；汇总不计入，营养条带 * 并注明为下限；wger/Fruityvice/OFF/USDA 联网缺字段改 null。
- 联网 USDA id `fdc-<id>` 改 `usda-<fdcId>` 与本地库统一，mergeFoods 按 id 去重（联网条目覆盖同 id 本地条目）。

## P0-4 customFoods 上限 + P0-5 跨零点（v101）
- 改动文件：`js/app.js`、`js/calc.js`、`tests/calc.test.mjs`。
- customFoods：联网多源搜索结果只进内存候选（_onlineFound）展示，不再每次 32 条全量落盘；
  用户选中/入账、扫码、中式菜、奶茶、放纵餐、拍照候选统一走 rememberCustom：
  按 id 去重、上限 200 条 LRU 淘汰最旧。旧数据加载时去重并裁剪到最近 200 条。
- 跨零点：today 改 let，visibilitychange/focus/每 60 秒检查，跨天后刷新 today+日期标签并重渲染；
  localDate/isNewDay 移入 calc.js 并补单测（另补 null 缺值汇总单测，共 11 个测试）。
