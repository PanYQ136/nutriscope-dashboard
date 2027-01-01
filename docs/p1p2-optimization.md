# P1/P2 优化记录（2027-01-01，基线 v101）

每批均跑 `npm test`（11 个全过）+ 390×844 无头 Chromium 真渲染截图量 rect，
截图存本地 `~/workspace/nutriscope-shots/p1p2-*.png`（二进制不进仓库）。

## P1-6 PWA 图标（v102–v105）
- 阻塞与路线：推送通道只接受文本、PNG 推不上去；GitHub Actions workflow 文件
  也被集成权限拒绝（403，见 P2-9）。最终路线：PNG 以 base64 存
  `scripts/gen-icons.mjs`（源图由 `scripts/gen-icons.py` 用 PIL+Noto Serif CJK 生成，
  赭底纸字「衡」印章），Vercel `buildCommand` 部署时写出真 PNG。
  关键坑：`vercel.json` 必须加 `"framework": null`，否则项目按 container 预设
  忽略 buildCommand（v103 实测图标 404，v104 加 framework:null 后 200 image/png）。
- 图标：icon-180/192/512（any）+ maskable-512（内容收进中央 80% 安全区）；
  manifest 图标切 PNG（保留一张 SVG 兜底），apple-touch-icon 切 180 PNG。
- `orientation: portrait` 已删除（横屏可用）。
- theme-color：meta 双 media（light #f4efe4 / dark #171a16），深色切换 JS 同步两条。
  manifest 的 theme_color/background_color 是静态字段无法跟随系统，保留浅色纸色。
- 实测：双域名 icon-180/512/maskable 均 200 image/png。

## P1-7 主线程性能（v105）
- 搜索索引：`mergeFoods` 预建每条食物 `_q`（小写名+中文别名）与 `_rank`，
  搜索不再逐条 toLowerCase；收藏改 Set 查找。390px 实测搜索耗时
  （`document.body.dataset.searchMs`）：牛肉 4ms / 鸡 2ms / chicken 2ms（约 1 万条全表）。
- computed 缓存：`save()` 与 `mergeFoods()` 递增 state 版本，`computed()`
  按版本+日期缓存；refreshExtras 的 3 次调用只算 1 次。周期切换 render 实测 12ms。
- 删除 8 秒 setInterval 饱腹感重算（render 时 refreshExtras 已刷新）。
- 没做 Worker：食物库 JSON 在 requestIdleCallback 里解析，解析后索引构建约 1 万条
  为毫秒级；把 3.3MB 字符串传 Worker 再结构化克隆回 1 万对象，收益不抵复杂度与
  离线/缓存风险。搜索已 2–4ms，Worker 化搜索同样无必要。

## P1-8 外部依赖（v105）
- Transformers.js：`js/photo.js` 新增 `importTransformers()` 多 CDN 轮换
  （jsdelivr → fastly → gcore → unpkg，版本锁定 3.5.2），Food-101 与 CLIP 共用。
- ZXing：unpkg → jsdelivr → fastly → gcore 轮换 + SRI
  （sha384 已按 unpkg 原文件计算，四源同文件同哈希）+ crossOrigin。
- CLIP 加载进度：pipeline progress_callback 显示下载百分比（与 Food-101 一致）。
- 没做：自托管 Transformers.js（单文件数 MB 且模型仍在 Hugging Face，
  自托管 JS 不解决模型可达性）；推理 Worker 化（Transformers.js 内部已用
  WASM 多线程，Worker 封装需重构候选回传，收益待实测）；动态 import 无 SRI 机制，
  靠版本锁定+多源轮换兜底。

## P2-9 测试与 CI（v102，部分阻塞）
- `tests/smoke.mjs`：Playwright 390×844 四 tab 截图 + scrollWidth 横向溢出断言 +
  Dock 贴底断言（gap ≤16px）。本地无 Playwright 时用无头 Chromium CDP 等价核对：
  四页 scrollW=390、Dock bottom gap=10px。顺带发现并修了食谱页 grid 子项
  min-width:auto 撑宽到 450px 的存量 bug（v107）。
- `package.json` start 改 `node scripts/serve.mjs`（跨平台，Windows 可用），
  新增 `npm run smoke`。
- 阻塞：`.github/workflows/ci.yml` 推送被 GitHub 集成权限拒绝
  （403 Resource not accessible by integration，workflow 文件需要 workflows 权限）。
  Pan 手动补一次即可：在 GitHub 仓库网页 Add file → Create new file，
  路径 `.github/workflows/ci.yml`，内容见文末附录。加上后 CI 自动跑
  node --test + Playwright 冒烟（公开仓库 Actions 免费），并可生成图标提交回仓库
  （与当前 Vercel 构建生成二选一，保留其一即可）。

## P2-10 无障碍（v106）
- 三 canvas：weekChart/weightChart 加 sr-only 数据表（随绘制更新），
  macroChart aria-describedby 指向可见图例。
- tabbar：按钮补 role=tab / aria-controls / aria-label，页面补 role=tabpanel，
  roving tabindex（选中 0、其余 -1），键盘切 tab 时焦点移入面板。
- period-bar：去掉 tablist，改 role=group + aria-pressed 二选一（选后者）。
- 两套全局 keydown 合并为一套（1–4 / / / ←→ / Esc 行为不变）。

## P2-11 信息密度（v107）
- 奶茶热量（原记录页）、蛋白质性价比/放纵餐/增肌加餐（原食谱页）、
  Gist 云同步（原我的页平铺）收进「我的 → 更多工具」五个折叠入口，命名写清用途。
- 食谱页留一行指路文案。主流程只留记一餐/今日/食谱。
- 实测：390px 我的页五入口齐全，奶茶按钮在新位置点击正常出结果，
  蛋白性价比/放纵餐内容正常渲染。

## P2-12 小项（v106–v107）
- 加入食物高亮改按条目索引（data-entry-idx），同名条目不再全亮。
- 演示记录：今日页顶部明显提示条（清除演示/知道了，关闭后不再出现；
  已有用户同样只出现一次，真实记录不受影响）。
- CSP：vercel.json 全站加 Content-Security-Policy + nosniff + Referrer-Policy。
  script-src 只放行四个 CDN + wasm-unsafe-eval；connect-src 放行 https:
  （USDA/OFF/wger/Fruityvice/GitHub Gist/Hugging Face 模型/用户自配识别服务
  都要连，逐个列白名单会挡住自配 endpoint，取舍后放宽 connect、收紧 script）。
  线上实测响应头生效、页面正常。
- 没做 CSS 拆文件：style.css 1160+ 行含大量层叠覆盖，拆分需逐条核对
  cascade 顺序，视觉回归风险高于收益；如要做建议单独一轮带四页截图对比。

## 附录：CI workflow（Pan 手动添加）
路径 `.github/workflows/ci.yml`，内容与本地同名文件一致：
test（node --check + npm test）、smoke（Playwright 390 冒烟+截图 artifact）、
icons（生成 PNG 并提交回仓库，可选）。
