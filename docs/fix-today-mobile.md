# 今日页手机端修复（2027-01-01 iPhone 实测）

无头 Chromium 390×844 真渲染截图 + 量 rect 核对（截图存 ~/workspace/nutriscope-shots/today-*.png，不入仓）。

## 根因
charts 模块的 `.module-body` 是双列网格，折叠包装后 `.module-inner` 是唯一子项，只占左列一半宽（实测 inner 宽 167px / 内容宽 362px）。能量图半宽、宏量标题两行、副标题三行竖排、图例右侧裁切，全部由此而来。桌面同根因：section 带 `.grid.two`，标题与 body 被当两列，图表挤右半。

## 逐项修复与实测
1. 顶部大留白：模块间距 34→24px、panel-head 下距 14→10px、hero 下距收紧、指标卡 padding 14→12；整页高 2333→2224px（0 记录种子）。
2. 能量图：满宽 362px、高 200px；Y 轴刻度 0/1355/2711 + 网格线 + kcal 单位；目标虚线满宽、标签右端；单日柱居中限宽 76px 带数值与「今日」标签；0 值显示淡网格 +「暂无记录 · 记一餐后这里显示摄入柱」。本周视图日期标签齐全。
3. 标题：改「宏量供能」，副标题「中国 AMDR 对照」单行；panel-head 全模块 nowrap + 副标题省略号，实测标题行高 23px 单行。
4. 圆环：有数据三段色环（绿/金/赭，与图例一致）+ 中心总 kcal；0 值淡环 +「0 kcal · 暂无记录」；多余竖线是零弧描边，零段跳过绘制后消失。手机环 190px。
5. 图例行：去项目符号、满宽单行，「蛋白质 0 g · 0%（AMDR 10–20%）」完整可见，scrollWidth == clientWidth == 362；tabular-nums，克数加空格「0 g」与 o 可区分。
6. Dock：fixed 贴底 + visualViewport 校正保留；实测距视口底 10px；滚到底最后一个模块底 720px < Dock 顶 760px，内容不被挡（main 底部留白 124px+safe-area）。
7. 滚动条：html scrollbar-width:none + ::-webkit-scrollbar 隐藏，滚动功能保留。

## 顺带
- 桌面 1280：图表恢复左右双列满宽（能量图 629px），不再挤右半。
- 浅色 390 渲染核对无回归；指标卡百分比字号收小、卡片间距 8px。
- node --check 通过，npm test 9 个全过。
