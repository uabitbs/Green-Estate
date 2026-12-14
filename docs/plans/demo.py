"""Build the standalone review page without modifying the site or its build."""
from pathlib import Path
import sys

source = Path(__file__).resolve().parents[2] / "src/plans"
css, js, data = [(source / name).read_text(encoding="utf-8")
                 for name in ("plans.css", "plans.js", "kr45-1.json")]
html = f"""<!doctype html>
<html lang="lt"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Gurelių slėnis · Aukštų planai</title>
<style>body{{margin:0;background:#102f26}}{css}</style>
<div id="plans"></div>
<script>{js}</script>
<script>
const data = {data.replace('<', '&lt;')};
const viewer = GEPlans.mount(document.querySelector('#plans'), data, {{
  level: 1, onRoomSelect(id) {{ document.body.dataset.selected = id; }}
}});
</script></html>"""
Path(sys.argv[1]).write_text(html, encoding="utf-8")
