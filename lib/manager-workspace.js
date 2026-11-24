/* Manager Home. Queue stays in one permanent inline iframe and starts only
 * through the embedded app's own controls.
 * Follow-ups stay in account-scoped browser storage; calendar export is explicit.
 */
(function vinoryxManagerWorkspace() {
  'use strict';
  if (globalThis.VXManagerWorkspace) { globalThis.VXManagerWorkspace.mount(); return; }

  const rawNamespace = '__VINORYX_ACCOUNT_NAMESPACE__';
  const namespace = rawNamespace.startsWith('__VINORYX_') ? 'local-owner' : rawNamespace;
  const views = new WeakMap();
  const queueStates = Object.freeze({
    setup: 'Ready for setup', settling: 'Preparing to watch', watching: 'Watching', alert: 'Queue alert',
    rehearsal: 'Rehearsal', paused: 'Paused', disconnected: 'Disconnected',
    stopped:'Stopped', 'needs-source':'Armed · reconnect capture', 'needs-area':'Armed · confirm area',
    recovering:'Armed · capture recovery', 'background-limited':'Armed · background limited',
    'needs-owner':'Armed · monitoring owner unavailable',
  });
  const encoder = new TextEncoder();
  const css = `
    body.vx-private #v46ManagerPayments.vx-workspace-host{flex-wrap:wrap!important;row-gap:6px!important}
    body.vx-private #vxManagerWorkspaceToolbar{display:flex!important;align-items:center!important;gap:7px!important;flex-wrap:wrap!important;flex:1 0 100%;width:100%;padding:7px 0 0;margin:0;border-top:1px solid #40586a}
    body.vx-private #vxManagerWorkspaceToolbar button,body.vx-private #vxManagerWorkspaceToolbar a{display:inline-flex!important;align-items:center!important;justify-content:center;gap:7px;min-height:32px!important;padding:6px 11px!important;font:600 12px/1.4 Arial,sans-serif!important;border:1px solid #668b88!important;background:#253c43!important;color:#d8f3e9!important;border-radius:5px!important;text-decoration:none!important;white-space:nowrap}
    body.vx-private #vxManagerWorkspaceToolbar a{background:#203048!important;border-color:#8198b2!important;color:#f3f6fc!important}
    body.vx-private #vxWorkspaceToolbarStatus{font:500 11px/1.5 Arial,sans-serif;color:#accdc3;margin-left:auto}
    body.vx-private #vxManagerWorkspace{position:relative;display:flex;flex-direction:column;box-sizing:border-box;min-width:0;width:100%;border:1px solid #73958b;border-radius:10px;background:#14242b;color:#ecf5f1;overflow:hidden;font:400 13px/1.5 Arial,sans-serif;color-scheme:dark}
    body.vx-private #vxManagerWorkspace[hidden],body.vx-private #vxManagerWorkspace [hidden]{display:none!important}
    body.vx-private #vxManagerWorkspace *{box-sizing:border-box}
    body.vx-private #vxManagerWorkspace .vx-workspace-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:15px 17px;background:#1d343b;border-bottom:1px solid #3e5a59}
    body.vx-private #vxManagerWorkspace h2{font:700 17px/1.3 Arial,sans-serif!important;margin:0!important;color:#f1f8f5!important}
    body.vx-private #vxManagerWorkspace .vx-workspace-private{font:500 10px/1.5 Arial,sans-serif;color:#a7c7ba;margin-top:3px}
    body.vx-private #vxManagerWorkspace button{font:600 12px/1.4 Arial,sans-serif!important;border:1px solid #557b74!important;border-radius:5px!important;background:#294a48!important;color:#e6f6ed!important;padding:7px 10px!important;cursor:pointer}
    body.vx-private #vxManagerWorkspace button:hover{background:#355e57!important;border-color:#8bb5a5!important}
    body.vx-private #vxManagerWorkspace button:disabled{opacity:.6;cursor:wait}
    body.vx-private #vxManagerWorkspace :focus-visible{outline:2px solid #b7ecd1!important;outline-offset:3px!important}
    body.vx-private #vxManagerWorkspace .vx-workspace-tabs{display:flex;gap:6px;padding:10px 16px;background:#172e33;border-bottom:1px solid #3e5a59}
    body.vx-private #vxManagerWorkspace .vx-workspace-tabs button[aria-selected=true]{background:#d2f0df!important;color:#173d2d!important;border-color:#d2f0df!important}
    body.vx-private #vxWorkspaceQueuePanel,body.vx-private #vxWorkspaceFollowupsPanel{min-height:0;overflow:auto;overscroll-behavior:contain;flex:1}
    body.vx-private #vxWorkspaceQueuePanel{display:flex;flex-direction:column}
    body.vx-private #vxWorkspaceQueueHelp{padding:12px 17px;margin:0;color:#b7d2c6;font:400 11px/1.6 Arial,sans-serif}
    body.vx-private #vxWorkspaceQueueStatus{padding:9px 17px;margin:0;border-top:1px solid #34544a;border-bottom:1px solid #34544a;color:#d3f0df;font:600 12px/1.5 Arial,sans-serif;background:#172e2b}
    body.vx-private #vxWorkspaceQueueFrameHost{flex:1;min-height:290px;display:flex;background:var(--vx-theme-bg,#171c23)}
    body.vx-private #vxWorkspaceQueueFrame{display:block;width:100%;height:650px;min-height:360px;border:0;flex:1;background:var(--vx-theme-bg,#171c23)}
    body.vx-private #vxManagerWorkspace .vx-workspace-fallback{padding:9px 17px;background:#172e2b;color:#a8d9c6;font-size:11px;text-decoration:underline;text-underline-offset:3px}
    body.vx-private #vxWorkspaceFollowupsPanel{padding:17px}
    body.vx-private #vxWorkspaceFollowupsPanel>p{margin:0 0 14px;color:#b7d2c6;font:400 12px/1.6 Arial,sans-serif}
    body.vx-private #vxFollowupForm{display:grid;gap:12px;margin:0;padding:0}
    body.vx-private #vxFollowupForm label{display:grid;gap:5px;color:#d4e7df;font:600 12px/1.5 Arial,sans-serif}
    body.vx-private #vxFollowupForm input:not([type=checkbox]),body.vx-private #vxFollowupForm textarea{display:block;width:100%;min-width:0!important;max-width:100%!important;min-height:37px!important;padding:8px 9px!important;background:#1f363e!important;border:1px solid #60817b!important;border-radius:5px!important;color:#f2faf5!important;font:400 13px/1.5 Arial,sans-serif!important;box-shadow:none!important}
    body.vx-private #vxFollowupForm textarea{resize:vertical;min-height:72px!important}
    body.vx-private #vxFollowupForm .vx-followup-alarm{display:flex;align-items:center;gap:8px;font-weight:400;font-size:11px}
    body.vx-private #vxFollowupForm input[type=checkbox]{width:16px!important;height:16px!important;margin:0!important;accent-color:#95d4b4}
    body.vx-private #vxFollowupForm small{font:400 10px/1.5 Arial,sans-serif;color:#9bbcb0}
    body.vx-private #vxFollowupForm [aria-invalid=true]{border-color:#efad96!important;outline:1px solid #efad96!important}
    body.vx-private #vxFollowupSave{justify-self:start;background:#bfe7cf!important;color:#183b2b!important;border-color:#bfe7cf!important}
    body.vx-private #vxFollowupMessage{margin:13px 0 0;min-height:1.5em;font:400 11px/1.6 Arial,sans-serif;color:#c8ebd7;white-space:pre-line}
    body.vx-private #vxFollowupMessage[data-error=true]{color:#ffc4ad}
    body.vx-private #vxFollowupUndoRow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:10px 0;padding:10px;border:1px solid #426b5c;border-radius:5px;background:#1a332c}
    body.vx-private #vxFollowupUndoRow span{font-size:11px;color:#c7e3d3}
    body.vx-private #vxFollowupLists{margin-top:21px}
    body.vx-private #vxFollowupLists h3{font:700 12px/1.5 Arial,sans-serif!important;color:#d4e9dd!important;margin:20px 0 8px!important;letter-spacing:.02em}
    body.vx-private #vxFollowupLists .vx-followup-empty{color:#94b5a8;font-size:11px;margin:8px 0}
    body.vx-private #vxFollowupLists ul{list-style:none;padding:0;margin:0;display:grid;gap:9px}
    body.vx-private #vxFollowupLists li{border:1px solid #3f6157;border-radius:6px;padding:11px;background:#1a302f}
    body.vx-private #vxFollowupLists li[data-overdue=true]{border-color:#a68b60;background:#33352b}
    body.vx-private #vxFollowupLists strong{display:block;font:600 13px/1.5 Arial,sans-serif;color:#eff8f2;overflow-wrap:anywhere}
    body.vx-private #vxFollowupLists time{display:block;color:#b9d7c5;font:400 11px/1.5 Arial,sans-serif;margin-top:4px}
    body.vx-private #vxFollowupLists .vx-followup-notes{white-space:pre-wrap;overflow-wrap:anywhere;color:#b5cfc0;font:400 11px/1.6 Arial,sans-serif;margin:8px 0 0}
    body.vx-private #vxFollowupLists .vx-followup-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    body.vx-private #vxFollowupLists .vx-followup-actions button{font-size:10px!important;padding:5px 8px!important}
    @media(max-width:740px){body.vx-private #vxManagerWorkspace .vx-workspace-head{padding:10px}body.vx-private #vxManagerWorkspace h2{font-size:15px!important}body.vx-private #vxWorkspaceFollowupsPanel{padding:13px}body.vx-private #vxWorkspaceToolbarStatus{margin-left:0;flex-basis:100%}body.vx-private #vxWorkspaceQueueFrame{min-height:260px}}
    body.vx-private #vxManagerWorkspace{background:var(--vx-theme-panel,#18222e);border-color:var(--vx-theme-border,#425569);color:var(--vx-theme-text,#edf3fb)}
    body.vx-private #vxManagerWorkspace .vx-workspace-head,body.vx-private #vxManagerWorkspace .vx-workspace-tabs,body.vx-private #vxWorkspaceQueueStatus{background:var(--vx-theme-field,#222f3e);border-color:var(--vx-theme-border,#425569)}
    body.vx-private #vxManagerWorkspace .vx-workspace-head{padding:9px 12px}
    body.vx-private #vxManagerWorkspace .vx-workspace-private{color:var(--vx-theme-muted,#adbed1)}
    body.vx-private #vxManagerWorkspace h2{color:var(--vx-theme-text,#edf3fb)!important}
    body.vx-private #vxManagerWorkspace button{background:var(--vx-theme-field,#253448)!important;border-color:var(--vx-theme-border,#536a82)!important;color:var(--vx-theme-text,#edf3fb)!important}
    body.vx-private #vxManagerWorkspace.vx-queue-expanded #vxWorkspaceQueueFrame{height:760px}
    body.vx-private #vxManagerWorkspace.vx-minimized{--vx-queue-compact-height:128px;height:auto;min-height:166px}
    body.vx-private #vxManagerWorkspace.vx-minimized .vx-workspace-head{padding:4px 8px;min-height:32px;flex-shrink:0}
    body.vx-private #vxManagerWorkspace.vx-minimized h2{font-size:13px!important}
    body.vx-private #vxManagerWorkspace.vx-minimized .vx-workspace-private,body.vx-private #vxManagerWorkspace.vx-minimized .vx-workspace-tabs,body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueueHelp,body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueueStatus,body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueueFallback{display:none!important}
    body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueuePanel{flex:0 0 var(--vx-queue-compact-height);height:var(--vx-queue-compact-height);min-height:var(--vx-queue-compact-height);overflow:visible}
    body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueueFrameHost{flex:0 0 auto}
    body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueueFrame,body.vx-private #vxManagerWorkspace.vx-minimized #vxWorkspaceQueueFrameHost{min-height:var(--vx-queue-compact-height)!important;height:var(--vx-queue-compact-height)!important}
    body.vx-private #vxManagerWorkspace.vx-followups-active #vxWorkspaceQueuePanel{flex:0 0 128px;overflow:hidden;border-bottom:1px solid var(--vx-theme-border,#425569)}
    body.vx-private #vxManagerWorkspace.vx-followups-active #vxWorkspaceQueueHelp,body.vx-private #vxManagerWorkspace.vx-followups-active #vxWorkspaceQueueStatus,body.vx-private #vxManagerWorkspace.vx-followups-active #vxWorkspaceQueueFallback{display:none!important}
    body.vx-private #vxManagerWorkspace.vx-followups-active #vxWorkspaceQueueFrame,body.vx-private #vxManagerWorkspace.vx-followups-active #vxWorkspaceQueueFrameHost{min-height:0!important;height:128px!important}
    body.vx-private[data-vx-theme=light] #vxManagerWorkspace{color-scheme:light}
    body.vx-private[data-vx-theme=light] #vxWorkspaceFollowupsPanel p,body.vx-private[data-vx-theme=light] #vxFollowupForm label,body.vx-private[data-vx-theme=light] #vxWorkspaceQueueHelp,body.vx-private[data-vx-theme=light] #vxWorkspaceQueueStatus{color:#29445e!important}
    body.vx-private[data-vx-theme=light] #vxFollowupForm input:not([type=checkbox]),body.vx-private[data-vx-theme=light] #vxFollowupForm textarea,body.vx-private[data-vx-theme=light] #vxFollowupLists li{background:#f4f7fb!important;color:#14283c!important;border-color:#a6b7c9!important}
    html body.vx-private.vx-deal-desk #vxManagerHome{grid-area:home!important;grid-column:1/-1!important;order:-1!important;display:grid;grid-template-columns:minmax(0,1fr);align-items:start;min-width:0;scroll-margin-top:48px}
    html body.vx-private.vx-deal-desk #vxGoToDeal{position:relative;min-width:0;max-width:100%;margin-inline-start:auto;color:var(--vx-theme-text,#edf3fb)}
    html body.vx-private.vx-deal-desk #vxGoToDeal>summary{cursor:pointer;box-sizing:border-box;font:600 13px/1.3 system-ui,sans-serif;padding:5px 9px;border:1px solid var(--vx-theme-border,#526171);border-radius:6px;background:var(--vx-theme-surface,#253443);color:inherit}
    html body.vx-private.vx-deal-desk #vxGoToDeal>summary:focus-visible{outline:2px solid var(--vx-theme-primary,#83c5ef);outline-offset:1px}
    html body.vx-private.vx-deal-desk #vxGoToDeal .vx-home-summary{position:absolute;inset:auto 0 auto auto;z-index:40;width:min(330px,calc(100vw - 24px));max-height:55vh;overflow:auto;overscroll-behavior:contain;box-sizing:border-box;padding:12px;margin-top:4px;border:1px solid var(--vx-theme-border,#526171);border-radius:8px;background:var(--vx-theme-panel,#222830);color:inherit;box-shadow:0 8px 25px #0004}
    html body.vx-private.vx-deal-desk #vxGoToDeal h2{font:650 15px/1.3 system-ui,sans-serif!important;color:inherit!important;margin:0!important;overflow-wrap:anywhere}
    html body.vx-private.vx-deal-desk #vxHomeDealContext{font:400 13px/1.4 Arial,sans-serif;color:var(--vx-theme-muted,#adbed1);margin:3px 0 9px;overflow-wrap:anywhere}
    html body.vx-private.vx-deal-desk #vxHomeActions,html body.vx-private.vx-deal-desk #vxGoToDeal #vxManagerWorkspaceToolbar{display:flex!important;flex-wrap:wrap;gap:5px!important}
    html body.vx-private.vx-deal-desk #vxGoToDeal #vxManagerWorkspaceToolbar{margin:8px 0 0!important;padding:8px 0 0!important;border:0!important;border-top:1px solid var(--vx-theme-border,#526171)!important}
    html body.vx-private.vx-deal-desk #vxGoToDeal :is(#vxHomeActions button,#vxManagerWorkspaceToolbar button,#vxManagerWorkspaceToolbar a){min-height:30px!important;height:auto!important;padding:5px 8px!important;font:600 12px/1.3 system-ui,sans-serif!important;border-radius:5px}
    html body.vx-private.vx-deal-desk #vxWorkspaceToolbarStatus:empty{display:none}
    html body.vx-private.vx-deal-desk #vxManagerHome #vxManagerWorkspace{grid-column:1;grid-row:1;position:relative!important;inset:auto!important;width:100%!important;max-width:none!important;max-height:none!important;resize:none!important;box-shadow:none!important;background:var(--vx-theme-panel,#18222e)!important;border-color:var(--vx-theme-border,#425569)!important}
    @media(max-width:700px){
      html body.vx-private.vx-deal-desk #vxGoToDeal[open]{flex-basis:100%}
      html body.vx-private.vx-deal-desk #vxGoToDeal .vx-home-summary{position:static;width:100%}
    }
    html body.vx-private.vx-deal-desk #vxWorkspaceQueueHelp{padding:8px 13px;font-size:12px;line-height:1.5}
    html body.vx-private.vx-deal-desk #vxWorkspaceQueueStatus{padding:6px 13px}
    html body.vx-private.vx-deal-desk #vxWorkspaceQueueFallback{padding:8px 13px;border-top:1px solid var(--vx-theme-border,#425569);color:var(--vx-theme-muted,#adbed1);font:400 11px/1.5 Arial,sans-serif}
    html body.vx-private.vx-deal-desk #vxWorkspaceQueueFallback summary{cursor:pointer;font-size:11px!important;padding:0!important;background:transparent!important;border:0!important;color:var(--vx-theme-muted,#adbed1)!important}
    html body.vx-private.vx-deal-desk #vxWorkspaceQueueFallback .vx-workspace-fallback{display:inline-block;padding:3px 0;background:transparent;color:var(--vx-theme-text,#edf3fb)}
    @media(max-width:500px){body.vx-private #vxManagerWorkspace.vx-minimized{--vx-queue-compact-height:150px;min-height:188px}}
    @media(forced-colors:active){body.vx-private #vxManagerWorkspace{border-color:CanvasText}body.vx-private #vxManagerWorkspace button,body.vx-private #vxManagerWorkspaceToolbar a{border-color:ButtonText!important}}
  `;

  function storageKey(account) {
    if (typeof account !== 'string' || !account || account.length > 256) throw new Error('Account storage is unavailable.');
    return 'vinoryx.followups.v1:' + encodeURIComponent(account);
  }
  function isoDate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value)) return false;
    const date = new Date(value);
    return Number.isFinite(date.getTime()) && date.toISOString() === value;
  }
  function parseLocalDateTime(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(value || ''));
    if (!match) throw new Error('Choose a date and local time for this follow-up.');
    const [year, month, day, hour, minute] = match.slice(1).map(Number);
    if (year < 1900 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59)
      throw new Error('Enter a valid date and local time.');
    const date = new Date(0);
    date.setFullYear(year, month - 1, day);
    date.setHours(hour, minute, 0, 0);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day ||
        date.getHours() !== hour || date.getMinutes() !== minute || date.getUTCFullYear() > 9999)
      throw new Error('That local time does not exist. Choose another date or time.');
    return date.toISOString();
  }
  function newId() {
    if (globalThis.crypto?.randomUUID) return 'vx-' + globalThis.crypto.randomUUID();
    if (globalThis.crypto?.getRandomValues) {
      const bytes = new Uint8Array(16); globalThis.crypto.getRandomValues(bytes);
      return 'vx-' + Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    }
    return 'vx-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 14);
  }
  function validateReminder(item) {
    if (!item || !/^vx-[A-Za-z0-9-]{12,100}$/.test(item.id || '') ||
        typeof item.title !== 'string' || !item.title.trim() || item.title.length > 120 ||
        typeof item.notes !== 'string' || item.notes.length > 2000 ||
        !isoDate(item.dueAt) || !isoDate(item.createdAt) || !isoDate(item.updatedAt) ||
        (item.doneAt !== null && !isoDate(item.doneAt)) || typeof item.alarm !== 'boolean' ||
        !Number.isSafeInteger(item.revision) || item.revision < 0)
      throw new Error('This saved follow-up needs review before it can be changed.');
    return {
      id: item.id, title: item.title, notes: item.notes, dueAt: item.dueAt,
      createdAt: item.createdAt, updatedAt: item.updatedAt, doneAt: item.doneAt,
      alarm: item.alarm, revision: item.revision,
    };
  }
  function createReminder(input, now = new Date()) {
    const title = String(input?.title || '').trim();
    const notes = String(input?.notes || '').replace(/\r\n?/g, '\n').trim();
    if (!title) throw new Error('Add a title for the follow-up.');
    if (title.length > 120) throw new Error('Keep the title to 120 characters.');
    if (notes.length > 2000) throw new Error('Keep notes to 2,000 characters.');
    const stamp = now.toISOString();
    return validateReminder({
      id: newId(), title, notes, dueAt: parseLocalDateTime(input.when),
      createdAt: stamp, updatedAt: stamp, doneAt: null, alarm: input.alarm === true, revision: 0,
    });
  }
  function createStore(storage, account) {
    const key = storageKey(account);
    function read() {
      const raw = storage.getItem(key);
      if (!raw) return [];
      let saved;
      try { saved = JSON.parse(raw); } catch (_) { throw new Error('Saved follow-ups could not be read. No changes were made.'); }
      if (saved?.version !== 1 || saved.namespace !== account || !Array.isArray(saved.items))
        throw new Error('Saved follow-ups do not match this account. No changes were made.');
      const items = saved.items.map(validateReminder);
      if (new Set(items.map(item => item.id)).size !== items.length) throw new Error('Saved follow-ups need review. No changes were made.');
      return items;
    }
    function write(items) {
      storage.setItem(key, JSON.stringify({ version: 1, namespace: account, items: items.map(validateReminder) }));
    }
    function add(input) {
      const items = read();
      const reminder = createReminder(input);
      items.push(reminder); write(items); return reminder;
    }
    function done(id, value) {
      const items = read(), index = items.findIndex(item => item.id === id);
      if (index < 0) throw new Error('This follow-up is no longer in the list.');
      const before = items[index], stamp = new Date().toISOString();
      const after = { ...before, doneAt: value ? stamp : null, updatedAt: stamp, revision: before.revision + 1 };
      items[index] = after; write(items); return { kind: 'replace', before, after };
    }
    function remove(id) {
      const items = read(), index = items.findIndex(item => item.id === id);
      if (index < 0) throw new Error('This follow-up is no longer in the list.');
      const before = items[index]; items.splice(index, 1); write(items); return { kind: 'remove', before };
    }
    function undo(change) {
      if (!change?.before) throw new Error('There is no change to undo.');
      const before = validateReminder(change.before), items = read();
      const index = items.findIndex(item => item.id === before.id);
      if (change.kind === 'remove') {
        if (index >= 0) throw new Error('This follow-up has already been restored.');
        items.push(before);
      } else if (change.kind === 'replace') {
        if (index < 0 || JSON.stringify(items[index]) !== JSON.stringify(change.after))
          throw new Error('This follow-up changed elsewhere. Refresh the list before making another change.');
        items[index] = { ...before, updatedAt: new Date().toISOString(), revision: items[index].revision + 1 };
      } else throw new Error('There is no change to undo.');
      write(items);
    }
    return Object.freeze({ key, read, add, done, remove, undo });
  }
  function escapeCalendarText(value) {
    return String(value ?? '').replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
      .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  }
  function foldCalendarLine(line) {
    let result = '', part = '', bytes = 0;
    for (const character of String(line)) {
      const length = encoder.encode(character).length;
      if (bytes + length > 75) { result += part + '\r\n'; part = ' '; bytes = 1; }
      part += character; bytes += length;
    }
    return result + part;
  }
  function calendarDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999)
      throw new Error('The calendar date is outside the supported range.');
    return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  }
  function makeCalendar(reminder, now = new Date()) {
    const item = validateReminder(reminder);
    const end = new Date(new Date(item.dueAt).getTime() + 15 * 60000);
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//VINORYX//Private Follow-ups//EN',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:' + item.id + '@vinoryx.local', 'DTSTAMP:' + calendarDate(now),
      'DTSTART:' + calendarDate(item.dueAt), 'DTEND:' + calendarDate(end),
      'CREATED:' + calendarDate(item.createdAt), 'LAST-MODIFIED:' + calendarDate(item.updatedAt),
      'SEQUENCE:' + item.revision, 'CLASS:PRIVATE', 'STATUS:CONFIRMED', 'TRANSP:TRANSPARENT',
      'SUMMARY:' + escapeCalendarText(item.title),
    ];
    if (item.notes) lines.push('DESCRIPTION:' + escapeCalendarText(item.notes));
    if (item.alarm) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-PT15M',
      'DESCRIPTION:' + escapeCalendarText(item.title), 'END:VALARM');
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.map(foldCalendarLine).join('\r\n') + '\r\n';
  }

  const store = createStore({
    getItem: key => globalThis.localStorage.getItem(key),
    setItem: (key, value) => globalThis.localStorage.setItem(key, value),
  }, namespace);
  function queueAvailable() { return typeof globalThis.VXQueueEmbedded?.html === 'function'; }
  function managerDoc() {
    try { return typeof v38Manager !== 'undefined' && v38Manager && !v38Manager.closed ? v38Manager.document : null; }
    catch (_) { return null; }
  }
  function dealContext() {
    const form = typeof state !== 'undefined' ? state.form : null;
    const deal = typeof v34Deal !== 'undefined' ? v34Deal : null;
    return {
      form, deal,
      key: JSON.stringify([globalThis.VXDealSession?.epoch ?? '', form?.vin || '', form?.darwinStoreId || '', form?.darwinDealNumber || '', form?.stock || '']),
    };
  }
  function sameContext(before, after) { return !!before && before.form === after.form && before.deal === after.deal && before.key === after.key; }
  function message(view, text, error = false) { view.message.textContent = text; view.message.dataset.error = String(error); }
  function clearDraft(view) {
    view.title.value = ''; view.when.value = ''; view.notes.value = ''; view.alarm.checked = false;
    [view.title, view.when, view.notes].forEach(input => input.removeAttribute('aria-invalid'));
  }
  function refreshContext(view, onSubmit = false) {
    const next = dealContext();
    if (sameContext(view.context, next)) return true;
    const dirty = view.title.value || view.when.value || view.notes.value || view.alarm.checked;
    clearDraft(view); view.context = next;
    if (dirty || onSubmit) message(view, 'The deal changed. Start a fresh follow-up for the current deal.', onSubmit);
    return !onSubmit;
  }
  function safeError(error) {
    if (error?.name === 'QuotaExceededError') return 'This browser could not save the reminder. Free some browser storage and try again.';
    if (error?.name === 'SecurityError') return 'This browser is blocking local storage. Allow storage to save follow-ups here.';
    return typeof error?.message === 'string' ? error.message : 'The follow-up could not be saved. Please try again.';
  }
  function element(doc, tag, text, className) {
    const node = doc.createElement(tag); if (text !== undefined) node.textContent = text;
    if (className) node.className = className; return node;
  }
  function createHome(doc) {
    const home=element(doc,'section');home.id='vxManagerHome';home.setAttribute('aria-label','Manager Home');
    home.innerHTML='<details id="vxGoToDeal"><summary id="vxGoToDealLabel">Ready for your next deal</summary><div class="vx-home-summary"><h2 id="vxManagerHomeTitle" hidden></h2><p id="vxHomeDealContext">Paste a screenshot or start a new deal.</p><div id="vxHomeActions" role="group" aria-label="Current deal actions"></div><div id="vxHomeTools"></div></div></details>';
    (doc.querySelector('main')||doc.body).prepend(home);
    const tools=home.querySelector('#vxGoToDeal'), summary=tools.querySelector('summary');
    const actions=tools.querySelector('#vxHomeActions');
    for(const [label,id] of [['Current deal','v59MondayProducts'],['New deal','vxNewDeal'],['Paste screenshot','vxPasteScreenshot'],['Choose file','vxChooseScreenshot'],['Find a saved deal','v49DealNumber'],['Launch presentation','v38ShowSlides']]){
      const button=element(doc,'button',label);button.type='button';button.dataset.vxHomeAction=id;
      button.addEventListener('click',()=>{
        const target=doc.getElementById(id);if(!target||target.disabled)return;
        if(id==='v59MondayProducts')globalThis.VXManagerLayout?.jump?.(doc,id);
        else if(id==='v49DealNumber'){target.focus();target.select?.();}
        else target.click();
      });actions.append(button);
    }
    tools.addEventListener('click',event=>{
      if(!event.target.closest?.('button,a'))return;
      tools.open=false;
      if(doc.activeElement?.closest('#vxGoToDeal')===tools)summary.focus({preventScroll:true});
    });
    tools.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&tools.open){event.preventDefault();tools.open=false;summary.focus({preventScroll:true});}
    });
    return home;
  }
  function refreshHome(view) {
    const current=dealContext(),form=current.form||{},facts=current.deal?.facts||{};
    const field=key=>String(form[key]??facts[key]??'').trim();
    const customer=[field('customer'),field('coBuyer')].filter(Boolean).join(' & ');
    const vehicle=['year','make','model'].map(field).filter(Boolean).join(' ');
    const dealNumber=field('darwinDealNumber')||field('dealNumber');
    const hasIdentity=!!(customer||vehicle||dealNumber||field('vin')||field('stock'));
    const title=view.doc.getElementById('vxManagerHomeTitle');
    title.textContent=customer;title.hidden=!customer;
    view.doc.getElementById('vxGoToDealLabel').textContent=hasIdentity?'Deal actions':'Ready for your next deal';
    view.doc.getElementById('vxHomeDealContext').textContent=[vehicle,dealNumber?'Deal '+dealNumber:''].filter(Boolean).join(' · ')||'Paste a screenshot or start a new deal.';
    for(const button of view.dealTools.querySelectorAll('[data-vx-home-action]')){
      const target=view.doc.getElementById(button.dataset.vxHomeAction);button.disabled=!target||!!target.disabled;
    }
    view.home.classList.toggle('vx-home-no-queue',!queueAvailable());
  }
  function focusHome(view) {
    if(globalThis.VXManagerLayout?.jump)globalThis.VXManagerLayout.jump(view.doc,'vxManagerHome');
    else{const main=view.doc.querySelector('main');if(main)main.scrollTop=0;}
  }
  function renderList(view) {
    let items;
    try { items = store.read(); } catch (error) { message(view, safeError(error), true); return; }
    const now = Date.now(), doc = view.doc;
    const groups = [
      ['Overdue', items.filter(item => !item.doneAt && new Date(item.dueAt).getTime() < now)],
      ['Upcoming', items.filter(item => !item.doneAt && new Date(item.dueAt).getTime() >= now)],
      ['Completed', items.filter(item => item.doneAt)],
    ];
    const content = [];
    for (const [title, entries] of groups) {
      content.push(element(doc, 'h3', title + ' (' + entries.length + ')'));
      if (!entries.length) { content.push(element(doc, 'p', title === 'Completed' ? 'No completed follow-ups.' : 'No ' + title.toLowerCase() + ' follow-ups.', 'vx-followup-empty')); continue; }
      const list = element(doc, 'ul');
      entries.sort((a, b) => title === 'Completed' ? b.doneAt.localeCompare(a.doneAt) : a.dueAt.localeCompare(b.dueAt));
      for (const item of entries) {
        const row = element(doc, 'li'); row.dataset.reminderId = item.id; row.dataset.overdue = String(title === 'Overdue');
        row.append(element(doc, 'strong', item.title));
        const time = element(doc, 'time', new Date(item.dueAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }));
        time.dateTime = item.dueAt; row.append(time);
        if (item.notes) row.append(element(doc, 'p', item.notes, 'vx-followup-notes'));
        const actions = element(doc, 'div', undefined, 'vx-followup-actions');
        function action(label, handler) {
          const button = element(doc, 'button', label); button.type = 'button';
          button.addEventListener('click', handler); actions.append(button); return button;
        }
        action(item.doneAt ? 'Undo done' : 'Mark done', () => {
          try {
            view.undo = store.done(item.id, !item.doneAt);
            showUndo(view, item.doneAt ? 'Follow-up marked upcoming.' : 'Follow-up marked done.');
            renderList(view);
          } catch (error) { message(view, safeError(error), true); }
        });
        if (!item.doneAt) action('Add to calendar (.ics)', () => exportCalendar(view, item.id));
        action('Remove', () => {
          try { view.undo = store.remove(item.id); showUndo(view, 'Follow-up removed.'); renderList(view); }
          catch (error) { message(view, safeError(error), true); }
        });
        row.append(actions); list.append(row);
      }
      content.push(list);
    }
    view.list.replaceChildren(...content);
  }
  function showUndo(view, text) { view.undoRow.hidden = false; view.undoLabel.textContent = text; message(view, text); }
  function exportCalendar(view, id) {
    try {
      const item = store.read().find(reminder => reminder.id === id);
      if (!item) throw new Error('This follow-up is no longer in the list.');
      const contents = makeCalendar(item), blob = new Blob([contents], { type: 'text/calendar;charset=utf-8' });
      const url = globalThis.URL.createObjectURL(blob), link = view.doc.createElement('a');
      link.href = url; link.download = 'vinoryx-follow-up-' + item.dueAt.slice(0, 10) + '-' + item.id.slice(-8) + '.ics';
      link.hidden = true; view.doc.body.append(link); link.click(); link.remove();
      view.win.setTimeout(() => globalThis.URL.revokeObjectURL(url), 3000);
      message(view, 'Calendar file downloaded. Open or import it in Outlook, Google Calendar, or Apple Calendar to finish. VINORYX does not sync it automatically.');
    } catch (error) { message(view, safeError(error), true); }
  }
  function setQueueStatus(view, state) {
    if (!Object.hasOwn(queueStates, state)) return;
    view.queueState = state;
    view.root.dataset.queueState = state;
    view.queueStatus.textContent = 'Queue Alert · ' + queueStates[state];
    if(view.toolbarStatus)view.toolbarStatus.textContent = view.iframe ? 'Queue · ' + queueStates[state] : '';
  }
  function targetOrigin() {
    try { return /^https?:$/.test(globalThis.location.protocol) ? globalThis.location.origin : '*'; }
    catch (_) { return '*'; }
  }
  function createQueueFrame(view) {
    if (!queueAvailable() || view.iframe) return;
    const html = globalThis.VXQueueEmbedded.html();
    if (typeof html !== 'string' || !html.trim()) throw new Error('Queue Alert is unavailable. Reload Manager Home to try again.');
    const iframe = view.doc.createElement('iframe');
    iframe.id = 'vxWorkspaceQueueFrame'; iframe.title = 'Private Queue Alert workspace';
    iframe.setAttribute('allow', 'display-capture; autoplay; screen-wake-lock');
    iframe.addEventListener('load',()=>{
      view.queueCompactAdapter = globalThis.VXQueueCompactBridge?.mount?.(iframe, () => {choosePanel(view,'queue');focusHome(view);}) || null;
      // If a browser cannot access the retained same-origin Queue document,
      // keep the complete native Queue usable instead of clipping its controls.
      if (!view.queueCompactAdapter) {
        view.compactUnavailable = true;
        choosePanel(view,'queue');
        view.close.textContent = 'Back to Home';
      }
      queueMessage(view,'vinoryx-queue-theme',{theme:docTheme(view)});
      queueMessage(view,'vinoryx-queue-compact',{compact:view.root.classList.contains('vx-minimized')||view.activePanel==='followups'});
    });
    iframe.srcdoc = html;
    view.iframe = iframe; view.frameHost.append(iframe); setQueueStatus(view, 'setup');
  }
  function finishClose(view, unload = false) {
    if (view.closeTimer) view.win.clearTimeout(view.closeTimer);
    view.closeTimer = null; view.closing = false;
    if (unload && view.iframe) {
      view.iframe.srcdoc = ''; view.iframe.remove(); view.iframe = null;
    }
    view.root.hidden = true; view.home.classList.remove('vx-home-expanded');view.close.disabled = false; view.close.textContent = view.iframe ? 'Compact' : 'Back to Home';
    setQueueStatus(view, 'setup');
    view.toolbarStatus.textContent = unload ? 'Queue closed' : view.iframe ? 'Queue stopped' : '';
    [view.queueButton, view.followupButton].filter(Boolean).forEach(button => button.setAttribute('aria-expanded', 'false'));
    if (view.returnFocus?.isConnected) {
      const compact = view.doc.body.classList.contains('vx-manager-command');
      const focusTarget = compact
        ? view.returnFocus === view.queueButton
          ? view.doc.getElementById('vxPolishQueue') || view.doc.getElementById('vxCommandQueue')
          : view.doc.querySelector('#vxManagerMore > summary')
        : view.dealTools.open ? view.returnFocus : view.dealTools.querySelector('summary');
      focusTarget?.focus({preventScroll: true});
    }
  }
  function closeWorkspace(view) {
    if (view.closing) return;
    if (!view.iframe) { finishClose(view); return; }
    if (view.compactUnavailable) {focusHome(view);return;}
    if(view.root.classList.contains('vx-minimized')) {choosePanel(view,'queue');focusHome(view);return;}
    minimizeWorkspace(view);
  }
  function docTheme(view){return globalThis.VXWorkspaceTheme?.get?.()||view.doc.body.dataset.vxTheme||'dark';}
  function queueMessage(view,type,extra={}){
    if (view.queueCompactAdapter && type === 'vinoryx-queue-compact') {view.queueCompactAdapter.setCompact(extra.compact);return;}
    if (view.queueCompactAdapter && type === 'vinoryx-queue-theme') {view.queueCompactAdapter.setTheme(extra.theme);return;}
    try{view.iframe?.contentWindow.postMessage({type,...extra},targetOrigin());}catch(_){}
  }
  function minimizeWorkspace(view){
    if (view.compactUnavailable) {choosePanel(view,'queue');return;}
    view.root.hidden=false;view.activePanel='queue';view.root.classList.remove('vx-followups-active','vx-queue-expanded');view.root.classList.add('vx-minimized');
    view.home.classList.remove('vx-home-expanded');view.heading.textContent='Queue Alert';
    view.queuePanel.hidden=false;view.followupPanel.hidden=true;view.close.textContent='Open settings';
    view.queueTab.setAttribute('aria-selected','true');view.followupTab.setAttribute('aria-selected','false');
    view.queueButton?.setAttribute('aria-expanded','false');view.followupButton?.setAttribute('aria-expanded','false');
    queueMessage(view,'vinoryx-queue-compact',{compact:true});
  }
  function choosePanel(view, panel, focus = false) {
    if (panel === 'queue' && !queueAvailable()) return;
    if (view.closing) return;
    refreshContext(view);
    view.activePanel = panel; view.root.hidden = false;view.root.classList.remove('vx-minimized');view.root.classList.toggle('vx-followups-active',panel==='followups'&&!!view.iframe&&!view.compactUnavailable);view.home.classList.add('vx-home-expanded');
    const queue = panel === 'queue';
    view.heading.textContent=queue?'Queue Alert':'Follow-ups';
    view.queuePanel.hidden = !queue&&!view.iframe; view.followupPanel.hidden = queue;
    view.queueTab.hidden = !queueAvailable();
    view.queueTab.setAttribute('aria-selected', String(queue)); view.queueTab.tabIndex = queue ? 0 : -1;
    view.followupTab.setAttribute('aria-selected', String(!queue)); view.followupTab.tabIndex = queue ? -1 : 0;
    if (queue) {
      try { createQueueFrame(view); }
      catch (error) { view.queueStatus.textContent = safeError(error); }
    } else renderList(view);
    view.close.textContent = view.iframe ? 'Compact' : 'Back to Home';queueMessage(view,'vinoryx-queue-compact',{compact:!queue});
    view.queueButton?.setAttribute('aria-expanded',String(queue));view.followupButton?.setAttribute('aria-expanded',String(!queue));
    if (focus) (queue ? view.queueTab : view.followupTab).focus();
  }
  function createView(doc) {
    const win = doc.defaultView, home=createHome(doc),root = doc.createElement('aside');
    root.id = 'vxManagerWorkspace'; root.hidden = true; root.setAttribute('aria-label', 'Manager Home tools');
    root.innerHTML = `
      <div class="vx-workspace-head"><div><h2 id="vxWorkspaceTitle">Queue Alert</h2><div class="vx-workspace-private">Built into your Manager Home</div></div><button type="button" id="vxWorkspaceClose">Back to Home</button></div>
      <div class="vx-workspace-tabs" role="tablist" aria-label="Manager workspace tools"><button type="button" role="tab" id="vxWorkspaceQueueTab" aria-controls="vxWorkspaceQueuePanel" aria-selected="false" tabindex="-1">Queue Alert</button><button type="button" role="tab" id="vxWorkspaceFollowupsTab" aria-controls="vxWorkspaceFollowupsPanel" aria-selected="true">Follow-ups</button></div>
      <section id="vxWorkspaceQueuePanel" role="tabpanel" aria-labelledby="vxWorkspaceQueueTab" hidden><p id="vxWorkspaceQueueHelp">Select Start watching and share your Zoom queue window. Changes trigger alerts automatically. You can narrow the watch area at any time.</p><p id="vxWorkspaceQueueStatus" role="status">Queue Alert · Ready for setup</p><div id="vxWorkspaceQueueFrameHost"></div><details id="vxWorkspaceQueueFallback"><summary>Screen sharing blocked in Home?</summary><p>If the browser reports that screen capture is blocked here, use the separate monitor for that capture session.</p><a class="vx-workspace-fallback" href="/app/queue" target="_blank" rel="noopener noreferrer">Open separate monitor</a></details></section>
      <section id="vxWorkspaceFollowupsPanel" role="tabpanel" aria-labelledby="vxWorkspaceFollowupsTab"><p>Save follow-ups on this browser for your account. Download a calendar file when you want to add one to your calendar.</p>
        <form id="vxFollowupForm" novalidate><label for="vxFollowupTitle">Follow-up title<input id="vxFollowupTitle" maxlength="120" autocomplete="off" required></label><label for="vxFollowupWhen">Date and time<input id="vxFollowupWhen" type="datetime-local" required><small id="vxFollowupTimezone">Uses this browser's local time zone.</small></label><label for="vxFollowupNotes">Notes <span>(optional)</span><textarea id="vxFollowupNotes" maxlength="2000" rows="3"></textarea></label><label class="vx-followup-alarm"><input id="vxFollowupAlarm" type="checkbox">Include a calendar alert 15 minutes before</label><button type="submit" id="vxFollowupSave">Save reminder</button></form>
        <p id="vxFollowupMessage" role="status" aria-live="polite"></p><div id="vxFollowupUndoRow" hidden><span id="vxFollowupUndoLabel"></span><button type="button" id="vxFollowupUndo">Undo</button></div><div id="vxFollowupLists"></div>
      </section>`;
    home.append(root);
    const get = id => doc.getElementById(id);
    const view = {
      doc, win, root, home,dealTools:get('vxGoToDeal'),heading:get('vxWorkspaceTitle'),context: dealContext(), iframe: null, queueState: 'setup', closing: false, closeTimer: null,
      close: get('vxWorkspaceClose'), queueTab: get('vxWorkspaceQueueTab'), followupTab: get('vxWorkspaceFollowupsTab'),
      queuePanel: get('vxWorkspaceQueuePanel'), followupPanel: get('vxWorkspaceFollowupsPanel'),
      frameHost: get('vxWorkspaceQueueFrameHost'), queueStatus: get('vxWorkspaceQueueStatus'),
      form: get('vxFollowupForm'), title: get('vxFollowupTitle'), when: get('vxFollowupWhen'), notes: get('vxFollowupNotes'), alarm: get('vxFollowupAlarm'),
      message: get('vxFollowupMessage'), list: get('vxFollowupLists'), undoRow: get('vxFollowupUndoRow'), undoLabel: get('vxFollowupUndoLabel'), undo: null,
    };
    try { get('vxFollowupTimezone').textContent = 'Local time zone: ' + Intl.DateTimeFormat().resolvedOptions().timeZone + '. Calendar files use the same moment in UTC.'; } catch (_) {}
    view.close.addEventListener('click', () => closeWorkspace(view));
    view.queueTab.addEventListener('click', () => choosePanel(view, 'queue'));
    view.followupTab.addEventListener('click', () => choosePanel(view, 'followups'));
    [view.queueTab, view.followupTab].forEach(tab => tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' && queueAvailable() ? 'queue' : event.key === 'End' ? 'followups' :
        queueAvailable() && view.activePanel === 'followups' ? 'queue' : 'followups';
      choosePanel(view, next, true);
    }));
    root.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !view.iframe) { event.preventDefault(); finishClose(view); }
    });
    view.form.addEventListener('submit', event => {
      event.preventDefault();
      if (!refreshContext(view, true)) return;
      [view.title, view.when, view.notes].forEach(input => input.removeAttribute('aria-invalid'));
      if (!view.title.value.trim()) { view.title.setAttribute('aria-invalid', 'true'); message(view, 'Add a title for the follow-up.', true); view.title.focus(); return; }
      try { parseLocalDateTime(view.when.value); }
      catch (error) { view.when.setAttribute('aria-invalid', 'true'); message(view, safeError(error), true); view.when.focus(); return; }
      try {
        const reminder = store.add({ title: view.title.value, when: view.when.value, notes: view.notes.value, alarm: view.alarm.checked });
        clearDraft(view); renderList(view);
        message(view, (new Date(reminder.dueAt).getTime() < Date.now() ? 'Saved as overdue. ' : 'Reminder saved. ') +
          'To schedule it in your calendar, choose Add to calendar and open or import the downloaded file.');
      } catch (error) { message(view, safeError(error), true); }
    });
    get('vxFollowupUndo').addEventListener('click', () => {
      try { store.undo(view.undo); view.undo = null; view.undoRow.hidden = true; renderList(view); message(view, 'Change undone.'); }
      catch (error) { message(view, safeError(error), true); }
    });
    view.onMessage = event => {
      if (!view.iframe || event.source !== view.iframe.contentWindow) return;
      const expectedOrigin = targetOrigin();
      if (expectedOrigin !== '*' && event.origin !== expectedOrigin) return;
      if (event.data?.type === 'vinoryx-queue-status' && Object.hasOwn(queueStates, event.data.state)) {setQueueStatus(view, event.data.state);view.queueDetail=event.data.detail;}
      else if (event.data?.type === 'vinoryx-queue-stopped' && view.closing) finishClose(view, true);
      else if(event.data?.type==='vinoryx-queue-event'&&event.data.detail?.test===false&&typeof event.data.detail.id==='string'){
        const detail={id:event.data.detail.id,detectedAt:Number(event.data.detail.detectedAt),test:false};
        globalThis.dispatchEvent(new CustomEvent('vinoryx-queue-event',{detail}));
        if(view.win!==globalThis)view.win.dispatchEvent(new view.win.CustomEvent('vinoryx-queue-event',{detail}));
      }else if(event.data?.type==='vinoryx-queue-compact'&&view.activePanel==='queue'){
        const minimized=!!event.data.compact;view.root.classList.toggle('vx-minimized',minimized);view.home.classList.toggle('vx-home-expanded',!minimized);view.close.textContent=minimized?'Open settings':'Compact';
        view.queueButton?.setAttribute('aria-expanded',String(!minimized));if(!minimized)focusHome(view);
      }else if(event.data?.type==='vinoryx-queue-expand'){view.root.classList.toggle('vx-queue-expanded',!!event.data.expanded);}
    };
    win.addEventListener('message', view.onMessage);
    view.onTheme=event=>queueMessage(view,'vinoryx-queue-theme',{theme:event.detail?.theme||docTheme(view)});
    globalThis.addEventListener('vinoryx-theme-change',view.onTheme);if(win!==globalThis)win.addEventListener('vinoryx-theme-change',view.onTheme);
    view.onStorage = event => { if (event.key === store.key && !root.hidden && view.activePanel === 'followups') renderList(view); };
    win.addEventListener('storage', view.onStorage);
    view.refreshTimer = win.setInterval(() => { if (!root.hidden && view.activePanel === 'followups') renderList(view); }, 60000);
    return view;
  }
  function mountToolbar(view) {
    const doc = view.doc;
    const host = doc.getElementById('vxHomeTools');
    if (!host) return;
    let bar = doc.getElementById('vxManagerWorkspaceToolbar');
    if (!bar) {
      bar = doc.createElement('div'); bar.id = 'vxManagerWorkspaceToolbar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Home tools');
      view.followupButton = element(doc, 'button', 'Follow-ups'); view.followupButton.id = 'vxWorkspaceFollowups'; view.followupButton.type = 'button';
      view.followupButton.setAttribute('aria-controls', 'vxManagerWorkspace'); view.followupButton.setAttribute('aria-expanded', 'false');
      view.followupButton.addEventListener('click', () => { view.returnFocus = view.followupButton; choosePanel(view, 'followups');focusHome(view); });
      view.toolbarStatus = element(doc, 'span', ''); view.toolbarStatus.id = 'vxWorkspaceToolbarStatus'; view.toolbarStatus.setAttribute('role', 'status');
      bar.append(view.followupButton, view.toolbarStatus);
      for(const [label,id] of [['VFI Hub','vxOpenVfiHub'],['F&I Deal Coach ↗','vxOpenDealCoach']]){
        const button=element(doc,'button',label);button.type='button';button.dataset.vxHomeAction=id;
        button.addEventListener('click',()=>{const target=doc.getElementById(id);if(target&&!target.disabled)target.click();});
        bar.insertBefore(button,view.toolbarStatus);
      }
    }
    if (bar.parentElement !== host) host.append(bar);
    if (queueAvailable() && !doc.getElementById('vxWorkspaceQueue')) {
      view.queueButton = element(doc, 'button', 'Queue settings'); view.queueButton.id = 'vxWorkspaceQueue'; view.queueButton.type = 'button';
      view.queueButton.setAttribute('aria-controls', 'vxManagerWorkspace'); view.queueButton.setAttribute('aria-expanded', 'false');
      view.queueButton.addEventListener('click', () => { view.returnFocus = view.queueButton; choosePanel(view, 'queue');focusHome(view); });
      bar.prepend(view.queueButton);
    }
    if (globalThis.VXWorkspaceRole === 'owner' && !doc.getElementById('vxWorkspaceInvitations')) {
      const admin = element(doc, 'a', 'Admin hub ↗'); admin.id = 'vxWorkspaceInvitations';
      admin.href = targetOrigin() === '*' ? 'https://vinoryx.super-ibex-0147.chatgpt.site/admin' : new URL('/admin', globalThis.location.href).href;
      admin.target = '_blank'; admin.rel = 'noopener noreferrer';
      bar.insertBefore(admin, view.toolbarStatus);
    }
    if (globalThis.VXWorkspaceRole !== 'owner') doc.getElementById('vxWorkspaceInvitations')?.remove();
    if (!queueAvailable()) {
      doc.getElementById('vxWorkspaceQueue')?.remove();
      view.queueButton = null;
      if (view.iframe) finishClose(view, true);
    }
    view.queueTab.hidden = !queueAvailable();
  }
  function mount() {
    const doc = managerDoc();
    if (!doc?.body?.classList.contains('vx-private') || !doc.defaultView) return;
    if (!doc.getElementById('vxManagerWorkspaceStyles')) {
      const style = doc.createElement('style'); style.id = 'vxManagerWorkspaceStyles'; style.textContent = css; doc.head.append(style);
    }
    let view = views.get(doc);
    if (!view || !view.root.isConnected) {
      if (view) {
        view.win.removeEventListener('message', view.onMessage); view.win.removeEventListener('storage', view.onStorage);
        view.win.clearInterval(view.refreshTimer); if (view.closeTimer) view.win.clearTimeout(view.closeTimer);
      }
      view = createView(doc); views.set(doc, view);
    }
    const nav=doc.getElementById('vxManagerSectionNav');
    if(nav&&view.dealTools.parentElement!==nav)nav.append(view.dealTools);
    mountToolbar(view); refreshContext(view);refreshHome(view);
    if(queueAvailable()&&!view.queueInitialized){
      view.queueInitialized=true;
      try{createQueueFrame(view);minimizeWorkspace(view);}
      catch(error){view.root.hidden=false;view.queuePanel.hidden=false;view.followupPanel.hidden=true;view.queueStatus.textContent=safeError(error);}
    }
    handleHash(view);
  }
  function handleHash(view,force=false){
    let hash='';try{hash=globalThis.location.hash.toLowerCase();}catch(_){}
    if(!['#queue','#home'].includes(hash)||!view||!force&&view.handledHash===hash)return;
    if(hash==='#queue'&&!queueAvailable())return;
    view.handledHash=hash;
    if(hash==='#queue')choosePanel(view,'queue');
    else if(view.iframe)minimizeWorkspace(view);
    focusHome(view);
  }
  globalThis.addEventListener('hashchange',()=>{mount();handleHash(views.get(managerDoc()),true);});
  if (typeof v38RenderManager === 'function') {
    const render = v38RenderManager;
    v38RenderManager = function () { const result = render.apply(this, arguments); try { mount(); } catch (_) {} return result; };
  }
  if (typeof v38OpenManager === 'function') {
    const open = v38OpenManager;
    v38OpenManager = function () { const result = open.apply(this, arguments); try { mount(); } catch (_) {} return result; };
  }
  globalThis.VXManagerWorkspace = Object.freeze({
    mount, namespace, storageKey, parseLocalDateTime, createReminder, createStore,
    escapeCalendarText, foldCalendarLine, makeCalendar,
    openQueueWindow(){mount();const view=views.get(managerDoc());if(view){choosePanel(view,'queue');focusHome(view);}},
    openQueue(){mount();const view=views.get(managerDoc());if(view){choosePanel(view,'queue');focusHome(view);}},
    openHome(){mount();const view=views.get(managerDoc());if(view){if(view.iframe)minimizeWorkspace(view);else finishClose(view);focusHome(view);}},
  });
  mount();
})();
