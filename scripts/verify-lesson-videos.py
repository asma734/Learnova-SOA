"""Vérifie les métadonnées publiques des vidéos référencées."""
import concurrent.futures
import json
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parents[1]
videos = json.loads((root / "database/lesson-videos.json").read_text(encoding="utf-8"))


def check(item):
    key, video = item
    url = "https://www.youtube.com/oembed?" + urlencode({
        "url": "https://www.youtube.com/watch?v=" + video["id"], "format": "json"
    })
    try:
        with urlopen(Request(url, headers={"User-Agent": "Learnova-lesson-review/1.0"}), timeout=20) as response:
            data = json.load(response)
        return key, {"available": True, "title": data["title"], "author": data["author_name"],
                     "embed_offered": "youtube.com/embed/" in data.get("html", "")}
    except Exception as error:
        return key, {"available": False, "error": str(error)}


with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    results = dict(pool.map(check, videos.items()))
(root / "database/lesson-video-checks.json").write_text(
    json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
print("Métadonnées disponibles :", sum(v["available"] for v in results.values()), "/", len(results))
