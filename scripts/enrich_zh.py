#!/usr/bin/env python3
"""扩充 USDA 食物库中文别名（zh）并把疑似缺值 0 改为 null。

用法：python3 scripts/enrich_zh.py
- zh：英文名按词边界匹配关键词表（避免 steak 含 tea 这类子串误匹配），
  多关键词别名空格分隔；匹配不到的保持空，UI 标注「仅英文名」。
- 缺值：原始 CSV 不在本地，无法逐条区分真 0 与缺失，保守规则：
  钙/铁/维C/钾为 0 且类别不是油脂 → null（几乎所有食物都含少量，精确 0 多为未测）；
  纤维为 0 且类别为蔬菜/水果/谷物 → null；糖为 0 且类别为水果/饮料 → null；
  台湾库糖全为 0（源未提供）→ null。null 在 UI 显示「—」，不参与达成率。
只改 zh 与上述营养字段，不动其他营养数值。
"""
import json, os, re

ROOT = os.path.join(os.path.dirname(__file__), '..')
ZH = [
 ('rice','米饭 大米'),('noodle','面条'),('noodles','面条'),('pasta','意面 面'),('spaghetti','意面'),
 ('bread','面包'),('bagel','贝果'),('croissant','可颂 牛角包'),('muffin','松饼'),('biscuit','饼干 司康'),
 ('cracker','饼干'),('cake','蛋糕'),('cookie','饼干'),('pie','派 馅饼'),('pancake','煎饼 松饼'),
 ('waffle','华夫饼'),('cereal','麦片 谷物'),('oat','燕麦'),('oats','燕麦'),('oatmeal','燕麦粥'),
 ('wheat','小麦'),('barley','大麦'),('quinoa','藜麦'),('millet','小米'),('buckwheat','荞麦'),
 ('cornmeal','玉米面'),('flour','面粉'),('tortilla','玉米饼 卷饼'),('pizza','披萨'),
 ('chicken','鸡肉 鸡'),('beef','牛肉 牛'),('pork','猪肉 猪'),('lamb','羊肉 羊'),('duck','鸭肉 鸭'),
 ('turkey','火鸡'),('veal','小牛肉'),('venison','鹿肉'),('rabbit','兔肉'),('goat','山羊肉'),
 ('fish','鱼'),('salmon','三文鱼 鲑鱼'),('tuna','金枪鱼 吞拿鱼'),('cod','鳕鱼'),('trout','鳟鱼'),
 ('shrimp','虾'),('crab','蟹 螃蟹'),('clam','蛤蜊'),('oyster','牡蛎 生蚝'),('mussel','贻贝 青口'),
 ('squid','鱿鱼'),('octopus','章鱼'),('lobster','龙虾'),('scallop','扇贝'),('sardine','沙丁鱼'),
 ('anchovy','凤尾鱼'),('mackerel','鲭鱼'),('halibut','比目鱼'),('catfish','鲶鱼'),('tilapia','罗非鱼'),
 ('egg','鸡蛋 蛋'),('milk','牛奶 奶'),('yogurt','酸奶'),('cheese','奶酪 芝士'),('butter','黄油'),
 ('cream','奶油'),('ice cream','冰淇淋'),('tofu','豆腐'),('soy','大豆 豆'),('soymilk','豆浆'),
 ('bean','豆'),('beans','豆'),('lentil','扁豆'),('chickpea','鹰嘴豆'),('pea','豌豆'),('peas','豌豆'),
 ('peanut','花生'),('almond','杏仁'),('walnut','核桃'),('cashew','腰果'),('pistachio','开心果'),
 ('hazelnut','榛子'),('pecan','碧根果'),('chestnut','栗子'),('sesame','芝麻'),('sunflower','葵花籽 瓜子'),
 ('apple','苹果'),('banana','香蕉'),('orange','橙子'),('grape','葡萄'),('pear','梨'),('peach','桃'),
 ('mango','芒果'),('melon','瓜'),('berry','莓'),('strawberry','草莓'),('blueberry','蓝莓'),
 ('raspberry','树莓'),('blackberry','黑莓'),('watermelon','西瓜'),('pineapple','菠萝 凤梨'),
 ('lemon','柠檬'),('lime','青柠'),('avocado','牛油果 鳄梨'),('kiwi','猕猴桃 奇异果'),('plum','李子'),
 ('cherry','樱桃 车厘子'),('apricot','杏'),('fig','无花果'),('date','椰枣'),('raisin','葡萄干'),
 ('coconut','椰子'),('papaya','木瓜'),('grapefruit','西柚 葡萄柚'),('tangerine','橘子 柑橘'),
 ('broccoli','西兰花'),('spinach','菠菜'),('carrot','胡萝卜'),('tomato','番茄 西红柿'),
 ('potato','土豆 马铃薯'),('sweet potato','红薯 地瓜'),('corn','玉米'),('cabbage','卷心菜 包菜'),
 ('lettuce','生菜'),('cucumber','黄瓜'),('onion','洋葱'),('garlic','大蒜 蒜'),('mushroom','蘑菇 菌'),
 ('pepper','辣椒 甜椒'),('eggplant','茄子'),('zucchini','西葫芦'),('cauliflower','花菜 菜花'),
 ('celery','芹菜'),('ginger','姜'),('seaweed','海带 紫菜'),('kale','羽衣甘蓝'),('asparagus','芦笋'),
 ('beet','甜菜'),('radish','萝卜'),('pumpkin','南瓜'),('squash','南瓜 笋瓜'),('leek','韭葱'),
 ('okra','秋葵'),('artichoke','洋蓟'),('brussels','抱子甘蓝'),('yam','山药'),('taro','芋头'),
 ('oil','油'),('olive','橄榄'),('sugar','糖'),('honey','蜂蜜'),('syrup','糖浆'),('jam','果酱'),
 ('coffee','咖啡'),('tea','茶'),('juice','果汁'),('soup','汤'),('salad','沙拉'),('sandwich','三明治'),
 ('burger','汉堡'),('sausage','香肠'),('ham','火腿'),('bacon','培根'),('salami','萨拉米'),
 ('chocolate','巧克力'),('cocoa','可可'),('candy','糖果'),('popcorn','爆米花'),('chips','薯片'),
 ('sauce','酱'),('ketchup','番茄酱'),('mayonnaise','蛋黄酱'),('vinegar','醋'),('salt','盐'),
 ('breast','胸肉'),('thigh','腿肉'),('wing','翅'),('liver','肝'),('kidney','肾 腰子'),
 ('heart','心'),('tongue','舌'),('rib','排骨 肋'),('steak','牛排'),('ground','碎肉 绞肉'),
 ('fillet','鱼柳 肉排'),('raw','生'),('cooked','熟'),('roasted','烤'),('grilled','烤'),
 ('fried','炸 煎'),('boiled','煮'),('baked','烘焙 烤'),('steamed','蒸'),('canned','罐头'),
 ('dried','干'),('frozen','冷冻'),('smoked','熏'),('pickled','腌'),('salted','咸'),
 ('whole','全'),('skim','脱脂'),('lowfat','低脂'),('sweetened','加糖'),('unsweetened','无糖'),
 ('instant','速食 即食'),('baby','婴儿'),('infant','婴儿'),('formula','配方奶'),
 ('restaurant','餐厅'),('fast food','快餐'),('snack','零食'),('dessert','甜点'),
 ('pastry','糕点 酥皮'),('roll','卷 面包卷'),('granola','格兰诺拉 麦片'),('cinnamon','肉桂'),
 ('guava','番石榴 芭乐'),('buttermilk','酪乳'),('whey','乳清'),('gelatin','明胶 吉利丁'),
 ('margarine','人造黄油'),('shortening','起酥油'),('lard','猪油'),('gravy','肉汁'),
 ('dressing','沙拉酱'),('relish','酸黄瓜酱'),('hummus','鹰嘴豆泥'),('salsa','莎莎酱'),
 ('wine','葡萄酒'),('beer','啤酒'),('soda','汽水'),('cola','可乐'),
]
PATTERNS = [(re.compile(r'\b' + re.escape(k) + r's?\b'), z) for k, z in ZH]

def zh_of(name):
    low = name.lower()
    toks = []
    for pat, z in PATTERNS:
        if pat.search(low):
            for t in z.split():
                if t not in toks:
                    toks.append(t)
    return ' '.join(toks[:6])

def nullify(f, cat):
    n = 0
    for k in ('calcium', 'iron', 'vitC', 'potassium'):
        if f.get(k) == 0 and cat != 'fat':
            f[k] = None; n += 1
    if f.get('fiber') == 0 and cat in ('vegetable', 'fruit', 'grain'):
        f['fiber'] = None; n += 1
    if f.get('sugar') == 0 and cat in ('fruit', 'drink'):
        f['sugar'] = None; n += 1
    return n

def main():
    p = os.path.join(ROOT, 'data/foods-usda.json')
    d = json.load(open(p, encoding='utf-8'))
    foods = d['foods']
    before_empty = sum(1 for f in foods if not (f.get('zh') or '').strip())
    before_distinct = len({f.get('zh', '') for f in foods})
    nulls = 0
    for f in foods:
        f['zh'] = zh_of(f['name'])
        nulls += nullify(f, f.get('category', 'other'))
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    after_empty = sum(1 for f in foods if not f['zh'].strip())
    after_distinct = len({f['zh'] for f in foods})
    print(f'USDA {len(foods)} 条：空 zh {before_empty} -> {after_empty}；不同 zh {before_distinct} -> {after_distinct}；0->null {nulls} 处')

    p2 = os.path.join(ROOT, 'data/foods-tw.json')
    tw = json.load(open(p2, encoding='utf-8'))
    catmap = {'穀物類': 'grain', '澱粉類': 'grain', '蔬菜類': 'vegetable', '菇類': 'vegetable',
              '藻類': 'vegetable', '水果類': 'fruit', '乳品類': 'dairy', '油脂類': 'fat',
              '堅果及種子類': 'fat', '飲料類': 'drink', '魚貝類': 'protein', '肉類': 'protein',
              '蛋類': 'protein', '豆類': 'protein'}
    nulls2 = 0
    for f in tw:
        if f.get('sugar') == 0:
            f['sugar'] = None; nulls2 += 1  # 台湾库糖全为 0，源未提供
        nulls2 += nullify(f, catmap.get(f.get('cat'), 'other'))
    json.dump(tw, open(p2, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'台湾 {len(tw)} 条：0->null {nulls2} 处')

if __name__ == '__main__':
    main()
