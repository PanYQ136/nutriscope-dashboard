// Starter food table (per 100 g edible portion). Values are rounded planning
// estimates for the MVP demo — production data should be imported from a
// licensed/verified source (see docs/data-sources.md). sodium/calcium/iron/
// vitC/potassium in mg; sugar = total sugar where added sugar is unknown.
export const FOODS=[
{id:'rice',name:'米饭（熟）',category:'grain',kcal:116,protein:2.6,carbs:25.9,fat:.3,fiber:.3,sodium:2,sugar:.1,calcium:10,iron:.2,vitC:0,potassium:35,gi:73},
{id:'oats',name:'燕麦片（干）',category:'grain',kcal:377,protein:13,carbs:60,fat:7,fiber:10,sodium:5,sugar:1,calcium:54,iron:4.7,vitC:0,potassium:430,gi:55},
{id:'bread',name:'全麦面包',category:'grain',kcal:247,protein:9,carbs:41,fat:3.5,fiber:6,sodium:400,sugar:4,calcium:90,iron:2.5,vitC:0,potassium:250,gi:69},
{id:'sweetpotato',name:'红薯（熟）',category:'grain',kcal:90,protein:1.6,carbs:20.7,fat:.1,fiber:3,sodium:55,sugar:6,calcium:30,iron:.6,vitC:20,potassium:337,gi:63},
{id:'egg',name:'鸡蛋',category:'protein',kcal:144,protein:13.3,carbs:2.8,fat:8.8,fiber:0,sodium:131,sugar:1,calcium:56,iron:2,vitC:0,potassium:154},
{id:'chicken',name:'鸡胸肉（熟）',category:'protein',kcal:133,protein:31,carbs:0,fat:1.2,fiber:0,sodium:74,sugar:0,calcium:15,iron:1,vitC:0,potassium:370},
{id:'beef',name:'瘦牛肉（熟）',category:'protein',kcal:180,protein:26,carbs:0,fat:8,fiber:0,sodium:72,sugar:0,calcium:18,iron:2.6,vitC:0,potassium:330},
{id:'salmon',name:'三文鱼（熟）',category:'protein',kcal:208,protein:22,carbs:0,fat:13,fiber:0,sodium:59,sugar:0,calcium:11,iron:.9,vitC:0,potassium:490},
{id:'shrimp',name:'虾仁（熟）',category:'protein',kcal:99,protein:24,carbs:.2,fat:.3,fiber:0,sodium:111,sugar:0,calcium:70,iron:.5,vitC:0,potassium:259},
{id:'tofu',name:'北豆腐',category:'protein',kcal:98,protein:9.2,carbs:4.2,fat:4.8,fiber:.5,sodium:7,sugar:1,calcium:138,iron:1.9,vitC:0,potassium:125},
{id:'lentils',name:'扁豆（熟）',category:'protein',kcal:116,protein:9,carbs:20,fat:.4,fiber:8,sodium:2,sugar:2,calcium:19,iron:3.3,vitC:1.5,potassium:369,gi:32},
{id:'milk',name:'牛奶',category:'dairy',kcal:54,protein:3,carbs:3.4,fat:3.2,fiber:0,sodium:37,sugar:3.4,calcium:104,iron:.1,vitC:1,potassium:109,gi:39},
{id:'yogurt',name:'无糖酸奶',category:'dairy',kcal:62,protein:5,carbs:5,fat:2.5,fiber:0,sodium:45,sugar:5,calcium:120,iron:.1,vitC:0,potassium:170,gi:35},
{id:'broccoli',name:'西兰花',category:'vegetable',kcal:36,protein:4.1,carbs:4.3,fat:.6,fiber:1.6,sodium:64,sugar:2,calcium:67,iron:1,vitC:56,potassium:179,gi:15},
{id:'spinach',name:'菠菜',category:'vegetable',kcal:28,protein:2.6,carbs:4.5,fat:.3,fiber:1.7,sodium:85,sugar:1,calcium:66,iron:2.9,vitC:32,potassium:311,gi:15},
{id:'tomato',name:'番茄',category:'vegetable',kcal:19,protein:.9,carbs:4,fat:.2,fiber:1.2,sodium:5,sugar:3,calcium:10,iron:.4,vitC:19,potassium:179,gi:15},
{id:'cucumber',name:'黄瓜',category:'vegetable',kcal:16,protein:.8,carbs:2.9,fat:.2,fiber:.5,sodium:5,sugar:2,calcium:24,iron:.5,vitC:9,potassium:102,gi:15},
{id:'apple',name:'苹果',category:'fruit',kcal:53,protein:.2,carbs:13.5,fat:.2,fiber:1.7,sodium:1,sugar:10,calcium:4,iron:.1,vitC:4,potassium:83,gi:36},
{id:'banana',name:'香蕉',category:'fruit',kcal:93,protein:1.1,carbs:22,fat:.2,fiber:1.2,sodium:1,sugar:12,calcium:7,iron:.4,vitC:8,potassium:256,gi:51},
{id:'almonds',name:'杏仁',category:'fat',kcal:578,protein:21,carbs:20,fat:50,fiber:12,sodium:1,sugar:4,calcium:269,iron:3.7,vitC:0,potassium:733},
{id:'peanutbutter',name:'花生酱',category:'fat',kcal:588,protein:25,carbs:20,fat:50,fiber:6,sodium:5,sugar:4,calcium:50,iron:2,vitC:0,potassium:650},
{id:'oil',name:'烹调油',category:'fat',kcal:899,protein:0,carbs:0,fat:99.9,fiber:0,sodium:0,sugar:0,calcium:0,iron:0,vitC:0,potassium:0},
];
export const RECIPES=[
{id:'r1',name:'鸡胸西兰花糙米碗',time:20,tags:['高蛋白','减脂'],items:[['rice',180],['chicken',130],['broccoli',180],['oil',8]],steps:'鸡胸煎熟切片；西兰花焯水；配米饭，少油蒜蓉调味。'},
{id:'r2',name:'番茄豆腐虾仁汤',time:15,tags:['低卡','补钙'],items:[['tofu',180],['shrimp',80],['tomato',200],['spinach',80]],steps:'番茄炒出汁加水，下豆腐虾仁，菠菜最后烫熟。'},
{id:'r3',name:'燕麦牛奶鸡蛋早餐',time:10,tags:['早餐','高纤维'],items:[['oats',50],['milk',250],['egg',55],['banana',80]],steps:'燕麦牛奶煮3分钟，配水煮蛋与香蕉。'},
{id:'r4',name:'三文鱼红薯菠菜盘',time:25,tags:['Omega-3','增肌'],items:[['salmon',140],['sweetpotato',200],['spinach',150],['oil',6]],steps:'三文鱼煎至皮脆；红薯蒸熟；菠菜快炒。'},
{id:'r5',name:'扁豆牛肉蔬菜锅',time:35,tags:['高纤维','补铁'],items:[['lentils',180],['beef',90],['tomato',150],['broccoli',120]],steps:'牛肉煸香，与熟扁豆、番茄同炖， 西兰花最后加入。'},
{id:'r6',name:'酸奶苹果杏仁杯',time:5,tags:['加餐','补钙'],items:[['yogurt',200],['apple',120],['almonds',15]],steps:'酸奶打底，苹果切丁，撒碎杏仁。'},
];
export const CATEGORY_LABEL={grain:'谷薯',protein:'蛋白类',dairy:'奶类',vegetable:'蔬菜',fruit:'水果',fat:'油脂坚果',drink:'饮品',other:'其他'};
