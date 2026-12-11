const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../docs/core.js');
const pack=require('../docs/data/catalogo.json');
const source=require('../origen/catalogo-original.json');
const get=id=>pack.salsas.find(s=>s.id===id);
const search=(q,f={})=>pack.salsas.filter(s=>A.matches(s,A.index(s),q,f));
test('Todas las entradas de origen son trazables',()=>{
  A.validate(pack);
  assert.deepEqual(pack.salsas.flatMap(s=>s.legado).sort(),source.map(s=>s.id).sort());
});
test('Sinónimos, acentos, variantes de escritura y búsquedas combinadas',()=>{
  for(const q of ['CHAMPIÑÓN','champinones','champignones'])assert(search(q).some(s=>s.nombre==='Chasseur'));
  assert(search('Besamel').some(s=>s.id==='s0001'));
  assert(search('teriykai').some(s=>s.id==='s0145'));
  assert(search('nata, mantequilla',{paises:['Italia']}).some(s=>s.nombre==='Panna e funghi'));
  const f={paises:['Francia'],ingredientes:['mantequilla','leche'],tipo:['Salsa madre'],temperatura:['Caliente'],perfil:['Neutro'],tecnica:['Roux'],coccion:['Cocida'],usos:['Pastas']};
  assert.deepEqual(search('',f).map(s=>s.id),['s0001']);
});
test('Despensa con sinónimos, ingredientes alternativos, opcionales y listas pendientes',()=>{
  const available=xs=>new Set(xs.map(A.key));
  assert.deepEqual(A.missing(get('s0001'),available(['leche','mantequilla','harina'])),[]);
  assert.deepEqual(A.missing(get('s0001'),available(['harina'])),['leche','manteca']);
  assert.deepEqual(A.missing(get('s0164'),available(['agua','azúcar mascabo'])),[]);
  assert.equal(A.missing(get('s0012'),available(['champiñones'])),null);
  assert.deepEqual(A.missing(get('s0030'),available(['manteca clarificada'])),['manteca']);
});
test('El respaldo acepta fichas vacías de contenido y rechaza identidades o ingredientes inválidos',()=>{
  const record=Object.assign(A.blank('test'),{nombre:'Una salsa'});
  const small={...pack,salsas:[record]};
  assert.doesNotThrow(()=>A.validate(small));
  assert.throws(()=>A.validate({...small,salsas:[record,{...record,id:'otro',nombre:'Otra',alias:['una SÁLSA']}]}));
  assert.throws(()=>A.validate({...small,salsas:[{...record,completa:true}]}));
  assert.throws(()=>A.validate({...small,salsas:[{...record,estado:'Verificada'}]}));
  assert.throws(()=>A.validate({...small,favoritas:['ausente']}));
  assert.throws(()=>A.validate({...small,version:3}));
});
