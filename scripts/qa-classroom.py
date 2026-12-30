"""Vérifie les salles de cours sur une instance locale active."""
import json
from pathlib import Path
from uuid import uuid4
from playwright.sync_api import sync_playwright

base = "http://127.0.0.1:8081"
root = Path(__file__).resolve().parents[1]
expected = json.loads((root / "database/lesson-content.json").read_text(encoding="utf-8"))
errors = []
samples = []
with sync_playwright() as playwright:
    chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
    browser = playwright.chromium.launch(headless=True, executable_path=str(chrome) if chrome.exists() else None)
    page = browser.new_page(viewport={"width": 1440, "height": 900})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/register", wait_until="networkidle")
    page.get_by_label("Full name").fill("QA Salle de cours")
    page.get_by_label("Email address").fill(f"qa-{uuid4().hex}@example.invalid")
    page.get_by_role("button", name="Create and select profile").click()
    page.get_by_text("Your profile is ready").wait_for()
    student = page.locator(".profile-confirmation code").inner_text()
    for course_id in ["1", "4", "10"]:
        page.goto(base + "/courses/" + course_id, wait_until="networkidle")
        page.get_by_role("button", name="Enroll in course").click()
        page.get_by_role("link", name="Continue Learning").click()
        page.get_by_role("heading", name="Objectifs et prérequis").wait_for()
        lesson = expected[course_id + "-1"]["content"]
        assert page.locator(".classroom-video iframe").get_attribute("src").endswith(lesson["video"]["id"])
        q = lesson["questions"][0]
        question = page.locator(".classroom-question").first
        wrong = (q["correct"] + 1) % len(q["options"])
        question.get_by_role("button").nth(wrong).click()
        question.get_by_text("Réponse incorrecte.").wait_for()
        question.get_by_role("button").nth(q["correct"]).click()
        question.get_by_text("Bonne réponse.").wait_for()
        page.get_by_text("Voir la correction").click()
        page.get_by_role("button", name="Mark as completed").click()
        page.get_by_role("button", name="Lesson completed").wait_for()
        page.reload(wait_until="domcontentloaded")
        page.get_by_role("button", name="Lesson completed").wait_for()
        progress = page.request.get(base + "/api/progress/" + student + "/" + course_id).json()
        assert 1 in progress["completedLessons"]
        page.get_by_role("link", name="Next lesson").click()
        page.get_by_role("heading", name=expected[course_id + "-2"]["title"]).wait_for()
        samples.append(course_id)
    for course_id in sorted({key.split("-")[0] for key in expected}):
        response = page.request.get(base + "/api/courses/" + course_id)
        assert response.status == 200
        for lesson in response.json()["lessons"]:
            key = course_id + "-" + lesson["id"]
            if key in expected:
                assert json.loads(lesson["content"]) == expected[key]["content"]
    browser.close()
print(json.dumps({"courses_ui": samples, "lessons_verified_in_api": len(expected),
                  "page_errors": errors}, ensure_ascii=False, indent=2))
