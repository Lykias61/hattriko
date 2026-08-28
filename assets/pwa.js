"use strict";

(() => {
  const SEEN_KEY = "hattriko_pwa_install_seen_v1";
  const banner = document.getElementById("pwaInstallBanner");
  const installButton = document.getElementById("pwaInstallAction");
  const dismissButton = document.getElementById("pwaInstallDismiss");
  let installPrompt = null;

  const isStandalone = () => (
    window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true
  );
  const isMobileDevice = () => (
    window.matchMedia("(max-width: 768px) and (pointer: coarse)").matches
    || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)
  );
  const wasShown = () => {
    try {
      return localStorage.getItem(SEEN_KEY) === "1";
    } catch (_) {
      return false;
    }
  };
  const rememberShown = () => {
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch (_) {}
  };
  const hideBanner = () => {
    installPrompt = null;
    if (banner) banner.hidden = true;
  };

  window.addEventListener("beforeinstallprompt", event => {
    if (!banner || !isMobileDevice() || isStandalone() || wasShown()) return;
    event.preventDefault();
    installPrompt = event;
    rememberShown();
    banner.hidden = false;
  });

  installButton?.addEventListener("click", async () => {
    if (!installPrompt) return;
    const prompt = installPrompt;
    hideBanner();
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } catch (_) {}
  });

  dismissButton?.addEventListener("click", hideBanner);
  window.addEventListener("appinstalled", hideBanner);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js", {scope: "/"}).catch(() => {});
    }, {once: true});
  }
})();
