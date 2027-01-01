# 记录页手机端修复 2（2027-01-01，iPhone 二次实测）

Pan 刷新后截图 5 个问题，逐项根因与修复。本次用无头 Chromium
（chrome-headless-shell）390×844 实际渲染截图 + 量 rect 核对，
截图存 workspace `nutriscope-shots/`（不入仓库）。

## 1. 食物列表每项叠在一起
- 根因：`.food-results` 是 flex 列 + `max-height:300px`，子项默认
  `flex-shrink:1`，20 项被压到按钮 `min-height:44px`，内容（名称+营养行
  约 80px）溢出，压到下一项名称上。修复前实测：项高 44px、营养行高 36px
  （换行两行）、名称「馒头 馒头」。
- 修复：列表改 block 布局内部滚动（限高 300px ≈ 35vh），子项不收缩，
  每项高度自适应；营养行 `white-space:nowrap + text-overflow:ellipsis` 单行省略。
- 实测：项高 61px、项间距 6px、相邻项 top 差 67px ≥ 项高、重叠数 0、
  `scrollHeight == clientHeight`（59）无内容溢出、营养行高 18px 单行
  （scrollWidth 357 > clientWidth 306，省略号生效）。

## 2. 食物名称重复两遍
- 根因：中式食物 `name` 与别名 `zh` 相同（如馒头），渲染拼 `name + zh`。
- 修复：别名与名称相同、或名称包含别名、或别名包含名称时不显示别名
  （品牌项「霸王茶姬 伯牙绝弦…」+ 别名「伯牙绝弦」也去重；
  USDA 英文名 + 中文别名保留）。
- 实测：前 8 项名称为 馒头/花卷/油条/烧饼/肠粉/河粉/年糕/汤圆，各一次。

## 3. Dock 悬在中下部压住第②步
- 修复：`position:fixed; bottom:calc(10px + safe-area)`；另加 JS 用
  `visualViewport` 实时校正 bottom——iOS Edge 工具栏伸缩时 fixed bottom
  按布局视口定位会悬空，校正后贴视觉视口底（桌面 >1023 清除内联样式）。
  内容底部留白 `124px + safe-area`，最后内容可完整滚出。
- 实测（390×844）：Dock bottom 834、距视口底 10px、position fixed；
  main padding-bottom 124px。

## 4. 记录页太挤，第②③步被挤出屏幕
- 修复：结果列表限高 300px 内部滚动；选中食物后列表收起（`.picked`
  max-height 0 过渡），已选条显示食物+收藏+「换一个」（点换一个或聚焦
  搜索框重新展开）；若第②步仍在折叠线下则平滑滚动到它。
  选中项高亮：绿描边 + 左侧绿条 + 名称后 ✓。
- 实测：未选时第②步 top 615（视口 844 内可见）；点击「馒头」后列表高 0、
  第②步 top 396、「加入今日」top 587–639，全部在视口内且不被 Dock 挡
  （Dock top 760）。

## 5. 顶部白色横线
- 根因：页眉 `border-bottom:3px double var(--ink)`，深色下 --ink 是浅色，
  成刺眼白双线。
- 修复：页眉与今日 hero 改 `1px solid var(--line)` 低对比细线。
- 实测：深色 `1px solid rgb(58,63,54)`，浅色 `1px solid rgb(216,208,189)`。

## 渲染核对汇总（无头 Chromium 实测）
- 390×844 深色：重叠 0、名称无重复、Dock 距底 10px、第②步 top 615、
  选中后列表收起且加入按钮可见。截图 after-dark-390.png /
  after-dark-390-clicked.png，修复前 before-dark-390.png（复现 Pan 截图）。
- 390×844 浅色：重叠 0、Dock 距底 10px、页眉细线浅色版。after-light-390.png。
- 1280×800 桌面：重叠 0、名称单次、Dock 距底 22px，不退化。after-dark-1280.png。
- 附带发现并修：食物名曾被旧规则 `.food-hit span{text-align:right}` 右对齐，
  已改左对齐（截图核对发现）。
- `node --check js/app.js` 通过，`npm test` 9 个全过。
