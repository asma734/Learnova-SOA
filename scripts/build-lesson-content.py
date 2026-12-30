"""Compile les leçons rédigées et les références vidéo vérifiées."""
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
source = root / "database/lessons-authored"
videos = json.loads((root / "database/lesson-videos.json").read_text(encoding="utf-8"))
checks = json.loads((root / "database/lesson-video-checks.json").read_text(encoding="utf-8"))
extra = {}
for file in source.glob("extra-*.txt"):
    for line in file.read_text(encoding="utf-8").splitlines():
        key, theory, diagram, challenge, answer = line.split("¦")
        extra[key] = (theory, diagram, challenge, answer)

snippets = {
    "1-1": "<nav aria-label=\"Catalogue\"><a href=\"/courses\">Catalogue</a></nav>\n<main><article><h1>Bibliothèque</h1><p>Les nouveautés</p></article></main>",
    "1-2": ".catalogue { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr)); gap: 1rem; }",
    "1-3": "const button = document.querySelector('#count');\nlet count = 0;\nbutton.addEventListener('click', () => { count += 1; button.textContent = String(count); });",
    "1-4": "function Counter({ label }) {\n  const [count, setCount] = useState(0);\n  return <button onClick={() => setCount(n => n + 1)}>{label} {count}</button>;\n}",
    "1-5": "async function loadCourses() {\n  const response = await fetch('/api/courses');\n  if (!response.ok) throw new Error('Chargement impossible');\n  return await response.json();\n}",
    "4-1": "quantite = int('4')\nprix = float('2.5')\ntotal = quantite * prix\nprint(total)  # 10.0",
    "4-2": "notes = [9, 10, 12]\ncompteur = 0\nfor note in notes:\n    if note >= 10:\n        compteur += 1\nprint(compteur)  # 2",
    "4-3": "def moyenne(notes):\n    if not notes:\n        raise ValueError('Liste vide')\n    return sum(notes) / len(notes)\n\nassert moyenne([8, 12]) == 10",
    "4-4": "comptes = {}\nfor lettre in 'cacao':\n    comptes[lettre] = comptes.get(lettre, 0) + 1\nprint(comptes)",
    "4-5": "with open('notes.txt', encoding='utf-8') as fichier:\n    total = sum(int(ligne.strip()) for ligne in fichier if ligne.strip())\nprint(total)",
    "5-2": "import pandas as pd\ndf = pd.DataFrame({'quantite': [2, None, 4]})\nprint(df.isna().sum())",
    "5-3": "import matplotlib.pyplot as plt\nplt.plot([1, 2, 3], [8, 11, 9])\nplt.xlabel('Mois')\nplt.ylabel('Ventes')\nplt.show()",
    "5-4": "def prediction(x):\n    return 3 * x + 2\n\nprint(prediction(1), prediction(5))  # 5, 17",
}

def question(raw, position):
    prompt, correct, wrong_a, wrong_b, explanation = raw.split("~")
    options = [correct, wrong_a, wrong_b]
    shift = position % 3
    options = options[shift:] + options[:shift]
    return {"prompt": prompt, "options": options, "correct": options.index(correct),
            "explanation": explanation}

result = {}
for file in sorted(source.glob("[0-9][0-9].txt")):
    course_id = str(int(file.stem))
    for index, line in enumerate(file.read_text(encoding="utf-8").splitlines(), 1):
        key = f"{course_id}-{index}"
        title, prereq, objective, intro, example, practice, solution, q1, q2, pitfall, summary = line.split("¦")
        theory, diagram, challenge, challenge_answer = extra[key]
        video, check = videos[key], checks[key]
        if not check.get("available") or not check.get("embed_offered"):
            raise ValueError(f"Vidéo non vérifiée : {key}")
        result[key] = {
            "title": title, "minutes": 25,
            "content": {
                "format": "learnova.lesson.v1", "prerequisites": prereq, "objective": objective,
                "introduction": intro, "theory": theory, "example": example,
                "code": snippets.get(key, ""), "diagram": diagram, "practice": practice,
                "solution": solution, "challenge": challenge, "challengeSolution": challenge_answer,
                "questions": [question(q1, index), question(q2, index + 1)],
                "pitfall": pitfall, "summary": summary,
                "video": {"id": video["id"], "title": check["title"], "author": check["author"],
                          "url": "https://www.youtube.com/watch?v=" + video["id"]}
            }
        }
assert len(result) == 55 and len({v["content"]["video"]["id"] for v in result.values()}) == 55
(root / "database/lesson-content.json").write_text(
    json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
print("Leçons compilées :", len(result))
