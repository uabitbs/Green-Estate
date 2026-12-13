"""Assemble the offline site from UTF-8 templates and binary assets."""
import argparse
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOKEN = re.compile(r'\{\{(base64:)?((?:src|assets)/[\w./-]+)\}\}')


def render(path):
    def insert(match):
        source = ROOT / match[2]
        if match[1]:
            return base64.b64encode(source.read_bytes()).decode('ascii')
        return render(source)
    return TOKEN.sub(insert, path.read_text(encoding="utf-8"))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Verify without rewriting index.html")
    args = parser.parse_args()
    page = render(ROOT / "src/index.html.in").encode("utf-8")
    target = ROOT / "index.html"
    if args.check:
        if page != target.read_bytes():
            raise SystemExit("index.html differs from sources. Run python3 build.py.")
        print("index.html matches the source files.")
    else:
        target.write_bytes(page)
        print(f"Wrote {target.name} ({len(page)} bytes).")
