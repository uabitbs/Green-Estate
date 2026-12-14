"""Offline inventory, contact sheets and opt-in exports for Green Estate."""
import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageOps

try:
    from pillow_heif import register_heif_opener
except (ImportError, OSError):
    register_heif_opener = None
else:
    register_heif_opener()

PHOTOS = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif", ".avif", ".tif", ".tiff"}
VIDEOS = {".mov", ".mp4", ".m4v"}
FIELDS = ["id", "house", "apartment", "floor", "room", "role", "focus", "alt_lt", "publish"]
DECODE_ERRORS = (OSError, ValueError, SyntaxError, RuntimeError, Image.DecompressionBombError,
                 subprocess.SubprocessError)


def save_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def media_id(sha, name):
    return "M" + hashlib.sha256((sha + name).encode()).hexdigest()[:12]


def inventory(root):
    seen = {}
    items = []
    for path in sorted(root.rglob("*")):
        if path.is_symlink():
            print(f"Пропущена ссылка: {path}", file=sys.stderr)
            continue
        if not path.is_file():
            continue
        name = path.relative_to(root).as_posix()
        sha = digest(path)
        key = media_id(sha, name)
        ext = path.suffix.lower()
        kind = "photo" if ext in PHOTOS else "video" if ext in VIDEOS else "other"
        items.append(dict(id=key, path=name, sha256=sha, bytes=path.stat().st_size,
                          kind=kind, duplicate_of=seen.get(sha), width=None, height=None,
                          orientation=None, seconds=None, warnings=[]))
        seen.setdefault(sha, key)
    if not items:
        raise ValueError("Нет файлов для обработки")
    if len({item["id"] for item in items}) != len(items):
        raise ValueError("Совпадение ID")
    return items


def dimensions(item, w, h):
    item.update(width=w, height=h, orientation="square" if w == h else
                "landscape" if w > h else "portrait")


def photo(path):
    if path.suffix.lower() in {".heic", ".heif"} and not register_heif_opener:
        raise ValueError("Для HEIC нужен pillow-heif")
    with Image.open(path) as source:
        frame = ImageOps.exif_transpose(source)
        pixels = frame.convert("RGBA" if frame.has_transparency_data else "RGB")
        pixels.info.clear()
        return pixels


def movie_input(path):
    # Accept only local MOV/MP4 containers, never a playlist or network stream.
    return ["-v", "error", "-protocol_whitelist", "file,pipe", "-f", "mov", "-i", str(path)]


def run(args):
    try:
        return subprocess.run(args, stdin=subprocess.DEVNULL, capture_output=True,
                              timeout=120, check=True).stdout
    except subprocess.CalledProcessError as error:
        detail = error.stderr.decode(errors="replace").strip()[:400]
        raise ValueError(f"{args[0]}: {detail or 'ошибка обработки'}") from error


def probe(path, item):
    if not shutil.which("ffprobe"):
        item["warnings"].append("Нет ffprobe, размер и длительность неизвестны")
        return
    data = json.loads(run(["ffprobe", *movie_input(path), "-select_streams", "V:0",
                           "-show_entries", "stream=width,height:stream_side_data=rotation:format=duration",
                           "-of", "json"]))
    if not data.get("streams"):
        raise ValueError("Нет видеодорожки")
    track = data["streams"][0]
    w, h = track.get("width"), track.get("height")
    if w and h:
        for side in track.get("side_data_list", []):
            if side.get("rotation", 0) % 180:
                w, h = h, w
        dimensions(item, w, h)
    seconds = float(data.get("format", {}).get("duration", 0))
    if seconds > 0 and math.isfinite(seconds):
        item["seconds"] = seconds
    else:
        item["warnings"].append("Длительность неизвестна")


def ffmpeg(path, *args):
    if not shutil.which("ffmpeg"):
        raise ValueError("Нет ffmpeg")
    return run(["ffmpeg", "-nostdin", "-xerror", *movie_input(path), "-map", "0:V:0",
                "-map_metadata", "-1", "-map_metadata:s", "-1", "-map_chapters", "-1",
                "-an", "-sn", "-dn", *args])


def poster(path):
    data = ffmpeg(path, "-frames:v", "1", "-vf", "scale=min(1280\\,iw):-2",
                  "-f", "image2pipe", "-vcodec", "png", "pipe:1")
    with Image.open(io.BytesIO(data)) as frame:
        return frame.convert("RGB")


def inspect(path, item):
    if item["kind"] == "other":
        item["warnings"].append("Формат не поддерживается")
        return None
    if item["kind"] == "photo":
        frame = photo(path)
        dimensions(item, *frame.size)
        return frame
    try:
        probe(path, item)
    except DECODE_ERRORS as error:
        item["warnings"].append(f"Ошибка ffprobe: {error}")
    return poster(path)


def contact_sheets(root, output, items):
    for start in range(0, len(items), 20):
        page = items[start:start + 20]
        sheet = Image.new("RGB", (1040, 204 * math.ceil(len(page) / 4)), "#f6f7f3")
        draw = ImageDraw.Draw(sheet)
        for i, item in enumerate(page):
            x, y = (i % 4) * 260, (i // 4) * 204
            try:
                frame = inspect(root / item["path"], item)
                if frame:
                    frame.thumbnail((248, 160))
                    sheet.paste(frame, (x + (260 - frame.width) // 2, y + 84 - frame.height // 2))
            except DECODE_ERRORS as error:
                item["warnings"].append(f"Нет миниатюры: {error}")
            label = item["id"] + ("  VIDEO" if item["kind"] == "video" else "")
            if item["duplicate_of"]:
                label += "  DUP"
            if item["warnings"]:
                label += "  !"
                print(item["id"], *item["warnings"], file=sys.stderr)
            draw.text((x + 8, y + 172), label, fill="#133c31", font_size=16)
        sheet.save(output / f"contact-{start // 20 + 1:03}.jpg", quality=88)


def scan(root, output):
    items = inventory(root)
    if output.exists() and any(output.iterdir()):
        old = load_scan(output)
        if [i["id"] for i in old] != [i["id"] for i in items]:
            raise ValueError("Набор изменился. Укажите новую папку результата")
        print("Состав прежний. Отбор и результаты сохранены.")
        return
    output.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=output.parent) as tmp:
        stage = Path(tmp) / "review"
        stage.mkdir()
        contact_sheets(root, stage, items)
        save_json(stage / "inventory.json", items)
        with (stage / "selection.csv").open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=FIELDS)
            writer.writeheader()
            writer.writerows({"id": item["id"], "publish": "no"} for item in items)
        stage.replace(output)
    print(f"Файлов: {len(items)}, точных дублей: {sum(bool(i['duplicate_of']) for i in items)}, "
          f"с предупреждениями: {sum(bool(i['warnings']) for i in items)}")


def load_scan(output):
    for name in ("inventory.json", "selection.csv"):
        path = output / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"Нужна папка после scan. Отсутствует обычный файл {name}")
    items = json.loads((output / "inventory.json").read_text(encoding="utf-8"))
    for item in items:
        if item["id"] != media_id(item["sha256"], item["path"]):
            raise ValueError("Повреждён inventory.json")
    return items


def selected(output, items):
    by_id = {i["id"]: i for i in items}
    seen = set()
    with (output / "selection.csv").open(encoding="utf-8-sig", newline="") as stream:
        reader = csv.DictReader(stream, strict=True)
        if reader.fieldnames != FIELDS:
            raise ValueError("Изменены столбцы selection.csv")
        for row in reader:
            key = row["id"]
            if None in row or None in row.values() or key in seen or key not in by_id:
                raise ValueError(f"Проверьте строку {reader.line_num} в selection.csv")
            seen.add(key)
            if row["publish"] in ("", "no"):
                continue
            if row["publish"] != "yes":
                raise ValueError(f"{key}: publish принимает только yes, no или пустое значение")
            if by_id[key]["kind"] == "photo" and not row["alt_lt"].strip():
                raise ValueError(f"{key}: нужен alt_lt")
            if row["focus"] and not 0 <= float(row["focus"]) <= 1:
                raise ValueError(f"{key}: focus от 0 до 1")
            yield by_id[key], row


def webp(frame, directory, name, limit):
    image = frame.copy()
    image.thumbnail((limit, limit), Image.Resampling.LANCZOS)
    image.info.clear()
    image.save(directory / name, quality=80, method=5)
    return dict(file=name, size=list(image.size))


def video(path, directory, key):
    frame = poster(path)
    webp(frame, directory, f"{key}-poster.webp", 1280)
    ffmpeg(path, "-t", "6", "-vf",
           "scale='min(iw,640)':'min(ih,640)':force_original_aspect_ratio=decrease:"
           "force_divisible_by=2,setsar=1",
           "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "26", "-movflags", "+faststart",
           str(directory / f"{key}-preview.mp4"))


def clear_export(target, items):
    if target.is_symlink():
        raise ValueError("export не может быть ссылкой")
    if target.exists():
        # Never leave a withdrawn approval in the current export.
        manifest = target / "photos.json"
        if not manifest.is_file() or manifest.is_symlink():
            raise ValueError("Посторонняя папка export")
        allowed = {"photos.json"}
        for item in items:
            for suffix in ("-large.webp", "-small.webp", "-poster.webp", "-preview.mp4"):
                allowed.add(item["id"] + suffix)
        if any(f.name not in allowed or not f.is_file() or f.is_symlink() for f in target.iterdir()):
            raise ValueError("В export есть посторонние файлы")
        shutil.rmtree(target)


def export(root, output):
    items = load_scan(output)
    target = output / "export"
    clear_export(target, items)
    approved = list(selected(output, items))
    project = {"photos": []}
    skipped = 0
    with tempfile.TemporaryDirectory(dir=output) as temp:
        stage = Path(temp) / "export"
        stage.mkdir()
        for item, row in approved:
            key = item["id"]
            path = root / item["path"]
            if not path.is_relative_to(root) or path.resolve() != path or digest(path) != item["sha256"]:
                raise ValueError(f"{key}: оригинал изменился, повторите scan в новой папке")
            try:
                if item["kind"] == "photo":
                    frame = photo(path)
                    record = webp(frame, stage, f"{key}-large.webp", 1920)
                    webp(frame, stage, f"{key}-small.webp", 800)
                    if not project["photos"] and row["focus"]:
                        project["focus"] = float(row["focus"])
                    project["photos"].append({**record, "alt": row["alt_lt"].strip()})
                elif item["kind"] == "video":
                    video(path, stage, key)
                else:
                    raise ValueError("Формат не поддерживается")
            except DECODE_ERRORS as error:
                for partial in stage.glob(f"{key}-*"):
                    if partial.suffix == ".mp4" or item["kind"] == "photo":
                        partial.unlink()
                print(f"{key}: {error}", file=sys.stderr)
                skipped += 1
        save_json(stage / "photos.json", project)
        stage.replace(target)
    print(f"Подтверждено: {len(approved)}, с ошибками: {skipped}")
    return 2 if skipped else 0


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["scan", "export"])
    parser.add_argument("originals", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    root, output = args.originals.resolve(), args.output.resolve()
    if not root.is_dir() or root.is_relative_to(output) or output.is_relative_to(root):
        parser.error("Нужна папка оригиналов и отдельная непересекающаяся папка результата")
    try:
        if args.command == "scan":
            scan(root, output)
        else:
            return export(root, output)
    except (OSError, ValueError, KeyError, TypeError, csv.Error) as error:
        parser.error(str(error))


if __name__ == "__main__":
    sys.exit(main())
