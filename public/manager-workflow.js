// Manager-only Queue and Darwin shortcuts. Native audit issues already know how to focus their fields.
export function queueAppearance(label, state = null) {
  const native = String(label || '').replace(/^Queue(?: Alert)?\s*·\s*/i, '').trim();
  const result = (text, tone, detail = native) => ({text, tone, detail});
  if (/rehearsal/i.test(native)) return result('Queue rehearsal', 'idle');
  if (/cannot start/i.test(native)) return result('Queue cannot start', 'attention');
  if (/background limited/i.test(native) || state?.health === 'background-limited') return result('Queue background limited', 'attention');
  if (/owner unavailable/i.test(native)) return result('Queue monitor unavailable', 'attention');
  if (/reconnect capture/i.test(native) || (state?.armed && state.capture === false)) return result('Queue needs screen', 'attention');
  if (/confirm area/i.test(native)) return result('Queue needs area', 'attention');
  if (/waiting for screen/i.test(native)) return result('Queue waiting for screen', 'attention');
  if (/capture needs attention|capture recovery/i.test(native) || (state?.armed && state.sourceLive === false)) return result('Queue capture interrupted', 'attention');
  if (state?.armed && typeof state.frameAge === 'number' && state.frameAge > 10000) return result('Queue frames delayed', 'attention', 'The queue monitor has received no fresh frame for over ten seconds.');
  if (/preparing to watch/i.test(native)) return result('Queue settling', 'pending');
  if (/^queue alert$/i.test(native)) return result('Queue alert', 'attention');
  if (/^watching$/i.test(native)) {
    if (state?.armed === true && state.capture === true && state.sourceLive === true && state.health === 'watching' && Number.isFinite(state.frameAge)) return result('Queue watching', 'watching');
    return result('Queue status unknown', 'idle', 'Waiting for live capture and a current processed frame.');
  }
  if (/paused/i.test(native)) return result('Queue paused', 'idle');
  if (/disconnected/i.test(native)) return result('Queue disconnected', 'attention');
  if (/stopped/i.test(native)) return result('Queue stopped', 'idle');
  if (/ready for setup/i.test(native)) return result('Queue not watching', 'idle');
  return result('Queue status unknown', 'idle', 'Open Queue Alert to check the screen source.');
}

export function screenshotAppearance({source = '', busy = false, decision = false, status = '', issues = null, issueCount = null, storeReview = ''} = {}) {
  const result = (text, tone, detail, action) => ({text, tone, detail, action});
  if (decision) return result('Confirm screenshot deal', 'attention', 'Compare the screenshot with this deal before choosing how to import it.', 'decision');
  if (busy) return result('Reading screenshot…', 'pending', 'The current import is still processing.', 'status');
  if (/no screenshot found|clipboard access was blocked|click-to-paste is unavailable|could not (?:read|import)|import failed|could not complete|screenshot not applied|screenshot could not be pasted/i.test(status)) {
    return result('Screenshot needs attention', 'attention', status, 'status');
  }
  if (!/darwin|screenshot|ocr/i.test(source)) return result('No screenshot imported', 'idle', 'Paste or choose a screenshot to start a local read.', 'paste');
  if (storeReview) return result('Review screenshot store', 'attention', storeReview, 'store');
  const corrections = issueCount ?? (Array.isArray(issues) ? issues.length : null);
  if (corrections > 0) {
    const first = issues?.[0]?.message || 'Open the presentation checks.';
    const text = corrections + (corrections === 1 ? ' deal check' : ' deal checks');
    const label = 'Review ' + source + ' · ' + text;
    return {...result(text, 'attention', label + '. ' + first + ' Open the first correction.', 'checks'), label};
  }
  return result('View screenshot checks', 'neutral', source + ' · Open the deal’s presentation checks.', 'checks');
}

const staffCss = `
  #vxPolishRail {display:flex;align-items:center;flex-wrap:wrap;gap:4px 7px;min-width:0;max-width:100%;font:500 12px/1.25 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  html body.vx-private header :is(#vxPolishRail,#vxCommandToolActions,#vxHeaderStatus) .vx-polish-status {display:inline-flex!important;align-items:center;gap:6px;min-height:25px!important;height:auto!important;width:auto!important;max-width:100%;margin:0!important;padding:3px 9px!important;border:1px solid var(--vx-theme-border,#52667a)!important;border-radius:16px!important;background:var(--vx-theme-field,#263443)!important;color:var(--vx-theme-text,#f1f6fc)!important;font:600 12px/1.25 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif!important;letter-spacing:0!important;box-shadow:none!important;text-transform:none!important;cursor:pointer}
  :is(#vxPolishRail,#vxCommandToolActions,#vxHeaderStatus) .vx-polish-status::before {content:"";display:block;width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:#95a5b3}
  :is(#vxPolishRail,#vxCommandToolActions,#vxHeaderStatus) .vx-polish-status[data-tone=watching]::before {background:#00aeef;box-shadow:0 0 0 2px #00a8e42a}
  :is(#vxPolishRail,#vxCommandToolActions,#vxHeaderStatus) .vx-polish-status[data-tone=attention]::before {background:#e8a63b}
  :is(#vxPolishRail,#vxCommandToolActions,#vxHeaderStatus) .vx-polish-status[data-tone=pending]::before {background:transparent;border:1.5px solid #65b9de;box-sizing:border-box}
  :is(#vxPolishRail,#vxCommandToolActions,#vxHeaderStatus) .vx-polish-status:focus-visible {outline:2px solid #22baff!important;outline-offset:2px}
`;

function style(doc, id, source) {
  if (doc.getElementById(id)) return;
  const node = doc.createElement('style');
  node.id = id;
  node.textContent = source;
  doc.head.append(node);
}

function readScreenshot(doc) {
  const source = typeof v34Deal === 'undefined' ? '' : v34Deal.source;
  const busy = doc.getElementById('vxPasteScreenshot')?.getAttribute('aria-busy') === 'true' || (typeof v34Reading !== 'undefined' && v34Reading) || (typeof v59QC !== 'undefined' && v59QC.importBusy);
  const decision = doc.getElementById('vxImportDecision');
  // Read the same actionable fields the manager can see, excluding the optional
  // Other details list. The native checker already applies deal and package rules.
  const audit = doc.getElementById('v52Audit');
  const heading = audit?.querySelector('.vx-checks-toggle span, b')?.textContent || '';
  const issueCount = Number(heading.match(/(\d+) corrections?\b/i)?.[1] || 0);
  const first = audit?.querySelector('.v59-cleanup-issue');
  const issues = first ? [{message:first.textContent.trim()}] : null;
  const identity = doc.querySelector('#vxDealerIdentityPanel [data-vx-dealer-status]')?.textContent || '';
  const storeReview = /not confirmed|disagree|no exact|needs confirmation/i.test(identity) ? identity : '';
  return screenshotAppearance({source, busy, issues, issueCount, storeReview, decision:!!decision && !decision.hidden,
    status:doc.getElementById('vxDealSessionStatus')?.textContent || ''});
}

function readQueue(doc) {
  const frame = doc.getElementById('vxWorkspaceQueueFrame');
  const outer = doc.getElementById('vxWorkspaceQueueStatus')?.textContent;
  if (!frame) return queueAppearance(/Ready for setup|Stopped|Paused/i.test(outer || '') ? outer : 'unknown');
  try {
    const state = frame.contentWindow?.VXQueueControl?.state();
    const native = frame.contentDocument?.getElementById('statusText')?.textContent;
    if (!state || !native) return queueAppearance('unknown');
    // The frame owns truth about capture. Its parent also reports alert and rehearsal.
    if (native === 'Watching') {
      const detail = frame.contentDocument.getElementById('statusDetail')?.textContent || '';
      if (/Queue activity detected/i.test(detail)) return queueAppearance('Queue alert', state);
      if (/Queue Alert · (Queue alert|Rehearsal)$/i.test(outer || '')) return queueAppearance(outer, state);
    }
    return queueAppearance(native, state);
  } catch { return queueAppearance('unknown'); }
}

function focusArea(doc, id) {
  const node = doc.getElementById(id);
  if (!node) return;
  if (!globalThis.VXManagerLayout?.jump?.(doc, id)) {
    node.scrollIntoView({block:'center'});
    if (!node.hasAttribute('tabindex')) node.tabIndex = -1;
    node.focus({preventScroll:true});
  }
}

function useScreenshotControl(doc) {
  const {action} = readScreenshot(doc);
  if (action === 'paste') { doc.getElementById('vxPasteScreenshot')?.click(); return; }
  if (action === 'decision') { focusArea(doc, 'vxImportDecision'); return; }
  if (action === 'store') { focusArea(doc, 'vxDealerIdentityPanel'); return; }
  if (action === 'status') { focusArea(doc, 'vxDealSessionStatus'); return; }
  const toggle = doc.querySelector('#v52Audit .vx-checks-toggle');
  if (toggle?.getAttribute('aria-expanded') === 'false') toggle.click();
  const correction = doc.querySelector('#v52Audit .v59-cleanup-issue');
  if (correction) correction.click();
  else focusArea(doc, 'v52Audit');
}

function mount(doc) {
  let staff, frame, staffObserver;
  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    queueMicrotask(() => {queued = false; render();});
  }
  function bindStaff() {
    const node = doc.getElementById('vxControllerFrame');
    if (node !== frame) {
      frame?.removeEventListener('load', schedule);
      frame = node;
      frame?.addEventListener('load', schedule);
    }
    const current = frame?.contentDocument;
    if (staff === current) return;
    staffObserver?.disconnect();
    staff = current;
    if (!staff?.head || !staff.body) return;
    style(staff, 'vxOwnerWorkflowStaffCss', staffCss);
    staffObserver = new MutationObserver(schedule);
    staffObserver.observe(staff.body, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['hidden','aria-busy']});
  }
  function statusButton(rail, id, data, click) {
    let button = staff.getElementById(id);
    if (!data) {button?.remove();return;}
    if (!button) {
      button = staff.createElement('button');button.id = id;button.type = 'button';button.className = 'vx-polish-status';
      button.addEventListener('click', click);rail.append(button);
    }
    if (button.textContent !== data.text) button.textContent = data.text;
    if (data.label && button.getAttribute('aria-label') !== data.label) button.setAttribute('aria-label', data.label);
    if (!data.label && button.hasAttribute('aria-label')) button.removeAttribute('aria-label');
    if (button.title !== data.detail) button.title = data.detail;
    if (button.dataset.tone !== data.tone) button.dataset.tone = data.tone;
  }

  function render() {
    bindStaff();
    const bar = staff?.getElementById('vxManagerCapture');
    if (bar) {
      let rail = staff.getElementById('vxPolishRail');
      if (!rail) {
        rail = staff.createElement('span');
        rail.id = 'vxPolishRail';
        bar.append(rail);
      }
      const queue = readQueue(staff);
      const status = queue.text.slice('Queue '.length);
      const tools = staff.getElementById('vxCommandToolActions') || rail;
      statusButton(tools, 'vxPolishQueue', {
        ...queue, text: 'Queue Alert · ' + status, label: 'Open Queue Alert · ' + status
      }, () => (staff.getElementById('vxWorkspaceQueue') || staff.getElementById('vxOpenQueueAlert'))?.click());
      const queueButton = staff.getElementById('vxPolishQueue');
      if (queueButton && queueButton.parentElement !== tools) tools.prepend(queueButton);
      statusButton(rail, 'vxPolishCapture', readScreenshot(staff), () => useScreenshotControl(staff));
      const captureStatus = staff.getElementById('vxPolishCapture');
      const statusLine = staff.body.classList.contains('vx-manager-command') && staff.getElementById('vxHeaderStatus');
      if (captureStatus && statusLine && captureStatus.parentElement !== statusLine) statusLine.prepend(captureStatus);
    }

  }
  const rootObserver = new MutationObserver(() => {
    if (doc.getElementById('vxControllerFrame') !== frame) schedule();
  });
  rootObserver.observe(doc.body, {subtree:true, childList:true});
  doc.addEventListener('visibilitychange', schedule);
  // The native Queue owns its detector and timers. This only reads freshness
  // while the Manager status is visible; it never starts or stops capture.
  const refresh = setInterval(() => {
    if (!doc.hidden && staff?.getElementById('vxPolishQueue')) schedule();
  }, 1800);
  doc.defaultView.addEventListener('pagehide', event => {
    if (event.persisted) return;
    clearInterval(refresh);
    rootObserver.disconnect();
    staffObserver?.disconnect();
    frame?.removeEventListener('load', schedule);
    doc.removeEventListener('visibilitychange', schedule);
  });
  render();
}

if (typeof document !== 'undefined' && document.body) mount(document);
