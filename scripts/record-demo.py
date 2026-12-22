"""Records docs/screenshots/*.png and docs/demo/demo.gif from a running app.

Start a server with a demo database (`npm run seed`) and the client, then:
    BASE=http://localhost:5210 python scripts/record-demo.py
Needs Python with Playwright (Chromium installed) and ffmpeg.
"""
import json
import os
import pathlib
import re
import shutil
import subprocess
import tempfile
import urllib.request

from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = os.environ.get("BASE", "http://localhost:5210")
SHOTS = ROOT / "docs" / "screenshots"
DEMO = ROOT / "docs" / "demo"


def seed_value(name):
    text = (ROOT / "server" / "seed-demo.js").read_text(encoding="utf-8")
    return re.search(rf"{name} = '([^']+)'", text).group(1)


def sign_in():
    email = seed_value("DEMO_EMAIL")
    body = json.dumps({"email": email, "password": seed_value("DEMO_PASSWORD")}).encode()
    req = urllib.request.Request(f"{BASE}/api/auth/login", body, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as res:
        return {"email": email, "serverToken": json.load(res)["token"]}


def correct_answers():
    text = (ROOT / "server" / "questions.js").read_text(encoding="utf-8")
    return json.loads(re.search(r"labor: (\[[\d,]+\])", text).group(1))


def main():
    SHOTS.mkdir(parents=True, exist_ok=True)
    DEMO.mkdir(parents=True, exist_ok=True)
    frames = pathlib.Path(tempfile.mkdtemp(prefix="adal-demo-"))
    session = sign_in()
    shots = []

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 750}, locale="ru-RU")

        def frame(seconds, name=None):
            page.wait_for_timeout(900)
            path = frames / f"{len(shots):02}.png"
            page.screenshot(path=path)
            shots.append((path, seconds))
            if name:
                shutil.copy(path, SHOTS / f"{name}.png")

        page.goto(BASE)
        page.wait_for_timeout(2500)
        frame(2.5, "home")
        page.goto(f"{BASE}/values")
        frame(2, "values")

        page.evaluate("s => localStorage.setItem('adalazamat.session', s)", json.dumps(session))
        page.goto(f"{BASE}/certificate")
        page.get_by_text("Не пройдены тесты").wait_for()
        frame(2.5, "certificate-locked")

        page.goto(f"{BASE}/tests")
        frame(2, "tests")
        page.get_by_role("button", name="Начать тест").click()
        blocks = page.locator("form div.font-semibold.mb-3 + div")
        blocks.first.wait_for()
        for i, answer in enumerate(correct_answers()):
            option = blocks.nth(i).get_by_role("button").nth(answer)
            option.scroll_into_view_if_needed()
            option.click()
            if i == 1:
                page.evaluate("window.scrollTo(0, 0)")
                frame(2, "test-in-progress")
        page.get_by_role("button", name="Завершить тест").click()
        page.get_by_text("Тест пройден!").wait_for()
        page.evaluate("window.scrollTo(0, 0)")
        page.get_by_text("Тест пройден!").scroll_into_view_if_needed()
        frame(3, "test-result")

        page.goto(f"{BASE}/certificate")
        page.get_by_role("button", name="Скачать сертификат (PDF)").wait_for()
        with page.expect_download() as download:
            page.get_by_role("button", name="Скачать сертификат (PDF)").click()
        download.value.save_as(os.environ.get("CERT_OUT", frames / "certificate.pdf"))
        frame(3.5, "certificate-ready")
        browser.close()

    listing = frames / "list.txt"
    lines = [f"file '{path.as_posix()}'\nduration {seconds}" for path, seconds in shots]
    lines.append(f"file '{shots[-1][0].as_posix()}'")
    listing.write_text("\n".join(lines), encoding="utf-8")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
         "-vf", "scale=900:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse",
         "-fps_mode", "vfr", "-loop", "0", str(DEMO / "demo.gif")],
        check=True,
    )
    shutil.rmtree(frames)


if __name__ == "__main__":
    main()
