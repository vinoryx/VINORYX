/* Presentation-only adapter for the retained R5.10.25 Queue runtime.
 * Existing capture, detector, delivery, pairing, storage and native controls
 * stay mounted in the same iframe. Nothing starts automatically.
 */
(function vinoryxQueueCompactBridge() {
  'use strict';
  if (globalThis.VXQueueCompactBridge) return;
  const mounted = new WeakMap();
  const css = `
    html[data-vx-queue-theme]{--surface:#222830;--panel-edge:#465361;--muted:#b6c1ce;--subtle:#aab8c6;--accent:#8bb8d9;background:#171c23;color:#edf3fb;color-scheme:dark;font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
    html[data-vx-queue-theme] body{background:#171c23;color:#edf3fb}
    html[data-vx-queue-theme] .command{background:#222830;border-color:#465361;border-radius:7px}
    html[data-vx-queue-theme] :is(.panel,.checks){border-radius:7px}
    html[data-vx-queue-theme] :is(button,input,select){background:#293340;color:#edf3fb;border-color:#536170;border-radius:5px}
    html[data-vx-queue-theme] :is(button,input,select):disabled{opacity:.55}
    html[data-vx-queue-theme] :is(.primary,.connect){background:#2d648c;color:white;border-color:#769bb9}
    html[data-vx-queue-theme] :is(.field-name,#statusDetail,#watchNext,.hint,.metric,.section-intro){color:#b6c1ce}
    html[data-vx-queue-theme=light]{--surface:#f8fafc;--panel-edge:#aab8c6;--muted:#465d73;--subtle:#52697f;--accent:#326b9b;background:#edf2f6;color:#12283c;color-scheme:light}
    html[data-vx-queue-theme=light] body{background:#edf2f6;color:#12283c}
    html[data-vx-queue-theme=light] :is(.command,.panel,.checks){background:#f8fafc;border-color:#aab8c6;color:#12283c}
    html[data-vx-queue-theme=light] :is(button,input,select){background:#e8eef4;color:#12283c;border-color:#aab8c6}
    html[data-vx-queue-theme=light] :is(.primary,.connect){background:#326b9b;color:white;border-color:#326b9b}
    html[data-vx-queue-theme=light] :is(.field-name,#statusDetail,#watchNext,.hint,.metric,.section-intro,.fold-body,.mode,.phone-help,.local-only,.check,.ring-volume,.delivery,.log){color:#465d73}
    #vxQueueCompactPanel{display:none}
    body.vx-queue-compact{overflow:hidden!important;min-height:0!important}
    body.vx-queue-compact>.topbar,body.vx-queue-compact>main{visibility:hidden!important;pointer-events:none!important}
    body.vx-queue-compact #vxQueueCompactPanel{position:fixed;inset:0;display:flex;flex-direction:column;justify-content:space-between;gap:7px;padding:8px;background:#171c23;color:#edf3fb;font:400 11px/1.35 system-ui,-apple-system,"Segoe UI",Arial,sans-serif}
    #vxQueueCompactPanel .vx-queue-status{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:9px;align-items:center;background:#222830;border-radius:6px;padding:7px 8px;min-height:50px}
    #vxQueueCompactPanel .vx-queue-status-copy{min-width:0;padding-left:16px;position:relative}
    #vxQueueCompactPanel .vx-queue-status-copy .status-dot{position:absolute;left:0;top:4px;width:7px;height:7px;margin:0;box-shadow:none}
    #vxQueueCompactPanel strong{display:block;font-size:12px;font-weight:650;line-height:1.2}
    #vxQueueCompactPanel p{margin:4px 0 0;max-width:100%;font-size:10px;line-height:1.25;color:#b6c1ce;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    #vxQueueCompactPanel .vx-queue-actions,#vxQueueCompactPanel .vx-queue-footer{display:flex;gap:6px;align-items:center;min-width:0}
    #vxQueueCompactPanel button{font:600 10px/1.2 system-ui,sans-serif;min-height:27px;padding:5px 7px;white-space:nowrap;box-shadow:none}
    #vxQueueCompactPanel .vx-queue-footer>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;font-size:10px;color:#b6c1ce}
    #vxQueueCompactRestore{margin-left:auto}
    html[data-vx-queue-theme=light] body.vx-queue-compact #vxQueueCompactPanel{background:#f8fafc;color:#12283c}
    html[data-vx-queue-theme=light] #vxQueueCompactPanel .vx-queue-status{background:#e8eef4}
    html[data-vx-queue-theme=light] #vxQueueCompactPanel :is(p,.vx-queue-footer>span){color:#465d73}
    @media(max-width:390px){#vxQueueCompactPanel .vx-queue-status{gap:5px;padding:6px}#vxQueueCompactPanel .vx-queue-actions{gap:3px}#vxQueueCompactPanel button{padding:5px;font-size:9px}#vxQueueCompactPanel .vx-queue-footer{gap:4px}}
  `;
  function mount(frame, onExpand) {
    let doc, win;
    try { doc = frame.contentDocument; win = frame.contentWindow; }
    catch (_) { return null; }
    // Reading the embedded document is permitted only by the browser's normal
    // same-origin checks. An inaccessible frame falls back to its full UI.
    if (!doc?.body || !win || !doc.getElementById('statusText') || !doc.getElementById('arm') || !doc.getElementById('stop')) return null;
    if (win.VXQueueControl?.compact && win.VXQueueControl.theme) {
      const runtime = win.VXQueueControl;
      return Object.freeze({
        setCompact: compact => runtime.compact(Boolean(compact)),
        setTheme: theme => runtime.theme(theme),
        refresh() {}
      });
    }
    const previous = mounted.get(frame);
    if (previous?.document === doc) return previous.api;
    previous?.observer?.disconnect();
    const style = doc.createElement('style'); style.id = 'vxQueueCompactStyles'; style.textContent = css; doc.head.append(style);
    const panel = doc.createElement('section'); panel.id = 'vxQueueCompactPanel'; panel.setAttribute('aria-label', 'Queue monitor');
    panel.innerHTML = '<div class="vx-queue-status"><div class="vx-queue-status-copy"><span class="status-dot" aria-hidden="true"></span><strong role="status"></strong><p></p></div><div class="vx-queue-actions"></div></div><div class="vx-queue-footer"><span></span></div>';
    const status = panel.querySelector('strong'), detail = panel.querySelector('p'), dot = panel.querySelector('.status-dot');
    const actions = panel.querySelector('.vx-queue-actions'), footer = panel.querySelector('.vx-queue-footer'), capture = footer.querySelector('span');
    const nativeButtons = [];
    function proxy(id, label, host) {
      const button = doc.createElement('button'); button.type = 'button'; button.textContent = label;
      button.dataset.vxQueueNative = id;
      button.addEventListener('click', () => {
        const native = doc.getElementById(id);
        if (native && !native.disabled) native.click();
        refresh();
      });
      host.append(button); nativeButtons.push({id, button, label}); return button;
    }
    proxy('arm', 'Start watching', actions);
    proxy('stop', 'Stop capture', actions);
    proxy('silenceChime', 'Acknowledge sound', footer);
    const restore = doc.createElement('button'); restore.id = 'vxQueueCompactRestore'; restore.type = 'button'; restore.textContent = 'Restore';
    restore.setAttribute('aria-label', 'Open Queue settings');
    restore.addEventListener('click', () => { if (typeof onExpand === 'function') onExpand(); });
    footer.append(restore); doc.body.append(panel);
    function refresh() {
      status.textContent = doc.getElementById('statusText')?.textContent || 'Not watching';
      detail.textContent = doc.getElementById('statusDetail')?.textContent || 'Choose a source in Open settings.';
      detail.title = detail.textContent;
      dot.className = doc.getElementById('statusDot')?.className || 'status-dot';
      const health = doc.getElementById('captureHealth')?.textContent || 'Not connected';
      const change = doc.getElementById('change')?.textContent || '';
      capture.textContent = health + (change && change !== '—' ? ' · ' + change : '');
      for (const item of nativeButtons) {
        const native = doc.getElementById(item.id); item.button.disabled = !native || !!native.disabled;
        if (item.id === 'arm') item.button.textContent = native?.textContent || item.label;
      }
    }
    const observer = typeof win.MutationObserver === 'function' ? new win.MutationObserver(refresh) : null;
    for (const id of ['statusText','statusDetail','statusDot','captureHealth','change','arm','stop','silenceChime']) {
      const native = doc.getElementById(id);
      if (native) observer?.observe(native, {childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','class']});
    }
    const api = Object.freeze({
      setCompact(compact) { doc.body.classList.toggle('vx-queue-compact', !!compact); refresh(); },
      setTheme(theme) { doc.documentElement.dataset.vxQueueTheme = theme === 'light' ? 'light' : 'dark'; },
      refresh,
    });
    mounted.set(frame, {document:doc, observer, api}); refresh(); return api;
  }
  globalThis.VXQueueCompactBridge = Object.freeze({mount});
})();
