/* Rough calorie estimates, worked out on the phone. Nothing is sent anywhere.
   Each line: names (English and Spanish, no accents) | kcal per usual portion | grams per portion | kcal for ONE piece, if a portion is many pieces */
const FOODS = `
egg,huevo,huevo cocido,boiled egg|72|50
scrambled egg,huevo revuelto,fried egg,huevo frito,omelette,omelet|90|55
rice,arroz,arroz blanco,brown rice,arroz integral|205|158
arroz con pollo|400|300
arroz con coco,arroz de coco|300|170
arroz chino,fried rice,arroz frito|500|300
arepa|200|100
arepa con queso,arepa de queso|320|140
arepa de huevo|330|130
arepa de choclo|300|140
bread,pan,toast,tostada,pan integral,pan tajado|80|30
pandebono,pan de bono|200|60
bunuelo|220|60
almojabana|190|65
pan de yuca|190|55
croissant|270|67
bagel|270|105
empanada|250|100
tortilla,wrap de tortilla|120|45
oats,oatmeal,avena,porridge|158|234
granola|240|50
cereal,corn flakes|150|40
pancake,panqueque|90|40
waffle|220|75
yogurt,yoghurt,yogur|150|245
greek yogurt,yogur griego,yogurt griego|130|170
milk,leche|150|244
skim milk,leche descremada|85|244
almond milk,leche de almendra,coconut milk drink|40|240
oat milk,leche de avena|120|240
soy milk,leche de soya|100|240
latte,cafe con leche,coffee with milk|130|240
cappuccino,capuchino|110|240
coffee,cafe,tinto,americano,cafe negro|5|240
tea,te,aromatica|2|240
water,agua|0|240
hot chocolate,chocolate caliente,chocolate con leche|190|250
aguapanela,agua de panela|120|240
juice,jugo,orange juice,jugo de naranja|110|240
smoothie,batido|250|350
soda,gaseosa,coca cola,coke|140|355
coca cola zero,coke zero,diet coke|1|355
beer,cerveza|150|355
wine,vino|125|150
banana,banano|105|118
apple,manzana|95|182
orange,naranja|65|140
mandarin,mandarina,tangerine|47|88
strawberry,strawberries,fresa|50|150|4
grape,uva|105|150|3
blueberry,blueberries,arandano|84|148|1
berries,frutos rojos|70|140
mango|100|165
papaya|60|145
pineapple,pina|80|165
watermelon,sandia|45|150
melon|55|160
kiwi|42|69
pear,pera|100|178
peach,durazno|60|150
passion fruit,maracuya|18|18
granadilla|50|50
guava,guayaba|37|55
pitahaya,dragon fruit|60|100
fruit,fruta,fruit salad,ensalada de frutas|80|130
avocado,aguacate,guacamole|160|100|320
chicken,pollo|225|120
chicken breast,pechuga,pechuga de pollo|200|120
fried chicken,pollo frito,pollo broaster,pollo apanado|320|120
beef,carne,carne de res,steak,bistec|270|110
ground beef,carne molida|250|100
pork,cerdo,carne de cerdo|260|110
chicharron|270|50
chorizo|290|65
sausage,salchicha|150|50
ham,jamon|35|28
bacon,tocineta,tocino|43|8
turkey,pavo|160|100
fish,pescado,tilapia,trucha|180|130
salmon|250|120
tuna,atun|130|110
shrimp,camaron|100|100|7
tofu|145|100
nuggets,nugget|290|96|48
bean,frijol|230|180
lentil,lenteja|230|198
chickpea,garbanzo|270|164
hummus|50|30
pasta,spaghetti,espagueti,noodles,fideos|220|140
potato,papa,papa cocida|148|170
papa criolla|120|130|20
fries,french fries,papas fritas,papas a la francesa,papa a la francesa|365|117
mashed potato,pure,pure de papa|210|210
yuca,cassava|240|150
plantain,platano,platano maduro,maduro,tajadas de platano,tajadas de maduro|220|130
patacon|180|70
sweet potato,batata,camote|115|130
corn,maiz,mazorca|90|100
quinoa|220|185
pizza|285|107
hamburger,hamburguesa,burger|540|220
cheeseburger|560|225
hot dog,perro caliente|350|130
sandwich,sanduche,sanguche|350|170
wrap|400|220
burrito|550|300
taco|200|90
quesadilla|450|180
lasagna,lasana|400|250
sushi|300|200|45
salad,ensalada|60|150
caesar salad,ensalada cesar|350|250
soup,sopa,crema de verduras|150|300
ajiaco|450|450
sancocho|450|450
bandeja paisa|1300|750
lechona|600|300
tamal|500|300
mondongo|380|400
cazuela|500|400
changua|250|350
calentado|500|300
ramen|450|500
poke|550|400
mac and cheese,macarrones con queso|400|200
vegetable,verdura,vegetales,veggies|50|100
broccoli,brocoli|50|150
carrot,zanahoria|25|60
tomato,tomate|22|120
cucumber,pepino|15|100
spinach,espinaca|10|40
lettuce,lechuga|5|35
mushroom,champinon,champinones|20|90
cheese,queso|90|28
quesito,cuajada|75|30
cream cheese,queso crema|50|15
butter,mantequilla|36|5
oil,olive oil,aceite,aceite de oliva|120|14
mayonnaise,mayo,mayonesa|95|14
peanut butter,mantequilla de mani,crema de mani|190|32
jam,mermelada|50|20
honey,miel|64|21
sugar,azucar|16|4
arequipe,dulce de leche|63|20
nutella|100|19
almond,almendra|165|28|7
nuts,mixed nuts,nueces,frutos secos,walnut|170|28
peanut,mani|165|28|6
chips,papas de paquete,papitas|150|28
popcorn,crispetas,palomitas|130|25
cookie,galleta|75|16
chocolate|160|30
protein bar,barra de proteina|200|50
granola bar,cereal bar,barra de granola,barra de cereal|120|28
protein shake,batido de proteina|160|300
ice cream,helado|140|66
cake,torta,pastel|350|100
brownie|230|55
donut,doughnut,dona|260|60
muffin|380|110
cheesecake|400|125
flan|220|150
`.trim().split('\n').map(l => { const [n, k, g, u] = l.split('|'); return { names: n.split(','), k: +k, g: +g, u: u ? +u : null } });

const FOOD_BY_NAME = new Map(FOODS.flatMap(f => f.names.map(n => [n, f])));
/* "pan" is Spanish for bread, but not in "pan fried" */
const FOOD_SKIP = ['pan fried', 'pan seared', 'pan-fried', 'pan-seared'];
const FOOD_RE = new RegExp('\\b(' + [...FOOD_SKIP, ...FOOD_BY_NAME.keys()].sort((a, b) => b.length - a.length).map(n => n.replace(/ /g, '\\s+')).join('|') + ')(?:e?s)?\\b', 'g');
const NUMS = { un: 1, una: 1, uno: 1, a: 1, an: 1, one: 1, dos: 2, two: 2, tres: 3, three: 3, cuatro: 4, four: 4, cinco: 5, five: 5, seis: 6, six: 6, medio: .5, media: .5, half: .5 };
const GRAMS = { g: 1, gr: 1, grs: 1, gramo: 1, gramos: 1, gram: 1, grams: 1, ml: 1, kg: 1000, oz: 28, cucharada: 15, cucharadas: 15, cda: 15, cdas: 15, tbsp: 15, tablespoon: 15, tablespoons: 15, cucharadita: 5, cucharaditas: 5, cdita: 5, cditas: 5, tsp: 5, teaspoon: 5, teaspoons: 5 };
const PORTION = /\b(tazas?|cups?|bowls?|platos?|plates?|porcion(es)?|portions?|servings?|punados?|handfuls?|vasos?|glass(es)?)\b/;

/* "chicken sandwich" and "jugo de mango" are one food, not two */
const DISH = new Set('jam,mermelada,juice,jugo,yogurt,yoghurt,yogur,ice cream,helado,smoothie,batido,cake,torta,pastel,muffin,tea,te,empanada,sandwich,sanduche,sanguche,wrap,burger,hamburger,hamburguesa,pizza,soup,sopa,tamal,cookie,galleta,lasagna,lasana,burrito,taco,quesadilla,sushi,ramen,croissant'.split(','));

const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/½/g, ' 1/2 ').replace(/(\d),(\d)/g, '$1.$2');

/* Reads "2 huevos", "200 g de pollo", "1/2 aguacate", "una y media" in the words just before a food. */
function amountIn(t) {
  let n = null, grams = null;
  for (const m of t.matchAll(/(\d+)\s*\/\s*(\d+)|\d+(?:\.\d+)?|[a-z]+/g)) {
    const w = m[0];
    if (m[2]) { const f = +m[2] ? m[1] / m[2] : 1; n = /\d\s+$/.test(t.slice(0, m.index)) && n ? n + f : f }
    else if (/^\d/.test(w)) n = +w;
    else if (GRAMS[w]) { grams = (n ?? 1) * GRAMS[w]; }
    else if (w in NUMS) n = NUMS[w] === .5 && n >= 1 ? n + .5 : w === 'a' && n !== null ? n : NUMS[w];
  }
  return { n, grams };
}

/* Returns {kcal, found:[names]} or null when no food is recognised. */
function estimateCalories(text) {
  const t = plain(text), found = []; let kcal = 0, end = 0;
  const hits = [...t.matchAll(FOOD_RE)];
  hits.forEach((m, i) => {
    const name = m[1].replace(/\s+/g, ' '), prev = hits[i - 1], next = hits[i + 1];
    if (next && DISH.has(next[1]) && !DISH.has(name) && /^\s+$/.test(t.slice(m.index + m[0].length, next.index))) return; // keeps the amount for the dish
    if (prev && DISH.has(prev[1]) && /^\s+(de|of)\s+$/.test(t.slice(prev.index + prev[0].length, m.index))) { end = m.index + m[0].length; return }
    let before = t.slice(end, m.index); end = m.index + m[0].length;
    const f = FOOD_BY_NAME.get(name);
    if (!f || /\b(sin|without|no)\s+$/.test(before)) return;
    let { n, grams } = amountIn(before);
    /* amount written after the food: "pollo 150 g", "chicken (150g)" */
    const after = t.slice(end, hits[i + 1]?.index ?? t.length).match(/^\s*\(?\s*(\d+(?:\.\d+)?)\s*(g|gr|grs|gramos?|grams?|ml|kg|oz)\b\)?/);
    if (after && grams === null) { grams = after[1] * GRAMS[after[2]]; end += after[0].length }
    if (grams !== null) kcal += f.k * grams / f.g;
    else kcal += (n ?? 1) * (f.u !== null && n !== null && !PORTION.test(before) ? f.u : f.k);
    found.push(name);
  });
  return found.length ? { kcal: Math.round(kcal / 5) * 5, found } : null;
}
