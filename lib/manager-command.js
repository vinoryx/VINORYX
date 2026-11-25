/* Private Manager commands for existing deal and customer-window actions. */
(function vinoryxManagerCommand() {
  'use strict';
  const views = new WeakMap();
  const form = () => typeof state === 'undefined' ? null : state.form;
  const epoch = () => globalThis.VXDealSession?.epoch;
  const slides = () => typeof liveState === 'undefined' ? [] : liveState.steps || [];
  const index = () => typeof liveState === 'undefined' ? -1 : liveState.index;
  const open = () => !!globalThis.VXCustomerWindow?.isOpen;
  const busy = () => (typeof v41Moving !== 'undefined' && v41Moving) ||
    (typeof v59QC !== 'undefined' && v59QC.importBusy);

  function referenceSlides(steps) {
    const targets = {coverage: -1, disclosure: -1};
    const ranks = {coverage: 0, disclosure: 0};
    for (const [i, step] of steps.entries()) {
      const title = String(step?.label || '').replace(/[–—-]/g, ' ');
      const xml = typeof step?.xml === 'string' ? step.xml : '';
      const stage = xml.match(/\bdata-v32-view=["']([^"']+)["']/i)?.[1];
      const partial = /\b(?:intro|introduction|start|preview|step\s+1|reveal\s+1)\b/i.test(title);
      const expired = /\bas.is\b|factory (?:coverage|warranty) expired/i.test(title);
      const coverage = /\bcoverage\s+at\s+a\s+glance\b/i.test(title) ? 4 :
        stage === 'overview' || stage === 'coverage' ? 3 :
        stage === 'package' && /coverage at a glance/i.test(xml) ? 2 : 0;
      const disclosure = expired ? 0 :
        /factory\s+(?:warranty|coverage)\s+disclosures?/i.test(title) ? 4 :
        stage === 'factory' ? 3 : /\bfactory warranty\b/i.test(title) && !partial ? 2 : 0;
      for (const [name, score] of Object.entries({coverage, disclosure})) {
        if (!score) continue;
        const rank = score + (partial ? -1 : /\b(?:complete|completed|full|all components)\b/i.test(title) ? .5 : 0);
        if (rank >= ranks[name]) { ranks[name] = rank; targets[name] = i; }
      }
    }
    return targets;
  }

  const same = visit => visit && visit.epoch === epoch() && visit.form === form();
  const match = (steps, visit) => same(visit) && steps[visit.index]?.label === visit.label;
  async function jump(view, target) {
    if (busy() || view.jumping || typeof v41Navigate !== 'function') return;
    const steps = slides(), current = index();
    // A menu return or refresh may rebuild the deck. Capture the deal and
    // choose the destination from the current native deck after that finishes.
    const origin = {epoch: epoch(), form: form(), index: current, label: steps[current]?.label};
    view.jumping = true;
    try {
      if (typeof v34MenuOpen !== 'undefined' && v34MenuOpen && typeof v34ReturnToSlides === 'function') {
        await v34ReturnToSlides();
      } else if (typeof v34Dirty !== 'undefined' && v34Dirty && typeof v41RefreshDeckInPlace === 'function') {
        await v41RefreshDeckInPlace();
      }
      if (!slides().length && target !== 'back') await v41Navigate('first');
      if (!same(origin) || busy()) return;
      const deck = slides();
      const destination = target === 'back' ? (match(deck, view.prior) ? view.prior.index : -1) : referenceSlides(deck)[target];
      if (destination < 0 || !deck[destination]) return;
      await v41Navigate('jump', destination);
      if (index() === destination && same(origin) && target === 'back') view.prior = null;
      if (index() === destination && same(origin) && target !== 'back' && destination !== current && match(deck, origin) && !match(deck, view.prior)) view.prior = origin;
    } finally {
      view.jumping = false;
      paint(view);
    }
  }

  function node(doc, tag, text, className) {
    const item = doc.createElement(tag);
    if (text) item.textContent = text;
    if (className) item.className = className;
    return item;
  }
  const text = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  const get = (view, id) => view.doc.getElementById(id);
  const target = (view, selector) => view.doc.querySelector(selector);
  function action(parent, label, onClick) {
    const item = node(parent.ownerDocument, 'button', label);
    item.type = 'button';
    item.addEventListener('click', onClick);
    parent.append(item);
    return item;
  }
  function relocate(view, item, parent) {
    if (!item || !parent || item.parentElement === parent) return;
    const focused = item.contains(view.doc.activeElement) ? view.doc.activeElement : null;
    parent.append(item);
    if (focused) {
      const menu = item.closest('#vxManagerMore');
      if (menu) menu.open = true;
      focused.focus?.({preventScroll:true});
    }
  }
  function click(view, id) {
    const button = get(view, id);
    if (!button?.disabled) button?.click();
  }
  const scroll = (view, id) => globalThis.VXManagerLayout?.jump(view.doc, id);
  function buildTools(view, items) {
    const {doc, more} = view;
    const summary = more.querySelector('summary');
    text(summary, 'Tools');
    const tabs = node(doc, 'div', '', 'vx-launcher-tabs');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', 'Tool categories');
    view.toolCategories = new Map();
    items.prepend(tabs);
    for (const category of ['Deal', 'Selling', 'Presentation', 'Workspace']) {
      const panel = node(doc, 'div', '', 'vx-launcher-panel');
      const button = action(tabs, category, event => {
        event.stopPropagation();
        selectToolCategory(view, category);
      });
      items.append(panel);
      view.toolCategories.set(category, {button, panel});
    }
    view.toolItems = items;
    selectToolCategory(view, 'Selling');
    const entries = [
      ['Choose screenshot file', 'vxChooseScreenshot', () => click(view, 'vxChooseScreenshot')],
      ['Follow-up reminders', 'vxWorkspaceFollowups', () => click(view, 'vxWorkspaceFollowups')],
      ['Presentation checks', 'v52Audit', () => scroll(view, 'v52Audit')],
      ['Darwin reference', 'vxCommandDarwin', () => scroll(view, 'vxCommandDarwin')],
      ['Product reference', 'vxReferenceTools', () => scroll(view, 'vxReferenceTools')],
      ['Dealership details', 'vxDealerIdentityPanel', () => scroll(view, 'vxDealerIdentityPanel')],
      ['CPO program', 'vxCPOControls', () => globalThis.VXUsedCoverage?.focusCPO(doc)],
    ];
    view.toolButtons = entries.map(([label, id, run]) => {
      const button = action(view.toolCategories.get(toolCategory(label)).panel, label, () => { more.open = false; run(); });
      return {button, id};
    });
  }

  function selectToolCategory(view, selected) {
    for (const [category, {button, panel}] of view.toolCategories) {
      button.setAttribute('aria-pressed', String(category === selected));
      panel.hidden = category !== selected;
    }
  }

  function toolCategory(label) {
    if (/^(Customer view|Open customer window)|refresh|fit tv|presentation|reference slide/i.test(label)) return 'Presentation';
    if (/queue|workspace|meeting|zoom|appearance|admin|open in home|settings/i.test(label)) return 'Workspace';
    if (/screenshot|undo import|darwin|dealership|^customer$|deal terms|cpo|vehicle|manufacturer/i.test(label)) return 'Deal';
    return 'Selling';
  }

  function paintTools(view) {
    for (const {button, id} of view.toolButtons) {
      const original = get(view, id);
      button.hidden = !original;
      button.disabled = !!original?.disabled;
    }
    const admin = get(view, 'vxWorkspaceInvitations');
    const workspace = view.toolCategories.get('Workspace').panel;
    relocate(view, admin, workspace);
    relocate(view, get(view, 'vxManagerPreferences'), workspace);
    for (const child of [...view.toolItems.children]) {
      if (child.matches('.vx-launcher-tabs,.vx-launcher-panel')) continue;
      const label = child.querySelector('summary')?.textContent || child.getAttribute('aria-label') || child.textContent || '';
      if (child.matches('#vxMeetingSetting')) continue;
      if (child.matches('#vxManagerPreferences')) { relocate(view, child, workspace); continue; }
      relocate(view, child, view.toolCategories.get(toolCategory(label)).panel);
    }
  }

  function buildDarwinReference(view, rail) {
    const {doc} = view;
    const reference = node(doc, 'details');
    reference.id = 'vxCommandDarwin';
    const heading = node(doc, 'summary', 'Darwin reference');
    view.darwinStatus = node(doc, 'small');
    heading.append(view.darwinStatus);
    view.darwin = node(doc, 'dl');
    reference.append(heading, view.darwin);
    rail.append(reference);
    view.darwinSignature = undefined;
    view.reference = reference;
  }
  function paintDarwinReference(view) {
    if (!view.reference) return;
    const entry = form();
    const dealEpoch = epoch();
    if (view.darwinEpoch !== dealEpoch) {
      view.reference.open = false;
      view.darwinEpoch = dealEpoch;
    }
    const rows = globalThis.VXDarwinReference?.snapshot(entry) || {};
    const signature = JSON.stringify(rows);
    if (signature === view.darwinSignature) return;
    view.darwinSignature = signature;
    text(view.darwinStatus, Object.keys(rows).length ? '' : 'Available after screenshot capture');
    view.darwin.replaceChildren();
    const labels = [
      ['Factory warranty terms', rows.coverage?.map(row => row.name + ' · ' + row.term + ' / ' + row.miles + ' miles' + (row.miles === '0' ? ' (verify mileage limit)' : ''))],
      ['Deal factors', rows.factors?.map(row => [row.name, row.detail].filter(Boolean).join(' · '))],
      ['Previously purchased', rows.previous?.length === 0 ? ['No previous purchases found'] : rows.previous],
      ['Similar customers also purchased', rows.similar?.map(row => row.name + ' · ' + row.percent + '%')],
      ['Latest interview', rows.interview ? [rows.interview] : []],
    ];
    for (const [label, values] of labels) {
      view.darwin.append(node(view.doc, 'dt', label));
      for (const value of values?.length ? values : ['Not captured']) view.darwin.append(node(view.doc, 'dd', value));
    }
  }
  function buildCockpit(view) {
    const {doc, more} = view;
    doc.body.classList.add('vx-precision-cockpit');
    const controls = node(doc,'div');
    controls.id = 'vxMeetingQuick';
    more.before(controls);
    view.meetingControls = controls;
    const guide = action(controls,'Zoom guide', () => {
      const mode = get(view,'vxCameraMode');
      if (mode?.value === 'off') {
        mode.value = 'single';
        mode.dispatchEvent(new doc.defaultView.Event('change',{bubbles:true}));
      }
      const seat = get(view,'vxCameraSpace');
      if (seat && typeof seat.animate === 'function' && !doc.defaultView.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        seat.animate([{outline:'2px solid #a1ddff',outlineOffset:'-3px'},{outline:'2px solid transparent',outlineOffset:'-3px'}],650);
      }
    });
    guide.setAttribute('aria-controls','vxCameraSpace');
    const nav = get(view, 'vxHeaderNavigation');
    if (nav) nav.setAttribute('aria-label', 'Presentation controls');
  }

  function updateDealSummary(view) {
    if (!view.summaryTitle) return;
    const context = get(view, 'vxManagerContext')?.textContent?.trim();
    text(view.summaryTitle, context || 'Paste a Darwin screenshot to start');
    const dealer = get(view, 'vxQuickStoreSearch')?.value?.trim();
    const store = get(view, 'v50StoreId')?.value?.trim();
    const dealership = [dealer, store && 'Store ' + store].filter(Boolean).join(' · ');
    text(view.summaryStore, dealership || 'Dealership not confirmed');
    const type = get(view, 'v38Struct')?.querySelector('[data-v38-struct="dealtype"]');
    text(view.summaryType, type?.selectedOptions?.[0]?.textContent?.trim() || 'Deal type not captured');
    const audit = get(view, 'v52Audit');
    const auditSummary = audit?.querySelector('.vx-checks-toggle');
    const corrections = auditSummary?.textContent.match(/\b(\d+)\s+corrections?\b/i)?.[1];
    const attention = corrections && Number(corrections) > 0 ? corrections + ' corrections to review' : '';
    text(view.summaryAttention, attention);
    view.summaryAttention.hidden = !attention;
  }

  function organizeHeader(view, header, bar) {
    const {doc} = view;
    if (!view.commandBar?.isConnected) {
      view.commandBar = node(doc, 'div', '', 'vx-manager-command-bar');
      view.commandBar.id = 'vxManagerCommandBar';
      view.commandBar.setAttribute('aria-label', 'Deal actions');
      bar.append(view.commandBar);
      view.summary = node(doc, 'section', '', 'vx-manager-deal-summary');
      view.summary.id = 'vxManagerDealSummary';
      view.summary.setAttribute('aria-label', 'Deal summary');
      view.summaryTitle = node(doc, 'strong');
      view.summaryStore = node(doc, 'span');
      view.summaryType = node(doc, 'span');
      view.summaryAttention = node(doc, 'span', '', 'vx-deal-attention');
      view.summary.append(view.summaryTitle, view.summaryStore, view.summaryType, view.summaryAttention);
      const nav = get(view, 'vxHeaderNavigation');
      header.insertBefore(view.summary, nav || null);
    }

    const identity = get(view, 'vxManagerLocation');
    const dealNumber = identity?.querySelector('#v50DealField');
    const recall = get(view, 'v49RecallDeal');
    const save = get(view, 'v49SaveDeal');
    const present = get(view, 'v38ShowSlides');
    const menu = get(view, 'v38ShowMenu');
    const dealTools = view.toolCategories?.get('Deal')?.panel;
    if (identity && view.commandBar) {
      const capture = get(view, 'vxManagerCapture');
      const meeting = get(view, 'vxMeetingQuick');
      const more = view.more;
      const ordered = [capture, dealNumber, recall, save, view.tools, present, menu, more, meeting];
      for (const item of ordered) relocate(view, item, view.commandBar);
      relocate(view, get(view, 'vxMeetingSetting'), meeting);
      relocate(view, get(view, 'vxUndoImport'), dealTools);
      relocate(view, get(view, 'vxFitCustomerWindow'), view.toolCategories?.get('Presentation')?.panel);
      const context = get(view, 'vxManagerContext');
      relocate(view, context, view.summary);
      const dealPanel = view.toolCategories?.get('Deal')?.panel;
      relocate(view, identity, dealPanel);
    }

    const context = get(view, 'vxManagerContext');
    relocate(view, context, view.summary);
    for (const [element, label] of [[get(view, 'vxNewDeal'), 'New Deal'], [get(view, 'vxPasteScreenshot'), 'Paste'],
      [recall, 'Recall'], [save, 'Save'], [present, 'Present'], [menu, 'Menu']]) {
      if (!element || !label) continue;
      const replacement = element === get(view, 'vxNewDeal') ? label : null;
      if (replacement && element.textContent.trim() !== replacement) text(element, replacement);
      if (element === get(view, 'vxPasteScreenshot')) {
        const key = element.querySelector('kbd');
        if (element.firstChild?.textContent !== 'Paste ') element.firstChild && (element.firstChild.textContent = 'Paste ');
        if (key && key.textContent !== 'Ctrl+V') key.textContent = 'Ctrl+V';
      } else if (element !== get(view, 'vxNewDeal') && element.textContent.trim() !== label) {
        text(element, label);
      }
    }
    updateDealSummary(view);
  }

  function mountSheet(view, products) {
    const section = get(view, 'v59MondayProducts');
    if (!section || !products) return;
    if (!view.sheetHead?.isConnected) {
      const head = node(view.doc, 'div', '', 'vx-cockpit-sheet-head');
      head.setAttribute('aria-hidden', 'true');
      for (const caption of ['Product', 'Sell price', 'Term (mo)', 'Premium', 'Preferred', 'Value', 'Slides', 'SPP', 'Edit']) {
        head.append(node(view.doc, 'span', caption));
      }
      products.before(head);
      view.sheetHead = head;
    }
    for (const label of products.querySelectorAll('.vx-check-hit,.vx-product-toggle-label')) {
      for (const child of [...label.childNodes]) {
        if (child.nodeType !== 3 || !child.textContent.trim()) continue;
        child.replaceWith(node(view.doc, 'span', child.textContent, 'vx-cell-caption'));
      }
    }
    if (!view.shelf?.isConnected) {
      const shelf = node(view.doc, 'section', '', 'vx-selling-shelf');
      shelf.setAttribute('aria-label', 'Selling tools');
      shelf.append(node(view.doc, 'h2', 'Selling tools'));
      const actions = node(view.doc, 'div');
      shelf.append(actions);
      const shortcuts = [
        ['Reference Slides', 'vxCommandPresentReference', () => scroll(view,'vxCommandPresentReference')],
        ['Coverage', 'vxUnifiedVehicle', () => scroll(view,'vxUnifiedVehicle')],
        ['Fit TV', 'vxFitCustomerWindow', () => click(view,'vxFitCustomerWindow')],
        ['Follow-up', 'vxWorkspaceFollowups', () => click(view,'vxWorkspaceFollowups')],
        ['Brochures', 'vxBrochureManager', () => selectContext(view,'vxBrochureManager')],
        ['Darwin reference', 'vxCommandDarwin', () => scroll(view,'vxCommandDarwin')],
        ['Deal checks', 'v52Audit', () => scroll(view,'v52Audit')],
      ];
      for (const [label,id,run] of shortcuts) {
        const button = action(actions,label,run);
        button.dataset.vxSellingTarget = id;
      }
      products.after(shelf);
      view.shelf = shelf;
    }
    for (const item of [get(view,'v52Audit'), section.parentElement.querySelector(':scope > p')]) {
      if (item && item.parentElement !== section) section.append(item);
    }
    const home = get(view, 'vxManagerHome');
    if (home && home.parentElement !== section) view.shelf.after(home);
    for (const button of view.shelf.querySelectorAll('button')) button.hidden = !get(view, button.dataset.vxSellingTarget);
  }

  function buildPackagePayments(view, payments) {
    const {doc} = view;
    const panel = node(doc, 'section');
    panel.id = 'vxCommandPackagePayments';
    panel.setAttribute('aria-label', 'Package payment estimates');
    const row = node(doc, 'div', '', 'vx-command-package-grid');
    const sharedNote = node(doc, 'small', '', 'vx-command-quote-note');
    panel.append(row, sharedNote);
    const base = node(doc, 'div');
    base.append(node(doc, 'span', 'Base'));
    view.basePayment = node(doc, 'strong', '—');
    base.append(view.basePayment);
    row.append(base);
    view.paymentNote = sharedNote;
    view.packageCards = ['Premium', 'Preferred', 'Value'].map(name => {
      const tile = node(doc, 'div'), amount = node(doc, 'strong', '—'), note = node(doc, 'small');
      tile.append(node(doc, 'span', name), amount, note);
      row.append(tile);
      return {id: name.toLowerCase(), tile, amount, note};
    });
    const plan = node(doc, 'div', '', 'vx-cockpit-spp');
    plan.append(node(doc, 'span', 'SPP · Separate payment'));
    view.planAmount = node(doc, 'strong', '—');
    plan.append(view.planAmount);
    plan.append(action(plan,'SPP settings', () => selectContext(view,'vxSppContext')));
    row.append(plan);
    payments.append(panel); view.packagePayments = panel;
  }
  function paintPayments(view) {
    if (!view.packagePayments || typeof v42Price !== 'function' || typeof v38Money !== 'function') return;

    let activeQuote = false;
    const structure = typeof v38Structure !== 'undefined' ? v38Structure : {};
    const frequency = structure.displayFrequency || 'monthly';
    const monthly = structure.basePayment;
    const base = monthly == null || monthly === '' || frequency === 'otd' ? '—' :
      v38Money(Number(monthly) * ({weekly:12/52, biweekly:12/26}[frequency] || 1));
    text(view.basePayment, base);

    const quotes = view.packageCards.map(({id}) => v42Price(id));
    const commonLabel = quotes.every(quote => quote.label === quotes[0].label) ? quotes[0].label : '';
    text(view.paymentNote, commonLabel || '');
    for (const [i, {id, tile, amount, note}] of view.packageCards.entries()) {
      const quote = quotes[i];
      const value = quote.value || '—';

      text(amount, value);
      text(note, commonLabel ? '' : quote.label);
      tile.title = quote.info || '';
      const active = typeof v38TierActive !== 'undefined' && v38TierActive === id;
      tile.classList.toggle('vx-active-quote', active);
      if (active) {
        tile.setAttribute('aria-current', 'true');
        activeQuote = value !== '—';
      } else tile.removeAttribute('aria-current');

    }
    const plans = quotes.map(quote => !quote.sppSelected ? '' : quote.sppMissing || quote.sppPay == null
      ? 'Terms needed' : v38Money(quote.sppPay) + (quote.sppPeriod || ''));
    const choices = [...new Set(plans.filter(Boolean))];
    text(view.planAmount, choices.length === 0 || choices.length === 1 && plans.every(Boolean) ? choices[0] || '—' : plans
      .map((value, i) => value && view.packageCards[i].tile.firstElementChild.textContent + ' ' + value)
      .filter(Boolean).join(' · '));
    view.packagePayments.hidden = false;
    view.doc.body.classList.toggle('vx-command-package-active', activeQuote);
  }
  function paintProductList(view) {
    if (!view.productToggle?.isConnected) return;
    const dealEpoch = epoch();
    if (view.productEpoch !== dealEpoch) {
      view.showAllProducts = false;
      view.productEpoch = dealEpoch;
    }
    let unquoted = 0;
    for (const row of view.doc.querySelectorAll('#v38ManagerProducts .p-row')) {
      const price = row.querySelector('[data-v38-edit="price"]');
      const name = row.querySelector('[data-v38-edit="name"]');
      const product = name?.dataset.v38Id && typeof v38Find === 'function' && v38Find(name.dataset.v38Id);
      const included = row.querySelector('input:is([data-v38-edit="premium"], [data-v38-edit="preferred"], [data-v38-edit="value"], [data-v38-edit="spp"], [data-v40-slide]):checked');
      const captured = /darwin|screenshot/i.test(product?.source || '');
      const optional = !!price && !price.value.trim() && !included && !captured;
      if (price?.parentElement && product) {
        let detail = price.parentElement.querySelector('.vx-command-monthly');
        if (!detail) {
          detail = node(view.doc, 'small', '', 'vx-command-monthly');
          price.after(detail);
        }
        const value = product.vxCapturedMonthly ?? (captured ? product.monthly : null);
        const source = product.v38OriginalDecision === 'included' ? 'Included in Darwin' :
          product.v59DarwinStatus === 'available' ? 'Darwin quote' :
          product.v59DarwinStatus === 'declined' ? 'Darwin declined' : 'Darwin selection unverified';
        detail.hidden = !captured;
        const monthly = value == null ? 'Monthly unread' : v38Money(Number(value)) + '/mo';
        text(detail, monthly);
        const tax = price.parentElement.querySelector('label:has([data-v47-tax-id])');
        const taxText = tax?.lastChild;
        if(taxText?.nodeType===3&&taxText.textContent!==' Tax')taxText.textContent=' Tax';
        detail.title = monthly + ' · ' + source;
        if(detail.getAttribute('aria-label')!==detail.title)detail.setAttribute('aria-label', detail.title);
        row.dataset.vxDarwinQuote = captured ? source : '';
      }
      row.classList.toggle('vx-unquoted-product', optional);
      if (optional) unquoted++;
    }
    const expanded = view.showAllProducts || !unquoted;
    view.doc.body.classList.toggle('vx-command-quoted-only', !expanded);
    view.productToggle.hidden = !unquoted;
    view.productToggle.setAttribute('aria-expanded', String(expanded));
    text(view.productToggle, expanded ? 'Hide unquoted products' : 'Show unquoted products (' + unquoted + ')');
  }

  function hasWorkingDeal() {
    const current = form() || {};
    const deal = typeof v34Deal !== 'undefined' ? v34Deal : null;
    return ['darwinDealNumber','vin','customer'].some(key => String(current[key] || deal?.facts?.[key] || '').trim()) ||
      !!deal?.products?.some(product => /darwin|screenshot/i.test(product.source || ''));
  }
  function paint(view) {
    view.doc.body.classList.toggle('vx-fresh-deal', !hasWorkingDeal());
    updateDealSummary(view);
    const deck = slides(), refs = referenceSlides(deck);
    const enabled = !busy() && !view.jumping;
    view.queue.hidden = !!get(view, 'vxPolishQueue') || !(get(view, 'vxWorkspaceQueue') || get(view, 'vxOpenQueueAlert'));
    view.doc.body.classList.toggle('vx-command-customer-open', open());
    const importStatus = get(view, 'vxDealSessionStatus')?.textContent || '';
    const savedStatus = get(view, 'v49DealStatus')?.textContent || '';
    view.doc.body.classList.toggle('vx-command-import-summary',
      importStatus.startsWith('Deal loaded.') && savedStatus.startsWith('Darwin deal #'));
    for (const [name, button] of Object.entries(view.referenceButtons)) {
      const ready = name === 'back' ? match(deck, view.prior) : refs[name] >= 0 || !deck.length && !!form()?.make;
      button.disabled = !enabled || !ready;
    }
    paintProductList(view);
    paintDarwinReference(view);
    paintPayments(view);
    if (view.more.open) paintTools(view);
  }
  function setupWorkspaceSize(view, header) {
    const {doc} = view;

    const tools = node(doc, 'div', '', 'vx-precision-size');
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', 'Manager workspace size');
    for (const [label, key, initial, values, property, unit] of [
      ['Zoom', 'zoom', 100, [85,90,95,100,105,110], '--vx-precision-zoom', '%'],
      ['Editor width', 'rail-share', 36, [32,36,40,44], '--vx-precision-rail-share', '%'],
    ]) {
      const caption = node(doc, 'label', label);
      const control = node(doc, 'select');
      control.setAttribute('aria-label', label === 'Zoom' ? 'Controller zoom' : 'Details panel width');
      for (const value of values) {
        const option = node(doc, 'option', value + unit);
        option.value = String(value);
        control.append(option);
      }
      const storageKey = 'vinoryx.precision.' + key;
      let saved;
      try { saved = Number(localStorage.getItem(storageKey)); } catch (_) {}
      control.value = String(values.includes(saved) ? saved : initial);
      const apply = () => doc.body.style.setProperty(property, control.value + unit);
      apply();
      control.addEventListener('change', () => {
        apply();
        try { localStorage.setItem(storageKey, control.value); } catch (_) {}
      });
      caption.append(control);
      tools.append(caption);
    }
    const density = node(doc, 'select');
    density.setAttribute('aria-label', 'Row density');
    for (const name of ['Compact', 'Comfortable']) density.append(node(doc, 'option', name));
    try { density.value = localStorage.getItem('vinoryx.precision.density') || 'Compact'; } catch (_) {}
    const applyDensity = () => {
      doc.body.dataset.vxDensity = density.value;
      try { localStorage.setItem('vinoryx.precision.density', density.value); } catch (_) {}
    };
    density.addEventListener('change', applyDensity);
    applyDensity();
    const label = node(doc, 'label', 'Density');
    label.append(density);
    tools.append(label);
    action(tools, 'Reset layout', () => {
      for (const [i, control] of [...tools.querySelectorAll('select')].entries()) {
        control.value = ['100', '36', 'Compact'][i];
        control.dispatchEvent(new doc.defaultView.Event('change'));
      }
    });
    const settings = node(doc, 'details');
    settings.append(node(doc, 'summary', 'Workspace layout'), tools);
    view.more.querySelector('.vx-more-items').append(settings);
  }

  const financeContexts = {vxFinanceContext:'v59MondayFinanceAdvanced',vxSppContext:'v59MondaySPP'};
  function selectContext(view,id) {
    const rail = get(view,'vxManagerDetailsColumn');
    if (!rail) return;
    if (id === 'vxProductEditorSlot' && !view.doc.querySelector('#v38ManagerProducts .vx-product-expanded')) {
      view.doc.querySelector('#v38ManagerProducts .p-row:not(.vx-unquoted-product) .vx-product-details-button')?.click();
      return;
    }
    view.editorId = id;
    paintEditor(view,rail);
    if (view.doc.defaultView.innerWidth < 980) get(view,'vxContextSelector').scrollIntoView({block:'nearest'});
  }
  function paintEditor(view, rail) {
    if (!view.editorSelect?.isConnected) {
      const control = node(view.doc, 'select');
      control.setAttribute('aria-label', 'Context editor');
      control.addEventListener('change', () => {if (control.selectedIndex > 0) selectContext(view,control.value);});
      const tabs = node(view.doc, 'div');
      tabs.id = 'vxContextSelector';
      tabs.setAttribute('role', 'group');
      tabs.setAttribute('aria-label', 'Editor shortcuts');
      const entries = [
        ['Product','vxProductEditorSlot'], ['Customer','vxCustomerControls'],
        ['Vehicle','vxUnifiedVehicle'], ['OEM Photo & Paint','vxVinPhoto'],
        ['Finance','vxFinanceContext'], ['Slides','vxCommandPresentReference']
      ];
      view.contextButtons = entries.map(([label,id]) => ({
        id, button:action(tabs,label,() => selectContext(view,id))
      }));
      const more = node(view.doc, 'label', 'More');
      more.className = 'vx-context-more';
      more.append(control);
      tabs.append(more);
      rail.prepend(tabs);
      view.editorSelect = control;
    }
    for (const id of ['vxFinanceContext','vxSppContext']) {
      if (!get(view,id)) { const slot = node(view.doc,'section'); slot.id = id; rail.append(slot); }
    }
    if (view.references && view.references.parentElement !== rail) rail.append(view.references);
    const brochures = get(view,'vxBrochureManager');
    if (brochures && brochures.parentElement !== rail) rail.append(brochures);
    const photo = get(view,'vxVinPhoto');
    if (photo && photo.parentElement !== rail) rail.append(photo);
    const logo = get(view,'vxOemManager');
    if (photo && logo && logo.parentElement !== photo) photo.append(logo);
    if (!view.productSlot?.isConnected) {
      view.productSlot = node(view.doc, 'section');
      view.productSlot.id = 'vxProductEditorSlot';
      rail.append(view.productSlot);
    }
    const row = view.doc.querySelector('#v38ManagerProducts .vx-product-expanded');
    const productName = row?.querySelector('.vx-product-name')?.textContent;
    view.productSlot.hidden = !productName;
    if (view.rowMarker && view.rowMarker.previousElementSibling !== row) {
      view.rowMarker.remove();
      view.rowMarker = null;
    }
    if (row && !view.rowMarker) {
      const marker = node(view.doc, 'button', productName, 'vx-selected-product-marker');
      marker.type = 'button';
      marker.title = 'Close the product editor';
      marker.addEventListener('click', () => row.querySelector('.vx-product-details-button')?.click());
      row.after(marker);
      view.rowMarker = marker;
    }
    const panels = [...rail.children].filter(el => el.id && !['vxContextSelector','v59MondayFinance'].includes(el.id) && !el.hidden);
    const names = {vxProductEditorSlot:productName, vxCustomerControls:'Customer', vxUnifiedVehicle:'Vehicle, coverage & photo',
      vxVinPhoto:'OEM photo & color',vxFinanceContext:'Additional finance',vxSppContext:'Separate payment plan',
      vxCommandPresentReference:'Reference slides',vxCPOControls:'CPO coverage',vxReferenceTools:'Reference & tools',vxApprovedMappings:'Product mappings',vxCommandDarwin:'Darwin reference'};
    const signature = panels.map(el => el.id).join('|') + (productName || '');
    if (view.panelSignature !== signature) {
      view.panelSignature = signature;
      const shortcuts = new Set([...view.contextButtons.map(({id}) => id), 'vxSppContext', 'vxBrochureManager']);
      view.editorSelect.replaceChildren(node(view.doc,'option','More tools'), ...panels.filter(el => !shortcuts.has(el.id)).map(el => {
        const option = node(view.doc, 'option', names[el.id] || el.querySelector('summary,h2')?.textContent.trim() || el.id);
        option.value = el.id;
        return option;
      }));
    }
    if (!panels.some(el => el.id === view.editorId)) view.editorId = panels[0]?.id;
    view.doc.body.classList.toggle('vx-product-in-editor', !!row && view.editorId === 'vxProductEditorSlot');
    view.editorSelect.value = [...view.editorSelect.options].some(option => option.value === view.editorId) ? view.editorId : 'More tools';
    for (const {id,button} of view.contextButtons) button.setAttribute('aria-pressed', String(id === view.editorId));
    for (const [id, panelId] of Object.entries(financeContexts)) {
      const panel = get(view,panelId);
      const active = id === view.editorId;
      panel?.classList.toggle('vx-finance-in-context', active);
      if (panel) panel.open = active;
    }
    for (const panel of panels) {
      panel.classList.toggle('vx-context-inactive', panel.id !== view.editorId);
      if (panel.id === view.editorId && panel.tagName === 'DETAILS') panel.open = true;
    }
    if (view.editorId === 'vxProductEditorSlot' && row) {
      // Size the native editor below the fixed finance and context rows.
      if (rail.scrollTop) rail.scrollTop = 0;
      const top = view.productSlot.getBoundingClientRect().top;
      view.doc.body.style.setProperty('--vx-product-space', Math.max(140, view.doc.defaultView.innerHeight - top - 12) + 'px');
    }
  }

  function mount(doc) {
    const header = doc?.querySelector('body>header'), bar = header?.querySelector('.bar');
    const capture = doc?.getElementById('vxManagerCapture');
    const more = doc?.getElementById('vxManagerMore');
    const items = more?.querySelector('.vx-more-items');
    if (!bar || !capture || !items || !doc.body.classList.contains('vx-private')) return;
    let view = views.get(doc);
    if (!view) {
      view = {doc, more, header, bar};
      views.set(doc, view);
      doc.body.classList.add('vx-manager-command');
      view.defaultFolds = new WeakSet();
      doc.addEventListener('vx-context-reveal', event => {
        const rail = get(view, 'vxManagerDetailsColumn');
        const panel = rail && [...rail.children].find(el => el.contains(event.target));
        if (panel && panel.id !== 'v59MondayFinance') { view.editorId = panel.id; paintEditor(view, rail); }
      });
      doc.addEventListener('wheel', event => {
        if (event.target.type === 'number' && event.target === doc.activeElement) event.preventDefault();
      }, {passive:false});
      doc.addEventListener('focusin', event => {
        if (event.target.type === 'number') event.target.select();
      });
      buildCockpit(view);
      setupWorkspaceSize(view, header);
      doc.head.append(node(doc, 'style', globalThis.VXManagerCommandCSS));
      view.tools = node(doc, 'div');
      view.tools.id = 'vxCommandToolActions';
      view.queue = action(view.tools, 'Queue Alert', () => click(view, get(view, 'vxWorkspaceQueue') ? 'vxWorkspaceQueue' : 'vxOpenQueueAlert'));
      view.queue.id = 'vxCommandQueue';
      more.before(view.tools);
      buildTools(view, items);
      more.addEventListener('toggle', () => { if (more.open) paintTools(view); });

      view.references = node(doc, 'details');
      view.references.id = 'vxCommandPresentReference';
      const jumps = node(doc, 'div', '', 'vx-command-shortcuts');
      view.references.append(node(doc, 'summary', 'Reference slides'), jumps);
      view.referenceButtons = Object.fromEntries([
        ['coverage', 'Coverage at a Glance'], ['disclosure', 'Factory Warranty Disclosure'], ['back', 'Return to prior slide'],
      ].map(([key, label]) => [key, action(jumps, label, () => {
        view.references.open = false;
        view.references.querySelector('summary').focus({preventScroll: true});
        void jump(view, key);
      })]));
      const navigation = get(view, 'vxHeaderNavigation');
      if (navigation) navigation.append(view.references);
      else bar.after(view.references);
      const win = doc.defaultView;
      if (typeof win?.MutationObserver === 'function') {
        const observe = new win.MutationObserver(() => paint(view));
        for (const id of ['vxCustomerWindowStatus', 'vxHeaderStatus', 'vxManagerCapture', 'vxCommandToolActions',
          'vxManagerContext', 'vxManagerLocation', 'v52Audit', 'v46CurrentAmount']) {
          const item = get(view, id);
          if (item) observe.observe(item, {childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['aria-busy']});
        }
        for (const id of ['vxQuickStoreSearch', 'v50StoreId', 'vxManagerRegion', 'v38Struct']) {
          const item = get(view, id);
          item?.addEventListener('input', () => updateDealSummary(view));
          item?.addEventListener('change', () => updateDealSummary(view));
        }
      }
    }
    if (more.nextElementSibling !== view.tools) more.after(view.tools);
    const undo = get(view, 'vxUndoImport');
    if (undo) {
      text(undo, 'Undo import');
      undo.setAttribute('aria-label', 'Undo last import');
    }
    const payments = get(view, 'v46ManagerPayments');
    if (payments && !view.packagePayments?.isConnected) buildPackagePayments(view, payments);
    const rail = get(view, 'vxManagerDetailsColumn');
    if (rail && !view.reference?.isConnected) buildDarwinReference(view, rail);
    const photo = get(view, 'vxVinPhoto');
    if (photo) {
      text(photo.querySelector('summary'), 'Vehicle photo and color');
      const picker = get(view, 'vxVehiclePhotoQuick');
      if (picker && picker.parentElement !== photo) photo.querySelector('summary').after(picker);
    }
    const finance = get(view, 'v59MondayFinance');
    const customer = get(view, 'vxCustomerControls');
    if (rail && finance?.parentElement === rail && customer?.parentElement === rail) {
      if (view.financeFold !== finance) {
        finance.open = true;
        finance.querySelector(':scope > summary')?.addEventListener('click', event => event.preventDefault());
        view.financeFold = finance;
      }

    }
    for (const fold of doc.querySelectorAll('#v59MondayFinance .v59-finance-advanced, #v59MondaySPP, #vxVinPhoto')) {
      if (!view.defaultFolds.has(fold)) {
        fold.open = false;
        view.defaultFolds.add(fold);
      }
    }
    const products = get(view, 'v38ManagerProducts');
    mountSheet(view, products);
    if (products && !view.productToggle?.isConnected) {
      const row = node(doc, 'div', '', 'vx-command-product-options');
      const toolbar = get(view, 'vxOrderToolbar');
      (toolbar || products).before(row);
      view.productToggle = action(row, 'Show unquoted products', () => {
        view.showAllProducts = !view.showAllProducts;
        paintProductList(view);
      });
      view.productToggle.setAttribute('aria-controls', products.id);
    }
    if (rail) paintEditor(view, rail);
    organizeHeader(view, header, bar);
    paintTools(view);
    paint(view);
  }

  globalThis.VXManagerCommand = Object.freeze({mount, referenceSlides, editProduct(doc, id) {
    const view = views.get(doc), rail = doc.getElementById('vxManagerDetailsColumn');
    if (!view || !rail) return;
    view.editorId = id ? 'vxProductEditorSlot' : 'vxCustomerControls';
    paintEditor(view, rail);
  }});
  try { if (typeof v38Manager !== 'undefined' && !v38Manager?.closed) mount(v38Manager?.document); } catch (_) {}
})();
