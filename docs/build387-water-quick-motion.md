# build387 · 常喝快捷弹窗动效

## 视觉与动效
- **遮罩层**：由透明渐显到全遮罩（约 0.28s），关闭时约 0.22s 渐隐；保持既有背景模糊。
- **弹窗卡片**：初始 `opacity: 0`、`translateY(26px) scale(.92)`；打开 `.show` 时以 `cubic-bezier(.18,1.24,.36,1)` 带回弹地上浮并恢复 1:1（0.46s），同时透明度渐显；关闭时以 `cubic-bezier(.4,0,.6,.5)` 缩小、下沉、渐隐（0.22s），JS 在 280ms 后隐藏节点。
- **水卡列表**：列表 6 项逐项错峰进场（`wqItemIn`，0.36s，每项延迟递增 35ms：0 / 35 / 70 / 105 / 140 / 175ms），从下方 10px 轻移并淡入；使用 `backwards` 填充，动画结束后不影响 hover / 按压 `scale(.99)` 过渡。
- **打开前滚动复位**：每次打开将卡片内部滚动位置复位到顶部。
- **减弱动态效果**：沿用全站 `prefers-reduced-motion: reduce` 规则（过渡与动画缩短至 0.01ms），同时 JS 将隐藏延时改为 30ms，避免无动画时还等待退场时间。
- 动效只作用于 `.water-quick-modal`，不影响首次指引、长按排序提示、快捷键帮助等其他复用 `.reorder-hint` 的弹层。

## 验证
- `npm test`：100 项通过（本次仅 CSS/JS 动效与版本更新）。
- 浏览器 QA（`check386-water-quick.mjs` 扩展）：
  - 打开途中检查 `document.getAnimations()`：卡片 `transform` / `opacity` 过渡与 6 个 `wqItemIn` 动画同时运行，卡片实测处于半途状态（`scale≈0.94`、`opacity≈0.27`），第 6 项延迟 0.175s；
  - 关闭途中检查：`.show` 已移除但节点尚未 `hidden`，卡片 `transform` / `opacity` 退场过渡仍在运行；300ms 后完全隐藏；
  - 原功能断言（长按不误触、排名、记一瓶、+1 杯、短按、重开、跳转记录页）全部保持 PASS；
  - 390 / 320 / 1440 三视口弹窗截图与无横向溢出保持通过，无控制台错误。
- 回归：`check382-water.mjs`、`check385-drinks.mjs` 保持通过。
