(() => {
  const tabs = Array.from(document.querySelectorAll('[data-tab]'));
  const packageButtons = Array.from(document.querySelectorAll('[data-package]'));
  const financeTerm = document.getElementById('loan-term');
  const currency = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD'});

  const vehicleAmount = 30000;
  const monthlyRate = 0.06 / 12;
  const vsc = {name: 'Vehicle service contract', price: 1800};
  const tire = {name: 'Tire & wheel protection', price: 600};
  const key = {name: 'Key & remote protection', price: 300};
  const packages = {
    premium: {name: 'Premium', products: [vsc, tire, key]},
    preferred: {name: 'Preferred', products: [vsc, tire]},
    value: {name: 'Value', products: [vsc]}
  };
  let selectedPackage = 'premium';

  function monthlyPayment(amount) {
    const months = Number(financeTerm.value);
    return currency.format(amount * monthlyRate / (1 - (1 + monthlyRate) ** -months));
  }

  function updateMenu() {
    for (const button of packageButtons) {
      const id = button.dataset.package;
      const amount = packages[id].products.reduce((subtotal, product) => subtotal + product.price, vehicleAmount);
      button.querySelector('[data-price]').textContent = monthlyPayment(amount);
      button.setAttribute('aria-pressed', String(id === selectedPackage));
    }
    const selected = packages[selectedPackage];
    document.getElementById('package-name').textContent = 'Included in ' + selected.name;
    const items = selected.products.map(product => {
      const item = document.createElement('li');
      item.textContent = product.name;
      return item;
    });
    document.getElementById('coverage-list').replaceChildren(...items);
    document.querySelector('[data-finance-detail]').textContent = financeTerm.value + ' months at 6.00% APR';
    document.getElementById('base-payment').textContent = monthlyPayment(vehicleAmount);
  }

  function showTab(id, focus = false) {
    for (const tab of tabs) {
      const active = tab.dataset.tab === id;
      tab.tabIndex = active ? 0 : -1;
      tab.setAttribute('aria-selected', String(active));
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
      if (active && focus) tab.focus({preventScroll: true});
    }
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => showTab(tab.dataset.tab));
    tab.addEventListener('keydown', event => {
      const targets = {ArrowLeft: (index + tabs.length - 1) % tabs.length, ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1};
      if (!Object.hasOwn(targets, event.key)) return;
      event.preventDefault();
      showTab(tabs[targets[event.key]].dataset.tab, true);
    });
  });

  document.querySelectorAll('[data-open-tab]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button > 0) return;
      const id = link.dataset.openTab;
      showTab(id);
      // A native fragment jump resets focus after click handlers have run.
      window.requestAnimationFrame(() => {
        const selected = tabs.find(tab => tab.dataset.tab === id && tab.tabIndex === 0);
        selected?.focus({preventScroll: true});
      });
    });
  });
  packageButtons.forEach(button => button.addEventListener('click', () => {
    selectedPackage = button.dataset.package;
    updateMenu();
  }));
  financeTerm.addEventListener('change', updateMenu);
  updateMenu();
})();

(() => {
  const form = document.getElementById('access-form');
  if (!form || !window.fetch) return;
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('[role="status"]');

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled || !form.reportValidity()) return;
    submit.disabled = true;
    status.textContent = 'Sending your request…';
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new URLSearchParams(new FormData(form)),
      });
      const result = await response.json();
      if (!response.ok || result.ok !== true) {
        throw new Error(result.message || 'The request could not be saved. Please try again.');
      }
      form.reset();
      status.textContent = result.message;
    } catch (error) {
      status.textContent = error instanceof TypeError || error instanceof SyntaxError
        ? 'Could not confirm delivery. Your entries are here so you can try again.'
        : error.message;
    } finally {
      submit.disabled = false;
      status.focus({preventScroll: true});
    }
  });
})();
