/* Shared "✕ Close" for Karen's glasses web apps: get back to the glasses' main menu.
 *
 * What the glasses allow (found 2026-12-11): a web app can't close itself. window.close() makes the glasses
 * RESTART the app, and the only way out to the main menu is the glasses' own Back gesture from the app's first screen
 * (Meta: "the native shell integrates with standard browser history").
 * So ✕ Close jumps straight back to the app's first screen (undoing every screen opened since), stops read-aloud,
 * and shows "Swipe back once to go to the main menu". One swipe then leaves the app, from anywhere.
 *
 * Load it in <head>, before the app's own script, so it can count the screens the app opens:
 *   <script src="../close.js" data-corner="#home"></script>       a small button in the top-right corner of that screen
 *   <script src="../close.js" data-into="#home .top"></script>    the button added at the end of that row
 *   data-short="1"  shows just "✕" (for tight rows)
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

  window.glassesClose = function () {
    try { if (typeof window.beforeGlassesClose === 'function') window.beforeGlassesClose(); } catch (e) {}
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    const d = depth();
    if (d > 0) {   // undo every screen opened since the app started; the app's own Back handling shows its first screen
      const once = () => { window.removeEventListener('popstate', once); setTimeout(showLeave, 120); };
      window.addEventListener('popstate', once);
      H.go(-d);
      setTimeout(() => { window.removeEventListener('popstate', once); showLeave(); }, 900);   // in case no popstate arrives
    } else showLeave();
  };

  function make(corner) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gx-close' + (corner ? ' gx-corner' : '');
    b.textContent = me.dataset.short ? '✕' : '✕ Close';
    b.setAttribute('aria-label', 'Close: back to the main menu');
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); window.glassesClose(); });
    return b;
  }
  function place() {
    (me.dataset.corner || '').split(',').map(s => s.trim()).filter(Boolean).forEach(sel => {
      const host = document.querySelector(sel); if (host && !host.querySelector(':scope > .gx-close')) host.appendChild(make(true));
    });
    (me.dataset.into || '').split(',').map(s => s.trim()).filter(Boolean).forEach(sel => {
      const host = document.querySelector(sel); if (host && !host.querySelector(':scope > .gx-close')) host.appendChild(make(false));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', place); else place();
})();
