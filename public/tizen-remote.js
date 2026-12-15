(function enableSamsungTvControls() {
  const userAgent = navigator.userAgent;
  if (!/\bTizen\b/i.test(userAgent) || !/\bSmart[- ]?TV\b|\bTV Safari\b/i.test(userAgent)) return;

  const login = document.querySelector(".senhahub-auth-card");
  const panel = document.querySelector("#tvScreen");
  const screen = login || panel;
  if (!screen) return;

  document.documentElement.classList.add("samsung-tv");
  const selector = login ? "input:not([type='hidden']), button" : "[data-tv-call-action]";
  const directions = { 37: -1, 38: -1, 39: 1, 40: 1 };
  const keys = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Enter: 13 };

  function availableControls() {
    return Array.from(screen.querySelectorAll(selector)).filter((control) => (
      !control.disabled && !control.hidden && control.getClientRects().length > 0
    ));
  }

  if (login) {
    const firstInput = login.querySelector(".login-panel.active input");
    if (firstInput) firstInput.focus();
  }

  window.addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

    const active = document.activeElement;
    const code = keys[event.key] || event.keyCode;
    const controls = availableControls();
    const index = controls.indexOf(active);

    if (login && active instanceof HTMLInputElement && login.contains(active)) {
      // Done is the Samsung on-screen keyboard's confirmation key.
      if (code === 65376) {
        const nextInput = controls.slice(index + 1).find((control) => (
          control instanceof HTMLInputElement && control.form === active.form
        ));
        const next = nextInput || active.form.querySelector(".yellow-action");
        if (next && !next.disabled) {
          event.preventDefault();
          next.focus();
        }
      }
      return;
    }

    const step = directions[code];
    if (!step && code !== 13) return;
    event.preventDefault();
    if (event.repeat || !controls.length) return;

    if (index < 0) {
      const first = panel && panel.querySelector("[data-tv-call-action='next']");
      (controls.includes(first) ? first : controls[0]).focus();
    } else if (step) {
      const next = controls[index + step];
      if (next) next.focus();
    } else {
      active.click();
    }
  }, true);
})();
