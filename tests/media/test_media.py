"""End-to-end tests. All media and review data live in temporary folders."""
import csv
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from PIL import Image

try:
    import pillow_heif
except ImportError:
    pillow_heif = None

CLI = Path(__file__).resolve().parents[2] / "tools/media/media.py"


def read(path):
    return json.loads(path.read_text(encoding="utf-8"))


def snapshot(folder):
    return {f.relative_to(folder): (hashlib.sha256(f.read_bytes()).digest(), f.stat().st_mtime_ns)
            for f in folder.rglob("*") if f.is_file()}


class MediaTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name) / "Gurelių slėnis"
        self.root.mkdir()
        self.out = self.root.parent / "Atranka čia"
        self.csv = self.out / "selection.csv"
        self.export = self.out / "export"
        self.image = self.root / "Žalias kiemas.JPG"
        exif = Image.Exif()
        exif[274] = 6
        exif[34853] = {1: "N", 2: (54, 2, 1), 3: "E", 4: (25, 0, 1)}
        frame = Image.new("RGB", (2400, 1200), "blue")
        frame.paste("red", (0, 0, 1200, 1200))
        frame.save(self.image, exif=exif)

    def cli(self, command, status=0, output=None, no_tools=False):
        env = dict(os.environ)
        if no_tools:
            env["PATH"] = ""
        result = subprocess.run([sys.executable, CLI, command, self.root, output or self.out],
                                capture_output=True, env=env, text=True)
        self.assertEqual(result.returncode, status, result.stdout + result.stderr)
        return result

    def rows(self):
        with self.csv.open(encoding="utf-8-sig", newline="") as stream:
            return list(csv.DictReader(stream))

    def edit(self, key, **changes):
        rows = self.rows()
        next(row for row in rows if row["id"] == key).update(**changes)
        with self.csv.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=rows[0].keys())
            writer.writeheader()
            writer.writerows(rows)

    def test_round_trip(self):
        folder = self.root / "Aukštas ą"
        folder.mkdir()
        shutil.copyfile(self.image, folder / "dubliuota.jpg")
        Image.new("RGB", (72, 72)).save(folder / "uždara.png")
        before = snapshot(self.root)
        with Image.open(self.image) as original:
            self.assertTrue(original.getexif().get_ifd(34853))
        self.cli("scan")
        items = read(self.out / "inventory.json")
        self.assertEqual(len(items), 3)
        first, private, duplicate = items
        self.assertEqual(duplicate["duplicate_of"], first["id"])
        self.assertEqual(duplicate["sha256"], first["sha256"])
        self.assertEqual((first["width"], first["height"], first["orientation"]),
                         (1200, 2400, "portrait"))
        self.assertEqual(private["orientation"], "square")
        with Image.open(self.out / "contact-001.jpg") as sheet:
            self.assertEqual(len(sheet.getexif()), 0)
            sheet.verify()
        for row in self.rows():
            self.assertEqual(row["publish"], "no")
            self.assertFalse(any(v for k, v in row.items() if k not in ("id", "publish")))
        self.cli("export")
        self.assertEqual(list(self.export.iterdir()), [self.export / "photos.json"])
        key = duplicate["id"]
        self.edit(key, publish="yes", alt_lt="Šviesus kiemas", focus="0.35", role="portal")
        saved = self.csv.read_bytes()
        self.cli("scan")
        self.assertEqual(self.csv.read_bytes(), saved)
        for _ in range(2):
            self.cli("export")
            self.assertEqual(read(self.export / "photos.json"),
                             {"photos": [{"file": key + "-large.webp", "size": [960, 1920],
                                          "alt": "Šviesus kiemas"}], "focus": 0.35})
            self.assertEqual({f.name for f in self.export.iterdir()},
                             {"photos.json", key + "-large.webp", key + "-small.webp"})
        for variant, size in (("small", (400, 800)), ("large", (960, 1920))):
            with Image.open(self.export / f"{key}-{variant}.webp") as frame:
                self.assertEqual(frame.size, size)
                self.assertGreater(frame.getpixel((10, 10))[0], 200)
                self.assertFalse(frame.getexif())
                self.assertNotIn("xmp", frame.info)
        self.edit(key, publish="no")
        self.cli("export")
        self.assertEqual(read(self.export / "photos.json"), {"photos": []})
        self.assertFalse(list(self.export.glob("*.webp")))
        self.assertEqual(before, snapshot(self.root))

    def test_invalid_selection_and_replacement(self):
        self.cli("scan")
        key = self.rows()[0]["id"]
        for change in (dict(publish="true"), dict(publish="yes"),
                       dict(alt_lt="Įėjimas", focus="nan")):
            self.edit(key, **change)
            self.cli("export", 2)
            self.assertFalse(self.export.exists())
        self.edit(key, focus="0")
        self.cli("export")
        self.image.write_bytes(b"replacement")
        self.cli("export", 2)
        self.assertFalse(self.export.exists())
        self.cli("scan", 2)
        self.assertEqual(self.image.read_bytes(), b"replacement")

    def test_overlap_links_and_foreign_files(self):
        before = snapshot(self.root)
        for path in (self.root, self.root.parent, self.root / "out"):
            self.cli("scan", 2, path)
        self.cli("scan")
        self.export.symlink_to(self.root, target_is_directory=True)
        self.cli("export", 2)
        self.export.unlink()
        self.cli("export")
        extra = self.export / "keep.txt"
        extra.write_text("test")
        self.cli("export", 2)
        self.assertEqual(extra.read_text(), "test")
        self.assertEqual(before, snapshot(self.root))

    def test_warnings_and_missing_codecs(self):
        for name in ("broken.jpg", "video.mov", "notes.txt", "broken.heic"):
            (self.root / name).write_bytes(b"invalid")
        self.cli("scan", no_tools=True)
        items = read(self.out / "inventory.json")
        self.assertEqual(sum(bool(i["warnings"]) for i in items), 4)
        for item in items:
            if item["kind"] == "video" or item["path"] == self.image.name:
                self.edit(item["id"], publish="yes", alt_lt="Langas")
        result = self.cli("export", 2, no_tools=True)
        self.assertIn("ffmpeg", result.stderr)
        self.assertEqual(len(list(self.export.glob("*.webp"))), 2)
        self.assertFalse(list(self.export.glob("*.mp4")))

    @unittest.skipUnless(pillow_heif, "optional pillow-heif")
    def test_heic(self):
        pillow_heif.register_heif_opener()
        Image.new("RGB", (96, 64), "green").save(self.root / "žalia.heic")
        self.cli("scan")
        item = next(i for i in read(self.out / "inventory.json") if i["path"].endswith("heic"))
        self.assertFalse(item["warnings"])
        self.edit(item["id"], publish="yes", alt_lt="Žalia veja")
        self.cli("export")
        self.assertEqual(read(self.export / "photos.json")["photos"][0]["size"], [96, 64])

    @unittest.skipUnless(shutil.which("ffmpeg") and shutil.which("ffprobe"), "FFmpeg suite")
    def test_mov(self):
        movie = self.root / "Įėjimo takas.MOV"
        subprocess.run(["ffmpeg", "-v", "error", "-f", "lavfi", "-i", "testsrc2=s=320x180:r=10",
                        "-f", "lavfi", "-i", "sine=frequency=400", "-t", "8", "-c:v", "libx264",
                        "-c:a", "aac", "-metadata", "location=+54.1234+025.1234/", str(movie)], check=True)

        def probe(path):
            return json.loads(subprocess.check_output(
                ["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", path]))

        self.assertIn("54.1234", json.dumps(probe(movie)))
        rotated = self.root / "Pasuktas.mov"
        options = subprocess.check_output(["ffmpeg", "-hide_banner", "-h", "full"])
        rotation = (["-display_rotation", "90", "-i", movie] if b"-display_rotation" in options
                    else ["-i", movie, "-metadata:s:v:0", "rotate=90"])
        subprocess.run(["ffmpeg", "-v", "error", *rotation, "-c", "copy", rotated], check=True)
        before = snapshot(self.root)
        self.cli("scan")
        items = read(self.out / "inventory.json")
        rotated_item = next(i for i in items if i["path"] == rotated.name)
        self.assertEqual((rotated_item["width"], rotated_item["height"], rotated_item["orientation"]),
                         (180, 320, "portrait"))
        item = next(i for i in items if i["path"] == movie.name)
        self.assertEqual((item["width"], item["height"], item["orientation"]), (320, 180, "landscape"))
        self.assertAlmostEqual(item["seconds"], 8, places=1)
        self.assertFalse(item["warnings"])
        key = item["id"]
        self.edit(key, publish="yes")
        self.cli("export")
        self.assertEqual(read(self.export / "photos.json"), {"photos": []})
        self.assertFalse(list(self.export.glob(rotated_item["id"] + "*")))
        with Image.open(self.export / f"{key}-poster.webp") as frame:
            self.assertFalse(frame.getexif())
        result = probe(self.export / f"{key}-preview.mp4")
        self.assertNotIn("54.1234", json.dumps(result))
        for entry in [result["format"], *result["streams"]]:
            for tag in entry.get("tags", {}):
                self.assertNotIn("location", tag.lower())
                self.assertNotIn("gps", tag.lower())
        self.assertEqual([s["codec_type"] for s in result["streams"]], ["video"])
        self.assertTrue(0 < float(result["format"]["duration"]) <= 6)
        self.assertEqual(before, snapshot(self.root))


if __name__ == "__main__":
    unittest.main()
