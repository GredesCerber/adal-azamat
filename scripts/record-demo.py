"""Records docs/screenshots/<lang>/*.png and docs/demo/demo-<lang>.gif from a running app.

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
    text = (ROOT / "server" / "questionBank.js").read_text(encoding="utf-8")
    labor = text.split("labor: [", 1)[1].split("independence: [", 1)[0]
    return [int(n) for n in re.findall(r"correct: (\d)", labor)]


def record(browser, lang, session):
    frames = pathlib.Path(tempfile.mkdtemp(prefix="adal-demo-"))
    shots_dir = SHOTS / lang
    shots_dir.mkdir(parents=True, exist_ok=True)
    shots = []
    page = browser.new_page(viewport={"width": 1200, "height": 750})
    page.goto(BASE)
    page.evaluate("l => localStorage.setItem('lang', l)", lang)

    def frame(seconds, name=None):
        page.wait_for_timeout(900)
        path = frames / f"{len(shots):02}.png"
        page.screenshot(path=path)
        shots.append((path, seconds))
        if name:
            shutil.copy(path, shots_dir / f"{name}.png")

    page.goto(BASE)
    frame(2.5, "home")
    page.goto(f"{BASE}/values")
    frame(2, "values")

    page.evaluate("s => localStorage.setItem('adalazamat.session', s)", json.dumps(session))
    page.goto(f"{BASE}/certificate")
    page.locator("[role=progressbar]").wait_for()
    page.wait_for_timeout(1500)
    frame(2.5, "certificate-path")

    page.goto(f"{BASE}/tests?value=labor")
    frame(2, "tests")
    page.locator("main button.btn-lg").click()
    for i, answer in enumerate(correct_answers()):
        page.locator(f'input[name=q{i}][value="{answer}"]').check()
        if i == 1:
            page.evaluate("window.scrollTo(0, 0)")
            frame(2, "test-in-progress")
    page.locator("form button[type=submit]").click()
    page.locator("main h2[tabindex]").wait_for()
    frame(3, "test-result")

    page.goto(f"{BASE}/certificate")
    button = page.locator("[role=progressbar] ~ div button").first
    button.wait_for()
    page.wait_for_timeout(1500)
    with page.expect_download() as download:
        button.click()
    download.value.save_as(os.environ.get("CERT_OUT", frames / "certificate.pdf"))
    frame(3.5, "certificate-ready")
    page.close()

    listing = frames / "list.txt"
    lines = [f"file '{path.as_posix()}'\nduration {seconds}" for path, seconds in shots]
    lines.append(f"file '{shots[-1][0].as_posix()}'")
    listing.write_text("\n".join(lines), encoding="utf-8")
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(listing),
         "-vf", "scale=900:-1:flags=lanczos,split[a][b];[a]palettegen[p];[b][p]paletteuse",
         "-fps_mode", "vfr", "-loop", "0", str(DEMO / f"demo-{lang}.gif")],
        check=True,
    )
    shutil.rmtree(frames)


def main():
    """LANGS=en,ru,kk. Re-seed the database before each language: the run passes the last test."""
    DEMO.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for lang in os.environ.get("LANGS", "en").split(","):
            record(browser, lang, sign_in())
        browser.close()


if __name__ == "__main__":
    main()
