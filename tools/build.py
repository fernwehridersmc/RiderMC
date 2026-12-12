#!/usr/bin/env python3
"""Monta o index.html final do Fernweh Viagens, num arquivo só que abre sem internet:
src/template.html + src/styles.css + src/js/*.js (em ordem) + Leaflet + mapa do Brasil.
Só o mapa de ruas e a previsão do tempo precisam de rede.

Uso:  python3 tools/build.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
V = ROOT / "tools" / "vendor"
tpl = (ROOT / "src" / "template.html").read_text(encoding="utf-8")
css = (ROOT / "src" / "styles.css").read_text(encoding="utf-8")
app = "\n".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "src" / "js").glob("*.js")))
lcss = (V / "leaflet.css").read_text(encoding="utf-8")
ljs = (V / "leaflet.js").read_text(encoding="utf-8")
br = (V / "br_uf.js").read_text(encoding="utf-8")  # estados simplificados (tools/brmap.py)

def js(s): return s.replace("</script", "<\\/script")
out = (tpl.replace("/*@LEAFLET_CSS@*/", lcss).replace("/*@CSS@*/", css)
          .replace("/*@LEAFLET_JS@*/", js(ljs)).replace("/*@BR@*/", js(br))
          .replace("/*@APP@*/", "(function(){\n" + js(app) + "\n})();"))
assert "/*@" not in out, "placeholder não substituído"
(ROOT / "index.html").write_text(out, encoding="utf-8")
print(f"index.html gerado ({len(out.encode()) // 1024} KB)")
