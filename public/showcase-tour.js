(() => {
  'use strict';

  // This page is a fictional, browser-only tour. It never opens or edits a deal.
  const byId = id => document.getElementById(id);
  const financeTerm = byId('loan-term');
  const years = byId('demo-years');
  const miles = byId('demo-miles');
  const timeBasis = byId('demo-time-basis');
  const mileBasis = byId('demo-mile-basis');
  const wrap = byId('demo-wrap');
  const modelInput = byId('demo-model-correction');
  if (!financeTerm || !years || !miles || !modelInput) return;

  const number = new Intl.NumberFormat('en-US');
  let slide = 0;
  let vscMonths = 72;
  let vscMiles = 100000;
  let lastMileBasis = 'total';

  const writeAll = (selector, text) => {
    document.querySelectorAll(selector).forEach(node => { node.textContent = text; });
  };

  function coverageText() {
    return vscMonths + ' months · ' + number.format(vscMiles) +
      (lastMileBasis === 'additional' ? ' additional miles' : ' miles · total odometer limit');
  }

  function updateStage() {
    const selected = document.querySelector('[data-package][aria-pressed="true"]');
    const packageName = selected.querySelector('.tier-name').textContent;
    const packageProducts = Array.from(selected.querySelectorAll('.tier-products span'), node => node.textContent);
    const price = selected.querySelector('[data-price]').textContent;
    const slides = [
      {
        scene: 'opening', icon: '#vehicle', title: 'Congratulations!',
        copy: 'Review your vehicle and coverage.',
        detail: byId('demo-model-result').textContent + ' · Ownership presentation',
      },
      {
        scene: 'coverage', icon: '#shield', title: 'Vehicle service contract',
        copy: wrap.checked ? 'Wrap coverage · See the plan agreement for covered repairs.' : 'See the plan agreement for covered repairs.',
        detail: coverageText(),
      },
      {
        scene: 'package', icon: '#panels', title: packageName + ' package',
        copy: packageProducts.join(' · '),
        detail: price + ' / month · ' + financeTerm.value + ' months · Illustrative',
      },
    ];
    const current = slides[slide];
    document.querySelector('.mini-stage').dataset.slide = current.scene;
    document.querySelector('[data-stage-icon]').setAttribute('href', current.icon);
    writeAll('[data-stage-title]', current.title);
    writeAll('[data-stage-copy]', current.copy);
    writeAll('[data-stage-detail]', current.detail);
    byId('demo-slide-count').textContent = String(slide + 1).padStart(2, '0') + ' / 03';
  }

  function updateFinanceTerm() {
    writeAll('[data-tour-term]', 'Finance term · ' + financeTerm.value + ' months');
    updateStage();
  }

  function updateCoverage() {
    const enteredYears = Number(years.value);
    const enteredMiles = Number(miles.value);
    const validYears = years.value.trim() !== '' && Number.isInteger(enteredYears) && enteredYears >= 1 && enteredYears <= 15;
    const validMiles = miles.value.trim() !== '' && Number.isInteger(enteredMiles) && enteredMiles >= 1 && enteredMiles <= 999999;
    years.setAttribute('aria-invalid', String(!validYears));
    miles.setAttribute('aria-invalid', String(!validMiles));
    byId('demo-years-label').textContent = timeBasis.value === 'additional' ? 'Additional years' : 'Contract years';
    byId('demo-miles-label').textContent = mileBasis.value === 'additional' ? 'Additional miles' : 'Total odometer limit';
    document.querySelectorAll('[data-demo-wrap-label]').forEach(node => { node.hidden = !wrap.checked; });

    const result = document.querySelector('.vsc-result');
    result.dataset.invalid = String(!validYears || !validMiles);
    if (!validYears || !validMiles) {
      byId('demo-vsc-summary').textContent = 'Review the highlighted demo fields';
      byId('demo-vsc-basis').textContent = !validYears
        ? 'Use 1–15 whole years for this example.'
        : 'Enter a mileage limit from 1 to 999,999 for this example.';
      updateStage();
      return;
    }

    vscMonths = enteredYears * 12;
    vscMiles = enteredMiles;
    lastMileBasis = mileBasis.value;
    byId('demo-vsc-summary').textContent = coverageText();
    byId('demo-vsc-basis').textContent =
      (timeBasis.value === 'additional' ? 'Starts today / delivery' : 'Starts at original in-service') +
      (wrap.checked ? ' · Wrap coverage' : '');
    writeAll('[data-demo-vsc-terms]', coverageText());
    updateStage();
  }

  function applyModel(useSample) {
    const model = useSample ? 'Sedan' : modelInput.value.trim();
    if (!model) {
      modelInput.setCustomValidity('Enter the model for this fictional example.');
      modelInput.reportValidity();
      return;
    }
    modelInput.setCustomValidity('');
    modelInput.value = model;
    byId('demo-model-result').textContent = model;
    byId('demo-identity-status').textContent = useSample ? 'Sample VIN result' : 'Manager correction';
    writeAll('[data-demo-vehicle]', '2026 Example ' + model);
    updateStage();
  }

  financeTerm.addEventListener('change', updateFinanceTerm);
  [years, miles].forEach(input => input.addEventListener('input', updateCoverage));
  [timeBasis, mileBasis, wrap].forEach(input => input.addEventListener('change', updateCoverage));
  byId('demo-apply-model').addEventListener('click', () => applyModel(false));
  byId('demo-use-vin').addEventListener('click', () => applyModel(true));
  modelInput.addEventListener('input', () => modelInput.setCustomValidity(''));
  modelInput.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    applyModel(false);
  });
  document.querySelector('[data-present-package]').addEventListener('click', () => { slide = 2; updateStage(); });
  document.querySelectorAll('[data-package]').forEach(button => button.addEventListener('click', updateStage));
  document.querySelector('[data-tour-previous]').addEventListener('click', () => { slide = (slide + 2) % 3; updateStage(); });
  document.querySelector('[data-tour-next]').addEventListener('click', () => { slide = (slide + 1) % 3; updateStage(); });
  updateFinanceTerm();
  updateCoverage();
})();
