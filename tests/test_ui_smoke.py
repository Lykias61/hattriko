from __future__ import annotations

import os
from pathlib import Path
import socket
import subprocess
import sys
import time
from urllib.request import urlopen

import pytest

playwright = pytest.importorskip("playwright.sync_api")

ROOT = Path(__file__).resolve().parents[1]


def available_port() -> int:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return int(probe.getsockname()[1])


@pytest.fixture(scope="module")
def live_server():
    port = available_port()
    environment = os.environ.copy()
    environment["HATTRIKO_PUBLIC_URL"] = f"http://127.0.0.1:{port}"
    process = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "server:app", "--host", "127.0.0.1", "--port", str(port)],
        cwd=ROOT,
        env=environment,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        try:
            with urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1) as response:
                if response.status == 200:
                    break
        except OSError:
            time.sleep(0.1)
    else:
        process.terminate()
        raise RuntimeError("UI test sunucusu başlatılamadı.")
    yield f"http://127.0.0.1:{port}"
    process.terminate()
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        process.kill()


def browser_executable() -> str | None:
    configured = os.getenv("HATTRIKO_TEST_BROWSER")
    candidates = [
        configured,
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    ]
    return next((item for item in candidates if item and Path(item).exists()), None)


def test_mobile_board_fits_and_bot_flow_works(live_server) -> None:
    with playwright.sync_playwright() as runtime:
        launch_options = {"headless": True}
        executable = browser_executable()
        if executable:
            launch_options["executable_path"] = executable
        browser = runtime.chromium.launch(**launch_options)
        context = browser.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, bypass_csp=True)
        page = context.new_page()
        page_errors: list[str] = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        response = page.goto(live_server, wait_until="domcontentloaded")
        assert response and response.status == 200
        page.wait_for_selector(".square")
        metrics = page.eval_on_selector(
            ".board-scroll",
            "element => ({clientWidth: element.clientWidth, scrollWidth: element.scrollWidth})",
        )
        assert metrics["scrollWidth"] == metrics["clientWidth"]
        if page.locator("#acceptCookieBtn").is_visible():
            page.click("#acceptCookieBtn")

        page.click("#accountBtn")
        assert page.locator("#authDialog").evaluate("element => element.open")
        page.set_viewport_size({"width": 390, "height": 360})
        auth_dialog_metrics = page.eval_on_selector(
            "#authDialog",
            "element => ({height: element.getBoundingClientRect().height, viewportHeight: innerHeight})",
        )
        assert auth_dialog_metrics["height"] <= auth_dialog_metrics["viewportHeight"]
        page.locator("#authDialog").evaluate("element => { element.scrollTop = element.scrollHeight; }")
        login_button_box = page.locator("#loginForm button[type='submit']").bounding_box()
        assert login_button_box
        assert login_button_box["y"] >= 0
        assert login_button_box["y"] + login_button_box["height"] <= auth_dialog_metrics["viewportHeight"]
        page.click("#authCloseBtn")
        page.set_viewport_size({"width": 390, "height": 844})

        assert page.locator("#languageToggle .language-flag").get_attribute("src").endswith("/tr.png")
        page.click("#languageToggle")
        page.click('[data-language="en"]')
        assert page.locator("#languageToggle .language-flag").get_attribute("src").endswith("/gb.png")
        assert page.locator("#languageCode").inner_text() == "EN"
        page.click("#languageToggle")
        page.click('[data-language="tr"]')
        page.click('[data-play-mode="bot"]')
        assert page.locator("#durationDialog").evaluate("element => element.open")
        page.click('[data-duration="0"]')
        page.click('[data-difficulty="hard"]')
        page.click("#startModeBtn")
        assert "Zor" in page.locator("#sessionSummary").inner_text()
        page.locator(".square:not(:disabled)").first.click()
        assert page.locator("#dialog").evaluate("element => element.open")
        page.click("#closeBtn")
        page.click("#leaderboardBtn")
        assert page.locator("#leaderboardDialog").evaluate("element => element.open")
        assert page.locator("#leaderboardBody tr").count() >= 1
        page.click("#leaderboardCloseBtn")
        page.evaluate("document.querySelector('#resultDialog').showModal()")
        assert page.locator("#resultMenuBtn").inner_text().strip().endswith("Ana Menüye Dön")
        page.click("#resultMenuBtn")
        assert not page.locator("#resultDialog").evaluate("element => element.open")
        assert "Aynı Ekranda" in page.locator("#sessionSummary").inner_text()

        page.click('[data-play-mode="private"]')
        page.wait_for_function("document.querySelector('#roomStatus').textContent.includes('Oda ')")
        page.click("#toggleRoomLinkBtn")
        invite_url = page.locator("#roomLink").inner_text()
        assert "?room=" in invite_url

        guest = context.new_page()
        guest.goto(invite_url, wait_until="domcontentloaded")
        guest.wait_for_selector(".square")
        guest.wait_for_function(
            "document.querySelector('#sessionSummary').textContent.includes('Özel Oda') "
            "&& !document.querySelector('#roomDialog').open"
        )
        assert not page.locator("#roomDialog").evaluate("element => element.open")
        assert "ONLINE" in guest.locator("#playStateText").inner_text()

        page.click('[data-mode="super"]')
        assert page.locator('button[data-mode="all"]').get_attribute("aria-pressed") == "true"
        guest.wait_for_function("document.querySelector('#modeChangeDialog').open")
        assert "Süper Lig" in guest.locator("#modeChangeCopy").inner_text()
        guest.click("#acceptModeChangeBtn")
        page.wait_for_selector('button[data-mode="super"][aria-pressed="true"]')
        guest.wait_for_selector('button[data-mode="super"][aria-pressed="true"]')
        assert page.locator("#board").get_attribute("data-mode") == "super"
        assert guest.locator("#board").get_attribute("data-mode") == "super"

        page.click("#newBtn")
        guest.wait_for_function("document.querySelector('#newMatchRequestDialog').open")
        assert page.locator("#newBtn").is_disabled()
        assert "6" in guest.locator("#newMatchRequestCopy").inner_text()
        guest.click("#acceptNewMatchBtn")
        page.wait_for_function("document.querySelector('#newBtn').disabled")
        guest.wait_for_function("document.querySelector('#newBtn').disabled")
        assert not guest.locator("#newMatchRequestDialog").evaluate("element => element.open")

        goal_geometry = page.evaluate(
            """async () => {
              const dialog = document.querySelector('#resultDialog');
              const symbol = document.querySelector('#resultSymbol');
              const word = document.querySelector('#goalWord');
              dialog.classList.remove('is-draw');
              symbol.innerHTML = '<span class="goal-ball-runner"><span class="ball-trail"></span><img class="goal-ball" src="assets/football-ball.png" alt=""></span>';
              word.innerHTML = '<span>G</span><span>O</span><span>O</span><span>O</span><span>L</span>';
              if (!dialog.open) dialog.showModal();
              const target = symbol.getBoundingClientRect();
              dialog.style.setProperty('--goal-ball-target-x', `${target.left + target.width / 2}px`);
              dialog.style.setProperty('--goal-ball-target-y', `${target.top + target.height / 2}px`);
              symbol.querySelector('.goal-ball-runner').classList.add('is-ready');
              await new Promise(resolve => setTimeout(resolve, 1050));
              const ball = symbol.querySelector('.goal-ball').getBoundingClientRect();
              const label = word.getBoundingClientRect();
              dialog.close();
              return {ballBottom: ball.bottom, wordTop: label.top};
            }"""
        )
        assert goal_geometry["ballBottom"] <= goal_geometry["wordTop"]
        guest.close()
        assert not page_errors
        context.close()
        browser.close()
