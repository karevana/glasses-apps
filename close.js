/* Shared "✕ Close" for Karen's glasses web apps: leave the app and go back to the glasses' main menu.
 *
 * Add to an app (after its own <script>, before </body>):
 *   <script src="../close.js" data-corner="#home"></script>       a small button in the top-right corner of that screen
 *   <script src="../close.js" data-into="#home .top"></script>    the button added at the end of that row
 *   data-short="1"  shows just "✕" (for tight rows)
 * Several selectors may be given, comma separated (one button per screen).
 *
 * The button is a normal <button> inside the screen, so the app's own D-pad / arrow-key handling reaches it, and pinch presses it.
 * Web apps can't always close themselves. If the page is still showing after trying, it says how to leave with swipes.
 * Before closing it calls window.beforeGlassesClose() if the app defines it (e.g. to stop reading aloud or save).
 */
(function () {
  const me = document.currentScript;
  const css = `
    .gx-close { font: inherit; font-weight: 700; color: #cfd6da; background: #141414; border: calc(var(--u, 6px) * .5) solid #3a3a3a;
      border-radius: calc(var(--u, 6px) * 2.5); padding: calc(var(--u, 6px) * 1.2) calc(var(--u, 6px) * 2.4); font-size: calc(var(--u, 6px) * 3.6);
      line-height: 1.2; white-space: nowrap; flex: none; cursor: pointer; width: auto; min-width: 0; margin: 0; }
    .gx-close.gx-corner { position: absolute; top: calc(var(--u, 6px) * 2.5); right: calc(var(--u, 6px) * 2.5); z-index: 5; }
    .gx-close:focus { outline: none; border-color: var(--focus, #ffd400); box-shadow: 0 0 0 calc(var(--u, 6px) * .6) var(--focus, #ffd400); color: #fff; }
    .gx-toast { position: fixed; left: calc(var(--u, 6px) * 4); right: calc(var(--u, 6px) * 4); bottom: calc(var(--u, 6px) * 4); z-index: 99;
      background: #1a1a1a; color: #fff; border: calc(var(--u, 6px) * .5) solid #ffb627; border-radius: calc(var(--u, 6px) * 2.5);
      padding: calc(var(--u, 6px) * 3); font: inherit; font-size: calc(var(--u, 6px) * 4.4); line-height: 1.35; text-align: center; display: none; }
    .gx-toast.on { display: block; }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  let toastEl, toastT;
  function toast(text, ms) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'gx-toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = text; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), ms || 12000);
  }

  window.glassesClose = function () {
    try { if (typeof window.beforeGlassesClose === 'function') window.beforeGlassesClose(); } catch (e) {}
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    try { window.close(); } catch (e) {}
    setTimeout(() => {
      if (document.hidden) return;   // it closed
      toast('To get back to the main menu: swipe back, then swipe back once more.');
    }, 400);
  };

  function make(corner) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'gx-close' + (corner ? ' gx-corner' : '');
    b.textContent = me.dataset.short ? '✕' : '✕ Close';
    b.setAttribute('aria-label', 'Close the app and go back to the main menu');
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
