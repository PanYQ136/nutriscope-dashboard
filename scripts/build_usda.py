#!/usr/bin/env python3
"""Build data/foods-usda.json from USDA FoodData Central SR Legacy CSVs.

Download (public domain / CC0):
  https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip
Usage:
  python3 scripts/build_usda.py /path/to/extracted_csv_dir
Selects ~700 generic foods across categories, per-100g nutrients, with FDC ids
for traceability. Chinese search aliases are keyword-derived (zh field).
"""
import csv, json, sys, os, re

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(__file__), '..', 'data', 'foods-usda.json')
NUTRIENTS = {'1008':'kcal','1003':'protein','1005':'carbs','1004':'fat','1079':'fiber',
             '1093':'sodium','2000':'sugar','1087':'calcium','1089':'iron','1162':'vitC','1092':'potassium'}
# USDA category id -> (app category, quota)
CATS = {'1':('dairy',55),'4':('fat',18),'5':('protein',55),'6':('protein',18),'9':('fruit',75),
        '10':('protein',38),'11':('vegetable',115),'12':('fat',38),'13':('protein',48),
        '14':('fruit',22),'15':('protein',75),'16':('protein',55),'17':('protein',18),
        '18':('grain',38),'19':('fat',16),'20':('grain',75),'22':('grain',28)}
ZH = [('rice','米饭 大米'),('noodle','面条'),('pasta','意面 面'),('bread','面包'),('oat','燕麦'),
 ('chicken','鸡肉 鸡'),('beef','牛肉 牛'),('pork','猪肉 猪'),('fish','鱼'),('salmon','三文鱼'),
 ('shrimp','虾'),('egg','鸡蛋 蛋'),('milk','牛奶 奶'),('yogurt','酸奶'),('cheese','奶酪 芝士'),
 ('tofu','豆腐'),('soy','大豆 豆'),('bean','豆'),('lentil','扁豆'),('peanut','花生'),
 ('almond','杏仁'),('walnut','核桃'),('apple','苹果'),('banana','香蕉'),('orange','橙子'),
 ('grape','葡萄'),('pear','梨'),('peach','桃'),('mango','芒果'),('melon','瓜'),('berry','莓'),
 ('broccoli','西兰花'),('spinach','菠菜'),('carrot','胡萝卜'),('tomato','番茄 西红柿'),
 ('potato','土豆 马铃薯'),('sweet potato','红薯'),('corn','玉米'),('cabbage','卷心菜 包菜'),
 ('lettuce','生菜'),('cucumber','黄瓜'),('onion','洋葱'),('garlic','大蒜'),('mushroom','蘑菇 菌'),
 ('pepper','辣椒 甜椒'),('oil','油'),('butter','黄油'),('sugar','糖'),('honey','蜂蜜'),
 ('coffee','咖啡'),('tea','茶'),('juice','果汁'),('soup','汤'),('salad','沙拉'),('pizza','披萨'),
 ('burger','汉堡'),('sandwich','三明治'),('cake','蛋糕'),('cookie','饼干'),('chocolate','巧克力'),
 ('ice cream','冰淇淋'),('crab','蟹'),('clam','蛤蜊'),('squid','鱿鱼'),('duck','鸭'),
 ('lamb','羊肉'),('turkey','火鸡'),('sausage','香肠'),('ham','火腿'),('bacon','培根'),
 ('wheat','小麦'),('barley','大麦'),('quinoa','藜麦'),('millet','小米'),('buckwheat','荞麦'),
 ('avocado','牛油果'),('lemon','柠檬'),('pineapple','菠萝'),('strawberry','草莓'),
 ('blueberry','蓝莓'),('watermelon','西瓜'),('eggplant','茄子'),('zucchini','西葫芦'),
 ('cauliflower','花菜'),('celery','芹菜'),('ginger','姜'),('seaweed','海带 紫菜')]

def rows(name):
    with open(os.path.join(SRC, name), newline='', encoding='utf-8') as f:
        return list(csv.DictReader(f))

foods = {r['fdc_id']: r for r in rows('food.csv')}
nutrients = {}
for r in rows('food_nutrient.csv'):
    if r['nutrient_id'] in NUTRIENTS and r['amount']:
        nutrients.setdefault(r['fdc_id'], {})[NUTRIENTS[r['nutrient_id']]] = round(float(r['amount']), 2)

def score(desc):
    d = desc.lower(); s = 0
    if any(w in d for w in ('raw', 'cooked', 'fresh', 'boiled', 'roasted', 'grilled', 'baked')): s += 3
    if any(w in d for w in ('baby', 'infant', 'formula', 'prepared with', 'restaurant')): s -= 6
    s -= max(0, len(desc) - 45) / 25
    s -= desc.count(',') * 0.4
    return s

by_cat = {}
for fid, f in foods.items():
    cat = f['food_category_id']
    if cat not in CATS: continue
    n = nutrients.get(fid, {})
    if not all(k in n for k in ('kcal', 'protein', 'carbs', 'fat')): continue
    by_cat.setdefault(cat, []).append((score(f['description']), fid, f, n))

out = []
for cat, (app_cat, quota) in CATS.items():
    for _, fid, f, n in sorted(by_cat.get(cat, []), reverse=True)[:quota]:
        desc = f['description']
        zh = ' '.join(z for k, z in ZH if k in desc.lower())
        item = {'id': f'usda-{fid}', 'name': desc, 'zh': zh, 'category': app_cat,
                'source': 'USDA FoodData Central SR Legacy', 'fdcId': int(fid)}
        for k in ('kcal','protein','carbs','fat','fiber','sodium','sugar','calcium','iron','vitC','potassium'):
            item[k] = n.get(k)  # 缺失为 null，不写 0；生成后跑 scripts/enrich_zh.py 扩中文别名
        out.append(item)

out.sort(key=lambda x: (x['category'], x['name']))
with open(OUT, 'w', encoding='utf-8') as f:
    json.dump({'source': 'USDA FoodData Central SR Legacy (2018-04), public domain/CC0',
               'unit': 'per 100g edible portion', 'count': len(out), 'foods': out},
              f, ensure_ascii=False, separators=(',', ':'))
print(f'wrote {len(out)} foods -> {OUT} ({os.path.getsize(OUT)//1024} KB)')
