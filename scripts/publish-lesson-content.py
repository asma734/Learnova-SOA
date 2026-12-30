"""Publie les leçons rédigées via l’API des cours, avec sauvegarde préalable."""
import argparse
import json
from datetime import datetime
from pathlib import Path
from urllib.request import Request, urlopen

root = Path(__file__).resolve().parents[1]
content = json.loads((root / "database/lesson-content.json").read_text(encoding="utf-8"))
catalog = json.loads((root / "database/demo-catalog.json").read_text(encoding="utf-8"))


def request(url, method="GET", data=None):
    body = None if data is None else json.dumps(data, ensure_ascii=False).encode("utf-8")
    req = Request(url, data=body, method=method, headers={"Content-Type": "application/json"})
    with urlopen(req, timeout=30) as response:
        return json.load(response)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8081/api/courses")
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    changes = []
    for seed in catalog:
        course_id = seed["id"]
        if not any(key.startswith(course_id + "-") for key in content):
            continue
        url = args.url.rstrip("/") + "/" + course_id
        current = request(url)
        if current["title"] != seed["title"]:
            raise ValueError("Titre inattendu pour le cours " + course_id)
        updated = dict(current)
        updated["lessons"] = []
        for lesson in current["lessons"]:
            key = course_id + "-" + lesson["id"]
            entry = content.get(key)
            if entry is None:
                updated["lessons"].append(lesson)
            else:
                updated["lessons"].append({**lesson, "title": entry["title"], "minutes": entry["minutes"],
                                           "content": json.dumps(entry["content"], ensure_ascii=False)})
        if len(updated["lessons"]) != len(current["lessons"]):
            raise ValueError("Structure de leçons inattendue")
        changes.append((url, current, updated))
    if not args.apply:
        print("Cours préparés :", len(changes), "Aucune écriture.")
        return
    backup = root / ".backups" / ("avant-publication-lecons-" + datetime.now().strftime("%Y%m%d-%H%M%S-%f"))
    backup.mkdir(parents=True)
    for _, current, _ in changes:
        (backup / (current["id"] + ".json")).write_text(
            json.dumps(current, ensure_ascii=False, indent=2), encoding="utf-8")
    for url, current, updated in changes:
        # Refuse d’écraser une modification intervenue depuis la lecture initiale.
        if request(url) != current:
            raise RuntimeError("Cours modifié entre-temps : " + current["id"])
        request(url, "PUT", updated)
        saved = request(url)
        if saved["lessons"] != updated["lessons"]:
            raise RuntimeError("Vérification échouée : " + current["id"])
        print("Cours publié :", current["id"])
    print("Sauvegarde :", backup)


if __name__ == "__main__":
    main()
