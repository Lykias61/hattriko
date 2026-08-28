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
        context.add_init_script(
            """() => {
              window.__playedSounds = [];
              HTMLMediaElement.prototype.play = function () {
                window.__playedSounds.push(new URL(this.src, location.href).pathname);
                return Promise.resolve();
              };
            }"""
        )
        page = context.new_page()
        page_errors: list[str] = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        response = page.goto(live_server, wait_until="domcontentloaded")
        assert response and response.status == 200
        page.wait_for_selector(".square")
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'GÜNLÜK'")
        assert page.locator(".mode-switch .mode-option").first.get_attribute("id") == "dailyChallengeBtn"
        assert page.locator("#dailyChallengeBtn").get_attribute("aria-pressed") == "true"
        assert page.locator("#dailyChallengeBtn").inner_text().strip().startswith("Günün Maçı")
        assert "☀️" not in page.locator("#dailyChallengeBtn").inner_text()
        assert page.locator("#newBtn").is_hidden()
        assert page.evaluate("window.scrollY") == 0
        assert "/sounds/match-start.mp3" not in page.evaluate("window.__playedSounds || []")
        mobile_mode_metrics = page.eval_on_selector(
            ".mode-switch",
            "element => ({left: element.getBoundingClientRect().left, right: element.getBoundingClientRect().right, viewport: innerWidth})",
        )
        assert mobile_mode_metrics["left"] >= 0
        assert mobile_mode_metrics["right"] <= mobile_mode_metrics["viewport"]
        metrics = page.eval_on_selector(
            ".board-scroll",
            "element => ({clientWidth: element.clientWidth, scrollWidth: element.scrollWidth})",
        )
        assert metrics["scrollWidth"] == metrics["clientWidth"]
        if page.locator("#acceptCookieBtn").is_visible():
            page.click("#acceptCookieBtn")

        page.locator("#soundControl").hover()
        assert page.locator("#soundVolumePanel").evaluate("element => getComputedStyle(element).visibility") == "hidden"
        page.click("#soundExpandBtn")
        assert "is-open" in (page.locator("#soundControl").get_attribute("class") or "")
        page.wait_for_function("getComputedStyle(document.querySelector('#soundVolumePanel')).visibility === 'visible'")
        assert page.locator("#soundVolumePanel").evaluate("element => getComputedStyle(element).visibility") == "visible"
        page.locator("#soundVolumeSlider").fill("38")
        assert page.locator("#soundVolumeValue").inner_text() == "38%"
        page.click("#soundMuteBtn")
        assert page.locator("#soundIcon").inner_text() == "🔇"
        saved_sound = page.evaluate("JSON.parse(localStorage.getItem('hattriko_sound_settings_v1'))")
        assert saved_sound == {"volume": 0.38, "muted": True}
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector(".square")
        assert page.locator("#soundVolumeSlider").input_value() == "38"
        assert page.locator("#soundIcon").inner_text() == "🔇"
        page.click("#soundMuteBtn")
        assert page.locator("#soundIcon").inner_text() == "🔉"

        assert page.locator('link[rel="manifest"]').get_attribute("href") == "/manifest.json"
        assert page.locator("#pwaInstallBanner").is_hidden()
        page.evaluate(
            """() => {
              const event = new Event('beforeinstallprompt', {cancelable: true});
              event.prompt = async () => {};
              event.userChoice = Promise.resolve({outcome: 'dismissed'});
              window.dispatchEvent(event);
            }"""
        )
        page.wait_for_selector("#pwaInstallBanner", state="visible")
        assert page.locator("#pwaInstallAction").inner_text() == "Uygulama Olarak Yükle\n📲"
        assert page.evaluate("localStorage.getItem('hattriko_pwa_install_seen_v1')") == "1"
        page.click("#pwaInstallDismiss")
        assert page.locator("#pwaInstallBanner").is_hidden()
        page.evaluate(
            """() => {
              const event = new Event('beforeinstallprompt', {cancelable: true});
              event.prompt = async () => {};
              event.userChoice = Promise.resolve({outcome: 'dismissed'});
              window.dispatchEvent(event);
            }"""
        )
        assert page.locator("#pwaInstallBanner").is_hidden()
        assert len(page.locator("#dailyCountdown").inner_text().split(":")) == 3
        page.evaluate("window.scrollTo(0, 0)")
        page.click('[data-play-mode="daily"]')
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'GÜNLÜK'")
        assert page.evaluate("window.scrollY") == 0
        assert page.locator('[data-play-mode="daily"]').get_attribute("class").find("active") >= 0
        daily_teams = page.locator("#board .team-name").all_inner_texts()
        assert len(daily_teams) == 6

        daily_answers = page.evaluate(
            """async teams => {
              const players = await (await fetch('/players.json')).json();
              const columns = teams.slice(0, 3);
              const rows = teams.slice(3, 6);
              return rows.flatMap(row => columns.map(col => {
                const player = players.find(item => item.teams?.includes(row) && item.teams?.includes(col));
                return player?.name || player?.display_name || player?.base_name || player?.short_name;
              }));
            }""",
            daily_teams,
        )
        assert len(daily_answers) == 9 and all(daily_answers)
        page.locator(".square:not(:disabled)").first.click()
        page.fill("#answerInput", daily_answers[0])
        page.wait_for_selector("#answerSuggestions .suggestion", state="visible")
        page.locator("#answerInput").press("ArrowDown")
        page.locator("#answerInput").press("Enter")
        page.click('#answerForm button[type="submit"]')
        page.wait_for_function("document.querySelectorAll('.square.daily-correct').length === 1")

        page.locator('.square[data-index="1"]').click()
        page.fill("#answerInput", "__daily_wrong_answer__")
        page.click('#answerForm button[type="submit"]')
        page.wait_for_function("document.querySelector('#scoreO').textContent === '1'")
        assert page.locator('.square[data-index="1"]').is_enabled()
        assert "daily-miss" not in (page.locator('.square[data-index="1"]').get_attribute("class") or "")
        assert page.locator("#turnCard").get_attribute("class").find("daily-stats") >= 0
        assert "hak" not in page.locator("#turnHint").inner_text().lower()

        for index in range(1, 9):
            page.locator(f'.square[data-index="{index}"]').click()
            page.fill("#answerInput", daily_answers[index])
            page.wait_for_selector("#answerSuggestions .suggestion", state="visible")
            page.locator("#answerInput").press("ArrowDown")
            page.locator("#answerInput").press("Enter")
            page.click('#answerForm button[type="submit"]')

        page.wait_for_function("document.querySelector('#resultDialog').open && document.querySelector('#resultDialog').classList.contains('is-daily')")
        assert page.locator("#resultEmojiGrid").inner_text().replace("\n", "") == "🟩" * 9
        saved_daily = page.evaluate("JSON.parse(localStorage.getItem('hattriko_daily_challenge_v1'))")
        assert saved_daily["completed"] is True
        assert saved_daily["attempts"] == [True] * 9
        assert saved_daily["wrongCount"] == 1
        page.evaluate(
            "Object.defineProperty(navigator, 'share', {configurable: true, value: async payload => { window.__dailyShare = payload; }})"
        )
        page.click("#copyResultBtn")
        daily_share = page.evaluate("window.__dailyShare")
        assert daily_share["text"].startswith("Hattriko Günün Maçı #")
        assert "⚽ 9/9 doğru · 1 yanlış" in daily_share["text"]
        assert "https://hattriko.com" in daily_share["text"]

        daily_peer = context.new_page()
        daily_peer.goto(live_server, wait_until="domcontentloaded")
        daily_peer.wait_for_selector(".square")
        daily_peer.click('[data-play-mode="daily"]')
        daily_peer.wait_for_function("document.querySelector('#resultDialog').open")
        assert daily_peer.locator("#board .team-name").all_inner_texts() == daily_teams
        daily_peer.close()
        page.click("#resultMenuBtn")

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
        assert "Bota Karşı" in page.locator("#sessionSummary").inner_text()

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
        page.wait_for_selector("#concedeBtn", state="visible")
        guest.wait_for_selector("#concedeBtn", state="visible")
        page.click("#concedeBtn")
        assert page.locator("#concedeDialog").evaluate("element => element.open")
        page.click("#cancelConcedeBtn")
        assert not page.locator("#concedeDialog").evaluate("element => element.open")

        page.evaluate("window.__playedSounds = []")
        guest.evaluate("window.__playedSounds = []")
        page.click('[data-mode="super"]')
        assert page.locator('button[data-mode="all"]').get_attribute("aria-pressed") == "true"
        guest.wait_for_function("document.querySelector('#modeChangeDialog').open")
        assert "Süper Lig" in guest.locator("#modeChangeCopy").inner_text()
        guest.click("#acceptModeChangeBtn")
        page.wait_for_selector('button[data-mode="super"][aria-pressed="true"]')
        guest.wait_for_selector('button[data-mode="super"][aria-pressed="true"]')
        assert page.locator("#board").get_attribute("data-mode") == "super"
        assert guest.locator("#board").get_attribute("data-mode") == "super"
        assert "/sounds/match-start.mp3" not in page.evaluate("window.__playedSounds")
        assert "/sounds/match-start.mp3" not in guest.evaluate("window.__playedSounds")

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

        offside_visual = page.evaluate(
            """async () => {
              const dialog = document.querySelector('#resultDialog');
              const symbol = document.querySelector('#resultSymbol');
              const word = document.querySelector('#goalWord');
              dialog.classList.remove('is-draw', 'letters-active');
              dialog.classList.add('is-loss');
              symbol.innerHTML = '<span class="goal-ball-runner"><span class="ball-trail"></span><img class="goal-ball" src="assets/football-ball.png" alt=""></span>';
              word.replaceChildren(...[...'OFSAYT'].map(letter => {
                const span = document.createElement('span');
                span.textContent = letter;
                return span;
              }));
              if (!dialog.open) dialog.showModal();
              await new Promise(resolve => setTimeout(resolve, 350));
              const runnerStyle = getComputedStyle(symbol.querySelector('.goal-ball-runner'));
              const trailStyle = getComputedStyle(symbol.querySelector('.ball-trail'));
              const wordStyle = getComputedStyle(word);
              const lettersVisible = [...word.children].every(span => {
                const style = getComputedStyle(span);
                return style.opacity === '1' && style.transform === 'none' && style.animationName === 'none';
              });
              const result = {
                text: word.textContent,
                runnerAnimation: runnerStyle.animationName,
                runnerPosition: runnerStyle.position,
                trailDisplay: trailStyle.display,
                wordAnimation: wordStyle.animationName,
                lettersVisible
              };
              dialog.close();
              dialog.classList.remove('is-loss');
              return result;
            }"""
        )
        assert offside_visual == {
            "text": "OFSAYT",
            "runnerAnimation": "none",
            "runnerPosition": "relative",
            "trailDisplay": "none",
            "wordAnimation": "offsideFade",
            "lettersVisible": True,
        }
        guest.close()
        page.click("#brandHomeBtn")
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'GÜNLÜK'")
        assert page.locator("#dailyChallengeBtn").get_attribute("aria-pressed") == "true"
        assert "room=" not in page.url
        assert not page_errors
        context.close()
        browser.close()


def test_daily_pwa_desktop_layout_and_worker_scope(live_server) -> None:
    with playwright.sync_playwright() as runtime:
        launch_options = {"headless": True}
        executable = browser_executable()
        if executable:
            launch_options["executable_path"] = executable
        browser = runtime.chromium.launch(**launch_options)
        context = browser.new_context(viewport={"width": 1366, "height": 900}, bypass_csp=True)
        context.add_init_script(
            """() => {
              window.__playedSounds = [];
              HTMLMediaElement.prototype.play = function () {
                window.__playedSounds.push(new URL(this.src, location.href).pathname);
                return Promise.resolve();
              };
            }"""
        )
        page = context.new_page()
        page_errors: list[str] = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        response = page.goto(live_server, wait_until="domcontentloaded")
        assert response and response.status == 200
        page.wait_for_selector(".square")
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'GÜNLÜK'")
        assert page.locator("#dailyChallengeBtn").get_attribute("aria-pressed") == "true"
        assert page.locator("#newBtn").is_hidden()
        assert page.locator(".mode-switch .mode-option").evaluate_all(
            "buttons => buttons.map(button => button.id || button.dataset.mode)"
        ) == ["dailyChallengeBtn", "all", "super", "gourmet"]
        assert page.locator(".play-card").count() == 4
        desktop_layout = page.evaluate(
            """() => {
              const lobby = document.querySelector('.play-lobby').getBoundingClientRect();
              const columns = getComputedStyle(document.querySelector('.play-grid')).gridTemplateColumns.split(' ');
              const modes = document.querySelector('.mode-switch').getBoundingClientRect();
              return {left: lobby.left, right: lobby.right, modeLeft: modes.left, modeRight: modes.right, viewport: innerWidth, columns: columns.length};
            }"""
        )
        assert desktop_layout["left"] >= 0
        assert desktop_layout["right"] <= desktop_layout["viewport"]
        assert desktop_layout["modeLeft"] >= 0
        assert desktop_layout["modeRight"] <= desktop_layout["viewport"]
        assert desktop_layout["columns"] == 4
        page.set_viewport_size({"width": 1000, "height": 900})
        compact_desktop = page.evaluate("() => ({pageWidth: document.documentElement.scrollWidth, viewport: innerWidth})")
        assert compact_desktop["pageWidth"] == compact_desktop["viewport"]
        page.evaluate("window.__playedSounds = []")
        page.click('[data-mode="super"]')
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'YEREL 2P'")
        assert page.url.endswith("/super-lig")
        page.click('[data-mode="all"]')
        assert page.url.endswith("/karma-ligler")
        assert "/sounds/match-start.mp3" not in page.evaluate("window.__playedSounds")
        page.click('[data-play-mode="daily"]')
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'GÜNLÜK'")
        assert page.url == f"{live_server}/"
        page.click('[data-mode="super"]')
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'YEREL 2P'")
        page.click("#brandHomeBtn")
        page.wait_for_function("document.querySelector('#playStateText').textContent === 'GÜNLÜK'")
        assert page.url == f"{live_server}/"
        assert page.locator("#dailyChallengeBtn").get_attribute("aria-pressed") == "true"
        board_metrics = page.eval_on_selector(
            ".board-scroll",
            "element => ({clientWidth: element.clientWidth, scrollWidth: element.scrollWidth})",
        )
        assert board_metrics["scrollWidth"] == board_metrics["clientWidth"]
        worker_scope = page.evaluate("async () => (await navigator.serviceWorker.ready).scope")
        assert worker_scope == f"{live_server}/"
        league_page = context.new_page()
        league_page.goto(f"{live_server}/karma-ligler", wait_until="domcontentloaded")
        league_page.wait_for_function("document.querySelector('#playStateText').textContent === 'YEREL 2P'")
        assert league_page.locator('button[data-mode="all"]').get_attribute("aria-pressed") == "true"
        assert league_page.url == f"{live_server}/karma-ligler"
        league_page.goto(f"{live_server}/super-lig", wait_until="domcontentloaded")
        league_page.wait_for_function("document.querySelector('#playStateText').textContent === 'YEREL 2P'")
        assert league_page.locator('button[data-mode="super"]').get_attribute("aria-pressed") == "true"
        assert league_page.url == f"{live_server}/super-lig"
        league_page.close()
        assert not page_errors
        context.close()
        browser.close()
