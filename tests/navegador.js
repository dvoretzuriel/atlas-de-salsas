'use strict';
const frame=document.querySelector('#app'), log=document.querySelector('#out');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(fn,title){
  for(let i=0;i<160;i++){if(await fn())return;await sleep(35)}
  throw Error('Tiempo agotado · '+title);
}
const result=str=>{log.textContent+=str+'\n'};
async function run(){
  if(!['127.0.0.1','localhost'].includes(location.hostname))throw Error('Ejecutá las pruebas en localhost.');
  const realUrl=new URL('../docs/',location.href);
  const html=await (await fetch(realUrl)).text();
  const isolated=html.replace('<head>', '<head><base href="'+realUrl.href+'">');
  const testUrl=URL.createObjectURL(new Blob([isolated],{type:'text/html'}));
  const name='Ensayo '+Date.now();
  const $=sel=>frame.contentDocument.querySelector(sel);
  const click=sel=>{const n=$(sel);if(!n)throw Error('Falta '+sel);n.click()};
  const enter=(sel,text)=>{const el=$(sel);el.value=text;el.dispatchEvent(new Event('input',{bubbles:true}))};
  const nav=async v=>{click('[data-view="'+v+'"]');await wait(()=>frame.contentWindow.location.hash==='#'+v,v);await sleep(60)};
  const ready=()=>wait(()=>$('.card')&&$('#loading').hidden,'Abrir atlas');
  frame.src=testUrl;await ready();
  const errors=[];frame.contentWindow.addEventListener('error',ev=>errors.push(ev.message));
  if(frame.contentDocument.documentElement.scrollWidth>frame.clientWidth+2)throw Error('Desborde horizontal en móvil');
  result('✓ Catálogo y diseño a 390 px');
  enter('#q','CHAMPIÑÓN');await wait(()=>$('#cards').textContent.includes('Chasseur'),'Buscar champiñones');
  click('#filterBtn');const filter=$('[data-filter="paises"]');filter.value='Italia';filter.dispatchEvent(new Event('change',{bubbles:true}));
  if(!$('#cards').textContent.includes('Panna e funghi')||$('#cards').textContent.includes('Chasseur'))throw Error('Filtro combinado');
  click('#clear');click('#listBtn');if(!$('#cards table'))throw Error('Vista de lista');click('#gridBtn');
  result('✓ Búsqueda, filtros combinados y lista');
  await nav('despensa');enter('#pantryIng','mantequilla, leche');$('#pantryForm').requestSubmit();
  if(!$('#pantryResults').textContent.includes('Falta: harina'))throw Error('Faltante indispensable');
  enter('#pantryIng','harina');$('#pantryForm').requestSubmit();
  if(!$('#pantryResults .panel').textContent.includes('Béchamel'))throw Error('Salsa preparable');
  if(!$('#pantryResults details'))throw Error('Fichas pendientes');
  result('✓ Despensa, faltantes y pendientes');
  await nav('administrar');click('#addSauce');enter('[name="nombre"]','Besamel');$('#editor').requestSubmit();
  await wait(()=>$('#formError')?.textContent.includes('duplicado'),'Bloqueo de duplicados');
  enter('[name="nombre"]',name);enter('[name="descripcion"]','Descripción de prueba');
  enter('[name="rendimiento"]','Dos porciones');$('#editor').requestSubmit();await wait(()=>$('.detailname')?.textContent===name,'Crear ficha');
  click('.detail [data-fav]');await wait(()=>$('.detail [data-fav]').getAttribute('aria-pressed')==='true','Guardar favorita');
  click('#close');const oldDocument=frame.contentDocument;frame.contentWindow.location.reload();await wait(()=>frame.contentDocument!==oldDocument&&$('#loading')?.hidden&&$('#admin')&&!$('#admin').hidden,'Recargar administración');
  await nav('favoritas');await wait(()=>$('#cards').textContent.includes(name),'Persistencia');
  [...frame.contentDocument.querySelectorAll('#cards [data-open]')].find(b=>b.textContent===name).click();click('[data-edit]');enter('[name="descripcion"]','Nueva descripción');$('#editor').requestSubmit();await wait(()=>$('.detail')?.textContent.includes('Nueva descripción'),'Editar');
  click('#close');await nav('administrar');click('#addVocab');enter('[name="texto"]',name+' ingrediente');$('#vocabForm').requestSubmit();await wait(()=>!$('#dialog').open,'Guardar categoría');
  result('✓ Altas, duplicados, edición, receta, favoritas y recarga');
  const win=frame.contentWindow;let blob;
  const orig=win.URL.createObjectURL.bind(win.URL);
  win.URL.createObjectURL=b=>{blob=b;return orig(b)};
  win.HTMLAnchorElement.prototype.click=function(){};
  click('#backup');const backup=JSON.parse(await blob.text());
  if(!backup.favoritas.length||!backup.salsas.find(x=>x.nombre===name)?.receta.rendimiento)throw Error('Respaldo incompleto');
  click('#public');if(JSON.parse(await blob.text()).favoritas)throw Error('Favoritas en catálogo público');
  click('#csv');if(!(await blob.text()).includes('Nueva descripción'))throw Error('CSV incompleto');
  async function upload(p){const t=new win.DataTransfer();t.items.add(new win.File([JSON.stringify(p)],'prueba.json',{type:'application/json'}));$('#file').files=t.files;$('#file').dispatchEvent(new Event('change',{bubbles:true}));}
  await upload({});await wait(()=>$('#notice').textContent.includes('versión 2'),'Validación importación');
  const count=backup.salsas.length;const pruned=structuredClone(backup);
  const sample=pruned.salsas.find(s=>s.nombre===name);pruned.salsas=[sample];pruned.favoritas=[sample.id];
  await upload(pruned);await wait(()=>$('#dialog').open&&$('#confirmImport'),'Confirmación importación');click('#abortImport');if(!$('#stats').textContent.includes(String(count)))throw Error('Cancelar cambió las fichas');
  await upload(pruned);await wait(()=>$('#dialog').open&&$('#confirmImport'),'Segunda importación');click('#confirmImport');await wait(()=>!$('#dialog').open,'Reemplazo aplicado');
  if($('#stats strong').textContent!=='1')throw Error('Importación incompleta');
  win.confirm=()=>true;click('#undo');await wait(()=>$('#stats strong').textContent===String(count),'Deshacer importación');
  result('✓ Exportación JSON/CSV, importación inválida, previsualización, reemplazo y recuperación');
  const second=document.createElement('iframe');second.title='Sesión concurrente';document.body.append(second);second.src=testUrl;await wait(()=>second.contentDocument?.querySelector('.card'),'Segunda pestaña');
  await nav('favoritas');[...frame.contentDocument.querySelectorAll('#cards [data-open]')].find(b=>b.textContent===name).click();click('[data-edit]');click('#delete');await wait(()=>!$('#dialog').open,'Eliminar');
  const sd=second.contentDocument;sd.querySelector('.card [data-fav]').click();await wait(()=>sd.querySelector('#notice').textContent.includes('Otra pestaña'),'Colisión de pestañas');
  second.remove();await nav('administrar');click('#undo');await wait(()=>$('#stats strong').textContent===String(count),'Recuperar ficha');
  await nav('favoritas');[...frame.contentDocument.querySelectorAll('#cards [data-open]')].find(b=>b.textContent===name).click();click('[data-edit]');click('#delete');await wait(()=>!$('#dialog').open,'Limpiar ensayo');
  frame.removeAttribute('src');URL.revokeObjectURL(testUrl);
  if(errors.length)throw Error(errors.join('; '));
  result('✓ Eliminación, deshacer y protección frente a dos pestañas');
}
document.querySelector('#run').onclick=async ev=>{
  ev.target.disabled=true;log.textContent='';
  try{await run();result('PRUEBAS COMPLETADAS');document.title='PRUEBAS COMPLETADAS'}catch(err){result('ERROR · '+err.message);document.title='ERROR · '+err.message}
};
