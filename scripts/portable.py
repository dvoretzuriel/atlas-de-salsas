"""Genera una edición autónoma que abre por doble clic, sin servidor."""
import base64
import json
from pathlib import Path
import sys
docs=Path(__file__).resolve().parents[1]/'docs'
html=(docs/'index.html').read_text()
css=(docs/'estilo.css').read_text()
for font in (docs/'fuentes').glob('*.ttf'):
    css=css.replace('fuentes/'+font.name,'data:font/ttf;base64,'+base64.b64encode(font.read_bytes()).decode())
css+='\n/* '+(docs/'fuentes/OFL.txt').read_text()+' */'
html=html.replace('<link rel="stylesheet" href="estilo.css">','<style>'+css+'</style>')
data=json.dumps(json.loads((docs/'data/catalogo.json').read_text()),ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
html=html.replace('src="mapa.svg"','src="data:image/svg+xml;base64,'+base64.b64encode((docs/'mapa.svg').read_bytes()).decode()+'"')
html=html.replace('<script src="core.js"></script>','<script type="application/json" id="catalogo-inicial">'+data+'</script><script>'+(docs/'core.js').read_text()+'</script>')
html=html.replace('<script src="app.js"></script>','<script>'+(docs/'app.js').read_text()+'</script>')
Path(sys.argv[1]).write_text(html)
