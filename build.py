"""Assemble the offline site from UTF-8 templates and binary assets."""
import argparse
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
TOKEN = re.compile(r'\{\{(base64:)?((?:src|assets)/[\w./-]+)\}\}')
FORMATS = {'.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp', '.avif': 'avif'}


def encoded(path):
    return base64.b64encode(path.read_bytes()).decode('ascii')


def catalog(projects):
    lettering = json.loads((ROOT / 'src/lettering.json').read_text(encoding='utf-8'))
    labels = lettering.pop('labels')
    result = {**lettering, 'active': [], 'completed': []}
    slugs = set()
    for entry in projects:
        status = entry['status']
        if status == 'draft' or entry.get('demo'):
            continue  # Do not even read unpublished media.
        slug = entry['slug']
        if status not in ('active', 'completed') or not re.fullmatch('[a-z0-9-]+', slug) or slug in slugs:
            raise ValueError(f'Invalid project status or slug: {status} / {slug}')
        slugs.add(slug)
        if not entry['title'] or not entry['photos']:
            raise ValueError(f'Missing title or photos: {slug}')
        project = {**entry, 'photos': []}
        for photo in entry['photos']:
            path = ROOT / 'assets' / photo['file']
            w, h = photo['size']
            if min(w, h) <= 0 or path.suffix.lower() not in FORMATS:
                raise ValueError(f'Invalid image size or format: {path}')
            mime = FORMATS[path.suffix.lower()]
            project['photos'].append({**photo, 'src': f'data:image/{mime};base64,{encoded(path)}'})
        if status == 'active':
            for key, text in [('nameLabel', entry['title']), ('tagLabel', entry['category'].upper())]:
                if text in labels:
                    project[key] = labels[text]
        result[status].append(project)
    if not 1 <= len(result['active']) <= 3:
        raise ValueError('Expected one to three active projects')
    return result


def script_data(data):
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', r'\u003c')


def render(path):
    def insert(match):
        source = ROOT / match[2]
        if match[1]:
            return encoded(source)
        if source.suffix == '.json':
            data = json.loads(source.read_text(encoding='utf-8'))
            return script_data(catalog(data) if source.name == 'projects.json' else data)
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
