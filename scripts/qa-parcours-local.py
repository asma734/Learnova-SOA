"""Parcours fonctionnel sur une instance locale déjà démarrée."""
import argparse
import json
import os
from pathlib import Path
from uuid import uuid4
from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:8081")
    args = parser.parse_args()
    base = args.url.rstrip("/")
    errors = []
    with sync_playwright() as playwright:
        chrome = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
        browser = playwright.chromium.launch(
            headless=True, executable_path=str(chrome) if chrome.exists() else None
        )
        page = browser.new_page(viewport={"width": 1440, "height": 900})
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda message: errors.append(message.text) if message.type == "error" else None)
        page.on("response", lambda response: errors.append(f"HTTP {response.status} {response.url.split('?')[0]}")
                if response.status >= 400 else None)
        page.goto(base + "/register", wait_until="networkidle")
        page.get_by_label("Full name").fill("QA Learnova")
        page.get_by_label("Email address").fill(f"qa-{uuid4().hex}@example.invalid")
        page.get_by_role("button", name="Create and select profile").click()
        page.get_by_text("Your profile is ready").wait_for()
        student = page.locator(".profile-confirmation code").inner_text()
        page.get_by_role("button", name="Choose another profile").click()
        page.get_by_text("Use an existing profile").click()
        page.get_by_label("Student reference").fill(student)
        page.get_by_role("button", name="Select profile", exact=True).click()
        page.get_by_text("Your profile is ready").wait_for()
        page.locator(".profile-confirmation").get_by_role("link", name="Explore courses").click()
        page.get_by_text("Course catalogue").first.wait_for()
        courses = page.request.get(base + "/api/courses").json()
        course = courses[0]
        page.goto(base + "/courses/" + course["id"], wait_until="networkidle")
        page.get_by_role("button", name="Enroll in course").click()
        page.get_by_role("link", name="Continue Learning").click()
        for lesson in course["lessons"]:
            page.goto(base + "/learn/" + course["id"] + "/" + lesson["id"], wait_until="networkidle")
            page.get_by_role("button", name="Mark as completed").click()
            page.get_by_role("button", name="Lesson completed").wait_for()
        page.goto(base + "/quiz/" + course["id"], wait_until="networkidle")
        quizzes = page.request.get(base + "/api/quizzes").json()
        questions = next(q["questions"] for q in quizzes if q["id"] == course["id"])
        for index, question in enumerate(questions):
            page.locator(".answer-option").nth(question["correct"]).click()
            page.get_by_role("button", name="Next question" if index < len(questions)-1 else "Submit quiz").click()
        page.get_by_role("button", name="Request your certificate").wait_for()
        progress = page.request.get(base + "/api/progress/" + student + "/" + course["id"]).json()
        assert progress["completed"] and progress["quizPassed"] and progress["quizScore"] == 100
        page.get_by_role("button", name="Request your certificate").click()
        page.get_by_text("Your certificates").first.wait_for()
        certificates = page.request.get(base + "/api/certificates?studentId=" + student).json()
        certificate = next(c for c in certificates if c["courseId"] == course["id"])
        page.get_by_label("Certificate code").fill(certificate["code"])
        page.get_by_role("button", name="Verify", exact=True).click()
        page.get_by_text("Code verified.").wait_for()
        page.reload(wait_until="networkidle")
        assert any(c["code"] == certificate["code"] for c in
                   page.request.get(base + "/api/certificates?studentId=" + student).json())
        browser.close()
    result = {"profile_selected": True, "lessons": len(course["lessons"]),
              "score": progress["quizScore"], "certificate_verified": True,
              "browser_errors": errors}
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
