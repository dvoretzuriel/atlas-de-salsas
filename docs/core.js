/* Modelo y consultas. Este módulo no depende de la interfaz ni del almacenamiento. */
const Atlas = (() => {
  const fold = value => String(value ?? '').toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/œ/g,'oe').replace(/ß/g,'ss').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const groups = [
    ['azúcar impalpable','azúcar glas','azúcar flor'],['cebolla de verdeo','cebolleta','cebollín'],['manteca','mantequilla'],['crema','nata','crema de leche'],['champiñones','champiñón','champignones','champignon','champignons'],
    ['hongos','setas'],['palta','aguacate','paltas','aguacates'],['maní','cacahuate','cacahuete'],['ají','chile','chiles'],
    ['pimiento','morrón','morrones','pimientos'],['limón','limones'],['frutilla','fresa','fresas','frutillas'],['ajo','ajos'],
    ['cebolla','cebollas'],['tomate','tomates'],['queso parmesano','parmesano','parmigiano reggiano'],['queso pecorino','pecorino'],
    ['salsa de soja','salsa de soya','shoyu'],['yema','yemas','yema de huevo'],['kétchup','ketchup','catsup'],
    ['ají molido','chile en copos'],['sésamo','ajonjolí'],['papa','patata'],['sal','sal fina','sal gruesa'],
    ['worcestershire','salsa inglesa','salsa worcestershire'],['crema doble','nata doble'],['agua de cocción de pasta','agua de la pasta']
  ];
  const synonym = new Map(groups.flatMap(([a,...xs])=>[a,...xs].map(x=>[fold(x),fold(a)])));
  const key = s => synonym.get(fold(s)) || fold(s);
  const cmp=(a,b)=>a.localeCompare(b,'es',{sensitivity:'base',numeric:true});
  const labels=i=>[i.nombre,...i.alternativas];
  const distinct=xs=>[...new Set(xs)];
  const ids=s=>[s.nombre,...s.alias].map(fold);
  const fields={paises:'País',region:'Región',zona:'Zona geográfica',ingredientes:'Ingrediente',tipo:'Tipo de salsa',temperatura:'Temperatura',perfil:'Perfil de sabor',tecnica:'Familia técnica',coccion:'Cocción',usos:'Aplicación',origen:'Atribución del origen'};
  const enums={origen:['Atribución aproximada','Documentado','Compartido','Disputado','Desconocido','Por investigar'],temperatura:['Fría','Caliente','Ambas','Variable'],perfil:['Dulce','Salado','Agridulce','Neutro','Dulce y salado'],coccion:['Cruda','Cocida','Mixta'],tipo:['Acompañamiento','Dip','Aderezo','Pasta condimentada','Glaseado','Marinada'],tecnica:['Emulsión','Reducción','Ligado con almidón','Triturado','Majado','Mezcla'],usos:['Carnes','Aves','Pescados','Mariscos','Pastas','Verduras','Arroces','Sándwiches','Postres']};
  const roles=['Principal','Secundario','Opcional','Sin clasificar'];
  const statuses=['Verificada','Aproximada','Pendiente'];
  const recipe={cantidades:'Cantidades de ingredientes',rendimiento:'Rendimiento',procedimiento:'Procedimiento paso a paso',tiempos:'Tiempos y temperaturas',conservacion:'Conservación',errores:'Errores habituales',variantes:'Variantes'};
  function values(s,k){
    if(k==='ingredientes')return s.ingredientes.flatMap(labels);
    return Array.isArray(s[k])?s[k]:s[k]?[s[k]]:[];
  }
  function index(s){
    const terms=[s.nombre,...s.alias,...Object.keys(fields).flatMap(k=>values(s,k)),s.parentesco,s.descripcion];
    const ingredients=s.ingredientes.flatMap(labels).map(key);
    return {raw:terms.map(fold).join(' | '),words:distinct(terms.flatMap(t=>fold(t).split(' '))),ingredients};
  }
  function closeWord(a,b){
    if(a.length<5||Math.abs(a.length-b.length)>1)return false;
    let i=0;while(i<a.length&&a[i]===b[i])i++;
    if(a.length===b.length)return a.slice(i+1)===b.slice(i+1)||(a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
    return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
  }
  function query(idx,phrase){
    const q=fold(phrase);if(!q)return true;
    if(idx.raw.includes(q)||idx.ingredients.some(i=>ingredientMatch(i,q)))return true;
    return q.split(' ').every(w=>idx.words.some(v=>v===w || key(v)===key(w) || closeWord(w,v)));
  }
  const subtypes={champinones:['champinones castanos'],hongos:['champinones','champinones castanos','morillas','porcini','porcini secos','hongos silvestres','shiitake']};
  function ingredientMatch(value,wanted){
    const request=key(wanted),actual=key(value);
    return actual===request || (Object.hasOwn(subtypes,request)&&subtypes[request].includes(actual));
  }
  function matches(s,idx,q,filters){
    return q.split(/[,;]/).every(term=>query(idx,term))&&Object.entries(filters).every(([k,selected])=>{
      const actual=values(s,k);
      return selected.every(v=>v==='(Pendiente)'?!actual.length:actual.some(a=>(k==='ingredientes'?ingredientMatch(a,v):fold(a)===fold(v))));
    });
  }
  function missing(s,pantry){
    if(!s.completa||!s.ingredientes.length||s.ingredientes.some(i=>i.rol==='Sin clasificar'))return null;
    return s.ingredientes.filter(i=>i.rol!=='Opcional' && !labels(i).some(x=>pantry.has(key(x)))).map(i=>labels(i).join(' o '));
  }
  function blank(id){
    return {id,nombre:'',alias:[],paises:[],region:'',zona:'',origen:'Por investigar',descripcion:'',parentesco:'',tipo:[],temperatura:'',perfil:[],tecnica:[],coccion:'',usos:[],ingredientes:[],completa:false,estado:'Pendiente',fuentes:[],receta:{},legado:[],familiaOriginal:''};
  }
  const str=(x,max=16000)=>typeof x==='string'&&x.length<=max;
  const list=x=>Array.isArray(x)&&x.length<=400&&x.every(v=>str(v,2000)&&v.trim());
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  function validate(p){
    const fail=msg=>{throw new Error(msg)};
    if(!object(p)||p.formato!=='atlas-salsas'||p.version!==2||!Array.isArray(p.salsas)||p.salsas.length>25000)fail('Se necesita un JSON del atlas, versión 2.');
    const knownIds=new Set(), names=new Map();
    for(const s of p.salsas){
      if(!object(s)||!str(s.id,100)||!/^[-\w]+$/.test(s.id)||knownIds.has(s.id)||!str(s.nombre,300)||!s.nombre.trim())fail('Hay una ficha sin nombre o con identificador inválido o repetido.');
      knownIds.add(s.id);
      for(const k of ['alias','paises','tipo','perfil','tecnica','usos','fuentes','legado'])if(!list(s[k]))fail('Revisá '+k+' en '+s.nombre+'.');
      for(const k of ['region','zona','origen','descripcion','parentesco','temperatura','coccion','familiaOriginal'])if(!str(s[k]))fail('Campo inválido en '+s.nombre+' ('+k+').');
      if(!statuses.includes(s.estado)||typeof s.completa!=='boolean'||!Array.isArray(s.ingredientes)||s.ingredientes.length>400)fail('Revisá los ingredientes y el estado de '+s.nombre+'.');
      const used=new Set();
      for(const i of s.ingredientes){
        if(!object(i)||!str(i.nombre,300)||!i.nombre.trim()||!roles.includes(i.rol)||!list(i.alternativas))fail('Ingrediente inválido en '+s.nombre+'.');
        for(const name of labels(i)){if(used.has(key(name)))fail('Ingrediente repetido en '+s.nombre+': '+name);used.add(key(name))}
      }
      if(s.completa&&(!s.ingredientes.some(i=>['Secundario','Principal'].includes(i.rol))||s.ingredientes.some(i=>i.rol==='Sin clasificar')))fail('Para usar la despensa, clasificá todos los ingredientes y marcá al menos uno indispensable.');
      if(!object(s.receta)||Object.entries(s.receta).some(([k,v])=>!Object.hasOwn(recipe,k)||!str(v)))fail('Datos de receta inválidos en '+s.nombre+'.');
      if(s.estado==='Verificada'&&!s.fuentes.length)fail('Agregá una fuente para marcar la ficha como verificada.');
      for(const name of ids(s)){
        if(!name||names.has(name)&&names.get(name)!==s.id)fail('Nombre o alias duplicado: '+s.nombre+'.');
        names.set(name,s.id);
      }
    }
    if(!object(p.vocabulario)||Object.entries(p.vocabulario).some(([k,v])=>!Object.hasOwn(fields,k)||!list(v)))fail('Vocabulario inválido.');
    if(p.favoritas!==undefined&&(!listFav(p.favoritas)||p.favoritas.some(id=>!knownIds.has(id))))fail('Favoritas inválidas.');
    return p;
  }
  const listFav=x=>Array.isArray(x)&&x.length<=25000&&x.every(v=>str(v,100));
  return {fold,key,cmp,distinct,labels,fields,enums,roles,statuses,recipe,values,index,matches,missing,blank,validate};
})();
if(typeof module!=='undefined')module.exports=Atlas;
