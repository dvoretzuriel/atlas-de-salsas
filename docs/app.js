'use strict';
const A=Atlas, $=s=>document.querySelector(s);
const escapeText=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const e=escapeText;
const icons={globe:'<circle cx="12" cy="12" r="9.5"/><ellipse cx="12" cy="12" rx="4.3" ry="9.5"/><path d="M3 9h18M3 15h18"/>',moon:'<path d="M20 15A8.5 8.5 0 0 1 9 4a8.5 8.5 0 1 0 11 11Z"/>',search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',filters:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h2m4 0h12"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="7" cy="18" r="2"/>',grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h1M3 12h1M3 19h1"/>',bookmark:'<path d="M6 3h12v18l-6-4-6 4z"/>',book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15"/>',close:'<path d="m5 5 14 14M19 5 5 19"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',download:'<path d="M12 3v12m-4-4 4 4 4-4M4 16v5h16v-5"/>',undo:'<path d="M3 5v6h6M3 11c3-7 17-6 17 3 0 4-3 6-8 6"/>',layers:'<path d="m3 8 9-5 9 5-9 5zM4 13l8 4 8-4M4 17l8 4 8-4"/>'};
const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">'+icons[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(n=>n.outerHTML=icon(n.dataset.icon));
const options=(xs,v='')=>xs.map(x=>'<option value="'+e(x)+'"'+(x===v?' selected':'')+'>'+e(x)+'</option>').join('');
function toast(msg){$('#toast').textContent=msg;$('#toast').hidden=false;clearTimeout(toast.timer);toast.timer=setTimeout(()=>$('#toast').hidden=true,3800)}
function notice(msg){$('#notice').textContent=msg;$('#notice').hidden=!msg}
function download(name,data,mime){
  const url=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
const fresh=()=>({edits:[],removed:[],vocab:null,favorites:[]});
let base, rows=[], indexes=new Map(),vocab={}, db=null, current=fresh(), revision=0, undoable=false,busy=false;
let view='catalogo',filters={},page=1,layout='grid',pantry=[],dirty=false,back=null;
const priority=['s0346','s0065','s0145','s0001','s0271','s0304','s0012','s0248','s0137','s0030'];
const storageName='atlas-salsas-v2:'+location.pathname.replace(/index\.html$/,'');
function openStorage(){
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open(storageName,1);
    request.onupgradeneeded=()=>request.result.createObjectStore('biblioteca');
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>resolve(request.result);
  });
}
function readLocal(){
  return new Promise((resolve,reject)=>{
    const req=db.transaction('biblioteca').objectStore('biblioteca').get('estado');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
}
function materialize(p){
  const edits=new Map(p.edits.map(s=>[s.id,s])), hidden=new Set(p.removed);
  return [...new Map([...base.salsas.map(s=>[s.id,s]),...edits]).values()].filter(s=>!hidden.has(s.id));
}
function pack(salsas=rows,vocabulario=vocab){return {formato:'atlas-salsas',version:2,salsas,vocabulario}}
function refresh(){
  rows=materialize(current);vocab=current.vocab??base.vocabulario;
  indexes=new Map(rows.map(s=>[s.id,A.index(s)]));
  $('#stats').innerHTML='<span><strong>'+rows.length+'</strong> salsas</span><span><strong>'+new Set(rows.flatMap(s=>s.paises)).size+'</strong> países y territorios</span>';
  $('#ingredients').innerHTML=options(terms('ingredientes'));
  $('#undo').disabled=!undoable;renderFilters();render();
}
async function commit(next,undo=false){
  if(busy)throw Error('Hay un guardado en curso.');
  if(!db)throw Error('El navegador bloqueó el almacenamiento local. Habilitalo para guardar cambios.');
  busy=true;
  try{
    const result=await new Promise((resolve,reject)=>{
      const tx=db.transaction('biblioteca','readwrite'),store=tx.objectStore('biblioteca'),req=store.get('estado');
      let outcome,reason;
      req.onsuccess=()=>{
        const old=req.result;
        if((old?.revision??0)!==revision){reason='Otra pestaña guardó cambios. Recargá la página antes de editar.';tx.abort();return}
        if(undo&&!old?.previous){reason='No hay un cambio anterior disponible.';tx.abort();return}
        outcome={revision:revision+1,current:undo?old.previous:next,previous:undo?null:current};
        store.put(outcome,'estado');
      };
      tx.oncomplete=()=>resolve(outcome);
      tx.onabort=()=>reject(Error(reason||'El guardado no se completó. Revisá el espacio disponible y la configuración del navegador.'));
    });
    revision=result.revision;current=result.current;undoable=!!result.previous;notice('');refresh();
  }finally{busy=false}
}
function terms(k){return A.distinct([...(A.enums[k]||[]),...(vocab[k]||[]),...rows.flatMap(s=>A.values(s,k))]).sort(A.cmp)}
function getRow(id){return rows.find(s=>s.id===id)}
const favored=id=>current.favorites.includes(id);
async function toggleFav(id){
  const next=structuredClone(current);
  next.favorites=favored(id)?next.favorites.filter(x=>x!==id):[...next.favorites,id];
  await commit(next);
}
const nameOf=s=>s.paises.join(' · ')||s.region||'Origen pendiente';
const fall=s=>s||'Pendiente';
const favoriteButton=s=>'<button class="bookmark iconbtn" data-fav="'+e(s.id)+'" aria-label="'+(favored(s.id)?'Quitar de':'Guardar en')+' favoritas: '+e(s.nombre)+'" aria-pressed="'+favored(s.id)+'">'+icon('bookmark')+'</button>';
function card(s){
  return '<article class="card"><div class="cardtop"><span class="metadata">'+e(nameOf(s))+'</span>'+favoriteButton(s)+'</div><h3><button data-open="'+e(s.id)+'">'+e(s.nombre)+'</button></h3><p>'+e(s.descripcion||'Descripción pendiente de investigación.')+'</p><div class="cardfoot"><span>'+icon('layers')+e(s.tipo[0]||s.tecnica[0]||s.familiaOriginal||'Clasificación pendiente')+'</span><span class="arrow">'+icon('arrow')+'</span></div></article>';
}
function renderFilters(){
  $('#filters').innerHTML='<div class="filtergrid">'+Object.entries(A.fields).map(([k,title])=>'<label>'+e(title)+'<select data-filter="'+k+'"><option value="">Elegir…</option>'+options([...terms(k),'(Pendiente)'])+'</select></label>').join('')+'</div><p class="helptext">Podés agregar varios ingredientes. Se muestran las fichas que cumplen todas tus selecciones.</p>';
}
function catalog(){
  $('#sectionName').textContent=view==='favoritas'?'Mis favoritas':'Catálogo de salsas';
  $('#sectionKicker').textContent=view==='favoritas'?'Colección personal':'Índice de consulta';
  const pairs=Object.entries(filters).flatMap(([k,vs])=>vs.map(v=>[k,v]));
  $('#selected').innerHTML=pairs.map(([k,v],i)=>'<button class="chip" data-remove="'+i+'" aria-label="Quitar '+e(A.fields[k]+' '+v)+'">'+e(A.fields[k]+' · '+v)+' ×</button>').join('');
  $('#selected').onclick=ev=>{const b=ev.target.closest('[data-remove]');if(b){const [k,v]=pairs[Number(b.dataset.remove)];filters[k]=filters[k].filter(x=>x!==v);page=1;catalog()}};
  $('#filterCount').textContent=pairs.length||'';$('#clear').hidden=!pairs.length&&!$('#q').value;
  const results=rows.filter(s=>(view!=='favoritas'||favored(s.id))&&A.matches(s,indexes.get(s.id),$('#q').value,filters));
  const order=$('#sort').value;
  const rank=s=>priority.includes(s.id)?priority.indexOf(s.id):priority.length;
  results.sort((a,b)=>order==='atlas'?rank(a)-rank(b):order==='za'?A.cmp(b.nombre,a.nombre):order==='pais'?(A.cmp(nameOf(a),nameOf(b))||A.cmp(a.nombre,b.nombre)):A.cmp(a.nombre,b.nombre));
  const limit=18,total=Math.max(1,Math.ceil(results.length/limit));page=Math.min(page,total);
  const slice=results.slice((page-1)*limit,page*limit);
  $('#count').textContent=results.length+' '+(results.length===1?'salsa':'salsas')+(pairs.length||$('#q').value?' encontradas':' en el índice');
  $('#cards').className=layout==='grid'&&slice.length?'cards':'listwrap';
  $('#cards').innerHTML=!slice.length?'<div class="empty"><strong>'+((view==='favoritas'&&!current.favorites.length)?'Todavía no guardaste favoritas':'Sin coincidencias')+'</strong>'+((view==='favoritas'&&!current.favorites.length)?'Usá el marcador de cualquier ficha para guardarla acá.':'Probá quitar un filtro o cambiar un término de búsqueda.')+'</div>':layout==='grid'?slice.map(card).join(''):'<table><thead><tr><th>Salsa</th><th>Origen</th><th>Temperatura</th><th><span class="sr">Favorita</span></th></tr></thead><tbody>'+slice.map(s=>'<tr><td><button class="listname" data-open="'+e(s.id)+'">'+e(s.nombre)+'</button></td><td>'+e(nameOf(s))+'</td><td>'+e(fall(s.temperatura))+'</td><td>'+favoriteButton(s)+'</td></tr>').join('')+'</tbody></table>';
  $('#gridBtn').setAttribute('aria-pressed',layout==='grid');$('#listBtn').setAttribute('aria-pressed',layout==='list');
  $('#pages').innerHTML=total>1?'<button data-step="-1" '+(page===1?'disabled':'')+'>Anterior</button><span>'+page+' de '+total+'</span><button data-step="1" '+(page===total?'disabled':'')+'>Siguiente</button>':'';
}
function renderPantry(){
  $('#pantryChips').innerHTML=pantry.map((x,i)=>'<button class="chip" data-drop="'+i+'">'+e(x)+' ×</button>').join('');
  const available=new Set(pantry.map(A.key)),sections=[[],[],[]],pending=[];
  for(const s of rows){const missing=A.missing(s,available);if(missing===null){pending.push([s,[]]);continue}if(missing.length<3)sections[missing.length].push([s,missing])}
  const list=xs=>xs.sort((a,b)=>A.cmp(a[0].nombre,b[0].nombre)).map(([s,m])=>'<button class="pantryrow" data-open="'+e(s.id)+'"><strong>'+e(s.nombre)+'</strong><span>'+e(m.length?'Falta: '+m.join(', '):nameOf(s))+'</span></button>').join('');
  $('#pantryResults').innerHTML=(pantry.length?sections.map((xs,i)=>'<article class="panel"><h3>'+['Podés preparar','Te falta un ingrediente','Te faltan dos ingredientes'][i]+' · '+xs.length+'</h3>'+ (xs.length?list(xs):'<p>Sin coincidencias en este grupo.</p>')+'</article>').join(''):'<p class="hint">Agregá tu primer ingrediente para ver coincidencias.</p>')+'<details class="panel"><summary>Ingredientes pendientes de revisión · '+pending.length+'</summary><p>Estas fichas todavía no tienen una lista indispensable confirmada.</p><div id="pendingRows"></div></details>';
  $('#pantryResults details').ontoggle=ev=>{if(ev.target.open)$('#pendingRows').innerHTML=list(pending)};
}
function render(){
  const cat=['catalogo','favoritas'].includes(view);$('#catalog').hidden=!cat;$('#hero').hidden=view!=='catalogo';$('#admin').hidden=view!=='administrar';$('#pantry').hidden=view!=='despensa';
  document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.view===view)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  if(cat)catalog();if(view==='despensa')renderPantry();
}
function go(v){
  if(!['catalogo','favoritas','despensa','administrar'].includes(v))v='catalogo';
  if(v==='favoritas'&&view!=='favoritas'){filters={};$('#q').value=''}
  view=v;page=1;render();window.scrollTo(0,0);
}
function modal(html,callback=null){
  dirty=false;back=callback;$('#dialogBody').innerHTML=html;if(!$('#dialog').open)$('#dialog').showModal();$('#dialog').scrollTop=0;
}
function closeModal(){dirty=false;back=null;$('#dialog').close()}
function exitModal(){if(dirty&&!confirm('¿Descartar los cambios sin guardar de esta ficha?'))return;if(back){const fn=back;back=null;fn()}else closeModal()}
function detail(s){
  const line=(k,val)=>'<dt>'+e(k)+'</dt><dd>'+e(fall(Array.isArray(val)?val.join(' · '):val))+'</dd>';
  const recipeEntries=Object.entries(A.recipe).filter(([k])=>s.receta[k]);
  const reference=source=>/^https?:\/\/[^\s]+$/i.test(source)?'<a href="'+e(source)+'" target="_blank" rel="noreferrer">'+e(source)+'</a>':e(source);
  modal('<article class="detail"><p class="eyebrow">'+e(nameOf(s))+'</p><h2 class="detailname" id="dialogTitle">'+e(s.nombre)+'</h2><p class="detailmeta">'+e(s.alias.join(' · '))+'</p><p>'+e(s.descripcion||'Descripción pendiente de investigación.')+'</p><div class="actions"><button class="primary" data-edit="'+e(s.id)+'">Editar ficha</button>'+favoriteButton(s)+'</div><h3>Ingredientes</h3><p class="hint">'+(s.completa?'Lista indispensable confirmada para la versión registrada.':'Lista parcial o sin verificar. La despensa excluye esta ficha.')+'</p><ul>'+s.ingredientes.map(i=>'<li>'+e(A.labels(i).join(' o '))+' <span class="tag">'+e(i.rol)+'</span></li>').join('')+'</ul><h3>Clasificación</h3><dl>'+[['País o territorio',s.paises],['Origen',s.origen],['Región',s.region],['Zona geográfica',s.zona],['Tipo de salsa',s.tipo],['Temperatura',s.temperatura],['Perfil',s.perfil],['Técnicas',s.tecnica],['Cocción',s.coccion],['Aplicaciones',s.usos],['Salsa madre o parentesco',s.parentesco]].map(x=>line(...x)).join('')+'</dl><h3>Receta y variantes</h3>'+(recipeEntries.length?recipeEntries.map(([k,title])=>'<p><strong>'+title+'</strong></p><p class="recipeText">'+e(s.receta[k])+'</p>').join(''):'<p class="hint">La receta completa está pendiente.</p>')+'<h3>Fuentes y revisión</h3><p class="hint">Ficha '+e(s.estado.toLowerCase())+'. '+(s.completa?'Lista de ingredientes confirmada. ':'')+'</p>'+(s.legado.length?'<p class="hint">Catálogo inicial · '+e(s.legado.join(', '))+' · '+e(s.familiaOriginal)+'</p>':'')+'<ul class="sources">'+s.fuentes.map(f=>'<li>'+reference(f)+'</li>').join('')+'</ul></article>');
}
const errorBox='<p id="formError" class="error" role="alert"></p>';
function report(err){const box=$('#dialog[open] #formError');if(box)box.textContent=err.message;else notice(err.message)}
function field(k,label,val='',mode='text',choices=[]){
  let control;
  if(mode==='select')control='<select name="'+k+'">'+options(['',...choices],val)+'</select>';
  else if(mode==='area')control='<textarea name="'+k+'">'+e(val)+'</textarea>';
  else control='<input name="'+k+'" '+(k==='nombre'?'required maxlength="300" ':'')+(choices.length?'list="v-'+k+'" ':'')+'value="'+e(val)+'">'+(choices.length?'<datalist id="v-'+k+'">'+options(choices)+'</datalist>':'');
  return '<label class="field '+(mode==='area'?'wide':'')+'">'+label+control+'</label>';
}
function ingredientRow(i={nombre:'',rol:'Sin clasificar',alternativas:[]}){
  return '<div class="ingRow"><label class="field">Ingrediente<input data-part="nombre" list="ingredients" value="'+e(i.nombre)+'"></label><label class="field">Función<select data-part="rol">'+options(A.roles,i.rol)+'</select></label><label class="field">Alternativas<input data-part="alternativas" placeholder="Separar con comas" value="'+e(i.alternativas.join(', '))+'"></label><button type="button" data-remove-ing aria-label="Quitar ingrediente">×</button></div>';
}
const split=v=>v.split(',').map(x=>x.trim()).filter(Boolean);
function edit(id){
  const existing=getRow(id),s=existing||A.blank(crypto.randomUUID());
  const fieldValues=(k,mode)=>field(k,A.fields[k],Array.isArray(s[k])?s[k].join(', '):s[k],mode,terms(k));
  modal('<h2 id="dialogTitle">'+(existing?'Editar ficha':'Nueva salsa')+'</h2><form id="editor"><h3>Identidad y origen</h3><div class="formgrid">'+field('nombre','Nombre principal',s.nombre)+field('alias','Nombres originales y alternativos',s.alias.join(', '))+fieldValues('paises')+fieldValues('region')+fieldValues('zona')+fieldValues('origen','select')+field('descripcion','Descripción breve',s.descripcion,'area')+field('parentesco','Salsa madre o parentesco',s.parentesco)+'</div><h3>Clasificaciones</h3><p class="helptext">Separá con comas los países, nombres alternativos, tipos, perfiles, técnicas y aplicaciones. Podés escribir categorías nuevas.</p><div class="formgrid">'+['tipo','temperatura','perfil','tecnica','coccion','usos'].map(k=>fieldValues(k)).join('')+'</div><h3>Ingredientes</h3><p class="hint">Principal y secundario son indispensables para esta versión. Las alternativas son intercambiables dentro de una misma fila.</p><div id="ingRows">'+s.ingredientes.map(ingredientRow).join('')+'</div><button type="button" id="moreIng">Agregar ingrediente</button><label class="check"><input type="checkbox" name="completa" '+(s.completa?'checked':'')+'>Confirmé la lista indispensable para usarla en la despensa</label><details><summary>Receta, cantidades y variantes</summary><div class="formgrid">'+Object.entries(A.recipe).map(([k,label])=>field(k,label,s.receta[k]||'','area')).join('')+'</div></details><h3>Revisión y fuentes</h3><div class="formgrid">'+field('estado','Estado general',s.estado,'select',A.statuses)+field('fuentes','Fuentes y bibliografía · una por línea',s.fuentes.join('\n'),'area')+'</div>'+errorBox+'<div class="actions"><button class="primary">Guardar ficha</button><button type="button" id="cancelEdit">Cancelar</button>'+(existing?'<button class="danger" type="button" id="delete">Eliminar ficha</button>':'')+'</div></form>',existing?()=>detail(getRow(id)):null);
  const form=$('#editor');form.oninput=()=>dirty=true;
  $('#moreIng').onclick=()=>{$('#ingRows').insertAdjacentHTML('beforeend',ingredientRow());dirty=true;$('#ingRows').lastElementChild.querySelector('input').focus()};
  $('#ingRows').onclick=ev=>{if(ev.target.closest('[data-remove-ing]')){ev.target.closest('.ingRow').remove();dirty=true}};
  $('#cancelEdit').onclick=exitModal;
  if(existing)$('#delete').onclick=async()=>{
    if(!confirm('¿Eliminar «'+s.nombre+'» del catálogo local? Podés recuperarla desde Administrar.'))return;
    try{const next=structuredClone(current);next.edits=next.edits.filter(x=>x.id!==id);next.removed=A.distinct([...next.removed,id]);next.favorites=next.favorites.filter(x=>x!==id);await commit(next);closeModal();toast('Ficha eliminada.')}catch(err){report(err)}
  };
  form.onsubmit=async ev=>{
    ev.preventDefault();
    try{
      const data=new FormData(form),v=k=>String(data.get(k)||'').trim(), updated=structuredClone(s);
      for(const k of ['nombre','region','zona','origen','descripcion','parentesco','temperatura','coccion','estado'])updated[k]=v(k);
      for(const k of ['alias','paises','perfil','tipo','tecnica','usos'])updated[k]=split(v(k));
      updated.fuentes=v('fuentes').split(/\r?\n/).map(f=>f.trim()).filter(Boolean);
      updated.receta=Object.fromEntries(Object.keys(A.recipe).filter(k=>v(k)).map(k=>[k,v(k)]));
      updated.completa=data.has('completa');
      updated.ingredientes=[...form.querySelectorAll('.ingRow')].map(r=>{
        const part=k=>r.querySelector('[data-part="'+k+'"]').value.trim();
        return {nombre:part('nombre'),rol:part('rol'),alternativas:split(part('alternativas'))};
      });
      A.validate(pack([...rows.filter(x=>x.id!==s.id),updated]));
      const next=structuredClone(current);next.edits=[...next.edits.filter(x=>x.id!==s.id),updated];
      await commit(next);detail(updated);toast('Ficha guardada en este navegador.');
    }catch(err){report(err)}
  };
}
function vocabForm(){
  modal('<h2 id="dialogTitle">Agregar categoría o ingrediente</h2><p class="hint">La opción quedará disponible en los filtros y al editar fichas.</p><form id="vocabForm"><div class="formgrid">'+field('grupo','Clasificación','Ingrediente','select',Object.values(A.fields))+field('texto','Nueva opción')+'</div>'+errorBox+'<div class="actions"><button class="primary">Agregar al vocabulario</button></div></form>');
  $('#vocabForm').onsubmit=async ev=>{
    ev.preventDefault();try{
      const data=new FormData(ev.target),k=Object.keys(A.fields).find(k=>A.fields[k]===data.get('grupo')),label=data.get('texto').trim();
      const compare=k==='ingredientes'?A.key:A.fold;
      if(!label||label.includes(',')||terms(k).some(s=>compare(s)===compare(label)))throw Error('Escribí una opción nueva, sin comas.');
      const next=structuredClone(current);next.vocab=structuredClone(vocab);next.vocab[k]=[...(next.vocab[k]||[]),label];
      A.validate(pack(rows,next.vocab));await commit(next);closeModal();toast('Opción agregada.');
    }catch(err){report(err)}
  };
}
function exportData(isPublic){
  const data=pack();if(!isPublic)data.favoritas=current.favorites.filter(id=>getRow(id));
  download(isPublic?'catalogo.json':'atlas-respaldo.json',JSON.stringify(data,null,2)+'\n','application/json;charset=utf-8');toast('Descarga preparada.');
}
function exportCsv(){
  const cols=['id','nombre','alias','paises','region','zona','origen','descripcion','parentesco','tipo','temperatura','perfil','tecnica','coccion','usos','ingredientes','completa','estado','fuentes','legado','familiaOriginal',...Object.keys(A.recipe),'favorita'];
  function csvCell(v){let s=String(v??'');if(/^[\s]*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
  const lines=[cols,...rows.map(s=>cols.map(k=>{
    if(k==='favorita')return favored(s.id)?'Sí':'No';
    if(k==='ingredientes')return s.ingredientes.map(i=>A.labels(i).join(' o ')+' ('+i.rol+')').join(' | ');
    if(k==='completa')return s.completa?'Sí':'No';
    if(Object.hasOwn(A.recipe,k))return s.receta[k]||'';
    return Array.isArray(s[k])?s[k].join(' | '):s[k];
  }))];download('atlas-salsas.csv','\uFEFF'+lines.map(line=>line.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8');
}
async function previewImport(file){
  if(file.size>32*1024*1024)throw Error('El límite de importación es 32 MB.');
  let p;try{p=JSON.parse((await file.text()).replace(/^\uFEFF/,''))}catch{throw Error('El archivo no contiene JSON válido.')}
  A.validate(p);
  const incoming=new Set(p.salsas.map(s=>s.id)),present=new Map(rows.map(s=>[s.id,s]));
  const added=p.salsas.filter(s=>!present.has(s.id)).length,removed=rows.filter(s=>!incoming.has(s.id)).length;
  const changed=p.salsas.filter(s=>present.has(s.id)&&JSON.stringify(s)!==JSON.stringify(present.get(s.id))).length;
  modal('<h2 id="dialogTitle">Revisar importación</h2><p>El archivo <strong>'+e(file.name)+'</strong> contiene '+p.salsas.length+' fichas. Al confirmar se reemplazará tu catálogo local.</p><ul><li>'+added+' altas</li><li>'+changed+' fichas modificadas</li><li>'+removed+' bajas</li></ul><p class="hint">'+(p.favoritas?'Se restaurarán las favoritas del respaldo.':'Se conservarán tus favoritas que sigan en el catálogo.')+' Podés deshacer esta importación desde Administrar.</p>'+errorBox+'<div class="actions"><button class="primary" id="confirmImport">Confirmar reemplazo local</button><button id="abortImport">Cancelar</button></div>');
  $('#abortImport').onclick=closeModal;
  $('#confirmImport').onclick=async()=>{
    const master=new Map(base.salsas.map(s=>[s.id,s]));
    const next={edits:p.salsas.filter(s=>JSON.stringify(s)!==JSON.stringify(master.get(s.id))),removed:base.salsas.filter(s=>!incoming.has(s.id)).map(s=>s.id),vocab:p.vocabulario,favorites:p.favoritas??current.favorites.filter(id=>incoming.has(id))};
    try{await commit(next);closeModal();toast('Importación guardada.')}catch(err){report(err)}
  };
}
function wire(){
  $('.mapframe').onclick=ev=>{
    const pin=ev.target.closest('[data-country]');if(!pin)return;
    filters={paises:[pin.dataset.country]};$('#q').value='';page=1;catalog();$('#catalog').scrollIntoView();
  };
  document.querySelector('nav').onclick=ev=>{const b=ev.target.closest('[data-view]');if(b)location.hash=b.dataset.view};
  window.onhashchange=()=>go(location.hash.slice(1));
  $('#q').oninput=()=>{page=1;catalog()};$('#sort').onchange=()=>{page=1;catalog()};
  $('#clear').onclick=()=>{filters={};$('#q').value='';page=1;catalog()};
  $('#gridBtn').onclick=()=>{layout='grid';catalog()};$('#listBtn').onclick=()=>{layout='list';catalog()};
  $('#filterBtn').onclick=()=>{const f=$('#filters');f.hidden=!f.hidden;$('#filterBtn').setAttribute('aria-expanded',!f.hidden)};
  $('#filters').onchange=ev=>{const el=ev.target;if(!el.dataset.filter||!el.value)return;const k=el.dataset.filter;filters[k]=A.distinct([...(filters[k]||[]),el.value]);el.value='';page=1;catalog()};
  $('#pages').onclick=ev=>{const b=ev.target.closest('[data-step]');if(b){page+=Number(b.dataset.step);catalog();$('#catalog').scrollIntoView()}};
  document.addEventListener('click',async ev=>{
    const b=ev.target.closest('[data-open],[data-edit],[data-fav]');if(!b)return;
    if(b.dataset.open)detail(getRow(b.dataset.open));
    if(b.dataset.edit)edit(b.dataset.edit);
    if(b.dataset.fav)try{await toggleFav(b.dataset.fav);if($('#dialog').open)detail(getRow(b.dataset.fav))}catch(err){report(err)}
  });
  $('#pantryForm').onsubmit=ev=>{ev.preventDefault();const input=$('#pantryIng');for(const term of split(input.value)){if(!pantry.some(x=>A.key(x)===A.key(term)))pantry.push(term)}input.value='';renderPantry();input.focus()};
  $('#pantryChips').onclick=ev=>{const b=ev.target.closest('[data-drop]');if(b){pantry.splice(+b.dataset.drop,1);renderPantry()}};
  $('#close').onclick=exitModal;$('#dialog').oncancel=ev=>{ev.preventDefault();exitModal()};
  $('#addSauce').onclick=()=>edit(null);$('#addVocab').onclick=vocabForm;
  $('#backup').onclick=()=>exportData(false);$('#public').onclick=()=>exportData(true);$('#csv').onclick=exportCsv;
  $('#import').onclick=()=>$('#file').click();$('#file').onchange=async ev=>{const f=ev.target.files[0];ev.target.value='';if(f)try{await previewImport(f)}catch(err){notice(err.message)}};
  $('#undo').onclick=async()=>{if(confirm('¿Recuperar el estado anterior al último cambio guardado?'))try{await commit(null,true);toast('Estado anterior recuperado.')}catch(err){report(err)}};
}
async function start(){
  try{
    const embedded=$('#catalogo-inicial');
    if(embedded)base=JSON.parse(embedded.textContent);
    else{const res=await fetch('data/catalogo.json',{cache:'no-cache'});if(!res.ok)throw Error('No se pudo leer el catálogo público.');base=await res.json()}
    A.validate(base);
    try{
      db=await openStorage();const saved=await readLocal();
      if(saved){A.validate(pack(materialize(saved.current),saved.current.vocab??base.vocabulario));current=saved.current;revision=saved.revision;undoable=!!saved.previous}
    }catch{db=null;notice('No se pudo abrir tu edición local. Podés consultar el catálogo publicado. Para volver a guardar, revisá el almacenamiento de este navegador.')}
    wire();refresh();go(location.hash.slice(1));$('#loading').hidden=true;
  }catch(err){$('#loading').textContent='No se pudo abrir el atlas. '+err.message}
}
const themeKey=storageName+':tema';
try{document.documentElement.dataset.theme=localStorage.getItem(themeKey)||'claro'}catch{}
$('#theme').onclick=()=>{const next=document.documentElement.dataset.theme==='oscuro'?'claro':'oscuro';document.documentElement.dataset.theme=next;try{localStorage.setItem(themeKey,next)}catch{}};
start();
