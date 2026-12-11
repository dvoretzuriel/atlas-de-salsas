"""Reconstruye la edición inicial. No ejecutar sobre un catálogo editado."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
original = json.loads((ROOT / 'origen/catalogo-original.json').read_text())
records = {}
def items(s):
    return s.split('|') if s else []

for raw in original:
    n = int(raw['id'][1:])
    ings = []
    for label in raw['ingredientes']:
        optional = label.endswith(' opcional')
        choices = label.removesuffix(' opcional').split(' o ')
        ings.append(dict(nombre=choices[0], alternativas=choices[1:], rol='Opcional' if optional else 'Sin clasificar'))
    family = raw['familia']
    tech = {'Emulsionadas':'Emulsión','Ligadas':'Ligado','Vegetales cocidas':'Cocción de vegetales'}.get(family)
    types = {'Ragús y salsas con tropezones':'Salsa con tropezones','Dulces':'Salsa de postre'}.get(family)
    records[n] = dict(id=raw['id'], nombre=raw['nombre'], alias=[], paises=[raw['pais']], zona=raw['region'], region='',
        origen='Atribución aproximada', descripcion='', parentesco='', tipo=[types] if types else [], temperatura=raw['temperatura'],
        perfil=['Dulce'] if family=='Dulces' else [], tecnica=[tech] if tech else [], coccion='Cocida' if family=='Vegetales cocidas' else '',
        usos=['Postres'] if family=='Dulces' else [], ingredientes=ings, completa=False, estado='Aproximada', fuentes=[],
        receta={}, legado=[raw['id']], familiaOriginal=family)
# Mantener las distinciones regionales al reunir dos nombres de la misma preparación.
a = records.pop(84)
records[33].update(nombre='Alioli', alias=['Allioli','Aïoli provençal','Aïoli'],paises=['España','Francia'],region='Mediterráneo occidental',origen='Compartido',legado=['s0033','s0084'],descripcion='Emulsión de ajo y aceite de oliva. El catálogo reúne la versión provenzal y la de tradición española.',tecnica=['Emulsión'],coccion='Cruda',tipo=['Acompañamiento'])
def edit(n,**kw):
    records[n].update(kw)
def checked(n, principal, secondary, optional, source, **kw):
    ingredients=[]
    for role,labels in [('Principal',principal),('Secundario',secondary),('Opcional',optional)]:
        for label in items(labels):
            first,*alt=label.split(' / ')
            ingredients.append(dict(nombre=first,alternativas=alt,rol=role))
    edit(n,ingredientes=ingredients,completa=True,fuentes=[source],**kw)
checked(1,'leche|manteca|harina','','nuez moscada','https://www.bbcgoodfood.com/technique/how-make-bechamel-white-sauce',alias=['Bechamel','Besamel','Salsa blanca'],descripcion='La leche se espesa con un roux blanco de manteca y harina. Su sabor suave y su textura envolvente sirven de base a la Mornay.',tecnica=['Roux','Ligado con almidón'],tipo=['Salsa madre'],perfil=['Neutro'],coccion='Cocida',usos=['Pastas','Verduras','Gratinados'])
checked(65,'albahaca|aceite de oliva extra virgen|piñones|queso parmesano / grana padano|queso pecorino','ajo|sal','','https://www.visitgenoa.it/es/pesto-alla-genovese',alias=['Pesto alla genovese','Pesto genovés'],region='Liguria',descripcion='La albahaca fresca se trabaja en mortero con ajo y piñones. Los quesos curados aportan salinidad y el aceite une la mezcla.',tecnica=['Majado'],tipo=['Salsa para pasta'],perfil=['Salado'],coccion='Cruda',usos=['Pastas','Ñoquis'])
checked(145,'salsa de soja|mirin|sake','azúcar','','https://www.kikkoman.com/en/cookbook/glossary/teriyaki.html',alias=['照り焼き','Salsa teriyaki'],descripcion='Glaseado japonés de soja, mirin y sake. El azúcar aporta brillo y equilibra la salinidad al pincelar un pescado o una carne.',tipo=['Glaseado'],tecnica=['Reducción'],perfil=['Dulce y salado'],coccion='Cocida',usos=['Pescados','Aves','Carnes','Verduras'])
checked(30,'manteca','','','https://www.seriouseats.com/how-to-make-brown-butter-technique',alias=['Manteca avellana','Mantequilla avellana'],descripcion='La manteca se calienta hasta dorar sus sólidos lácteos. Toma un perfume a avellana sin llevar frutos secos.',tipo=['Manteca condimentada'],tecnica=['Dorado'],coccion='Cocida',usos=['Pastas','Pescados','Postres'])
checked(141,'dashi|salsa de soja|mirin','azúcar','','https://www.justonecookbook.com/tempura-dipping-sauce/',alias=['天つゆ'],descripcion='Salsa ligera para mojar tempura. El dashi da profundidad y el mirin suaviza el sabor de la soja.',tipo=['Salsa para mojar'],perfil=['Dulce y salado'],coccion='Cocida',usos=['Frituras','Verduras','Mariscos'])
checked(248,'ajo|aceite neutro','limón|sal|agua','','https://www.tasteatlas.com/toum/recipe',alias=['ثوم','Salsa libanesa de ajo'],descripcion='Emulsión blanca y aireada de ajo, aceite y limón, de picor franco y textura untuosa.',tipo=['Dip','Acompañamiento'],tecnica=['Emulsión'],perfil=['Salado'],coccion='Cruda',usos=['Aves','Carnes','Sándwiches'])
checked(304,'palta','cebolla|chile serrano|cilantro|lima|sal','','https://www.seriouseats.com/avocado-recipes-8768824',descripcion='La palta pisada da cuerpo a este dip mexicano. Cebolla, chile, cilantro y lima aportan frescor, acidez y picor.',tecnica=['Majado'],tipo=['Dip'],perfil=['Salado'],coccion='Cruda',usos=['Tacos','Verduras','Aperitivos'])
checked(346,'perejil|aceite de oliva|vinagre de vino tinto','ajo|ají molido|orégano|sal|pimienta negra','','https://www.seriouseats.com/roasted-alaska-pollock-with-chimichurri',paises=['Argentina','Uruguay'],region='Río de la Plata',origen='Compartido',descripcion='Aliño rioplatense de perejil, ajo y orégano. El vinagre y el ají le dan un contrapunto vivo a las carnes de la parrilla.',tipo=['Aderezo','Acompañamiento'],tecnica=['Picado','Mezcla'],perfil=['Salado'],coccion='Cruda',usos=['Carnes','Pescados','Parrilla'])
checked(103,'menta|vinagre de vino tinto','azúcar|agua|sal|pimienta negra','','https://www.bbcgoodfood.com/recipes/mint-sauce',alias=['Salsa de menta'],descripcion='La menta picada conserva su frescor en un aliño de vinagre y azúcar, habitual con el cordero asado.',tipo=['Aderezo'],tecnica=['Picado','Mezcla'],perfil=['Agridulce'],coccion='Mixta',usos=['Carnes'])
checked(382,'chocolate negro|crema doble','azúcar','','https://www.bbcgoodfood.com/recipes/chocolate-ganache',descripcion='Emulsión de chocolate y crema. Tibia se vierte sobre una torta y, al enfriarse, adquiere cuerpo.',tipo=['Cobertura','Salsa de postre'],tecnica=['Emulsión'],perfil=['Dulce'],coccion='Mixta',usos=['Postres','Pastelería'])
edit(12,alias=['Salsa cazadora','Sauce chasseur'],descripcion='Los champiñones y la chalota se saltean y se desglasan con vino blanco. El tomate aporta acidez a esta salsa para carnes y aves.',fuentes=['https://www.larousse.fr/dictionnaires/francais/chasseur/14879'],tipo=['Acompañamiento'],usos=['Carnes','Aves'],tecnica=['Salteado','Desglasado'],perfil=['Salado'],coccion='Cocida')
edit(271,alias=['Harisa','هريسة'],descripcion='Pasta tunecina de chiles trabajados con ajo y especias. Se usa como condimento concentrado y picante.',fuentes=['https://ich.unesco.org/en/RL/harissa-knowledge-skills-and-culinary-and-social-practices-01710'],tecnica=['Majado'],tipo=['Pasta condimentada'],perfil=['Salado'])
edit(137,alias=['ポン酢醤油','Ponzu con soja'],descripcion='Condimento japonés en el que el jugo de cítricos se combina con salsa de soja. Aporta acidez y umami.',fuentes=['https://www.justonecookbook.com/ponzu/'],tipo=['Aderezo','Salsa para mojar'],usos=['Pescados','Verduras'])
edit(250,paises=[],region='Mediterráneo oriental',origen='Disputado',tipo=['Dip'],fuentes=['https://www.smithsonianmag.com/arts-culture/food-fight-in-the-news-who-owns-hummus-and-tabbouleh-71262167/'],descripcion='Crema de garbanzos y tahini de tradición compartida en Oriente Medio. Su atribución a un único país es discutida.')
edit(254,paises=['Marruecos'],tipo=['Dip'],fuentes=['https://www.jewishfoodsociety.org/recipes/shabbat-matbucha'],descripcion='Dip marroquí de tomate y pimientos cocidos, presente también en la cocina israelí.')
edit(253,paises=['Yemen'],alias=['Zhug','Schug'],origen='Atribución aproximada')
for n,region in [(241,'Sur de Asia y Reino Unido'),(255,'Oriente Medio'),(251,'Levante'),(257,'Oriente Medio'),(32,'Europa occidental'),(286,'África austral y mundo lusófono'),(98,'África austral y mundo lusófono')]:
    edit(n,paises=[],region=region,origen='Por investigar')
edit(160,ingredientes=[{'nombre':x,'alternativas':[],'rol':'Sin clasificar'} for x in ['aceite','ajo']],descripcion='Aceite aromático japonés de ajo intensamente tostado.',usos=['Sopas','Ramen'])
for n,parent in {2:'Béchamel',3:'Béchamel (en esta versión)',6:'Velouté de ave',7:'Velouté',9:'Espagnole',19:'Sauce Robert',25:'Béarnaise',26:'Hollandaise',27:'Hollandaise',34:'Mayonnaise',35:'Mayonnaise',48:'Velouté de pescado'}.items():
    edit(n,parentesco=parent)
for n,aliases in {2:'Salsa Mornay',5:'Salsa aterciopelada',8:'Salsa española',13:'Salsa a la pimienta',23:'Salsa holandesa',24:'Salsa bearnesa',32:'Mayonesa|Mahonesa',35:'Salsa tártara',44:'Salsa de champiñones',45:'Salsa de colmenillas',60:'Boloñesa|Bolognesa',154:'Salsa tonkatsu|とんかつソース',159:'Rāyu|ラー油',161:'柚子胡椒',164:'黒蜜',166:'Salsa de ostras',168:'Salsa agridulce',203:'Pasta de curry rojo',204:'Pasta de curry verde',376:'Crema inglesa',383:'Crema de limón'}.items():
    edit(n,alias=items(aliases))
for n in range(49,72):
    if n!=65: edit(n,tipo=['Salsa para pasta'],usos=['Pastas'])
for n in [5,8,23]: edit(n,tipo=['Salsa madre'])
for n in [203,204,205,212,213,214,215,216,217,218,219]: edit(n,tipo=['Pasta condimentada'])
for n in [187,188]: edit(n,tipo=['Marinada'],usos=['Carnes'])
for n in [322,323,324,325,326,139]: edit(n,tipo=['Aderezo'],usos=['Ensaladas'])
for n in [154,155,156]: edit(n,tipo=['Acompañamiento'])
for n in [118,119,120,121,122,249,251,252]: edit(n,tipo=['Dip'])
for n in [373,372,374,375]: edit(n,tipo=['Coulis'],tecnica=['Triturado'])
for n in [388,376,377,378,379,380]:edit(n,coccion='Cocida')
edit(168,perfil=['Agridulce'])
edit(55,descripcion='El queso pecorino se integra con agua de cocción y pimienta negra hasta envolver la pasta con una salsa cremosa.',tecnica=['Emulsión'],perfil=['Salado'],fuentes=['https://www.seriouseats.com/essential-italian-pasta-sauces'])
checked(373,'frambuesa','limón|azúcar impalpable','','https://www.bbcgoodfood.com/recipes/raspberry-coulis',alias=['Coulis de frambuesa'],descripcion='Salsa fluida de frambuesas, ácida y dulce. El tamizado retira las semillas y deja una textura lisa.',tecnica=['Triturado','Tamizado'],coccion='Cruda',temperatura='Fría',receta={'cantidades':'450 g de frambuesas, jugo de medio limón pequeño y 3 cucharadas de azúcar impalpable.','rendimiento':'Aproximadamente 500 ml.','procedimiento':'1. Procesá la fruta con el jugo y el azúcar.\n2. Pasá la mezcla por un tamiz fino para separar las semillas.','tiempos':'10 minutos de preparación.'})
checked(383,'limón|huevo|manteca|azúcar','','','https://www.bbcgoodfood.com/recipes/lemon-curd',alias=['Crema de limón'],descripcion='Crema cítrica de limón, huevo, azúcar y manteca. El huevo le da cuerpo al calentarse suavemente.',tipo=['Crema de postre'],tecnica=['Ligado con huevo'],coccion='Cocida',perfil=['Dulce'],usos=['Postres','Pastelería'],receta={'cantidades':'2 limones (ralladura y jugo), 100 g de azúcar, 50 g de manteca y 2 huevos.','procedimiento':'1. Calentá a baño María los cítricos, el azúcar y la manteca hasta fundirla.\n2. Incorporá los huevos batidos y revolvé a fuego suave hasta espesar.\n3. Colá la crema.','tiempos':'Unos 10 minutos de cocción después de incorporar el huevo.','variantes':'La lista de la despensa corresponde a la versión con huevos enteros de Miriam Nice. El catálogo inicial registraba una versión con yemas.'})
checked(164,'azúcar negro japonés / azúcar mascabo|agua','','azúcar','https://www.justonecookbook.com/kuromitsu-black-sugar-syrup/',alias=['黒蜜','Jarabe de azúcar negro'],descripcion='Jarabe oscuro de azúcar de caña con notas profundas de melaza. Se vierte sobre postres japoneses como el warabi mochi.',tipo=['Jarabe'],tecnica=['Reducción'],perfil=['Dulce'],usos=['Postres'],coccion='Cocida',receta={'variantes':'El azúcar mascabo sustituye al kurozato con un sabor menos complejo.'})
checked(44,'champiñones castaños|porcini secos|crème fraîche','chalota|manteca|agua','vino blanco|mostaza de Dijon|perejil|pimienta negra|sal','https://www.bbcgoodfood.com/recipes/mushroom-sauce',alias=['Salsa de champiñones'],descripcion='Los champiñones salteados se envuelven en crema. En la versión documentada, los porcini refuerzan el sabor y la crème fraîche añade una acidez suave.',tipo=['Acompañamiento'],tecnica=['Salteado'],coccion='Cocida',perfil=['Salado'],usos=['Pastas','Carnes','Aves'],receta={'variantes':'La despensa evalúa la versión de Miriam Nice con champiñones castaños, porcini y crème fraîche. La ficha original utilizaba crema.'})
records[145]['fuentes'].append('https://www.justonecookbook.com/teriyaki-sauce/')
records[145]['receta']={'cantidades':'120 ml de salsa de soja, 120 ml de mirin, 120 ml de sake y ¼ taza de azúcar.','rendimiento':'Aproximadamente 240 ml de salsa.','procedimiento':'1. Juntá los cuatro ingredientes en una cacerola. Calentá mientras revolvés para disolver el azúcar.\n2. Cuando hierva, bajá el fuego. Dejá que reduzca hasta que la salsa tome cuerpo.','tiempos':'10–15 minutos de hervor suave.','errores':'Si se reduce demasiado, al enfriarse quedará más espesa de lo previsto.'}
for n in [145,164,373]: records[n]['estado']='Verificada'
edit(154,descripcion='Salsa japonesa espesa, frutal y dulce-salada. Acompaña los rebozados crujientes de tonkatsu, pollo katsu y korokke.',perfil=['Dulce y salado'],usos=['Frituras','Sándwiches','Carnes'],fuentes=['https://www.justonecookbook.com/tonkatsu-sauce/'])
edit(159,alias=['Rāyu','ラー油'],descripcion='Aceite de chile japonés, aromático y picante. Se añade a gyozas y ramen en pequeñas cantidades.',usos=['Empanadillas','Ramen'],tipo=['Aceite condimentado'],fuentes=['https://www.justonecookbook.com/la-yu-chili-oil/'])

greece='https://www.greece-is.com/classic-greek-recipes-taramasalata-tzatziki-eggplant-garlic-dips/'
checked(118,'yogur griego|pepino','ajo|aceite de oliva|vinagre de vino blanco / vinagre de vino tinto|eneldo / hierbabuena|sal|pimienta negra','',greece,alias=['Τζατζίκι'],descripcion='Dip griego de yogur colado y pepino rallado. El ajo, el vinagre y las hierbas contrastan con la frescura del yogur.',tipo=['Dip'],tecnica=['Rallado','Mezcla'],coccion='Cruda',perfil=['Salado'],usos=['Carnes','Verduras','Pan'])
checked(120,'berenjena|aceite de oliva','ajo|limón|sal|pimienta negra','',greece,descripcion='La pulpa de berenjena asada se deshace y se aliña con ajo, limón y aceite de oliva. Se sirve como mezé.',tipo=['Dip'],tecnica=['Asado','Majado'],coccion='Mixta',perfil=['Salado'],usos=['Pan','Aperitivos'])
checked(122,'queso feta|chile|queso crema','aceite de oliva|yogur griego|pepino','ajo',greece,descripcion='Crema picante de feta y chile. En la versión documentada, el yogur y el queso crema suavizan el picor y el pepino aporta textura.',tipo=['Dip'],tecnica=['Salteado','Triturado'],coccion='Mixta',perfil=['Salado'],usos=['Pan','Aperitivos'])
checked(356,'queso fresco serrano|ají amarillo|leche','cebolla|aceite|limón|sal','','https://www.peru.travel/gastronomia/pe/recetas/entradas/papa-a-la-huancaina.html',alias=['Huancaína','Salsa a la huancaína'],descripcion='Crema peruana de queso fresco y ají amarillo que se sirve sobre papas. En esta versión se licúa con cebolla dorada y leche.',tipo=['Acompañamiento'],tecnica=['Triturado','Salteado'],coccion='Mixta',perfil=['Salado'],usos=['Papas','Entradas'])
checked(182,'jengibre|cebolla de verdeo|aceite vegetal','sal','salsa de soja','https://thewoksoflife.com/raw-ginger-scallion-oil/',alias=['Aceite cantonés de jengibre y verdeo'],region='Cantón',descripcion='Condimento cantonés de jengibre y verdeo finamente picados. La versión cruda conserva el frescor de los aromáticos y acompaña al pollo escalfado.',tipo=['Aceite condimentado'],tecnica=['Picado','Mezcla'],coccion='Cruda',perfil=['Salado'],usos=['Aves','Arroces'])
checked(183,'doenjang|gochujang','ajo|cebolla de verdeo|cebolla|aceite de sésamo tostado|semillas de sésamo tostadas','miel','https://www.maangchi.com/recipe/Ssamjang',alias=['쌈장'],descripcion='Pasta coreana de soja fermentada y chile, con ajo y sésamo. Se añade en pequeñas cantidades a los bocados de carne envueltos en hojas.',tipo=['Pasta condimentada','Dip'],tecnica=['Mezcla'],coccion='Cruda',perfil=['Salado'],usos=['Parrilla','Verduras','Carnes'])
edit(85,region='Cataluña',descripcion='Salsa catalana de frutos secos, pimiento seco y ajo. El majado da cuerpo a versiones que acompañan pescados y mariscos.',tipo=['Acompañamiento'],tecnica=['Majado'],usos=['Pescados','Mariscos'],fuentes=['https://www.spain.info/es/receta/romesco-pescado/'])
edit(206,descripcion='Salsa vietnamita para mojar. La lima y el azúcar equilibran el sabor salino de la salsa de pescado, con ajo y chile.',tipo=['Salsa para mojar'],perfil=['Agridulce','Salado'],fuentes=['https://www.seriouseats.com/vietnamese-dishes-foods-you-should-know-hanoi-saigon-pho-banh-mi-slideshow'])
edit(253,descripcion='Condimento yemení de cilantro, chile y especias, de picor fresco y aroma a cardamomo.',fuentes=['https://www.seriouseats.com/cilantro-recipes-8601287'],tipo=['Pasta condimentada'])
edit(98,parentesco='Peri-peri sauce (variante regional del catálogo)',usos=['Aves','Pescados'],fuentes=['https://www.visitportugal.com/en/content/the-portuguese-menu-fish-coriander-and-fantasy'])
edit(286,parentesco='Molho piri-piri (variante regional del catálogo)')
records[160]['fuentes']=['https://www.seriouseats.com/ramen-recipes']

for n,s in records.items():
    if not s['descripcion']:
        labels=[i['nombre'] for i in s['ingredientes'] if i['rol']!='Opcional'][:3]
        s['descripcion']='Entre sus ingredientes se registran '+', '.join(labels[:-1])+(' y ' if len(labels)>1 else '')+labels[-1]+'.'
pack=dict(formato='atlas-salsas',version=2,salsas=list(records.values()),vocabulario={})
path=Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'docs/data/catalogo.json'
path.write_text(json.dumps(pack, ensure_ascii=False,indent=2)+'\n')
print(len(records),'fichas;',sum(s['completa'] for s in records.values()),'listas contrastadas')
