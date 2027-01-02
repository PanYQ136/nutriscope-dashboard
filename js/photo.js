// Local photo recognition: Transformers.js + Food-101 Swin (ONNX q8, Apache-2.0).
// Model downloads once (~93 MB) from Hugging Face and is cached by the browser;
// inference runs on-device, the photo is never uploaded.
// Label nutrition below = typical per-100g planning estimates for that dish type.
export const DISHES={
apple_pie:['苹果派',237,2,34,11,150],baby_back_ribs:['烤肋排',290,24,4,20,250],baklava:['果仁蜜饼',430,6,52,22,80],
beef_carpaccio:['生牛肉薄片',160,22,2,7,120],beef_tartare:['牛肉塔塔',180,22,2,9,150],beet_salad:['甜菜沙拉',110,3,12,6,180],
beignets:['法式炸面团',410,6,52,20,100],bibimbap:['石锅拌饭',150,6,20,5,400],bread_pudding:['面包布丁',210,5,32,7,150],
breakfast_burrito:['早餐卷饼',220,10,22,10,250],bruschetta:['意式烤面包',200,6,28,7,120],caesar_salad:['凯撒沙拉',160,6,8,12,220],
cannoli:['奶油卷',330,6,40,16,100],caprese_salad:['番茄奶酪沙拉',150,7,4,12,200],carrot_cake:['胡萝卜蛋糕',340,4,48,15,120],
ceviche:['酸橘汁腌鱼',110,16,5,3,180],cheesecake:['芝士蛋糕',320,6,26,22,120],cheese_plate:['奶酪拼盘',360,22,3,29,120],
chicken_curry:['咖喱鸡',160,14,8,8,300],chicken_quesadilla:['鸡肉芝士饼',240,16,22,10,220],chicken_wings:['鸡翅',260,24,3,17,200],
chocolate_cake:['巧克力蛋糕',370,5,52,16,120],chocolate_mousse:['巧克力慕斯',300,5,28,19,100],churros:['吉事果',420,5,55,20,100],
clam_chowder:['蛤蜊浓汤',110,5,11,5,300],club_sandwich:['总汇三明治',230,13,24,9,250],crab_cakes:['蟹饼',200,14,12,11,180],
creme_brulee:['焦糖布蕾',280,4,24,19,120],croque_madame:['火腿蛋三明治',260,14,24,12,220],cup_cakes:['纸杯蛋糕',380,4,55,16,90],
deviled_eggs:['魔鬼蛋',200,12,2,16,110],donuts:['甜甜圈',420,5,51,22,80],dumplings:['饺子',210,8,28,7,250],
edamame:['毛豆',120,11,9,5,150],eggs_benedict:['班尼迪克蛋',230,11,14,15,220],escargots:['焗蜗牛',180,14,3,12,120],
falafel:['炸豆丸子',330,13,32,18,150],filet_mignon:['菲力牛排',230,26,0,14,200],fish_and_chips:['炸鱼薯条',260,12,26,12,350],
foie_gras:['鹅肝',460,11,4,44,80],french_fries:['薯条',312,3,41,15,150],french_onion_soup:['法式洋葱汤',90,4,10,4,300],
french_toast:['法式吐司',230,7,30,9,150],fried_calamari:['炸鱿鱼',240,14,18,12,180],fried_rice:['炒饭',170,5,24,6,350],
frozen_yogurt:['冻酸奶',140,4,24,3,150],garlic_bread:['蒜香面包',320,8,42,13,100],gnocchi:['意式土豆团',170,5,32,3,250],
greek_salad:['希腊沙拉',120,4,6,9,220],grilled_cheese_sandwich:['烤芝士三明治',320,12,32,16,150],grilled_salmon:['烤三文鱼',208,22,0,13,180],
guacamole:['牛油果酱',160,2,9,15,100],gyoza:['煎饺',220,8,26,9,220],hamburger:['汉堡',260,14,24,12,250],
hot_and_sour_soup:['酸辣汤',60,4,6,2,300],hot_dog:['热狗',280,10,23,17,150],huevos_rancheros:['墨西哥煎蛋',180,9,14,10,250],
hummus:['鹰嘴豆泥',170,8,14,10,100],ice_cream:['冰淇淋',210,4,24,11,120],lasagna:['千层面',160,9,15,7,300],
lobster_bisque:['龙虾浓汤',130,6,10,7,300],lobster_roll_sandwich:['龙虾卷',240,14,24,10,220],macaroni_and_cheese:['芝士通心粉',180,7,20,8,300],
macarons:['马卡龙',430,6,60,18,40],miso_soup:['味噌汤',40,3,4,1,300],mussels:['青口贝',110,16,4,3,250],
nachos:['玉米片配酱',320,8,36,16,200],omelette:['欧姆蛋',190,13,2,14,180],onion_rings:['洋葱圈',330,4,38,18,120],
oysters:['生蚝',70,8,4,2,120],pad_thai:['泰式炒河粉',180,8,24,6,350],paella:['西班牙海鲜饭',160,8,20,5,400],
pancakes:['松饼',230,6,38,6,180],panna_cotta:['意式奶冻',240,4,22,15,120],peking_duck:['北京烤鸭',300,18,3,24,250],
pho:['越南河粉',90,6,12,2,500],pizza:['披萨',270,11,33,10,250],pork_chop:['猪排',240,25,0,15,220],
poutine:['肉汁芝士薯条',280,7,32,14,300],prime_rib:['烤牛肋排',290,24,0,21,280],pulled_pork_sandwich:['手撕猪肉三明治',250,15,28,9,250],
ramen:['拉面',110,5,16,3,500],ravioli:['意式饺子',200,8,26,7,280],red_velvet_cake:['红丝绒蛋糕',360,5,50,16,120],
risotto:['意式烩饭',160,5,24,5,320],samosa:['咖喱角',310,6,36,15,120],sashimi:['刺身',130,22,1,4,150],
scallops:['扇贝',110,20,3,2,150],seaweed_salad:['海藻沙拉',90,3,10,4,150],shrimp_and_grits:['虾仁玉米粥',150,10,16,5,300],
spaghetti_bolognese:['肉酱意面',160,8,22,5,350],spaghetti_carbonara:['培根蛋意面',220,9,26,9,350],spring_rolls:['春卷',220,6,28,9,180],
steak:['牛排',250,26,0,16,250],strawberry_shortcake:['草莓蛋糕',300,4,42,13,140],sushi:['寿司',150,6,26,2,250],
tacos:['塔可',220,10,22,10,220],takoyaki:['章鱼小丸子',200,7,24,8,180],tiramisu:['提拉米苏',300,5,32,17,120],
tuna_tartare:['金枪鱼塔塔',150,22,2,6,150],waffles:['华夫饼',310,7,42,13,150]};
// Transformers.js 多 CDN 轮换：jsdelivr 主源 + fastly/gcore 镜像 + unpkg 兜底，
// 单个 CDN 在国内不可达时自动换源。动态 import 无 SRI 机制，靠版本锁定 3.5.2。
const TF_CDNS=['https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js',
 'https://fastly.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js',
 'https://gcore.jsdelivr.net/npm/@huggingface/transformers@3.5.2/dist/transformers.min.js',
 'https://unpkg.com/@huggingface/transformers@3.5.2/dist/transformers.min.js'];
export async function importTransformers(){
 let lastErr;for(const url of TF_CDNS){try{return await import(url)}catch(e){lastErr=e}}
 throw new Error('识别引擎所有 CDN 均加载失败：'+(lastErr?.message||''));}
let classifier=null;
export async function recognizeLocally(imageUrl,onStatus){
  if(!classifier){
    onStatus('正在加载本地模型（首次约 93MB，之后走缓存）…');
    const {pipeline,env}=await importTransformers();
    env.allowLocalModels=false;
    classifier=await pipeline('image-classification','onnx-community/swin-finetuned-food101-ONNX',{dtype:'q8',
      progress_callback:p=>{if(p.status==='progress'&&p.total)onStatus(`下载模型 ${Math.round(p.loaded/p.total*100)}%`)}});
  }
  onStatus('本地推理中（照片不出设备）…');
  const out=await classifier(imageUrl,{top_k:5});
  return out.map(o=>{const d=DISHES[o.label]||[o.label,180,8,20,8,250];
    return {label:o.label,name:d[0],confidence:o.score,grams:d[5],
      food:{id:'dish-'+o.label,name:d[0]+'（拍照估算）',category:'grain',kcal:d[1],protein:d[2],carbs:d[3],fat:d[4],
        fiber:null,sodium:null,sugar:null,calcium:null,iron:null,vitC:null,potassium:null,gi:null,
        source:'拍照估算（本地模型，仅热量/宏量，微量未提供）'}}}); // build375 去占位：微量/GI 无依据一律 null
}
