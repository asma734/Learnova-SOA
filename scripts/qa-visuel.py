"""QA navigateur sur une instance H2 temporaire. Dépendance locale : Python Playwright."""
import argparse
import json
import os
from pathlib import Path
import queue
import re
import subprocess
import threading
import time

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SIZES = [(1440, 900), (1366, 768), (768, 1024), (390, 844)]


def start_platform():
    env = os.environ.copy()
    jdk = Path(r"C:\Program Files\Eclipse Adoptium\jdk-17.0.21.10002-hotspot")
    if jdk.exists():
        env["JAVA_HOME"] = str(jdk)
    process = subprocess.Popen(
        ["node", "scripts/run-jpa-platform.cjs", "--qa"], cwd=ROOT, env=env,
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace"
    )
    lines = queue.Queue()
    def read():
        for line in process.stdout:
            lines.put(line)
    threading.Thread(target=read, daemon=True).start()
    deadline = time.monotonic() + 180
    log = []
    while time.monotonic() < deadline:
        try:
            line = lines.get(timeout=1)
            log.append(line)
            match = re.search(r"READY (http://127\.0\.0\.1:\d+)", line)
            if match:
                return process, match.group(1)
        except queue.Empty:
            if process.poll() is not None:
                break
    process.terminate()
    raise RuntimeError("Démarrage QA impossible : " + "".join(log)[-2000:])


def run(label):
    output = ROOT / "docs" / "qa-screenshots" / label
    output.mkdir(parents=True, exist_ok=True)
    process, base = start_platform()
    results = {"label": label, "pages": [], "console_errors": [], "http_errors": [], "page_errors": []}
    try:
        with sync_playwright() as playwright:
            executable = os.environ.get("QA_CHROME_PATH")
            if not executable:
                installed = Path(r"C:\Program Files\Google\Chrome\Application\chrome.exe")
                executable = str(installed) if installed.exists() else None
            browser = playwright.chromium.launch(headless=True, executable_path=executable)
            for width, height in SIZES:
                context = browser.new_context(viewport={"width": width, "height": height}, reduced_motion="reduce")
                page = context.new_page()
                page.on("pageerror", lambda error: results["page_errors"].append(str(error)))
                page.on("console", lambda message: results["console_errors"].append(message.text[:400]) if message.type == "error" else None)
                page.on("response", lambda response: results["http_errors"].append(
                    {"status": response.status, "url": response.url.split("?")[0]}) if response.status >= 400 else None)
                routes = [("/", "accueil"), ("/dashboard", "dashboard"), ("/courses", "catalogue"),
                          ("/courses/1", "detail"), ("/register", "profil"), ("/my-learning", "apprentissage"),
                          ("/learn/1/1", "lecon"), ("/quiz/1", "quiz"), ("/progress", "progression"),
                          ("/certificates", "certificats")]
                for route, name in routes:
                    response = page.goto(base + route, wait_until="networkidle", timeout=45000)
                    page.wait_for_timeout(200)
                    metrics = page.evaluate("""() => ({
                      viewport: innerWidth, document: document.documentElement.scrollWidth,
                      body: document.body.scrollWidth, title: document.title,
                      heading: document.querySelector('h1')?.textContent || '',
                      overflowElements: document.documentElement.scrollWidth > innerWidth ?
                        [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth+2)
                        .slice(0,8).map(e=>e.tagName+'.'+String(e.className).slice(0,65)) : []
                    })""")
                    results["pages"].append({"route": route, "width": width, "height": height,
                        "status": response.status if response else None, **metrics})
                    if name == "catalogue" or (width in (1440, 390) and name in ("accueil", "dashboard", "detail", "profil", "lecon", "quiz", "progression", "certificats")):
                        page.screenshot(path=str(output / f"{width}-{name}.png"), full_page=False, animations="disabled")
                if width == 390:
                    page.goto(base + "/courses", wait_until="networkidle")
                    page.get_by_role("button", name="Open navigation").click()
                    page.get_by_role("navigation", name="Main navigation").get_by_role("link", name="Select profile").click()
                    page.get_by_role("heading", name="Create a student profile").wait_for()
                    results["mobile_navigation"] = True
                context.close()
            context = browser.new_context(viewport={"width": 1440, "height": 900}, reduced_motion="reduce")
            page = context.new_page()
            page.on("pageerror", lambda error: results["page_errors"].append(str(error)))
            page.on("console", lambda message: results["console_errors"].append(message.text[:400]) if message.type == "error" else None)
            page.on("response", lambda response: results["http_errors"].append(
                {"status": response.status, "url": response.url.split("?")[0]}) if response.status >= 400 else None)
            page.goto(base + "/register", wait_until="networkidle")
            page.get_by_label("Full name").fill("QA Student")
            page.get_by_label("Email address").fill("qa-student@example.invalid")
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
            assert progress["completed"] and progress["quizPassed"] and progress["quizScore"] == 100, progress
            page.get_by_role("button", name="Request your certificate").click()
            page.get_by_text("Your certificates").first.wait_for()
            certificates = page.request.get(base + "/api/certificates?studentId=" + student).json()
            certificate = next(c for c in certificates if c["courseId"] == course["id"])
            page.get_by_label("Certificate code").fill(certificate["code"])
            page.get_by_role("button", name="Verify", exact=True).click()
            page.get_by_text("Code verified.").wait_for()
            page.reload(wait_until="networkidle")
            assert any(c["code"] == certificate["code"] for c in page.request.get(
                base + "/api/certificates?studentId=" + student).json())
            results["workflow"] = {"passed": True, "lessons": len(course["lessons"]),
                                    "score": progress["quizScore"], "certificate_verified": True}
            context.close()
            browser.close()
    except Exception as error:
        results["workflow_error"] = str(error)
        raise
    finally:
        (output / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
        try:
            process.stdin.write("stop\n")
            process.stdin.flush()
            process.wait(timeout=30)
        except (BrokenPipeError, subprocess.TimeoutExpired):
            process.terminate()
    print(json.dumps({"pages": len(results["pages"]), "workflow": results.get("workflow"),
                      "page_errors": len(results["page_errors"]),
                      "overflow": sum(p["document"] > p["viewport"] or p["body"] > p["viewport"] for p in results["pages"])}, indent=2))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--label", choices=["avant", "apres"], default="avant")
    run(parser.parse_args().label)
