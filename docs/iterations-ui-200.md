# 界面与可读性自主迭代 200 轮

规则：每轮一个具体可验证改进，390+1280 真实渲染截图，npm test，build+1 推 main 并核验线上。不凑数；改功能语义先停下等 Pan 决定。版本=build/1000。

起点：build149/0.149（豆包 commit a1ad5ea）。2027-01-02 本地先与 GitHub main 同步（本地原 v131 备份在工作区外，rsync main 覆盖，保留 assets/icons），同步后 npm test 36/36。

## 全站审计候选（按收益排序，证据：390/1280 深浅截图+DOM 测量，audit149）

触控目标：1 份量快选 100/150/200g 高34px；2 食材胶囊×宽19px；3 食谱「修改」高32px；4「记录今日体重」高30px；5 演示条按钮高26px；6 图表明细按钮高30px；7 周菜单换一道高26px；8 复选框22px且标签行高不足；9 品牌「官网」链接26x15px；10 页脚 GitHub 链接高15px；11 更新浮窗关闭30x32px；12 折叠箭头按钮热区；13 周期切换按钮高度；14 搜索清除×热区；15  gram 步进按钮间距。
文字/换行：16 hero 行动条「搭配」孤字换行+箭头独行；17 hero 结论副文 mg 单位断行；18 营养素标题与备注390挤压；19 宝塔备注同类挤压；20 指标卡目标行能量两行其余一行不对齐；21 评分「/100」390断行；22 食谱覆盖度「超23mg」贴 Dock 截断观感；23 目标摘要两行断点不均；24 食物名长别名行高；25 来源标签与名称层级；26 设置分组小节标题与正文层级差小；27 我的摘要卡小字对比；28 页头 kicker 字距过宽；29 日期行与品牌名基线；30 演示条文字省略号截断信息。
语义色/对比：31 饮水0%绿色百分比误导；32 零值指标百分比颜色；33 深色 muted 小字对比；34 失衡标签与百分比同色重复强调；35 评分金色小字对比；36 热力图 none 格文字对比；37 占位符文字对比；38 禁用按钮对比；39 链接与正文区分；40 焦点环在深色可见性。
布局/遮挡：41 桌面 hero 填充色块半幅硬边；42 Dock 遮挡列表末项观感；43 我的页设置入口贴 Dock；44 桌面营养素条数值列右距；45 指标卡桌面留白不均；46 食谱卡片网格桌面列宽；47 记录页桌面双列断点；48 设置页桌面最大宽；49 空状态文案与按钮间距；50 首次指引卡片小屏高度；51 长按提示与欢迎指引一致性；52 周期自定义日期输入390布局；53 条形图标签与数值基线；54 宏量图例换行；55 体重趋势空状态。

## 第1批（轮1-10，build150-159）
- 轮1 build150：小按钮触控热区≥40px（份量快选/修改/记体重/图表明细/换一道/胶囊×宽19→40）。证据 audit149 lowTouch。验证见批汇报。不足：演示条/复选框/链接另轮处理。
- 轮2 build151：hero 行动条均衡换行/箭头首行对齐，结论副文行高。证据 audit149-390-today 孤字换行。
- 轮3 build152：今日模块标题备注小屏换行左对齐。证据 audit149-390 营养素标题/备注挤压。
- 轮4 build153：指标卡目标行小屏预留两行高对齐。证据 audit149 能量目标两行其余一行。
- 轮5 build154：零值指标百分比中性灰。证据 audit149 饮水0%绿色。
- 轮6 build155：评分标签 nowrap。before 390「膳食评分 /」与「100」两行；after 单行（截图 r6）。
- 轮7 build156：scroll-margin 覆盖模块/折叠/表单控件。before 末项距Dock 48px达标、仅4个按钮有避让；after 全模块/控件96px。
- 轮8 build157：深色 --d-muted #b3b7a8→#c0c4b4。before 对 card 7.78:1，after 8.95:1（paper 9.87:1）。
- 轮9 build158：占位符 opacity .75→1（before 约3.2:1，after 浅5.53/深8.95:1），禁用按钮 .45→.58。
- 轮10 build159：食材胶囊×热区40px但胶囊高64→46px，390换行间距回测无横溢。before menu-chip 171x64，after 见 measure。

## 第2批（轮11-20，build160-169）+ 第1批返修（build170-171）
证据截图目录 ~/workspace/nutriscope-shots/iter200/，每轮 390/1280 深浅四页（r{轮}b{build}-{390,1280}{,dark}-{today,log,recipes,mine}.png）。DOM 溢出断言：390/320 元素 scrollWidth<=clientWidth 且右缘<=视口（评分/胶囊专项），文档 scrollW=视口宽，无 pageerror，npm test 36/36。
- 轮11 build160：复选框 22→26px、勾 12→14px。before 22x22，after 实测 26x26（390/1280 深浅）。
- 轮12 build161：品牌「官网」链接 26x15→inline-flex min-height40。after 实测 46x40。
- 轮13 build162：演示条按钮 min-height 26→40px。before 42x26/条高36，after 按钮40高（条随之增高，取舍：触控优先于36px细条）。
- 轮14 build163：hero 填充色块右缘硬边→末56px渐隐透明。before gradient .07→.03 硬停，after .03 calc(100%-56px)→transparent（computed 实测）。
- 轮15 build164：设置分组标题 17→19px 拉开与小节14px层级。after computed 19px。
- 轮16 build165：页脚链接高15→inline-flex min-height40。after 1280 实测 108x41。
- 轮17 build166：更新浮窗关闭 30x32→40x40、刷新钮高32→40，胶囊纵向 padding 7→3 保持总高约46。
- 轮18 build167：搜索清除× 38→44px。after 实测 44x44。
- 轮19 build168：28天热力图格高 36→44px（≤420 32→40px），blank 同步。
- 轮20 build169：眉题 kicker 字距 .18/.16em→.12em。before computed 2.16px，after 1.44px。
- 返修轮6 build170：评分列 min-width 64→88px。before 390/320 span scrollWidth78>clientWidth55「100」被裁；after scroll79=client79、右缘376/306<视口，完整「膳食评分 / 100」。
- 返修轮10 build171：食材胶囊 flex:1 1 100%→0 1 auto fit-content 流式，超长名 max-width100% 占满行。before 390 胶囊 298x46 整行（豆包实测4胶囊容器高202）；after 172x46/127x46 fit-content（本机演示2胶囊容器高98→98，宽度收敛，多胶囊时纵向占用下降）。取舍：不再声称不撑高，fit-content 减少整行浪费。
不足：演示条增高；热力图纵向变长；第3批方向：食物长别名行高、来源标签层级、摘要卡小字对比、链接区分、焦点环深色、桌面指标卡留白、空状态间距、自定义日期390布局。

## 第3批（轮21-30，build172-181）
证据截图 ~/workspace/nutriscope-shots/iter200/r{21-30}b{172-181}-{390,1280}{,dark}-{today,log,recipes,mine}.png（160张；轮21/28/30空状态、22/23搜索milk、29自定义日期展开态拍摄）。每轮 npm test 36/36、390/320 元素级溢出断言（scrollWidth<=clientWidth、右缘<=视口）、无 pageerror。补丁全部合并现有规则，未堆文件末尾。遗留 +2px：折叠按钮所在 panel-head/module-tagrow scrollWidth=clientWidth+2（390/320 均有，右缘不超视口），第4批处理。
- 轮21 build172（豆包回归）：hero 行动条孤行。根因 .hero{gap:8px} 被 section.hero.module{gap:18px} specificity 压过。before 390 .next-action 宽256、.na-text 158.7px/2行「一餐」孤行，320 宽186/88.7px/3行；after gap8+padding 11→9，390 宽266、.na-text 172.7px/1行、高62.3→42.3，320 宽196/102.7px/2行。评分 span 390/320 scroll79=client79、右缘376/306 不裁（轮6返修不回退）。
- 轮22 build173：食物长别名降阶。before 别名 16px/600 与主名同级（Milk, sheep, fluid 牛奶 奶）；after .fh-name .muted 13px/400，主名行高22px不变、别名不再抢行。
- 轮23 build174：来源标签层级。before meta 内「· USDA SR Legacy」纯文本 muted 13px、已选 .src muted/透明底/浅边；after meta 来源包 .fh-src 胶囊（ink-2/paper-2 底/line-strong 边，12px，对比5.97→8.16:1），.src 同步同层级。
- 轮24 build175：我的摘要卡标签层级。before 标签与小字同为 muted 12px/400（浅对比5.01:1、深9.17:1）；after 标签 ink-2/600/字距.04em（浅8.16:1、深9.87:1），小字保持 muted。
- 轮25 build176：链接区分+品牌链接溢出。before 下划线色=字色绿、粗细 auto，品牌「官网」父 span scroll42>client38；after 下划线 1.5px 赭色60%，品牌 a 去横向负边距，log 页溢出项 4→1（余折叠+2px）。
- 轮26 build177：深色焦点环。before 输入焦点晕 green-soft 深色 alpha .14/浅 .10；after color-mix(green 42%)，computed 深 rgba(143,180,147,.42)、浅 .42，边框绿不变。
- 轮27 build178：桌面指标卡纵向节奏。before 标题-数值间隙14px、数值-目标2px、卡高126；after 8px/6px、卡高124，底留白20px不变。取舍：只动桌面（选择器压过后置 margin-top:14），390 卡高不变。
- 轮28 build179：空状态间距。before 今日空记录 li 高84/lh28.5/pad13、周菜单空文案高25/pad0；after li lh24.75/pad16 高83（行距收紧、高度基本不变，不声称压缩），周菜单高36、pad10/0/4、lh22.4。
- 轮29 build180：自定义日期390布局。before 起止输入各131px、右缘306、右侧死区70px；after flex均分各166px、右缘376（桌面 max-width220 防拉满），320 仍各131px（日期控件 min-content 下限）右缘306不溢。
- 轮30 build181：热力图 none 格对比（审计36）。before opacity:.75 浅色日期字有效对比3.44:1（深5.68）；after 去该 opacity（基类.92 仍在）浅4.97:1、深7.78:1，空缺感由虚线框+透明底承担。
不足：折叠+2px 溢出未修；320 自定义日期输入仍131px、说明文字两行；空记录 li 高度未降。第4批方向：折叠按钮+2px、演示条省略信息（30）、目标摘要断点（23）、食谱覆盖度贴Dock（22）、日期行基线（29）、失衡同色重复（34）、条形图基线（53）、宏量图例换行（54）、体重趋势空状态（55）、hero mg断行（17）。

## 第4批（轮31-40，build182-191）
证据截图 ~/workspace/nutriscope-shots/iter200/r{31-40}b{182-191}-{390,1280}{,dark}-{today,log,recipes,mine}.png（160张）。每轮 npm test 36/36、390/320 元素级溢出断言全页 n=0（轮31起清零）、无 pageerror。补丁合并现有规则。
- 轮31 build182：折叠按钮+2px清零。根因收起旋转-90°、按钮高44（button min-height）变宽44。before 390/320/1280 panel-head/module-tagrow scrollWidth=clientWidth+2（today n=4、log n=1）；after .collapse-btn 正方形40x40+min-height40+padding0，四页390/320溢出 n=0。
- 轮32 build183：体重图轴标签 11→12px（刻度/kg/日期/最新值），kg 基线 y12→14 防顶裁。before canvas 11px 低于全站12px下限；after 12px。
- 轮33 build184：28天趋势图标签 10→12px（目标/日期），底轴 B=h-18→h-20 给12px日期留基线。before 10px；after 12px。
- 轮34 build185：体重空状态。before canvas 高180、提示左上44,30、大片空白；after is-empty 高96、提示居中+虚线基线，有数据自动恢复180。
- 轮35 build186：演示条小屏完整信息。before 320 demo-text 宽144 nowrap 省略号截断「不动真实记录」；after ≤420 允许换行，320 文本高17→32 两行完整、条高50不变。
- 轮36 build187：目标摘要按项不拆。before overflow-wrap:anywhere 数值与单位可分离（390摘要246x38、320 176x56）；after 每项 .ts-item nowrap、去掉 anywhere，断点只落在「·」间。
- 轮37 build188：宏量图例小屏换行。before .macro-main nowrap 高22、390宽260/320同宽硬撑；after ≤420 height auto+balance 换行，320 行高22→23（实测含行距），不溢出。
- 轮38 build189：320页眉。before h1 130x56 两行、日期148x34 两行、页眉高81；after ≤360 h1 21px nowrap 123x26、日期149x17单行、页眉高64。390/1280不变。
- 轮39 build190：评分金色对比。before 浅色 --gold #b98a2f 对 paper 2.72:1（大字需≥3）；after 新增 --gold-strong #96700f 对 paper 3.96:1、深色 #d3a94f 不变，图表金色不动。
- 轮40 build191：hero 结论数值单位不拆。before 「钠 316 mg」等可在数值/单位间断行（320 verdictSub 196x72 三行）；after 钠/糖/GL 各包 .nowrap，断点只落在标点处。
不足：320 hero 结论仍三行（宽度所限）；演示条320两行文本；图例320行高微增。第5批方向：失衡同色重复强调（34）、食谱覆盖度贴Dock（22）、目标摘要卡断点（23）、桌面营养素数值列右距（44）、食谱卡片桌面列宽（46）、记录页桌面双列断点（47）、设置页桌面最大宽（48）、首次指引小屏高度（50）、长按/欢迎一致性（51）、周期按钮高度（13）。

## 第5批（轮41-50，build194-203）+ 第4批返修（build192-193）
证据截图 ~/workspace/nutriscope-shots/iter200/r{40f,40g,41-50}b{192-203}-{390,1280}{,dark}-{today,log,recipes,mine}.png（192张）。每轮 npm test 36/36、390/320 元素级溢出断言 n=0、无 pageerror。补丁合并现有规则。
- 返修 build192：--gold-strong 深色单一来源。新增 --d-gold-strong:#d3a94f，html.dark/body.dark 与 prefers-color-scheme:dark 三处映射。before media 深色（JS首屏失败路径）computed #96700f（浅色回落）；after 三条路径均 #d3a94f。
- 返修 build193：.nowrap 从 @media(max-width:820px) 提全局。before 1280 computed normal；after 390/1280 均 nowrap。
- 轮41 build194：失衡同色重复强调。before 百分比与标签同为 rgb(95,15,10)（顶线/条亦同色，四重）；after 百分比中性 ink-2 rgb(60,66,58)，失衡色只留标签/条/顶线。
- 轮42 build195：食谱覆盖度贴 Dock。before .rc-metrics.cov scroll-margin-bottom 0；after 112px，锚点/聚焦避让 Dock。
- 轮43 build196：目标摘要卡桌面封顶。before 1280 项宽260px；after repeat(4,minmax(0,200px)) 项宽200px，641px 项宽138px 不变。
- 轮44 build197：桌面营养素数值列 200→150px。before 数值列200/条808px；after 150/858px（条+50）。
- 轮45 build198：食谱覆盖度桌面封顶720px。before 宽890/列293px；after 720/列236px。
- 轮46 build199：记录页桌面收窄。before 模块宽1100px；after #panel-log 封顶920px。取舍：双列会打乱长按顺序的视觉语义，不采用，改收窄行长。
- 轮47 build200：设置页桌面封顶860px居中。before 1100px；after 860px。
- 轮48 build201：首次指引矮屏压缩。before 320x480 卡高402px；after @media(max-height:560px) 收 padding/gap，卡高365px。
- 轮49 build202：长按/欢迎一致性。欢迎卡宽 min(380px)->min(360px) 与长按卡同宽，h3 同为20px，主按钮同宽100%/min-height46px（实测48px，含内边距）。
- 轮50 build203：周期按钮高48->44px（实测45px含边框），条高60->57px，仍达44px触控下限。
不足：记录/设置桌面收窄后两侧留白增大；摘要网格封顶后右侧留白。第6批方向：平板768-1024断点、横屏矮高、200%缩放、离线/错误空状态、打印样式、长食物名/大数值极端内容、焦点顺序可见性。
200轮余量评估：原55项审计候选已基本清完（余 gram步进间距、日期基线等少数）；按现有页面真实问题密度，后续每批需新审计面（平板/横屏/缩放/极端内容/状态）才能凑出有价值轮次，估计真实可做约60-100轮，200轮大概率需扩到功能/数据或接受微调边际递减，不建议凑数。

## 第6批（轮51-60，build204-213）新审计面：平板/横屏/缩放/离线/打印/极端内容/焦点
审计证据 audit203-*.png（768x1024/1024x768/844x390/640x450/800x360 四页+离线+极端长名）。每轮 390/1280 深浅截图 r{51-60}b{204-213}-*.png + 相关视口 768/844x390/900/640 今日页，npm test 36/36，390/320 及相关视口元素级溢出断言 n=0，无 pageerror。补丁合并现有规则。
- 轮51 build204：821-1023 图表双列挤爆。before 844x390 溢出 n=17（donut panel sw516>cw327、右缘1013），900/960/1023 n=12-13；after charts 单列阈值 820→1023，各宽 n=0。
- 轮52 build205：深色打印。before @media print 无颜色令牌重置，深色浅字印白纸；after print 内 html.dark/body.dark/:root 令牌强制浅色（!important）。
- 轮53 build206：横屏页眉。before 844x390 .top 高113px（占视口高29%）、h1 42.2px；after 高76px、h1 28px。
- 轮54 build207：平板 Dock 按钮加宽（641-1023 padding 26px/13px），初版被后置 max-width:1023 规则压过未生效，轮58 修正。
- 轮55 build208：平板食谱双列。before 768 食谱卡单列 706px；after 641 起双列，#recipes 列宽 333px。
- 轮56 build209：离线条吸顶常驻（static→sticky top:0），禁用态 opacity .38→.55。
- 轮57 build210：超长食物名钳 2 行。before 极端长名高 67px（3行）；after 45px（2行省略）。
- 轮58 build211：轮54 级联修正。before 768 Dock 按钮 49x53、Dock 宽219；after body .tabbar button 提高权重，按钮 80x54、Dock 339。
- 轮59 build212：横屏首次指引。before 844x390 卡 clientH356<scrollH363 需滚动、图标56；after 图标40/h3 18，clientH=scrollH=340 不滚动。
- 轮60 build213：打印重绘 canvas。before 图表按深色令牌绘制、打印令牌回浅后画布仍浅字；after matchMedia('print') change 触发 render() 重绘。
不足：打印实机 PDF 未验（无头环境仅 CSS/代码核对）；Dock 平板加宽后 339px 占 768 宽 44%；200% 缩放（640）与焦点可见性审计未发现真问题，未凑轮。
200轮余量评估更新：已完成 60 轮。新审计面（平板/横屏/缩放/离线/打印/极端/焦点）本批挖出 10 个真问题，但密度明显下降（缩放/焦点无问题、打印占 2 轮）。估计界面/可读性真实余量约 20-40 轮（再扩：无障碍语义/键盘全流程、iOS Safari 特有、超大字体系统设置、慢网骨架），到 200 需扩功能/数据方向或接受边际微调。建议 Pan 在约 80-100 轮时定方向，不要硬做满 200。

## 第7批（轮61-70，build214-223）无障碍/键盘/iOS/打印/对比
审计证据 audit213-*.png（390/320/1280/844x390 深浅 + 对比扫描 + 输入框字号扫描）。每轮 390/1280 深浅四页截图 r{61-70}b{214-223}-*.png（160张）+ 专项证据，npm test 36/36，390/320 元素级溢出 n=0，无 pageerror。补丁合并现有规则。
- 轮61 build214（豆包返修轮52）：打印令牌补全。before 深色 print 模拟 --green=#8fb493/--imb-3=#d92c1c 等浅色值印白纸；after @media print 补 --green/--gold/--gold-strong/--imb-1/2/3/--green-soft/--accent-soft/--gold-soft 浅色 !important + html.dark,html body 背景 #fff。证据 r61b214-print-dark.pdf（实际 PDF）+ print 媒体 computed 全浅色。
- 轮62 build215：深色失衡标签文字对比。before lv2 #f04a30 对 card 4.35:1、lv3 #d92c1c 3.28:1（12-13px 需 4.5）；after 新增 --imb-2-text:#ff5a3c（5.15:1）/--imb-3-text:#ff7557（6.02:1）只用于标签/覆盖度文字，条/顶线保留原三档深红表程度。取舍：深色文字亮度序与程度序不一致，靠文案+条色区分。
- 轮63 build216：浅色赭色小字对比。before kicker/h1 span --accent #b5502a 对 paper 4.42:1；after --accent-strong:#a84824（5.06:1，深色映射 --d-accent-strong 三路径），只用于小字。
- 轮64 build217：iOS 聚焦缩放+标签。before #syncText 12px、日期输入 15px（<16 聚焦自动放大）、#gistToken 无 aria-label；after 均 16px，gistToken 补 aria-label+autocomplete=off。全站输入框扫描无 <16 残留。
- 轮65 build218：指引弹窗焦点。before aria-modal 但打开后 active=BODY、Tab 可走出背景；after 打开聚焦确认钮、Tab 陷阱、关闭还原焦点（欢迎/长按两弹窗）。证据 r65b218-guide390.png，active=firstGuideOk。
- 轮66 build219：forced-colors 高对比。before 无适配，条/热力图只靠颜色；after @media(forced-colors:active) 条边框 CanvasText、填充 Highlight（含失衡条特异性覆盖）、热力图/卡片边框、焦点 Highlight。证据 r66b219-forced390.png，模拟 match=true、填充 rgb(55,0,110)=Highlight。
- 轮67 build220：iOS 横屏字号膨胀。before 无 text-size-adjust；after html -webkit-text-size-adjust:100%。无头环境无法复现 iOS 膨胀，仅 CSS 核对。
- 轮68 build221：toast 读屏播报。before 撤销/离线 toast 无 aria-live；after undoToast aria-live=polite、offlineToast role=status（appToast 原已有 role=status）。
- 轮69 build222：搜索读屏。before 结果数无播报、输入框无 expanded/controls；after sr-only aria-live 只播「找到 N 条，显示前 M 条」、aria-controls=foodResults、aria-expanded 随结果。
- 轮70 build223：周能量图标签字号。before 轴刻度/柱顶/日期 11px（低于全站 12px 下限，轮32/33 漏此图）；after 12px、左距 L 40→44 防刻度裁切。js/app.js 无 11px 残留。
不足：轮67 无 iOS 实机验证；轮62 深色文字亮度序取舍如上。
剩余真实问题清单（未做）：1 长按拖动排序无键盘替代（需新增 UI，语义取舍待 Pan 定）；2 热力图选中格无 aria-pressed；3 宏量环图 canvas 固定 220px、CSS 190px，Retina 2x 下中心数字微糊；4 周柱点选详情仅鼠标/触摸，键盘无替代（sr-only 数据表有数值但无「查看当天记录」）；5 慢网食物库骨架无 aria-busy；6 极端百分比/克数（四位数）未实测；7 gram 步进间距、日期基线（原审计遗留小项）；8 iOS Safari 实机特有问题无设备验证；9 打印实机纸面未验。
扩项选项（枯竭时请 Pan 定）：A 继续无障碍深挖（键盘全流程/读屏实测语义）；B 功能（键盘排序、离线队列、数据导入校验提示）；C 数据（中式菜估算校准、品牌库扩充）；D 停在约 70-80 轮，界面已够用。

## 第8批（轮71-80，build224-233）方向A无障碍/可读性深挖
证据截图 ~/workspace/nutriscope-shots/iter200/r{71-80}b{224-233}-{390,1280}{,dark}-{today,log,recipes,mine}.png（160张）。每轮 npm test 36/36、390/320 元素级溢出 n=0、无 pageerror。C 数据未动；B 键盘排序只列方案（见下）。
- 轮71 build224（豆包返修打印令牌）：@media print 补 --accent-strong:#a84824、--imb-2-text:var(--imb-2)、--imb-3-text:var(--imb-3)。before 深色 print --accent-strong=#e08a5c（约2.7:1）、imb-text 亮色；after print 媒体模拟 computed 全部文字令牌浅色（paper/ink系/muted/accent/accent-strong/green/gold/gold-strong/imb-1/2/3/imb-2-text=#9e1b12/imb-3-text=#5f0f0a）。
- 轮72 build225：热力图选中语义。before .heat-cell 无 aria-pressed、详情无播报；after aria-pressed 随选中同步（实测点击 true）、#heatDetail aria-live=polite。
- 轮73 build226：慢网 aria-busy。before 食物库加载骨架无 busy 语义；after #foodResults 加载期 aria-busy=true、完成/失败 false，骨架 role=status。
- 轮74 build227：宏量环图 Retina。before canvas 背板 220x220、CSS 190px（2x 屏需 380，中心数字微糊）；after 背板 440x440+ctx 2x 变换，CSS 仍 190。注：首版逗号表达式致 vals 未声明报错，批内已修并复测 errs=[]。
- 轮75 build228：28天趋势图数据表。before canvas 无 aria-describedby、无数据表（其余三图均有）；after sr-only #trend28Table（日期/摄入/评分 28 行）+ describedby。
- 轮76 build229：日期基线。before 390 h1 底47/日期底41 差6px；after ≤820 .top align-items:baseline（合并进生效规则，首版被后置 center 压过已修正），差 1px，桌面不变。
- 轮77 build230：克数预设选中语义。before .on 仅视觉、无 aria-pressed；after syncGramPresets 同步 aria-pressed（实测 150g=true 其余 false）。gram 步进本体审计：按钮 44x52、输入 126x52、与餐次 select 同高同顶，无需改。
- 轮78 build231：周柱键盘替代。before canvas tabIndex=-1、明细仅点按；after tabindex=0、←/→ 选日、Esc 清除、aria-label 说明、#weekDetail aria-live。实测 ArrowLeft 出明细、Esc 隐藏。
- 轮79 build232：装饰图形隐藏。before 8 个 svg 仅 2 个 aria-hidden、宏量图例 ■ 无隐藏；after 全部 svg aria-hidden=true、■ aria-hidden。
- 轮80 build233：收藏星号语义。before 食物名「★ 」读屏读作星号；after 星号 aria-hidden + sr-only「已收藏」。
极端四位数实测（未占轮）：390/320 指标卡注入 12,345 kcal/1,234g/12,500mL，scrollWidth=clientWidth、溢出 n=0，无需改。
不足：aria-busy 完成态依赖加载回调，极慢网下读屏仍等待；周柱键盘无视觉焦点柱高亮（明细文字承担反馈）。
剩余真实问题：1 长按排序键盘替代（方案见下，待 Pan 定）；2 iOS Safari 实机；3 打印纸面实机；4 周柱键盘焦点视觉高亮。A 面已基本枯竭，再做多为微调。
键盘排序方案（B，未实施）：方案一 模块标题栏加「上移/下移」小按钮（可见、触控亦可用，改动最小，但每模块多两按钮占位）；方案二 标题聚焦后 Alt+↑/↓ 移动+aria-live 播报新位置（零视觉占位，需提示文案教用户）；方案三 编辑模式开关（恢复按钮，与 v138 去按钮方向冲突）。建议方案二+首次提示补一句，待 Pan 定。

## 第9批（轮81-90，build234-243）aria-busy返修+键盘排序+无障碍残留
证据截图 ~/workspace/nutriscope-shots/iter200/r{81-90}b{234-243}-{390,1280}{,dark}-{today,log,recipes,mine}.png（每轮16张）+ r84b237-390-weekfocus.png。每轮 npm test 36/36、390/320 元素级溢出 n=0、无 pageerror。C 数据未动。
- 轮81 build234（返修轮73）：aria-busy 竞争。before index/full 并发时 index 先完成 _setBusy(false) 误报不忙、重复 loadIndexDB 先置 true 再 return 可能卡 true；after _syncBusy(){_setBusy(dbState==='loading'||_fullLoading)} 在 index/full 完成与失败后统一调用，no-op 也走 _syncBusy。断言：并发保持 true 到两者结束、重复 no-op 不置 true（逻辑模拟断言 PASS + 实机加载后 busy=false）。
- 轮82 build235：键盘排序方案二。模块标题（无可见标题的模块本体）tabindex=0 + aria-label 说明，Alt+↑/↓ 移动、保存顺序、aria-live 播报「已移到第 N 位/已在最前最后」、移动后焦点保留。实测 nutrients 上移后顺序 hero,nutrients,main…、保存 localStorage、下移恢复、边界播报、focusKept=true。
- 轮83 build236：首次长按提示补键盘一句；设置「关于」补键盘操作说明（Alt+↑/↓ 排序、周图 ←/→/Esc）。
- 轮84 build237：周柱选中视觉高亮。before 键盘选日只有明细文字；after 选中柱赭色描边框（聚焦 2.5px/非聚焦 2px），点选/Esc/聚焦/失焦均重绘。实测聚焦+ArrowLeft 明细出、截图 r84b237-390-weekfocus.png。
- 轮85 build238：核心指标/次要指标/趋势与宏量补 sr-only h3 标题（before 标题导航缺三模块）；排序焦点选择器跳过 sr-only 标题，焦点仍落模块本体不落隐藏标题。
- 轮86 build239：宏量环图/28天趋势/体重图 canvas tabindex=0（before 仅周图可聚焦，其余 role=img 键盘不可达）；四图 describedby 目标均存在。
- 轮87 build240：skip-link 落点 #todayWrap（切到其它页时指向隐藏区）→ #main tabindex=-1，焦点入当前主区；#main:focus 不画框。
- 轮88 build241：tablist 补 Home/End（ARIA tabs pattern，before 只有 ←/→ 与数字键）。
- 轮89 build242：热力图 roving tabindex。before 28 格 28 个 Tab 位；after 1 个 Tab 位（默认今日格），←/→ ±1、↑/↓ ±7、Home/End 移动，点选同步。实测 tabbable=1、左移 01-02→01-01、上移→12-25。
- 轮90 build243：欢迎/长按两弹窗补 aria-describedby 指向说明段（before 只有 labelledby）。
不足：键盘排序标题 aria-label 覆盖标题原文读法（已含模块名）；iOS 实机、打印纸面仍未验。
剩余真实问题：A 面基本枯竭（余 iOS/打印实机验证类）；再扩需 B 功能或 C 数据方向，待 Pan 定。

## 第10批（轮91-100，build244-253）B功能5项
Pan 审定清单后按序做5项，每项2轮；不改营养算法/数据口径/核心流程。验收：390/320/1280 溢出 n=0、无 pageerror、触控≥40、最小可见字12px、npm test 36/36。截图 ~/workspace/nutriscope-shots/iter200/r{91,93,94,95,97,99,100}b*.png + before r91/r93b243。
- 轮91 build244 饮水快捷量：设置「偏好与提醒」新增常用杯量（整数50-1000默认250，非法 toast 不保存并回填）；profile.waterCupMl 持久化，饮水卡 title/aria/浮字/入账同步。实测设350→卡 title「点一下 +350ml」、点击 waterMl 0→350；填30被拒保持350；恢复默认250。before 固定250。
- 轮92 build245 饮水文案全同步：行动条「点我 +N mL」、行动 toast、喝水提醒、首次指引均随杯量；全站无写死 +250（恢复默认文案除外）。
- 轮93 build246 搜索历史：localStorage nutriscope-search-history-v1 最近10条去重截40字；聚焦且空输入展示（不占首屏），chip 点选回填搜索，单删×40px、清空、空态文案。实测空态→搜米饭选中存["米饭"]→单删回空态，chip高40。
- 轮94 build247 历史触发补全：Enter、联网搜索也记录；失焦180ms收起（chip点击先落地）。
- 轮95 build248 导出预览：exportJSONText() 唯一序列化，预览与文件同源；设置数据区显示 JSON 条数/日期范围/组合数 + CSV 行数。实测「200条（2026-12-04至2027-01-02）·含1个组合；CSV 200行」。
- 轮96 build249 CSV 同源+体积：exportCSVText() 抽出共用，预览加约 KB（实测约32KB）。注：本轮首版脚本断言失败未落盘但已 bump，按行重做未重复 bump。
- 轮97 build250 复制到日期：单条「复制」/餐头「复制整餐」→复制条选日期确认，只追加不覆盖、选今天再加一份（文案明示）、新 id 不撞、演示标记不带入。实测单条复制到明天+1、整餐同日复制+3、id 全唯一。
- 轮98 build251 复制撤销：undoToast 显示条数/日期/只追加，撤销按新 id 精确移除。实测撤销后目标日0条、总数回原值。
- 轮99 build252 常用餐组合：state.mealTemplates={v:1,items:[{id,name,meal,items:[{foodId,grams}]}]} versioned，sanitize 上限20组合/20项/名30字，旧数据无字段兼容为空；保存今日该餐（真实记录）、一键加入独立副本；Gist mergeBackup 按 id 合并组合，导出/同步码整 state 携带。实测保存6项组合、加入+6条、导出含 mealTemplates。
- 轮100 build253 组合改名/删除：行内改名输入+保存（空名拒绝）、删除 confirm（已加入记录不受影响）；组合摘要截前3项防撑高。批内修复：renderTemplates 括号错位致 pageerror（box is not defined）已修并复测无错；旧数据（删 mealTemplates/waterCupMl）重载兼容，空态正常、杯量回250。
不足：搜索历史仅记录选中/Enter/联网，纯输入未选不记（避免噪声）；复制未来日期条目在自定义区间（结束≤今日）暂不可见，到日可见；组合保存只取今日该餐，不能跨日拼选。后5项（批量编辑/收藏食谱/购物清单勾选/照片历史/体重补录等）等验收再定。

## 第11批（轮101-110，build254-263）B功能收尾+4项
验收：390/320/1280（含深色）溢出 n=0、无 pageerror、触控≥40、最小字12px、npm test 42/42（原36+新6）。截图 ~/workspace/nutriscope-shots/iter200/r{101..110}b{254..263}-*.png + before r101before-b253。营养算法/数据口径未动，ZHIPU 未改。剩余 B 项：记录页批量编辑未做。
- 轮101 build254 键盘收尾：tplName Enter 保存/Esc 清空，组合改名 Enter 保存/Esc 取消，复制条 Esc 取消，复制未来日期 toast 补「到该日可见」。实测 Enter 存组合、Esc 取消改名保留原名、Esc 关复制条。
- 轮102 build255 单测+本机隔离：抽纯函数入 calc.js（sanitizeWaterCupMl/sanitizeMealTemplates/copyEntriesToDate/buildExportCsv/stripLocalOnlyKeys）app 复用；新增6单测覆盖杯量边界、组合上限20/截断、mergeBackup 模板去重/上限、复制 id 唯一不带 demo、JSON/CSV 同源行数+公式转义、本机键剥离。搜索历史仅本机 key，sanitizeState 剥离导入中的本机字段，导出 state 不含历史（实测 stateHasHistory=false）。
- 轮103 build256 食谱收藏：卡片 ☆/★ 按钮 aria-pressed，仅本机 nutriscope-recipe-fav-v1（上限50），不进 state/导出，不改推荐排序；三处食谱加入绑定合并为 bindRecipeActions。实测切换/持久/触控40+。
- 轮104 build257 收藏与最近：加入食谱记最近（本机上限10），食谱模块「收藏与最近使用」条（去重上限8、加入/收藏按钮、空态）。实测收藏后条内1行。
- 轮105 build258 购物勾选：清单改 checkbox 行（48px），勾选仅本机持久、进度文案，生成一周/换一道重置。实测勾选存 yogurt:400、进度1/19、重生成清空。
- 轮106 build259 购物分享文本：复制一周菜单+清单+☑/☐ 状态，clipboard 失败走 textarea 兜底。实测29行、勾选行 ☑ 完整。
- 轮107 build260 照片识别历史：只存候选文本（名/foodId/克数/置信度/备注，签名去重，上限10），不存原图，仅本机；历史列表+空态。实测空态与 state 不含历史键。
- 轮108 build261 历史操作：重新打开候选（不重复记历史）、单删、清空 confirm，行按钮≥40。实测种子12条读上限10、重开1候选、删后9。
- 轮109 build262 体重补录：日期选择（max 今天），同日已有 confirm 替换，undo toast 精确恢复，补录旧日期不改当前体重（取最新一条）。实测补录昨日68.5、撤销消失。
- 轮110 build263 体重页面内提醒：无记录/今日未记（上次日期+天数）/今日已记三态 aria-live，不请求通知权限、不弹系统通知。四页 390/320/1280深 终检溢出 n=0。
不足：批量编辑未做；照片历史重开候选克数上限统一2000（原候选 min/max 未存）；购物勾选键含克数，菜单克数变化后旧勾选失效（按重置口径）。

## 第12批（轮111-120，build264-273）批量编辑+小修
验收：390/320/1280（含深色）溢出 n=0、无 pageerror、触控≥40、最小字12px、npm test 45/45（原42+新3）。截图 ~/workspace/nutriscope-shots/iter200/r{111before,112..120}b{263..273}-*.png。营养算法/数据口径未动，ZHIPU 未改。
- 轮111 build264 批量纯函数入 calc.js：toggleBulkSelect（去重保序）、bulkDeleteEntries（返回剩余+被删原下标）、restoreBulkEntries（精确恢复顺序）、bulkChangeMeal（非法餐次 no-op、不改原对象）；新增3单测。
- 轮112 build265 批量模式：今日已记标题「批量编辑」开关（aria-pressed），条目行复选框 label 44px 热区；before 无批量入口逐条删，after 5条全出复选框、选2条计数同步。注：批量按钮在折叠标题内，轮114 补 stopPropagation 防误触折叠。
- 轮113 build266 全选/清空选择：计数「已选 N / 总数」，清空后按钮 disabled；实测全选5/5、清空0/5。
- 轮114 build267 批量删除+撤销：纯函数删除、undo toast 精确恢复原顺序；实测删2条 5→3、撤销回5。保留单条复制/删除不变。
- 轮115 build268 退出清空：退出批量/Esc 清空选择、Esc 后焦点回批量按钮；选择集修剪失效 id（单条删除后）。
- 轮116 build269 照片历史小修：重开显式查 ALL_FOODS/customFoods 是否存在 foodId（foodById fallback 不再误判）；全失效 toast「已不在食物库」且0候选，部分失效跳过并提示项数。实测失效单项0候选、混合1候选。
- 轮117 build270 体重撤销小修：撤销后 #weightInput 同步恢复后 profile.weightKg；实测补录72.5→撤销输入框回70。
- 轮118 build271 批量改餐次：选餐次+应用，改后清空选择；实测早餐2条改晚餐，餐头午/晚。
- 轮119 build272 批量复制所选：复用复制条选日期，只追加、撤销沿用；实测复制2条到明日 toast 明示到该日可见。
- 轮120 build273 终检：四页×390/320/1280深 溢出 n=0、最小字12、320 批量条控件高40-52、复选 label 44。
不足：批量改克数（统一设值/等比缩放）未做，语义需 Pan 定；批量模式下长按复制单条仍可用可能误触。

### 下一批候选 B 功能（待审，未实施；均不碰营养算法/数据口径）
1. 批量改克数：问题多条份量同改；范围统一设值或等比缩放二选一+撤销；验收纯函数单测/390无溢出；不影响算法（只改入账克数）。
2. 条目编辑克数/餐次单条：问题改一条要删了重记；范围行内编辑弹层；验收保存/取消/Esc；不影响。
3. 常用食物置顶：问题常吃靠最近排序飘移；范围手动置顶本机；验收持久/取消；不影响推荐。
4. 饮水历史按日查看：问题饮水只看今日；范围近7天饮水条（需新增按日存储 versioned）；验收旧数据兼容；不改目标口径。
5. 餐次小计展开营养：问题餐头只有 kcal；范围点餐头展开蛋白/纤维小计；验收数值与条目和一致；不影响。
6. 食谱食材替换：问题缺一食材整谱不能做；范围同类替换候选；验收营养重算显示；只改展示选择，不改算法公式。
7. 购物清单按类别分组：问题清单长难找；范围蔬果/肉蛋/主食分组+勾选保留；验收分组计数一致；不影响。
8. 记录页日期切换只读查看：问题看昨天记录要改系统日期；范围选日期只读列表+复制到今日；验收不误改历史；不影响。
9. 目标达成庆祝/里程碑：问题坚持无反馈；范围连续记录天数徽章本机；验收计数正确可关；不影响。
10. 备份提醒：问题久未导出数据风险；范围距上次导出天数页面内提醒；验收可忽略/导出后重置；不影响。

## 第13批（轮121-130，build274-283）数据完整性修复+B功能
- 轮121 build274 唯一ID：ensureEntryIds 输出全唯一（首个已有 id 保留、缺 id 稳定生成、重复 id 重新分配登记 seen）；长按复制/复制昨天显式 C.newEntryId()；批量删除/改餐次传 onlyDate=today 仅作用选中今日条目，改餐次 toast 按去重后实际条数。新增3单测（重复去重、选1删1撤销精确、跨日期同 id 只影响选中、mergeBackup 不丢条目），48/48。before ensureEntryIds([src,{...src}]) 输出 x,x 选1删2；after 三条 id 互异选1删1。截图 r121before-b273-390-log.png。
- 轮122 build275 键盘/长按边界：Esc 在 checkbox/按钮/批量条 select 也退出并回焦 #bulkToggle（文本输入保留自身 Esc）；pointerdown 长按排除 input/select/.bulk-check。CDP 实测 390 长按 checkbox 1s 条目 5→5 不复制，聚焦 checkbox 按 Esc 批量条隐藏、复选框0、焦点回 bulkToggle；320/1280 scrollW=视口。截图 r122b274-390-log.png。
- 轮123 build276 单条编辑：条目行「编辑」展开克数/餐次编辑器，纯函数 editEntry 入 calc.js（非法 no-op）+1单测；保存 toast 可撤销精确恢复原克数/餐次。
- 轮124 build277 编辑键盘：Enter 保存、Esc 取消并回焦编辑钮。CDP 实测 50g→Enter 改 333g（动画中 320）→撤销回 50g、Esc 关编辑器焦点回编辑钮；320/1280 无溢出。截图 r124b276-390-log.png。
- 轮125 build278 常吃置顶纯函数 pinFirst/togglePin（上限20）+1单测；置顶优先于收藏/最近进默认列表与搜索排序，📌 标记，仅本机 nutriscope-food-pin-v1，不改推荐。
- 轮126 build279 置顶开关：食物行「置顶/📌 已置顶」aria-pressed，实测米饭由第4升第1、提示变「置顶与常吃」；320/1280 无溢出。截图 r126b278-390-log.png。
- 轮127 build280 购物分组：groupShopping 纯函数（固定组序蔬果/蛋白/奶/谷薯/油脂/饮品/其他）+1单测；清单按类别分组头+组内进度。实测6组19项、勾1项蔬菜组1/3。
- 轮128 build281 复制分组文本：购物复制文本带【类别】分组行与勾选状态；截图 r128b280-390-recipes.png，320/1280 无溢出。
- 轮129 build282 餐次小计：餐头显示蛋白/碳水/脂肪小计（条目和，不重算口径）。实测早餐蛋白14/碳水39/脂肪12g；截图 r129b281-390-log.png。
- 轮130 build283 终检：四页×390/320/1280深色 scrollW=视口、最小字12px、无 pageerror；npm test 51/51。截图 r130b282-390dark-{today,log,recipes,mine}.png。
不足：置顶与收藏两套标记并存（语义接近，后续可合并评估）；购物分组头不可折叠。

## 第14批（轮131-140，build284-293）小修+历史只读/收藏置顶管理/类别筛选/餐次折叠
验收：390/320/1280（含深色）四页 scrollW=视口、最小可见字12px、无 pageerror、npm test 52/52。截图 ~/workspace/nutriscope-shots/iter200/r{131before,133,135,137,139,140}*.png。营养算法/数据口径未动，ZHIPU 未改。
- 轮131 build284 小修：pointerdown 长按排除 .entry-editor；编辑框 Enter/Esc stopPropagation 不连带退批量；保存 toast 克数与 editEntry 同一 1 位四舍五入；搜索置顶按 pin 索引 tie-break（before 布尔值无序），meta 文案补「📌置顶在前，★收藏次之」；defaultLogFoods 显式查 ALL_FOODS/customFoods，失效置顶跳过不显示「（已删除食物）」。
- 轮132 build285 历史日期：记录页日期条（前一天/日期选择 max=今天/后一天/返回今天），默认今天、未来钳回今天，键盘可达。
- 轮133 build286 历史只读：过去日期只读展示当日记录+餐次小计+合计，隐藏编辑/删除/复制整餐/批量/常用餐组合，标题「日期 记录（只读）」；实测昨日3条、操作按钮0、返回今天恢复。
- 轮134 build287 收藏与置顶管理：我的页新增模块集中显示收藏/置顶（失效项标已删除食物可取消），单项取消。
- 轮135 build288 清空收藏/置顶（confirm、空时 disabled），变更同步搜索/默认列表；实测种子收藏2/置顶3（含失效1）集中显示。
- 轮136 build289 类别筛选纯函数 filterByCategory 入 calc.js（all 不过滤、未知归 other、保序）+1单测，52/52。
- 轮137 build290 类别 chips：全部/谷薯/蛋白/奶/蔬菜/水果/油脂/饮品/其他 aria-pressed，过滤当前命中（默认列表与搜索均生效）不改排序，类别空态文案；320 实测水果筛选命中苹果、无横溢。
- 轮138 build291 餐次折叠：餐头切换钮 aria-expanded、收起保留餐头 kcal/宏量小计、条目 hidden；320 条目名被按钮挤到24px→小屏 kcal 行整行右对齐，名称恢复可读、元素溢出清零。
- 轮139 build292 折叠记忆：本机 nutriscope-meal-collapsed-v1 持久化，触控≥44、键盘 Enter/Space（原生 button）、切换后焦点回餐头；实测收起早餐2条 hidden、存储 {"早餐":true}。
- 轮140 build293 终检：四页×390/320/1280×深浅 scrollW=视口、最小字12、无异常；docs 更新。
不足：收藏仍在 state（随备份同步）与置顶仅本机两套存储并存；历史只读不提供复制到今日（复制入口在今日条目/整餐）；类别筛选不持久化，刷新回全部。

## 第15批（轮141-150，build294-303）三修+条目筛选/数据概览/份量记忆/快捷键帮助
验收：390/320/1280（含深色）四页 scrollW=视口、最小可见字12px、无 pageerror、npm test 56/56（原52+新4）。截图 ~/workspace/nutriscope-shots/iter200/r{141before,141,143,144,145,147,149,150}*.png。营养算法/数据口径未动，ZHIPU 未改。注：轮143 代码落地时 node --check 失败跳过 bump，build 序在 149 续修补齐（149 两步 build301-302），终版 build303。
- 轮141 build294 三修：①历史只读隐藏拍照/搜索/快捷工具全部 log-module 添加入口（只留日期条+只读列表，返回今天恢复），并给加入/拍照确认/中式菜/组合/复制昨日/快速/模板加入口加 logReadonly 写入守卫，实测过去日期程序触发加入条目 10→10 不写入；②空搜索选类别改 categoryBrowse 纯函数展示全库该类别（置顶顺序>收藏>rank>名长，前20+总数，空态仅全库真无），实测水果共988条显示20，有查询维持过滤命中；③加入/编辑改餐/组合/快速/模板/食谱/菜单/批量改餐/复制昨日后 expandMeal 自动展开目标餐次，实测折叠午餐2条 hidden，加入后3条全可见 aria-expanded=true。新增1单测。
- 轮142 build295 已记条目名称筛选：filterEntriesByName 纯函数（名/中文别名/id，保序）+1单测；条目区筛选输入（静态框不重建、焦点不丢）+清空按钮+显示X/共Y，餐次小计与总 kcal 按当日完整数据（实测筛米饭1/6，午餐小计仍392、总仍866）。
- 轮143 build296 筛选边界：批量模式清空并禁用筛选输入（实测 disabled、6条全出复选框），历史只读可筛选（昨日筛鸡蛋1/3、无删除按钮），空态文案与清空恢复。批内修批量按钮注释吞闭合括号语法错并复测。
- 轮144 build296 本机数据概览：localDataOverview 纯函数仅计数+1单测；我的页新模块记录条数/有记录天数/演示/收藏/置顶/体重/本机存储约KB（localStorage 估算），实测10条/3天/收藏2/置顶3/约2.8KB，390无溢出。
- 轮145 build297 概览空态与语义：无记录空态提示、320无溢出（scrollW=320）、计数格 role=list/listitem + aria-label。
- 轮146 build298 份量记忆纯函数：sanitizePortionMemory/rememberPortion/lastPortion（上限200、非法丢弃、最近使用保序）+1单测；仅本机 nutriscope-portion-memory-v1 并登记 LOCAL_ONLY_KEYS 导入剥离；选中食物回填上次克数、无记录150。
- 轮147 build299 份量记忆接线：加入成功更新记忆（记输入克数、生重换算前），上次份量提示+「恢复 150g」按钮（清该食物记忆）；实测米饭回填260→改180加入→重选180，恢复后150且记忆清除，无记忆食物150。
- 轮148 build300 快捷键帮助面板：设置/关于入口按钮+dialog（aria-modal、12项实际生效快捷键：?/1-4/←→/斜杠/Home-End/搜索上下Enter/Enter/Esc/Alt上下/周图/热力图/Enter空格），卡片 max-height 避 Dock（实测390卡底755<Dock顶773）、关闭钮48px、320 dt 收窄。
- 轮149 build301-302 帮助接线与回焦修：? 打开（输入框内不触发）、Esc 关闭回焦、Tab 焦点陷阱、点遮罩关闭；修同为 document 监听的设置页 Esc 连带返回（stopImmediatePropagation）与 Safari 点按钮不聚焦（先 focus 入口），实测 Esc 后焦点回 shortcutHelpBtn 且停留在设置页。
- 轮150 build303 终检：四页×390/320/1280×深浅 scrollW=视口、最小字12、无异常，docs 更新。
不足：份量记忆只接搜索选中入口（条码/中式菜/拍照加入不更新记忆）；数据概览存储为 localStorage 估算不含 IndexedDB 实际占用；快捷键 ? 依赖 Shift+/ 布局，中文输入法下可能不触发（设置入口可达）。

## 轮151（build304）小修：份量提示/快捷键帮助/筛选性能
- 份量记忆：selectFood 无论 opts.grams 都按当前 selectedFoodId 刷新提示/恢复按钮（快选 100/150/200g 不再残留上一个食物）；syncPortionHint 仅当 #foodGrams 等于记忆值才写「（已回填）」，否则只报「上次份量 Xg」；手动输入/步进/预设改克数同步文案。实测米饭记忆260：选中回填260「已回填」→快选100只报上次260→手改260恢复「已回填」→手改200去掉；换无记忆食物提示清空、恢复按钮隐藏。
- 快捷键帮助：1–4 文案如实改为「输入框、按钮、链接与折叠标题外」；closeShortcutHelp 的 220ms 隐藏定时器存 _shortcutHideT 可清理，open 先清旧定时器，关闭动画期（show 已移除）按 ? 可重开且不被旧定时器隐藏（实测关后60ms按?，400ms后仍打开）。
- 条目筛选性能：input 不再整页 render，rAF 合并后 applyEntryFilterLocal 只切换条目行/餐头 hidden+计数+空态（折叠餐次匹配行仍收起，小计/总热量/焦点不动）；render 时筛选行保留 DOM 只 hidden，本地清空可恢复。实测筛「米饭」显示1/共5、总787kcal不变、焦点不丢，空态与清空恢复5条。
验收：390/320/1280 scrollW=视口、无 pageerror、npm test 56/56。截图 ~/workspace/nutriscope-shots/iter200/r151b303-{390,320,1280}-log.png。营养算法/数据口径未动，ZHIPU 未改。

## build305 热修：失衡瘦金与数据衬线恢复
用户反馈 v145 后失衡瘦金与部分数据衬线丢失。恢复 `.imbalance/.imb-line` XuanheShoujin 400（保留 .2px 描边，子集 cmap 19 字齐全）；审计补齐 .metric-sub/.pct/.bar-pct-name/.bar-val/.en-grams/#entrySummary/.mine-summary-item>b/.rc-metric b/.weight-history li b/.shop-grams/.target-summary/.fh-meta/.ing-chip>span/.rc-extra/.day-log-list b/.cu-num/.unit/热力图日期为 var(--font-num)+tabular/lining；正文标签按钮保持无衬线。390/1280 深浅截图与 computed fontFamily 断言见验收；营养算法/口径未动，ZHIPU 未改。

## 第16批（轮152-160，build306-314）B功能：历史复制整天/饮水撤销/购物只看未勾/食物详情/设置搜索
验收：390/320/1280（含深色）四页 scrollW=视口、最小可见字12px、无 pageerror、npm test 57/57（原56+新1）。截图 ~/workspace/nutriscope-shots/iter200/r{152before,152,153,154,155,156,157,158,159,160}*.png。营养算法/数据口径未动，ZHIPU 未改。注：轮159 首次补丁锚点未对上空 bump 一次（build313），修正后同 build 落地，终版 build314 轮序不变。
- 轮152 build306 历史复制整天纯函数：copyDayToDate 入 calc.js（只取该日非演示、复用 copyEntriesToDate 新 id 不带 demo、只追加不改历史）+1单测；历史只读日期条新增「复制整天到今日（N 条）」按钮，空/全演示禁用并在 title 与日期说明给原因。实测昨日3条可用、全演示日禁用。
- 轮153 build307 复制接线：点击只追加到今天、展开目标餐次、toast 报条数带撤销（按新 id 精确移除），停留在历史只读页；实测今日2→5、历史3不变、撤销回2、再复制再加一份，320 无溢出。
- 轮154 build308 饮水撤销：饮水卡内「−1 杯（−N mL）」按钮 stopPropagation 不触发加水、最低0（0 时禁用）、toast 报减少量与今日总量、跨日归零提示；键盘可聚焦，卡片键盘加水不被按钮连带。实测500→250→0禁用→点卡+250。
- 轮155 build309 购物只看未勾：切换钮 aria-pressed，只隐藏已勾行（全勾组头一并隐藏），组/总进度仍按全部、复制文本仍含全部☑/☐；换一道/重新生成一周重置筛选与勾选。实测19项勾2隐藏2、进度2/19、复制☑2。
- 轮156 build310 食物详情展开：搜索行「详情」按钮（不嵌套、aria-expanded/controls、触控44px），展开每100g已有字段（能量/蛋白/碳水/脂肪/纤维/糖/钠/钙/铁/维C/钾/GI，缺失不显示）+类别/份量/别名/来源/FDC，不新增计算。
- 轮157 build311 详情键盘与多开：多行可同时展开互不冲突、展开态重渲染保留；Esc 收起当前行并回焦详情钮；修详情钮高度被后置 fh-quick 40px 规则覆盖（特异性合并，实测44px）。
- 轮158 build312 设置搜索：设置页顶部搜索框按标题/说明/按钮/输入框 aria-label 与 placeholder 过滤分组与行（组标题命中整组显示、小标题作上下文保留），只切 hidden 不重建 DOM，焦点不丢、控件可交互，aria-live 报「找到 X 组 · Y 项」。实测搜杯量剩1组、改杯量300成功。
- 轮159 build313 设置搜索收尾：无匹配空态+清空恢复；Esc 只清搜索不连带退出设置页；命中折叠区（details.fold）自动展开、清空还原。实测搜 Gist 展开云同步、Esc 后停留设置页6组恢复。
- 轮160 build314 终检：四页×390/320/1280×深浅 scrollW=视口、最小字12、无 pageerror，docs 更新。
不足：食物详情展开态不持久化（刷新收起）；设置搜索不记忆关键词；饮水撤销只能按整杯减、不能自定义减量。

## 第17批（轮161-170，build315-324）批量倍率/体重管理/饮食摘要/常吃快捷栏
验收：390/320/1280（含深色）四页 scrollW=视口、最小可见字12px、无 pageerror、触控≥40、npm test 61/61（原57+新4）。截图 ~/workspace/nutriscope-shots/iter200/r{161..170}b324-*.png。营养算法/数据口径未动，ZHIPU 未改。未推送（父 agent 推送）。
- 轮161 build315 批量倍率纯函数：bulkScaleGrams/restoreBulkGrams 入 calc.js（倍率0.1–10、clamp1–5000保留1位、只改选中且 onlyDate 限定今日、餐次/日期/id 不动、非法/无选中 no-op、changed 记原值按 id+date 撤销）+1单测。
- 轮162 build316 批量条倍率 UI：×0.5/×0.75/×1.5/×2 预设 + 自定义0.1–10 输入（Enter 应用），历史只读守卫，toast 报实际条数带撤销恢复原克数，通用 showUndoToast 抽出共用；实测选2条×1.5→300/180g、撤销回200/120、自定义0.05 被拒、Enter×0.5→100/60，390/320 控件高≥40 无溢出。
- 轮163 build317 体重 helper+内联修改：editWeightRecord/deleteWeightRecord/latestWeightKg 纯函数（30–250保留1位、非法 no-op、无记录同步不变）+1单测；体重列表单条「修改」内联输入保存/取消（Enter 保存、Esc 取消回焦）、保存可撤销。
- 轮164 build318 体重删除+同步：删除 confirm（带日期/kg）可撤销；修改/删除后 profile.weightKg 同步最新一条（删最新回退上一条、无记录不变、改旧记录不改当前），输入框同步。实测改今日69.2同步、撤销回70、删今日同步70.5、撤销恢复。
- 轮165 build319 饮食摘要 formatter：formatDaySummary 纯函数（日期、各餐食物+克数、总 kcal/蛋白/碳水/脂肪、waterMl 仅今天传、演示条目排除、空日暂无记录）+1单测。
- 轮166 build320 复制摘要 UI：条目区「复制摘要」今日/历史可用，复制查看日非演示全天（筛选不影响、合计按非演示现有 scaleFood/sumEntries 口径、今天附饮水），clipboard 失败 textarea 兜底+toast。实测今日4条含饮水750mL、筛选米饭仍全天、昨日摘要无饮水无演示。
- 轮167 build321 常吃排序纯函数：quickFoodIds（置顶顺序>收藏>最近、去重、exists 过滤失效、上限6）+1单测。
- 轮168 build322 常吃快捷栏：记录搜索区顶部6 chip（无项不显示、aria-pressed/label、390/320换行），点选复用 selectFood 选中+份量记忆回填并滚动/聚焦克数，不自动加入。实测置顶鸡胸>收藏鸡蛋/苹果>最近米饭/牛奶，点米饭回填260g 条目数不变。
- 轮169 build323 终检修复：摘要 textarea 兜底补 focus+setSelectionRange（iOS/旧浏览器选区）；CDP 全流程复验。
- 轮170 build324 终检：四页×390/320/1280×深浅 scrollW=视口、最小字12、无 pageerror，docs 更新。
不足：批量倍率应用后保留勾选（可连续缩放，撤销只回退最近一次）；摘要合计宏量保留1位与卡面0位显示略有差异（同一 sumEntries 口径）；常吃「最近」按真实记录最后出现顺序，不计频次；headless 下 clipboard 兜底 execCommand 返回失败时 toast 如实报失败（真机手势下通常成功）。

## 第18批（轮171-180，build325-334）备份提醒/连续里程碑/体重目标进度/全部展开收起/份数记忆
验收：390/320/1280（含深色390/1280）四页 scrollW=视口、元素级溢出 n=0、最小可见字12px、无 pageerror、npm test 65/65（原61+新4）。截图 ~/workspace/nutriscope-shots/iter200/r{171..179}b334-*.png + r180b334-{320,1280,390dark}-{today,log,recipes,mine}.png。营养算法/数据口径未动，ZHIPU 未改。未推送（父 agent 推送）。
- 轮171 build325 备份提醒纯函数 backupReminder 入 calc.js（超14天提醒、恰14天不提醒、从未备份且有真实记录提醒、无记录不打扰、忽略后7天内静默满7天再提醒、新备份重置、未来时间戳按0天）+1单测；备份时间/忽略时间/份数键登记 LOCAL_ONLY_KEYS 导入剥离。
- 轮172 build326 备份提醒 UI：导出 JSON/生成同步码/Gist 备份成功写本机 nutriscope-last-backup-v1 并清忽略（CSV 报表不可恢复不算备份）；「我的」数据概览与设置数据区轻提醒（距上次备份天数+日期/从未备份文案），去备份跳设置、忽略7天。实测种子20天前备份两处均显示、导出后两处隐藏时间戳重置、同步码同样重置、忽略后隐藏。
- 轮173 build327 连续记录纯函数 recordStreaks（当前连续截至今天或昨天、最长连续、累计天数、演示排除、未来条目不计、同日多条算一天、跨月/跨年）+1单测。
- 轮174 build328 连续记录模块：我的页新增「连续记录」模块（当前/最长/累计三格+下一里程碑7/14/30/60/100/180/365差天数，断档提示上次日期，纯演示/无记录空态引导首记）。实测3天连续/里程碑差4天、空态文案、320无溢出。
- 轮175 build329 体重目标进度纯算术 weightGoalProgress（起点=最早记录、当前=最新一条、方向减/增、已达标100%、反向偏离钳0、单条记录0%、起点=目标按当前定方向、无目标/无记录分状态）+1单测。
- 轮176 build330 体重进度 UI：体重模块显示距目标差值+进度条（role=progressbar，复用 .bar），文案明示口径「以最早体重记录为起点（现有数据未存目标设定时体重）」；无目标引导填目标、无记录引导先记体重。实测80→75/目标70差5.0kg进度50%、无目标空态、1280无溢出。
- 轮177 build331 全部展开/收起（今日）：折叠注册表 _foldPages 复用现有 initCollapse 机制与 nutriscope-collapsed 记忆（setClosed 幂等、已展开不重播计数动画），今日工具行加「模块 X/Y 已展开+全部展开/全部收起」（aria-label、aria-live计数、全开/全关时对应按钮 disabled）。实测键盘 Enter 全收0/5 aria-expanded 全 false、Space 全开5/5、记忆落盘。
- 轮178 build332 全部展开/收起（记录）：记录页同款工具条复用 nutriscope-log-collapsed-v1，快捷工具 details.fold 一并展开/收起（本身无记忆）；食谱/我的模块无折叠机制（仅单个 details），按「有折叠模块的页」不加工具条，不改模块顺序数据。实测全开4/4 details全开、全收0/4 details全关记忆落盘。
- 轮179 build333 份数钳制纯函数 clampServings（现有选项0.5/1/1.5/2/3，越界钳上下限、非选项吸附最近、空/坏值回1）+1单测；nutriscope-servings 已登记本机隔离键（轮171）。
- 轮180 build334 份数记忆接线+终检：修旧 bug——份数恢复/监听误写在预设按钮 onclick 内加载时从不执行，移出为加载时回填+钳制回写规范值+单次 change 监听。实测种子2份回填、改3份刷新仍3、存99钳3、存坏值回1。四页×390/320/1280×深浅终检溢出 n=0。
不足：备份提醒只认本机时间戳（换浏览器/清缓存后从未备份口径重新起算，属本机隔离设计）；体重进度起点为最早记录而非目标设定时体重（数据未存，文案已明示），补录更早体重会改变起点与进度；全部展开/收起未覆盖食谱/我的（模块无折叠机制，如需先给两页模块加折叠另开轮）；新「连续记录」模块对已保存我的页顺序的老用户排在末尾（排序恢复逻辑追加未知模块）。

## 第19批（轮181-190，build335-344）高对比/大字号/搜索别名拼音/焦点键盘/动效节流
验收：四页×390/320/1280×深色 + 高对比×特大（深浅）+ 大字号组合 scrollW=视口、元素右缘溢出 n=0、最小可见字12px、无 pageerror、npm test 67/67（原65+新2）。截图 ~/workspace/nutriscope-shots/iter200/r{181..190}b344-*.png + r190b344-{390,320,1280}dark-{today,log,recipes,mine}.png。营养算法/数据口径未动，ZHIPU api/recognize.js 未改，未推送（父 agent 推送）。
- 轮181 build335 高对比开关：设置外观新增「高对比」aria-pressed 开关，仅本机 nutriscope-contrast-v1 并登记 LOCAL_ONLY_KEYS 导入剥离，theme-init 首屏定 data-contrast 防闪；CSS 合并主题令牌区，只换文本/边框令牌（ink/ink-2/muted/line/line-strong/accent/green/gold/imb-text），背景布局不动，深浅+跟随系统三路径都生效，切换重绘 canvas。实测开关后 dataset/ls/aria 同步、muted 浅 #3f443c 深 #d8dccf。
- 轮182 build336 大字号三档：标准/大（+12.5%）/特大（+25%）分段钮，仅本机 nutriscope-font-size-v1 登记隔离键，theme-init 首屏定 data-font-size；--font-scale 变量缩放字阶令牌（fs-xs/sm/base/md/lg/xl/display/title/body/caption）与硬编码关键文本（h1/指标/评分/Dock/控件/12px 小字），不做 transform 整体缩放。实测 body 15→16.875→18.75px，Dock 12→13.5→15px。
- 轮183 build337 组合回归修复：初版 1em 组与 body 已缩放叠加致 Dock 23.4px，改显式基准；指标卡/评分移动与桌面分档基准；特大条目行 flex-wrap+en-kcal 换行（before 390 按钮右缘421、320 en-kcal 宽324）；终检返修（同 build344 前修正，未超终版号）320 特大页眉 h1 特异性压过 21px 小屏规则致布局视口撑到 367、克数预设 nowrap 撑出，改页眉换行+h1 按 21px×scale+预设换行。after 高对比×特大深浅/大字号四页×390/320/1280 溢出 n=0。
- 轮184 build338 对比度实测补漏：高对比关键文本对 paper/card/paper-2 最差浅 5.04:1（gold on paper-2）、深 6.92:1（imb-2 on card），均 ≥4.5；muted/paper 浅8.71 深12.59，边框 line/paper 浅3.41 深4.59。审计真问题：button.done 深色绿底浅字 2.17:1 改 color:var(--paper) 随主题翻转（浅5.19/深7.62）；深色撤销钮浅橙压浅底 1.5:1 改 #8f3a1a（手动深色+跟随系统两路径）；高对比热力图/离线条硬编码底加深，白字 5.07→7.53:1。
- 轮185 build339 搜索纯函数：foodSearchKeys/matchFoodQuery/pinyinInitials 入 calc.js，别名按现有 name/zh/alias 字段分段（逗号/空格/斜杠），拼音首字母常用食物字显式表（含繁体）优先、其余 Intl 中文拼音排序边界推导（拼音序自检，离线无新数据文件，按字缓存）；分段前缀匹配（byjx 不误命中 jx），空查询不命中、单字母不做首字母匹配。新增1单测（mf/nn/jx/繁体 mt/敏魚/my/司康/sk/空/单字母）。
- 轮186 build340 搜索接线：mergeFoods 预建 _keys，showFoodResults 改 matchFoodQuery 命中过滤，排序权重（置顶/收藏/前缀/rank/名长）不变，meta 与 placeholder 提示可搜别名/拼音首字母。实测全库 mf 264条米饭第2、nn 953条牛奶第2、jx 54条鸡胸肉第18（前20内）、敏魚1条、司康38条、milk 276条，searchMs 4–11ms。before mf/nn 为英文子串误伤（SLIMFAST/canned）、jx 0条。
- 轮187 build341 焦点统一：删 2 处重复全局 :focus-visible，保留 design62 双环为唯一全局规则（高对比 --accent 自动跟随，tabpanel/#main 落点不画框与 forced-colors Highlight 为既有例外）；输入框 :focus outline:none 特异性更高致键盘环只剩晕影，:focus-visible 显式补 outline。
- 轮188 build342 键盘/触控巡检：CDP 真 Tab 走查四页（今日25/记录61/食谱32/我的24 个停靠点）+设置，全部 :focus-visible 且有环（noRing=0）；快捷键弹窗 Enter 打开聚焦关闭钮、Tab 陷阱、Esc 回焦入口且停留设置页（CDP keyDown 不触发按钮激活，char Enter 实测通过，非页面 bug）。触控 <40 清单：设置关于 GitHub 链接高15→40（与页脚同热区）；复选框本体26px 但标签热区44px 达标；搜索展开/食谱/今日1280 无 <40。
- 轮189 build343 动效节流：countup 单一 rAF 调度器隐藏时冻结补间时钟+取消已排帧、回前台续播不跳终值（setMotionPaused 可注入假时钟，新增1单测：隐藏5s 值冻结、队列0、恢复续播）；html.page-hidden CSS 动画 animation-play-state:paused；体重图帧间隔钳50ms 隐藏回前台不跳帧。模拟 hidden 实测 page-hidden=true、animationPlayState=paused、motionPaused=true，回可见全恢复。
- 轮190 build344 reduced-motion 完善+终检：散落 6 处 reduced 规则合并为唯一规则（关过渡/动画/平滑滚动），JS 5 处硬编码 behavior:'smooth' 全改 reduced 时 auto（countup/体重图原已直达终值）；模拟 reduced 实测 scrollBehavior=auto、过渡/动画时长 0.01ms、countup 直达终值且 activeTweens=0。四页×390/320/1280 深色终检溢出 n=0、最小字12px。
不足：拼音首字母多音字只取一读（重/长/乐等），生僻字靠 Intl 排序推导、非拼音序环境只剩显式表；jx 鸡胸肉排第18（排序口径未改，rank0 中式/品牌在前）；大字号下 canvas 图表内标签字号不缩放（图表读令牌色但字号固定12px）；高对比不改背景，纸面纹理仍在。

## 第20批（轮191-200，build345-354）空/错误/离线态统一+备份打印加固+对比度审计+全量回归+终检
验收：四页×390/320/1280×深浅 + 高对比×特大（深浅）元素右缘溢出 n=0、scrollW=视口、最小可见字12px、关键文本对比度全 ≥4.5:1（最差浅4.54/深4.81/高对比浅5.70/高对比深6.62）、无 pageerror、npm test 68/68（原67+新1）。截图 ~/workspace/nutriscope-shots/iter200/r{191..200}b{345..354}-*.png。营养算法/数据口径未动，ZHIPU api/recognize.js 未改，未推送（父 agent 推送）。
- 轮191 build345 空态统一：新增 .empty-state 组件类（与 .menu-empty 合并同一规则，虚线框/纸卡底/muted 小字）；补缺失空态——食谱推荐被忌口全避时原整区空白、目标推荐「最匹配食谱/高收益原料」为空时只剩标题，现均有空态+放宽忌口引导；统一无搜索结果/条目空/筛选空/收藏置顶空/食谱收藏最近空/体重空/组合空/识别历史空/搜索历史空/设置搜索空/历史日空文案样式，动态空态 role=status。实测忌口全避食谱卡0+空态、搜索无结果空态 role=status、390 溢出0。
- 轮192 build346 错误/离线态：离线条补 role=status+aria-live（原文案漏联网搜索/云识别/云同步已补）；联网搜索四源全失败与「没查到」区分（原全失败误报没查到、且提示被本地结果覆盖丢失），全失败显 .empty-state.is-error，部分失败报无响应源数；食物库加载失败三处 note 统一 .state-error+role=status；导入/同步码失败去 alert，改导出预览区 aria-live 内联报错+toast（报错不被重渲染冲掉，成功导出后清）；拍照/条码失败统一 is-error 标记、重试清除；条码结果/gist 状态补 aria-live。模拟：阻断食物库三 JSON 显失败态、阻断四联网源显全失败态、CDP 离线条+联网按钮置灰、同步码无效内联报错。
- 轮193 build347 备份往返加固：导出 JSON/同步码/Gist 共用 C.exportState 剥离本机键（原导出/同步/Gist 直序列化 state，crafted 导入带入的本机键会再流出）；LOCAL_ONLY_KEYS 补令牌类（gistToken/usdaKey/apiKey/token 等）；同步码编解码抽纯函数 encodeSyncCode/decodeSyncCode（UTF-8 base64，旧码格式兼容可解）+1单测（往返含组合/收藏/体重、本机键与令牌不混入、旧码可解、坏码抛错）。headless 实测导出2条+1组合+收藏、CSV 3行（表头+2）、清空后同步码恢复2条/1组合/收藏/体重一致。
- 轮194 build348 打印回归修复：深色打印真 bug——令牌已强制浅色，但 html.dark body 直写浅字、body.dark .muted 直写浅灰、深色字段底不走令牌，白纸浅字不可读；打印逐条强制回浅（正文#20241f/muted#5d6157/字段白底），.bar 轨道与评分色同步；设置页（交互配置非报表）与展开工具条/设置搜索不打印，Dock/按钮/toast 原已隐藏。模拟打印（794 A4 宽+深色）scrollW=794、元素溢出0、Dock none、四页 block+设置 none、PDF 生成约2.1MB。
- 轮195 build349 对比度审计修复：自动化扫四页×深浅/高对比全部可见文本（每页246-331处，含 color(srgb) 玻璃底合成、跳 aria-hidden/sr-only），最小字12px、<12 为0；浅色真失败4类修复——页头 kicker accent/paper 4.42、next-action「看食谱」4.35、首次指引标签 3.96 改 accent-strong（→5.06/4.98/4.52），cov-gap「差」imb-1/paper-2 4.34 改 imb-2-text（浅6.34/深5.15）。深色最差5.07、高对比浅5.70/深6.62，原已达标未动。
- 轮196 build350 溢出/字号终扫：390/320/1280×浅/深/高对比×特大五组合×四页，元素右缘溢出 n=0、scrollW=视口、最小字12px、对比度 badN=0（最差浅320 4.54、深1280 4.81、高对比×特大浅6.38/深6.62）。无新溢出，未改布局（审计轮，build 序照常+1）。
- 轮197 build351 核心流程回归（上）：headless 断言加入（搜牛奶选中250g入账）、单条编辑（200→300g）、批量（选2条×0.5→27.5/125g，未选300g不动）、复制到明日（+1条）、常用餐组合（保存午餐组合+一键加入+1条）、饮水（点卡+250、−1杯回0），全过无回归。
- 轮198 build352 核心流程回归（下）：体重（记69.5→改69.2→删，profile 同步）、食谱（收藏 r5 本机、整份加入+4条）、购物（生成一周19项、勾1项进度1/19持久）、历史只读（昨日标题只读/删除钮0/复制整天到今日+1/返回今天恢复）、设置搜索（杯量找到1组1项、无匹配空态、清空恢复），全过无回归；导入导出已在轮193往返验证。
- 轮199 build353 docs/README：本批记录+200轮总览（下），README 功能清单同步批量编辑/常用餐组合/历史只读/别名拼音搜索/高对比大字号/备份提醒/连续记录/空错误离线态/打印，测试说明更新。
- 轮200 build354 最终发布核验：四页×390/320/1280×深浅 + 高对比×特大终检（见批验收数值）、npm test 68/68、截图 r200b354-*。200轮收官。
不足：空态组件未覆盖 canvas 内空态文案（周图/体重图画布文字，样式无法统一）；错误态 is-error 只标拍照/条码/导入/同步/联网搜索，Gist 失败仍纯文本状态行（已有 aria-live）；打印仍含四页全部模块（长报表多页，未做按页选择打印）；对比度审计为 DOM 文本扫描，canvas 图表内标签与图片文字不在内；特大字号下仍有12px 文本（达下限但未随档放大，多为图例/热力格）。

## 200轮总览（轮1-200，build149→354）
- 轮次/build：起点 build149（豆包 a1ad5ea），轮1-200 对应 build150-354（多出约5个 build 为批内返修/热修：build170-171 第1批返修、build305 失衡瘦金热修、轮149/159/183 批内修正等），版本=build/1000，终版 0.354。
- 测试数演进：36（起点）→42（轮110）→45（轮120）→51（轮130）→52（轮140）→56（轮150）→57（轮160）→61（轮170）→65（轮180）→67（轮190）→68（轮193/终版）。纯函数优先入 calc.js/countup.js 再接 UI，单测覆盖批量/组合/复制/体重/备份/搜索拼音/动效节流等。
- 阶段：轮1-50 触控/字阶/对比/布局审计修复；51-100 演示数据/折叠/搜索历史/复制/常用餐组合；101-150 收藏最近/购物勾选/照片历史/体重补录/批量编辑/历史只读/类别筛选/份量记忆/快捷键帮助；151-200 历史复制整天/饮水撤销/食物详情/设置搜索/批量倍率/体重管理/饮食摘要/常吃栏/备份提醒/连续里程碑/体重目标/展开收起/份数记忆/高对比/大字号/拼音别名搜索/焦点键盘/动效节流/reduced-motion/空错误离线态/备份打印加固/对比度审计/全量回归。
- 验收口径（后半程稳定）：四页×390/320/1280×深浅（+高对比×特大）真实渲染，元素级右缘溢出 n=0、scrollW=视口、最小可见字12px、触控≥40px、无 pageerror、npm test 全过、每轮截图存 ~/workspace/nutriscope-shots/iter200/。营养算法/数据口径全程未动，ZHIPU api/recognize.js 未改；本机键（搜索历史/收藏最近/勾选/置顶/份量/高对比/字号/备份时间/令牌）不进 state/导出/同步/Gist。
- 已知不足清单：①数据可信度仍是最大问题（中式菜估算持续校准，品牌/官方值与估算已分开标注）；②拼音首字母多音字只取一读、生僻字靠 Intl 排序推导；③大字号 canvas 图表内标签不缩放（固定12px）；④高对比不改背景、纸面纹理仍在；⑤收藏（state 同步）与置顶（仅本机）两套标记并存；⑥批量倍率保留勾选可连续缩放、撤销只回退最近一次；⑦体重进度起点为最早记录非目标设定时体重（文案已明示）；⑧全部展开/收起未覆盖食谱/我的（模块无折叠机制）；⑨备份提醒只认本机时间戳；⑩打印含四页全部模块、无按页选择；⑪canvas 空态/图表文字不在 DOM 对比度审计内；⑫照片历史重开克数上限统一2000、购物勾选键含克数菜单变化后失效（按重置口径）。

## 第21批（轮201-210，build355-364）错误态热修+中式菜数据可信度专项
200轮收官后用户确认继续，后200轮第21批。验收：四页×390/320/1280×深浅+高对比×特大 scrollW=视口、元素溢出 n=0、无 pageerror、npm test 69/69（原68+新1）。营养算法公式/目标口径未动，ZHIPU 未改。审计全文 docs/cn-food-audit.md。
- 轮201 build355 拍照错误态：#photoResult.is-error 在本地/云端/自建服务识别开始与成功、未选照片/未配置校验、云端回退本地（经 runLocalCandidates）、候选入账、照片载入时清除；非法文件类型/超25MB 加错误态。实测制造失败态→点本地/AI/服务（未选照片）class 均消失。
- 轮202 build356 条码错误态统一 markErr：非法条码加错误、合法查询开始清、扫码开始（ZXing/原生）清、停止清、摄像头失败加（原纯文本）。实测非法 err=true→合法 err=false 查询中、扫码开始 err=false、引擎失败 err=true。
- 轮203 build357 审计：CN_STAPLES 72条+FOODS 32条全表落 docs/cn-food-audit.md；冲突12项逐条核（重名5组、成菜/生食材2、品牌1、Atwater 3、低热量取整）；重要发现 CN/品牌/中式菜微量营养素为统一占位默认值（钠100/钙50等），本轮明示不改数值，改 null 与否待用户决定。外部未取得可引用成分表原文，不编造引用。
- 轮204 build358 冲突统一4条（原地改值保 cn-staple 下标 id 稳定）：猪里脊155/20/1/8→143/20.3/1.5/6.2、草鱼113/17/0/5→113/16.6/0/5.2、猪五花395/13/2/37→395/13.2/2.4/37、河粉纤维0.5→0.4；依据 FOODS 组注释「参考中国食物成分表第6版常见值」。红薯生熟/Atwater 3条无依据不改标待校准。
- 轮205 build359 来源标注：CN source 改「中式常见食物（参考值·估算）」；食物详情估算类加「规划参考、非官方检测值；品种/做法/油盐差异大。微量营养素为统一估算占位」。
- 轮206 build360 品牌官方/估算分开：名称带（官方）→「品牌官方公布值」，余→「品牌菜单估算（非官方）」（原一律「品牌公开热量（估算）」夸大）；中式菜计算器说明强化规划参考口径。
- 轮207 build361 设置关于新增「数据与可信度说明」：USDA SR Legacy/台湾资料库/品牌官方与估算/中式参考估算/拍照±25% 五档含义+占位明示+审计链接。
- 轮208 build362 说明区与详情三宽深浅高对比特大回归溢出0（与终检同跑）。
- 轮209 build363 单测+1：CN 与 FOODS 五组统一值一致、无重名、数值非负、官方条目存在，69/69。
- 轮210 build364 docs/README 更新+终检发布。
不足：微量占位未改 null（口径决定待用户）；红薯生熟未标注；72条 CN 多数仍整值估算待逐条校准（需成分表原文来源）；品牌116条未逐条审计。

## 第22批（轮211-220，build365-374）科学算法与数据处理改造
用户确认全部开工。目标：不伪造、缺失不误算、评分可解释。BMR/PAL/DRIs 数值未擅改，ZHIPU 未改。
- 轮211 build365 去占位：CN_FOODS 钠100/糖2/钙50/铁1/维C5/钾200/GI55→null；BRAND_FOODS 纤维0/钠60/钙40/铁0.5/维C2/钾120/GI60→null（糖为实际字段保留）；中式菜钙60/铁1.8/维C6/钾250/GI55→null，糖=主料已知+添加糖（删 other.carbs×0.08 假估算）；AI 菜候选/在线源/条码/奶茶/放纵餐合成估算微量与 GI→null；sanitize GI 不再默认55，旧中式菜自定义食物精确占位迁移 null；scaleFood GI null→GL null。
- 轮212 build366 缺值语义：sumEntries 加 count/known，gl 计 missing；nutrientMissingState 全缺/部分/已知；营养条全缺「— 数据不足」不0%不进度不失衡、部分缺 ≥下限只高侧失衡；指标卡蛋白/纤维/能量同口径；优先补与食谱缺口不把缺失当0；钠/糖/GL 缺显示未提供/GI未提供；周期均值按全已知天平均、缺值日排除；CSV/摘要缺值写 —/≥；已删除食物数值 null。
- 轮213 build367 评分科学化：dietScoreDetail 返回 score/coverage/availableWeights/missingComponents；无记录 score=null 显示「— 今日暂无记录」（原20分）；缺失项不入分子分母、按可评估权重归一化，UI 显示数据覆盖率，coverage<60% 显示「— 数据不足」；热力图数据不足与无记录区分。
- 轮214 build368 GI/GL：GL 仅 GI 已知条目计算、汇总标缺失下限，单测 gi null→gl null。
- 轮215-216 build369-370 docs/nutrition-methods.md 新建（Mifflin 1990/PAL/TDEE/delta规划假设/蛋白非处方/DRIs2023/AMDR/UL/BMI中国/腰高比/GL局限/拍照±25%/评分/特殊人群边界）；indicators/data-sources/cn-food-audit/README 同步。
- 轮217-218 build371-372 数据补齐审计：台湾库按名检索 CN 72 条，命中均为品种/取样/状态不同（如冬瓜 tw-E6200101、生核桃 tw-C0405101、鸭皮蛋 tw-K0213101），名称+生熟不能明确对应，不映射保持 null 待校准；品牌116无公开表不造微量。清单与原因落 cn-food-audit。
- 轮219 build373 单测 +5（GL null/缺值状态/CSV摘要/评分覆盖/去占位断言/dishNutrition），74/74。
- 轮220 build374 终检：空记录评分—不失衡；CN 单条微量全「数据不足」非0%、钠糖GL未提供、覆盖率80%；基础食物覆盖率100%正常；五页×390/320/1280×浅深+高对比×特大无溢出无 pageerror；截图 r220b374-*。
不足：CN 72条与品牌116条微量仍待校准（需可核实成分表原文逐条映射）；周期均值全已知天口径下覆盖天数少时波动大，已标数据不足/下限。
- build375 热修（第22批审查4处）：① photo.js 本地拍照合成食物 fiber2/钠600/糖4/钙60/铁1.5/维C5/钾300→null+来源标注，单测扫 js/ 无占位常量；② dishNutrition 总糖/纤维无完整配料数据 null（主料 sugar=null 不输出0/添加糖不冒充总糖），预览显示「未提供」；③ 旧自定义迁移扩 milktea/cheat 精确 id、dish-* 前缀、source 含拍照估算（纯函数 migrateLegacyPlaceholderFood，手工不误伤，milktea 糖保留）；④ 周期部分缺失去 ≥ 改「完整 X/Y 天均值」+脚注，core 卡同步，无记录/数据不足评分 band=none 中性色。单测 77/77。
