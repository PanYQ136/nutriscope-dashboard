// 瓶装水与健身/运动饮品数据（build385）
// 数值除特别注明外均为「每 100 mL」；vol 为常见单瓶/单罐容量（mL）。
// 设计原则：优先品牌官方标签/官网/包装明示值；标签未单列的糖或纤维如采用近似，会在 source 中明确写「糖按碳水近似」等。
// 未公布/无法核实的单项保持 null，不按 0 编造；每瓶电解质总量等宣称值放在 electrolytes/note 中单独展示。
const d=(id,brand,name,vol,type,kcal,o={})=>({
  id,brand,name,vol,type,
  kcal,
  protein:o.protein??0,carbs:o.carbs??0,fat:o.fat??0,fiber:o.fiber??0,
  sugar:o.sugar??o.carbs??0,
  iron:o.iron??0,
  ...o
});

export const DRINK_TYPES={
  water:'饮用水',sport:'运动饮料',electrolyte:'电解质饮料',vitamin:'维生素饮料',
  energy:'能量饮料',coconut:'椰子水',soda:'苏打水'
};

export const DRINK_ITEMS=[
  // ===== 包装饮用水 / 矿泉水 / 苏打水 =====
  d('nfsq-water-380','农夫山泉','饮用天然水 380mL',380,'water',0,{
    sodium:0.08,calcium:0.4,potassium:0.035,magnesium:0.05,metasilicic:0.18,vitC:0,
    aliases:'农夫山泉 天然水 380ml nfsq',
    source:'农夫山泉瓶身标签/官网特征指标（钙≥400、镁≥50、钾≥35、钠≥80μg/100mL；偏硅酸≥180μg/100mL，取标签下限）',
    note:'特征性指标为下限值；检测报告批次值可能不同。'}),
  d('nfsq-water-550','农夫山泉','饮用天然水 550mL',550,'water',0,{
    sodium:0.08,calcium:0.4,potassium:0.035,magnesium:0.05,metasilicic:0.18,vitC:0,
    aliases:'农夫山泉 天然水 550ml 矿泉水 nfsq',
    source:'农夫山泉瓶身标签/官网特征指标（钙≥400、镁≥50、钾≥35、钠≥80μg/100mL；偏硅酸≥180μg/100mL，取标签下限）',
    note:'每瓶约：钙 2.2mg、镁 0.28mg、钾 0.19mg、钠 0.44mg、偏硅酸 1.0mg（按标签下限）。'}),
  d('nfsq-water-1500','农夫山泉','饮用天然水 1.5L',1500,'water',0,{
    sodium:0.08,calcium:0.4,potassium:0.035,magnesium:0.05,metasilicic:0.18,vitC:0,
    aliases:'农夫山泉 天然水 1.5l 大瓶',
    source:'农夫山泉瓶身标签/官网特征指标（同 550mL 规格，取标签下限）'}),
  d('ganten-570','百岁山','饮用天然矿泉水 570mL',570,'water',0,{
    sodium:0.1,calcium:0.4,potassium:0.05,magnesium:0.01,metasilicic:2.5,vitC:0,
    aliases:'百岁山 景田 矿泉水 ganten 570ml',
    source:'百岁山瓶身标签（偏硅酸25–70、钠1–15、镁0.1–10、钾0.5–10、钙4–17mg/L；范围值取低值）',
    note:'瓶身标注为范围值，本表取低值保守计入；偏硅酸 25–70mg/L。'}),
  d('evian-500','依云','天然矿泉水 500mL',500,'water',0,{
    sodium:0.65,calcium:8,potassium:0.1,magnesium:2.6,chloride:1,silica:1.5,vitC:0,
    aliases:'依云 矿泉水 evian 500ml',
    source:'evian 官网矿物质成分（mg/L：钙80、镁26、钾1、钠6.5、氯化物10、硅15、碳酸氢盐360、硫酸盐14）'}),
  d('perrier-330','巴黎水','含气天然矿泉水 330mL',330,'water',0,{
    sodium:0.96,calcium:15,potassium:null,magnesium:0.39,chloride:1.95,bicarbonate:42,vitC:0,
    aliases:'巴黎水 perrier 气泡水 330ml',
    source:'Perrier 官方矿物质含量（mg/L：钙150、镁3.9、钠9.6、钾<1、氯化物19.5、碳酸氢盐420；钾未给单一值保持未知）',
    note:'钾标称 <1mg/L，未换算为具体数值。'}),
  d('sanpellegrino-250','圣培露','含气天然矿泉水 250mL',250,'water',0,{
    sodium:3.1,calcium:17.4,potassium:0.24,magnesium:4.96,chloride:4.87,bicarbonate:25.2,sulfate:41.8,vitC:0,
    aliases:'圣培露 气泡水 sanpellegrino 250ml',
    source:'S.Pellegrino 矿物质分析（瑞士矿泉水协会 2026 表，mg/L：钠31、钾2.4、镁49.6、钙174、氯化物48.7、碳酸氢盐252、硫酸盐418）'}),
  d('fiji-330','斐泉 FIJI','天然自流水 330mL',330,'water',0,{
    sodium:1.7,calcium:1.8,potassium:0.45,magnesium:1.4,silica:8.4,vitC:0,
    aliases:'斐济水 斐泉 fiji 330ml',
    source:'FIJI 官方水质报告典型值（mg/L：钠17、钾4.5、钙18、镁14、二氧化硅84）；中国官网标注为范围值',
    note:'同批次/水源会有波动；中国官网范围：钠9–23、钾4–7、钙11–22、镁10–16、偏硅酸73–137mg/L。'}),
  d('cestbon-pure-555','怡宝','饮用纯净水 555mL',555,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'怡宝 纯净水 555ml cestbon',
    source:'怡宝纯净水标签（能量/钠 0；纯净水经反渗透脱盐，矿物质按≈0计）'}),
  d('wahaha-pure-596','娃哈哈','饮用纯净水 596mL',596,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'娃哈哈 纯净水 596ml',
    source:'娃哈哈纯净水标签（能量/钠 0；纯净水矿物质按≈0计）'}),
  d('masterkong-water-550','康师傅','包装饮用水 550mL',550,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'康师傅 饮用水 550ml',
    source:'康师傅包装饮用水标签（能量/钠 0；矿物质按≈0计）'}),
  d('iceage-water-550','冰露','包装饮用水 550mL',550,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'冰露 饮用水 550ml',
    source:'冰露包装饮用水标签（能量/钠 0；矿物质按≈0计）'}),
  d('chunyue-water-550','纯悦','包装饮用水 550mL',550,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'纯悦 饮用水 550ml',
    source:'纯悦包装饮用水标签（能量/钠 0；矿物质按≈0计）'}),
  d('jinmailang-liangbaikai-550','今麦郎','凉白开 550mL',550,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'今麦郎 凉白开 熟水 550ml',
    source:'今麦郎凉白开标签（能量/钠 0；矿物质按≈0计）'}),
  d('watsons-distilled-400','屈臣氏','蒸馏水 400mL',400,'water',0,{
    sodium:0,calcium:0,potassium:0,magnesium:0,vitC:0,chloride:0,
    aliases:'屈臣氏 蒸馏水 400ml watsons',
    source:'屈臣氏蒸馏水标签（能量/钠 0；蒸馏工艺矿物质按≈0计）'}),
  d('mingren-soda-375','名仁','苏打水饮料 375mL',375,'soda',0,{
    sodium:8,sugar:0,carbs:0,potassium:null,
    aliases:'名仁 苏打水 375ml 无汽 无糖',
    source:'FoodTalks 产品库/名仁标签（每100mL：能量0、碳水0、糖0、钠8mg）',
    note:'配料含氯化钾，但标签未列钾具体含量，保持未知。'}),

  // ===== 脉动 =====
  d('mizone-classic-lime-600','脉动','维生素饮料 青柠味 600mL',600,'vitamin',16.3,{
    carbs:4.0,sugar:4.0,sodium:0,vitC:20,b6:0.09,niacin:0.80,
    aliases:'脉动 青柠 维生素饮料 mizone 600ml',
    source:'脉动新包装标签/京东详情图（每100mL：能量68kJ、碳水4.0g、糖4.0g、钠0mg、维C 20mg、维B6 0.09mg、烟酰胺0.80mg）；旧批次标签为82kJ/4.8g',
    note:'经典系列含维生素C、B6、烟酰胺；每瓶约 97.6 kcal、维C 120mg。'}),
  d('mizone-classic-peach-600','脉动','维生素饮料 桃子味 600mL',600,'vitamin',16.3,{
    carbs:4.0,sugar:4.0,sodium:0,vitC:20,b6:0.09,niacin:0.80,
    aliases:'脉动 桃子 水蜜桃 mizone 600ml',
    source:'脉动经典系列新包装标签（每100mL：68kJ、碳水4.0g、糖4.0g、钠0mg、维C20mg、维B6 0.09mg、烟酰胺0.80mg）'}),
  d('mizone-classic-citrus-600','脉动','维生素饮料 雪柚橘子味 600mL',600,'vitamin',16.3,{
    carbs:4.0,sugar:4.0,sodium:0,vitC:20,b6:0.09,niacin:0.80,
    aliases:'脉动 雪柚 橘子 柚子 柑橘 mizone 600ml',
    source:'脉动经典系列新包装标签（每100mL：68kJ、碳水4.0g、糖4.0g、钠0mg、维C20mg、维B6 0.09mg、烟酰胺0.80mg）'}),
  d('mizone-classic-mango-600','脉动','维生素饮料 芒果味 600mL',600,'vitamin',16.3,{
    carbs:4.0,sugar:4.0,sodium:0,vitC:20,b6:0.09,niacin:0.80,
    aliases:'脉动 芒果 mizone 600ml',
    source:'脉动经典系列新包装标签（每100mL：68kJ、碳水4.0g、糖4.0g、钠0mg、维C20mg、维B6 0.09mg、烟酰胺0.80mg）'}),
  d('mizone-classic-pineapple-600','脉动','维生素饮料 菠萝味 600mL',600,'vitamin',16.3,{
    carbs:4.0,sugar:4.0,sodium:0,vitC:20,b6:0.09,niacin:0.80,
    aliases:'脉动 菠萝 mizone 600ml',
    source:'脉动经典系列新包装标签（每100mL：68kJ、碳水4.0g、糖4.0g、钠0mg、维C20mg、维B6 0.09mg、烟酰胺0.80mg）'}),
  d('mizone-zero-lemon-600','脉动','0糖维生素饮料 香水柠檬味 600mL',600,'vitamin',0,{
    carbs:0,sugar:0,fiber:1.5,sodium:0,vitC:20,b6:0.11,niacin:1.12,
    aliases:'脉动 0糖 香水柠檬 无糖 mizone 600ml',
    source:'FoodTalks 产品库/脉动标签（每100mL：能量0、碳水0、糖0、膳食纤维1.5g、钠0mg、维C20mg、维B6 0.11mg、烟酰胺1.12mg）'}),
  d('mizone-spark-480','脉动','灵汽气泡饮 无糖柠檬青柠味 480mL',480,'vitamin',0,{
    carbs:2.4,sugar:0,sodium:7,vitC:20,b6:0.11,niacin:1.12,
    aliases:'脉动 灵汽 气泡饮 无糖 柠檬青柠 480ml',
    source:'FoodTalks 产品库/脉动标签（每100mL：能量0、碳水2.4g、糖0、钠7mg、维C20mg、维B6 0.11mg、烟酰胺1.12mg）',
    note:'碳水 2.4g 主要来自赤藓糖醇等代糖。'}),

  // ===== 宝矿力水特 =====
  d('pocari-500','宝矿力水特','电解质饮料 500mL',500,'electrolyte',25.1,{
    carbs:6.2,sugar:6.2,sodium:49,potassium:20,calcium:2,magnesium:0.6,vitC:null,
    aliases:'宝矿力 宝矿力水特 pocari 500ml',
    source:'宝矿力水特官方/中国标签（每100mL：能量25kcal、碳水6.2g、钠49mg、钾20mg、钙2mg、镁0.6mg；糖按碳水近似）',
    note:'每瓶约：钠245mg、钾100mg、钙10mg、镁3mg。'}),
  d('pocari-350','宝矿力水特','电解质饮料 350mL',350,'electrolyte',25.1,{
    carbs:6.2,sugar:6.2,sodium:49,potassium:20,calcium:2,magnesium:0.6,vitC:null,
    aliases:'宝矿力 宝矿力水特 pocari 350ml 小瓶',
    source:'宝矿力水特官方/中国标签（同 500mL 规格，每100mL）'}),
  d('pocari-900','宝矿力水特','电解质饮料 900mL',900,'electrolyte',25.1,{
    carbs:6.2,sugar:6.2,sodium:49,potassium:20,calcium:2,magnesium:0.6,vitC:null,
    aliases:'宝矿力 宝矿力水特 pocari 900ml 大瓶',
    source:'宝矿力水特官方/中国标签（同 500mL 规格，每100mL）'}),

  // ===== 佳得乐 =====
  d('gatorade-orange-600','佳得乐','运动饮料 橙味 600mL',600,'sport',24.4,{
    carbs:6.0,sugar:6.0,sodium:45,potassium:5,vitC:null,
    aliases:'佳得乐 橙味 gatorade 600ml 运动饮料',
    source:'FoodTalks/佳得乐橙味标签（每100mL：能量102kJ、碳水6.0g、糖6.0g、钠45mg）；钾约5mg取第三方研报区间下限',
    note:'品牌宣称每瓶含钠、钾电解质约300–420mg；钾为第三方研报下限估算。'}),
  d('gatorade-blueberry-600','佳得乐','运动饮料 蓝莓味 600mL',600,'sport',24.4,{
    carbs:6.0,sugar:6.0,sodium:45,potassium:5,vitC:null,
    aliases:'佳得乐 蓝莓 gatorade 600ml',
    source:'佳得乐经典系列同配方（以橙味标签代表，每100mL：102kJ、碳水6.0g、糖6.0g、钠45mg）；钾约5mg取第三方研报下限',
    note:'同系列口味配方一致，标签/批次可能调整。'}),
  d('gatorade-lemon-600','佳得乐','运动饮料 柠檬味 600mL',600,'sport',24.4,{
    carbs:6.0,sugar:6.0,sodium:45,potassium:5,vitC:null,
    aliases:'佳得乐 冰柠 柠檬 gatorade 600ml',
    source:'佳得乐经典系列同配方（以橙味标签代表，每100mL：102kJ、碳水6.0g、糖6.0g、钠45mg）；钾约5mg取第三方研报下限'}),
  d('gatorade-grapefruit-600','佳得乐','运动饮料 西柚味 600mL',600,'sport',24.4,{
    carbs:6.0,sugar:6.0,sodium:45,potassium:5,vitC:null,
    aliases:'佳得乐 西柚 gatorade 600ml',
    source:'佳得乐经典系列同配方（以橙味标签代表，每100mL：102kJ、碳水6.0g、糖6.0g、钠45mg）；钾约5mg取第三方研报下限'}),

  // ===== 外星人电解质水（0糖0卡）=====
  d('alien-lychee-500','外星人','电解质水 荔枝海盐味 500mL',500,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:25,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:200,vitC:0,
    aliases:'外星人 电解质水 荔枝海盐 500ml 元气森林',
    source:'FoodTalks/外星人标签（每100mL：0kJ、碳水2.5g、糖0、钠25mg、钾≥4mg、氯≥20mg、锌0.40mg、维E 1.4mg、维B6 0.11mg）；每瓶电解质≥200mg',
    note:'总电解质为钠+钾+锌+氯的标签宣称下限；碳水主要来自赤藓糖醇。'}),
  d('alien-lychee-600','外星人','电解质水 荔枝海盐味 600mL',600,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:25,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:240,vitC:0,
    aliases:'外星人 电解质水 荔枝海盐 600ml 新版',
    source:'外星人电解质水 0糖0卡配方标签/官方宣称（每瓶总电解质≥240mg；每100mL按同配方标签：钠25mg、钾≥4mg、氯≥20mg、锌0.40mg、维E1.4mg、维B6 0.11mg）'}),
  d('alien-peach-500','外星人','电解质水 白桃味 500mL',500,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:20,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:200,vitC:0,
    aliases:'外星人 电解质水 白桃 500ml 元气森林',
    source:'FoodTalks/外星人白桃标签（每100mL：0kJ、碳水2.5g、糖0、钠20mg、维E1.4mg、维B6 0.11mg、锌0.40mg）；钾/氯按同系列≥4/≥20mg；每瓶电解质≥200mg'}),
  d('alien-peach-600','外星人','电解质水 白桃味 600mL',600,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:20,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:240,vitC:0,
    aliases:'外星人 电解质水 白桃 600ml 新版',
    source:'外星人电解质水 0糖0卡配方标签/官方宣称（每瓶总电解质≥240mg；每100mL按同配方标签：钠20mg、钾≥4mg、氯≥20mg、锌0.40mg、维E1.4mg、维B6 0.11mg）'}),
  d('alien-lime-500','外星人','电解质水 青柠味 500mL',500,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:20,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:200,vitC:0,
    aliases:'外星人 电解质水 青柠 500ml 元气森林',
    source:'FoodTalks/外星人 0糖0卡标签（每100mL：0kJ、碳水2.5g、糖0、钠20mg、维E1.4mg、维B6 0.11mg、锌0.40mg）；每瓶电解质≥200mg'}),
  d('alien-lime-600','外星人','电解质水 青柠味 600mL',600,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:20,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:240,vitC:0,
    aliases:'外星人 电解质水 青柠 600ml 新版',
    source:'外星人电解质水 0糖0卡配方标签/官方宣称（每瓶总电解质≥240mg；每100mL按同配方标签：钠20mg、钾≥4mg、氯≥20mg、锌0.40mg、维E1.4mg、维B6 0.11mg）'}),
  d('alien-grape-aloe-500','外星人','电解质水 白葡萄芦荟味 500mL',500,'electrolyte',0,{
    carbs:2.5,sugar:0,sodium:20,potassium:4,chloride:20,zinc:0.40,ve:1.4,b6:0.11,electrolytes:200,vitC:0,
    aliases:'外星人 电解质水 白葡萄芦荟 500ml',
    source:'外星人 0糖0卡标签系列（每100mL：0kJ、碳水2.5g、糖0、钠20mg、维E1.4mg、维B6 0.11mg、锌0.40mg）；每瓶电解质≥200mg'}),
  d('alien-vc-lemon-500','外星人','维C水 西西里柠檬味 500mL',500,'vitamin',16.7,{
    carbs:4.0,sugar:4.0,sodium:38,ve:1.2,b6:0.11,b12:0.06,niacin:1.1,vitC:20,
    aliases:'外星人 维C水 西西里柠檬 500ml 元气森林',
    source:'FoodTalks/外星人维C水标签（每100mL：能量70kJ、碳水4.0g、糖4.0g、钠38mg、维E1.2mg、维B6 0.11mg、维B12 0.06μg、维C20mg、烟酸1.1mg）'}),

  // ===== 东鹏补水啦 / 东鹏气泡特饮 =====
  d('dongpeng-bushuila-grapefruit-555','东鹏补水啦','电解质运动饮料 清爽西柚味 555mL',555,'electrolyte',25.1,{
    carbs:6.2,sugar:6.2,sodium:50,potassium:10,electrolytes:200,vitC:0,
    aliases:'东鹏 补水啦 西柚 555ml 电解质',
    source:'FoodTalks/东鹏补水啦西柚标签（每100mL：105kJ、碳水6.2g、钠50mg；糖按碳水近似）；每瓶电解质≥200mg；钾≥10mg/100mL 取中金研报下限',
    note:'配料含氯化钾、葡萄糖酸-δ-内酯，具体钾/氯单项未在标签单列。'}),
  d('dongpeng-bushuila-lemon-555','东鹏补水啦','电解质运动饮料 沁爽柠檬味 555mL',555,'electrolyte',25.1,{
    carbs:6.2,sugar:6.2,sodium:50,potassium:10,electrolytes:200,vitC:0,
    aliases:'东鹏 补水啦 柠檬 555ml',
    source:'东鹏补水啦同系列标签（以清爽西柚味标签代表，每100mL：105kJ、碳水6.2g、钠50mg；每瓶电解质≥200mg）'}),
  d('dongpeng-bushuila-peach-555','东鹏补水啦','电解质运动饮料 清甜白桃味 555mL',555,'electrolyte',25.1,{
    carbs:6.2,sugar:6.2,sodium:50,potassium:10,electrolytes:200,vitC:0,
    aliases:'东鹏 补水啦 白桃 555ml',
    source:'东鹏补水啦同系列标签（以清爽西柚味标签代表，每100mL：105kJ、碳水6.2g、钠50mg；每瓶电解质≥200mg）'}),
  d('dongpeng-spark-500','东鹏气泡特饮','能量饮料 经典原味 500mL',500,'energy',41.8,{
    carbs:10.3,sugar:10.3,sodium:80,b6:0.08,niacin:1.2,taurine:40,caffeine:null,
    aliases:'东鹏 气泡特饮 能量饮料 500ml',
    source:'FoodTalks/东鹏气泡特饮标签（每100mL：175kJ、碳水10.3g、钠80mg、维B6 0.08mg、烟酸1.2mg、牛磺酸40mg；糖按碳水近似）',
    note:'配料含瓜拉纳提取物（咖啡因来源），标签未单列咖啡因含量，保持未知。'}),

  // ===== 尖叫 =====
  d('jianjiao-isotonic-pomelo-550','尖叫','等渗电解质饮料 海盐柚子味 550mL',550,'electrolyte',23.4,{
    carbs:5.5,sugar:5.5,sodium:52,b6:0.10,niacin:1.00,electrolytes:270,vitC:0,
    aliases:'尖叫 等渗 电解质 海盐柚子 550ml 农夫山泉',
    source:'FoodTalks/农夫山泉尖叫标签（每100mL：98kJ、碳水5.5g、钠52mg、维B6 0.10mg、烟酸1.00mg；糖按碳水近似）；品牌宣称每瓶电解质>270mg',
    note:'配料含氯化钾、乳矿物盐、硫酸镁，含钾/钙/镁但标签未单列具体含量。'}),

  // ===== 力量帝维他命水 =====
  d('lifed-citrus-500','力量帝','维他命水 柑橘风味 500mL',500,'vitamin',29.6,{
    carbs:5.7,sugar:5.7,sodium:23.8,calcium:40,vitC:20,magnesium:3,b6:0.112,niacin:1.052,
    aliases:'力量帝 维他命水 柑橘 500ml 农夫山泉',
    source:'FoodTalks/农夫山泉力量帝维他命水柑橘标签（每500mL：620kJ、碳水28.5g、钠119mg、维C100mg、钙200mg、镁≥15mg、维B6 0.56mg、烟酰胺5.26mg，已换算每100mL；糖按碳水近似）',
    note:'每瓶约：维C 100mg、钙 200mg；标签VE数值疑为排版异常，本表未录入。'}),
  d('lifed-lemon-500','力量帝','维他命水 柠檬风味 500mL',500,'vitamin',26.4,{
    carbs:4.5,sugar:4.5,sodium:9,magnesium:3,ve:2,b6:0.112,niacin:1.052,taurine:40,
    aliases:'力量帝 维他命水 柠檬 500ml 农夫山泉',
    source:'FoodTalks/农夫山泉力量帝维他命水柠檬标签（每500mL：552kJ、碳水22.5g、钠45mg、维E10mg、维B6 0.56mg、烟酰胺5.26mg、牛磺酸200mg、镁≥15mg，已换算每100mL；糖按碳水近似）',
    note:'原表钙/锌数值与NRV不一致，未采用，保持未知。'}),

  // ===== 水溶C100 =====
  d('c100-lemon-445','水溶C100','复合果汁饮料 柠檬味 445mL',445,'vitamin',38.1,{
    carbs:9.44,sugar:9.44,sodium:28.8,vitC:22.5,ve:1.0,
    aliases:'水溶C100 柠檬 445ml 农夫山泉',
    source:'FoodTalks/农夫山泉标签（每445mL：710kJ、碳水42.0g、钠128mg、维E4.45mg、维C100mg，已换算每100mL；糖按碳水近似）',
    note:'每瓶约：维C 100mg（标签值）、碳水42g；果汁含量12%。'}),
  d('c100-grapefruit-445','水溶C100','复合果汁饮料 西柚味 445mL',445,'vitamin',38.1,{
    carbs:9.44,sugar:9.44,sodium:28.8,vitC:22.5,ve:1.0,
    aliases:'水溶C100 西柚 445ml',
    source:'水溶C100 同系列（以柠檬味标签代表换算每100mL；每瓶维C≥100mg）',
    note:'西柚口味标签宣称每瓶维C≥100mg；宏量以柠檬味标签作系列代表。'}),
  d('c100-bloodorange-445','水溶C100','复合果汁饮料 血橙味 445mL',445,'vitamin',38.1,{
    carbs:9.44,sugar:9.44,sodium:28.8,vitC:22.5,ve:1.0,
    aliases:'水溶C100 血橙 445ml',
    source:'水溶C100 同系列（以柠檬味标签代表换算每100mL；每瓶维C≥100mg）',
    note:'血橙口味标签宣称每瓶维C≥100mg；宏量以柠檬味标签作系列代表。'}),
  d('c100-greenorange-445','水溶C100','复合果汁饮料 青皮桔味 445mL',445,'vitamin',38.1,{
    carbs:9.44,sugar:9.44,sodium:28.8,vitC:22.5,ve:1.0,
    aliases:'水溶C100 青皮桔 445ml',
    source:'水溶C100 同系列（以柠檬味标签代表换算每100mL；每瓶维C≥100mg）',
    note:'青皮桔口味标签宣称每瓶维C≥100mg；宏量以柠檬味标签作系列代表。'}),

  // ===== 怡宝魔力 =====
  d('cestbon-magic-lemon-500','怡宝魔力','维他命运动饮料 柠檬味 500mL',500,'sport',23.9,{
    carbs:5.5,sugar:5.5,sodium:75,b6:0.11,niacin:1.10,vitC:null,
    aliases:'怡宝 魔力 运动饮料 柠檬 500ml',
    source:'FoodTalks/怡宝魔力柠檬标签（每100mL：100kJ、碳水5.5g、钠75mg、维B6 0.11mg、烟酸1.10mg；糖按碳水近似）',
    note:'配料含维生素C、氯化钾，但标签未单列维C/钾具体数值，保持未知。'}),
  d('cestbon-magic-coconut-500','怡宝魔力','电解质饮料 椰子水味 500mL',500,'electrolyte',19.1,{
    carbs:4.3,sugar:4.2,sodium:110,vitC:0,
    aliases:'怡宝 魔力 电解质 椰子水味 500ml',
    source:'FoodTalks/怡宝魔力椰子水味标签（每100mL：80kJ、碳水4.3g、糖4.2g、钠110mg）'}),

  // ===== 健力宝 / 椰子水 / 能量饮料 =====
  d('jianlibao-orange-330','健力宝','经典橙蜜运动饮料 330mL',330,'sport',29.2,{
    carbs:6.5,sugar:6.5,sodium:16,vitC:0,
    aliases:'健力宝 经典 橙蜜 330ml 罐装',
    source:'中金公司软饮料研报（第三方）：每100mL 122kJ、碳水6.5g、钠16mg；糖按碳水近似',
    note:'来自第三方研报而非品牌官方最新标签，配方可能调整。'}),
  d('vitacoco-330','唯他可可 Vita Coco','天然椰子水 330mL',330,'coconut',18.4,{
    carbs:4.5,sugar:4.0,sodium:24,potassium:196,vitC:18,
    aliases:'唯他可可 椰子水 vitacoco 330ml',
    source:'Vita Coco 营养标签（每100mL：77kJ/18kcal、碳水4.5g、糖4g、盐0.06g→钠约24mg、钾196mg、维C18mg）；英国/欧洲版标签，中国版配方可能略有差异',
    note:'椰子水天然含钾；每330mL约钾647mg、维C 59mg。'}),
  d('redbull-vitamin-250','红牛','维生素风味饮料 250mL',250,'energy',55.0,{
    carbs:13.5,sugar:13.5,sodium:46,b6:0.15,b12:0.17,niacin:1.70,taurine:55,inositol:9.2,vitC:0,
    aliases:'红牛 维生素风味饮料 redbull 250ml 罐装',
    source:'FoodTalks/中国红牛红牛维生素风味饮料标签（每100mL：230kJ、碳水13.5g、钠46mg、维B6 0.15mg、维B12 0.17μg、烟酰胺1.70mg、牛磺酸55mg、肌醇9.2mg；糖按碳水近似）',
    note:'红牛有多个版本（维生素风味/功能/牛磺酸等），本项为维生素风味饮料。'}),
  d('monster-original-330','魔爪','能量风味饮料 330mL',330,'energy',29.2,{
    carbs:7.3,sugar:7.3,sodium:68,b6:0.13,niacin:1.55,taurine:50,carnitine:22,vitC:0,
    aliases:'魔爪 能量饮料 monster 330ml 罐装',
    source:'FoodTalks/魔爪能量风味饮料标签（每100mL：122kJ、碳水7.3g、钠68mg、维B6 0.13mg、烟酰胺1.55mg、牛磺酸50mg、L-肉碱22mg；糖按碳水近似）',
    note:'含瓜拉纳/咖啡豆浓缩粉（咖啡因来源）；标签未列咖啡因总量，保持未知；配方含人参粉。'})
].map(x=>{
  // 清理 helper 传入的 undefined 字段，并统一补全可空字段
  const keys=['sodium','calcium','potassium','magnesium','zinc','chloride','bicarbonate','sulfate','silica','metasilicic','vitC','b6','b12','ve','niacin','caffeine','taurine','inositol','carnitine','electrolytes'];
  for(const k of keys){if(!(k in x))x[k]=null;}
  x.gi=null;
  return x;
});

// 记录饮品时折算饮水：所有带 hydrate 标记的瓶装饮品，按 mL≈g 计入当日饮水。
export function drinkWaterMl(entries,getFood,date){
  if(!Array.isArray(entries)||typeof getFood!=='function'||!date)return 0;
  let sum=0;
  for(const e of entries){
    if(!e||e.date!==date||e.demo)continue;
    const f=getFood(e.foodId);
    if(f&&f.hydrate){sum+=Number.isFinite(+e.grams)?+e.grams:0;}
  }
  return Math.round(sum);
}

// 最常喝的「水」：仅统计非演示记录里 drinkType==='water' 的瓶装/桶装水，按次数降序、同次数按最近记录优先。
// 手动 +250mL 饮水没有 foodId，不计入；调用方负责用常备水补足到 limit。
export function waterRanking(entries, foods, {limit=6}={}){
 if(!Array.isArray(entries)||!Array.isArray(foods))return [];
 const waterIds=new Set(foods.filter(f=>f&&f.drinkType==='water').map(f=>f.id));
 const stats=new Map();
 entries.forEach((e,i)=>{
  if(!e||e.demo||!waterIds.has(e.foodId))return;
  const s=stats.get(e.foodId)||{id:e.foodId,count:0,last:-1};
  s.count++;s.last=i;stats.set(e.foodId,s);
 });
 return [...stats.values()].sort((a,b)=>b.count-a.count||b.last-a.last).slice(0,Math.max(0,limit));
}

// 单瓶/单罐营养（每100mL × 容量/100），供快捷卡展示；缺失值保持 null。
export function bottleNutrition(item){
  const f=(+item.vol||0)/100;
  const out={vol:item.vol,kcal:Math.round((+item.kcal||0)*f*10)/10};
  for(const k of ['protein','carbs','fat','fiber','sugar','sodium','calcium','potassium','magnesium','zinc','chloride','vitC','b6','ve','niacin','caffeine','taurine']){
    out[k]=item[k]==null?null:Math.round(item[k]*f*100)/100;
  }
  out.electrolytes=item.electrolytes??null; // 标签宣称的是每瓶总量，不再乘容量
  return out;
}

export function drinkTypeLabel(t){return DRINK_TYPES[t]||'饮品';}
