/* Shared "✕ Close" for Karen's glasses web apps: get back to the glasses' main menu.
 *
 * ✕ Close calls window.close() and waits 2.5 s. Meta's docs give web apps no exit command; the Back gesture arrives as
 * an 'Escape' key and the shell follows browser history. If the app is still showing after 2.5 s, it jumps back to the
 * app's first screen (undoing every screen opened since) and shows "Swipe back once to go to the main menu".
 * (2026-12-11: the first version jumped back 0.4 s after window.close(); Karen saw it start to close, then come back.)
 *
 * Load it in <head>, before the app's own script, so it can count the screens the app opens:
 *   <script src="../close.js" data-corner="#home"></script>       a small button in the top-right corner of that screen
 *   <script src="../close.js" data-into="#home .top"></script>    the button added at the end of that row
 *   data-into-short="#play .bar, #x .row"   just "✕" at the end of those rows (header bars, button rows)
 *   data-short="1"  makes every button just "✕"
 *   no data-…        adds no button; the app wires its own buttons to window.glassesClose()
 * Several selectors may be given, comma separated (one button per screen).
 * Before leaving it calls window.beforeGlassesClose() if the app defines it (e.g. to stop a timer or save).
 */
(function () {
  const me = document.currentScript;

  /* ---- count how many screens deep we are: every history entry the app adds carries gxDepth ---- */
  const H = history, push = H.pushState.bind(H), rep = H.replaceState.bind(H);
  const depth = () => (H.state && typeof H.state === 'object' && +H.state.gxDepth) || 0;
  const tag = (s, d) => (s && typeof s === 'object') ? Object.assign({}, s, { gxDepth: d }) : (d ? { gxDepth: d } : s);
  H.pushState = function (s, t, u) { return push(tag(s, depth() + 1), t, u); };
  H.replaceState = function (s, t, u) { return rep(tag(s, depth()), t, u); };

  const css = `
    .gx-close { font: inherit; font-weight: 700; color: #cfd6da; background: #141414; border: calc(var(--u, 6px) * .5) solid #3a3a3a;
      border-radius: calc(var(--u, 6px) * 2.5); padding: calc(var(--u, 6px) * 1.2) calc(var(--u, 6px) * 2.4); font-size: calc(var(--u, 6px) * 3.6);
      line-height: 1.2; white-space: nowrap; flex: none; cursor: pointer; width: auto; min-width: 0; margin: 0; }
    .gx-close.gx-corner { position: absolute; top: calc(var(--u, 6px) * 2.5); right: calc(var(--u, 6px) * 2.5); z-index: 5; }
    .gx-close:focus { outline: none; border-color: var(--focus, #ffd400); box-shadow: 0 0 0 calc(var(--u, 6px) * .6) var(--focus, #ffd400); color: #fff; }
    .gx-leave { position: fixed; inset: 0; z-index: 99; display: none; align-items: center; justify-content: center; background: rgba(0,0,0,.86); }
    .gx-leave.on { display: flex; }
    .gx-leave div { margin: calc(var(--u, 6px) * 6); background: #111; color: #fff; border: calc(var(--u, 6px) * .6) solid #ffb627; border-radius: calc(var(--u, 6px) * 3);
      padding: calc(var(--u, 6px) * 5); font: inherit; font-size: calc(var(--u, 6px) * 5.6); font-weight: 700; line-height: 1.3; text-align: center; }
    .gx-leave small { display: block; margin-top: calc(var(--u, 6px) * 2.5); font-size: calc(var(--u, 6px) * 3.8); font-weight: 500; color: #b9c2c7; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---- the "now swipe back" card: any swipe or pinch hides it, so nothing is ever blocked ---- */
  let leaveEl, leaveT;
  function hideLeave() { if (leaveEl) leaveEl.classList.remove('on'); clearTimeout(leaveT); }
  function showLeave() {
    if (!leaveEl) {
      leaveEl = document.createElement('div'); leaveEl.className = 'gx-leave'; leaveEl.setAttribute('role', 'alert');
      leaveEl.innerHTML = '<div>⟵ Swipe back once<br>to go to the main menu<small>The glasses only let apps close with their own Back gesture. Swipe or pinch to stay.</small></div>';
      document.body.appendChild(leaveEl);
      leaveEl.addEventListener('click', hideLeave);
      document.addEventListener('keydown', e => { if (leaveEl.classList.contains('on')) { hideLeave(); if (e.key === 'Enter' || e.key === ' ') e.preventDefault(); } }, true);
    }
    leaveEl.classList.add('on'); clearTimeout(leaveT); leaveT = setTimeout(hideLeave, 20000);
  }

  // Try the browser's own close first and leave it alone (the first version jumped back after 0.4 s, which may have
  // interrupted a close that was under way). Only if the app is still showing after 2.5 s: back to the first screen + the swipe card.
  let closing = false;
  window.glassesClose = function () {
    if (closing) return; closing = true;
    try { if (typeof window.beforeGlassesClose === 'function') window.beforeGlassesClose(); } catch (e) {}
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    try { window.close(); } catch (e) {}
    setTimeout(() => {
      closing = false;
      if (document.hidden) return;   // it closed (or is closing)
      const d = depth();
      if (d > 0) {   // undo every screen opened since the app started; the app's own Back handling shows its first screen
        const once = () => { window.removeEventListener('popstate', once); setTimeout(showLeave, 120); };
        window.addEventListener('popstate', once);
        H.go(-d);
        setTimeout(() => { window.removeEventListener('popstate', once); showLeave(); }, 900);
      } else showLeave();
    }, 2500);
  };

  function make(corner, short) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gx-close' + (corner ? ' gx-corner' : '');
    b.textContent = short ? '✕' : '✕ Close';
    b.setAttribute('aria-label', 'Close the app');
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); window.glassesClose(); });
    return b;
  }
  const list = v => (v || '').split(',').map(x => x.trim()).filter(Boolean);
  const allShort = !!me.dataset.short;
  function addTo(sel, corner, short) {
    document.querySelectorAll(sel).forEach(host => { if (!host.querySelector(':scope > .gx-close')) host.appendChild(make(corner, short)); });
  }
  function place() {
    list(me.dataset.corner).forEach(sel => addTo(sel, true, allShort));
    list(me.dataset.into).forEach(sel => addTo(sel, false, allShort));
    list(me.dataset.intoShort).forEach(sel => addTo(sel, false, true));   // ✕ only, for button rows and header bars
  }
  // Some apps rebuild a row's buttons (e.g. a reading screen); put the ✕ back whenever that happens.
  let queued = false;
  function watch() {
    place();
    new MutationObserver(() => { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; place(); }); })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
})();
