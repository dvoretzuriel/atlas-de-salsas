# Atlas mundial de salsas

Enciclopedia gastronómica en español, independiente de ChatGPT. La aplicación usa HTML, CSS, JavaScript e IndexedDB. Todos los recursos, incluidos la tipografía, el mapa y el catálogo, están en el proyecto. Podés alojarla en GitHub Pages o en cualquier servidor estático.

## Empezar

- **Para abrirla ahora:** descargá la edición autónoma **Atlas-de-salsas.html** y abrila con un navegador de escritorio actualizado. El archivo funciona sin conexión. Conservá el mismo nombre, ubicación y navegador para recuperar tus cambios. En algunos celulares, el visor de archivos solo muestra una vista previa. En ese caso, usá la edición web.
- **Para buscar:** escribí «champiñones» o «champiñones, chalota». El buscador contempla nombres regionales, tildes y errores menores. Los filtros permiten buscar específicamente en los ingredientes y combinar países, regiones, tipos, aplicaciones y técnicas. Podés quitar cada selección por separado. La categoría «(Pendiente)» reúne fichas sin valor registrado en ese campo.
- **Para cocinar:** en **Mi despensa**, agregá por ejemplo «mantequilla, leche, harina». Aparece la Béchamel. Si quitás la harina, pasa al grupo de un ingrediente faltante. La despensa compara los ingredientes de una versión concreta. Las cantidades disponibles siguen siendo una comprobación del cocinero.
- **Para guardar una favorita:** pulsá el marcador de una tarjeta. Las encontrás en **Favoritas**.
- **Para crear o editar:** entrá en **Administrar → Nueva salsa**, o abrí una ficha y pulsá **Editar ficha**. Registrá las alternativas de cada ingrediente en su propia fila. El bloque desplegable de receta admite cantidades, rendimiento, pasos, tiempos, temperaturas, conservación, errores y variantes. El nombre principal y los alias se comprueban contra las demás fichas antes de guardar.
- **Para agregar categorías:** escribí la categoría en el editor o guardala desde **Administrar → Agregar categoría o ingrediente**. Los campos de selección múltiple aceptan valores separados por comas.
- **Para eliminar:** abrí la ficha, elegí **Editar ficha → Eliminar ficha** y confirmá el nombre. **Administrar → Deshacer último cambio** recupera el estado inmediatamente anterior a la última operación guardada. Hacé un respaldo antes de varias modificaciones importantes.

## Copias y otro dispositivo

1. En **Administrar**, elegí **Exportar respaldo JSON**. Guardá ese archivo fuera del navegador.
2. En el otro dispositivo, abrí el atlas y elegí **Importar JSON**. La aplicación valida el archivo y muestra las altas, cambios y bajas antes de pedir confirmación.
3. El reemplazo afecta solo la edición local de ese navegador. El respaldo incluye las favoritas y las categorías personalizadas. Usá **Exportar CSV** para abrir el catálogo en una planilla (UTF-8 con BOM, separador de punto y coma). El formato de restauración es el JSON v2.

Cada navegador y dirección tienen su propio almacenamiento. La edición portátil y el sitio publicado son independientes. Si borrás los datos del navegador, cambiás de perfil o usás una ventana privada, podés perder la edición local. Trasladala mediante un respaldo. La lista temporal de ingredientes de la despensa se reinicia al recargar.

Las ediciones y eliminaciones locales se aplican sobre el catálogo publicado. Las nuevas fichas públicas aparecen al recargar. Una ficha editada localmente conserva esa edición hasta importar otro catálogo. Dos pestañas con la misma revisión se controlan mediante una transacción. Si otra pestaña ya guardó un cambio, la aplicación te pide recargar y evita sobrescribir sus datos. No se solicitan claves de GitHub en la aplicación.

## Publicar en GitHub Pages desde la web de GitHub

1. En tu cuenta de GitHub, creá un repositorio público llamado **atlas-de-salsas**. Podés iniciarlo agregando un README.
2. Descomprimí el ZIP del proyecto. En el repositorio, desde **Add file → Upload files**, arrastrá **las carpetas docs, origen, scripts y tests**, junto con **README.md**, manteniendo su estructura. Confirmá con **Commit changes**. La ruta del inicio del sitio en GitHub debe quedar como **docs/index.html**. Si ya usás GitHub Desktop, también podés abrir la carpeta del proyecto como un repositorio local.
3. Entrá en **Settings → Pages**. En **Source** elegí **Deploy from a branch** y seleccioná **main** y **/docs**. Guardá. GitHub realiza el despliegue al actualizar esa carpeta.
4. Cuando termine el despliegue, abrí **Visit site** desde esa pantalla. Probá «champiñones», abrí una ficha y recargá. La dirección que muestra GitHub es la que podés compartir.

La publicación desde una rama de un repositorio público está disponible en GitHub Free. La edición y el alojamiento no requieren ChatGPT Plus. [Documentación oficial de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

### Actualizar el catálogo público sin programar

1. Editá las fichas y exportá primero un respaldo. Luego elegí **Administrar → Exportar catálogo público**. Obtendrás **catalogo.json**, que contiene las fichas y el vocabulario.
2. En la rama **main**, abrí la carpeta **docs/data** en GitHub. Elegí **Add file → Upload files**, cargá el nuevo **catalogo.json** con ese mismo nombre y confirmá el cambio. Revisá que los datos que vas a publicar sean los que querés compartir.
3. Esperá el despliegue y verificá la ficha modificada en otro navegador o una ventana privada. GitHub conserva el historial de las versiones publicadas.

## Qué trae la primera edición

Se extrajeron las **389 entradas** del HTML original. El atlas reúne **388 fichas**. «Alioli» y «Aïoli provençal» comparten ficha, conservan ambos identificadores de procedencia y se pueden buscar por sus nombres. Se conservan como variantes separadas preparaciones con ingredientes parecidos y aplicaciones distintas, por ejemplo las salsas japonesas para yakitori, kabayaki y teriyaki.

El JSON original sigue disponible en **origen/catalogo-original.json**. En la distribución inicial hay **20 fichas con lista indispensable contrastada**. Las demás siguen disponibles para consulta, con sus ingredientes conocidos y los datos pendientes visibles. Las recetas con cantidades y procedimiento se incorporaron donde había una versión específica documentada. Las fuentes están en cada ficha. El mapa usa geometría de tierra de Natural Earth, de dominio público. La familia tipográfica DM Sans incluye su licencia en **docs/fuentes/OFL.txt**.

## Modelo y mantenimiento técnico

| Archivo o campo | Función |
| --- | --- |
| docs/data/catalogo.json | Catálogo público versionado. El objeto tiene formato atlas-salsas, versión 2, salsas y vocabulario. |
| docs/core.js | Validación de datos, índices, sinónimos, clasificación y comparación de despensa. |
| docs/app.js | Interfaz, almacenamiento transaccional, recuperación, importación y exportación. |
| docs/index.html y docs/estilo.css | Navegación, formularios y composición adaptable. |
| id y legado | Identificador estable de la ficha y referencias a los registros iniciales. |
| paises, region, zona y origen | Países o territorios, región local, zona amplia y estado de la atribución. Los países del HTML inicial se consideran aproximados salvo revisión. |
| ingredientes | Cada fila conserva nombre, alternativas equivalentes para esa versión y rol. Principal y secundario son indispensables, opcional se excluye del cálculo, sin clasificar impide evaluar la ficha. |
| completa, estado y fuentes | La primera confirma la lista para la despensa. El estado general puede ser Verificada, Aproximada o Pendiente. Las fuentes son enlaces o referencias bibliográficas. |
| familiaOriginal | Clasificación amplia conservada del catálogo de origen. Una etiqueta como «Fermentadas y especiadas» no prueba que la salsa haya fermentado. |
| receta | Campos ampliables de cantidades, rendimiento, procedimiento, tiempos, conservación, errores y variantes. Un campo vacío queda pendiente. |
| scripts/importar_origen.py | Reconstruye la primera edición desde los datos originales y las revisiones editoriales. Pasale una ruta alternativa de salida si ya editaste el catálogo. |
| scripts/portable.py | Genera un HTML que incorpora los datos, la aplicación, la tipografía y el mapa en un único archivo. |

El almacenamiento de usuario y el formato JSON llevan el identificador de colección **atlas-salsas**. Una futura enciclopedia de platos puede reutilizar la navegación, los filtros y la lógica de persistencia con su propio formato y base de datos.

### Verificación reproducible

Con Node instalado, ejecutá desde la carpeta del proyecto:

```sh
node --test tests/modelo.test.cjs
```

Las pruebas de la interfaz usan un navegador moderno y un servidor HTTP local. Iniciá desde la raíz del proyecto:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Abrí **http://127.0.0.1:8000/tests/navegador.html** y pulsá **Ejecutar pruebas**. La prueba crea una instancia aislada y comprueba la búsqueda, filtros, formularios, duplicados, favoritas, recarga, despensa, descargas, importación y recuperación frente a cambios concurrentes. La aplicación se sirve desde **http://127.0.0.1:8000/docs/**.

Para generar la edición portátil a partir del catálogo vigente:

```sh
python3 scripts/portable.py Atlas-de-salsas.html
```
