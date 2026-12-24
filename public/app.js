(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const esc = (value) =>
    String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[ch]));

  const form = $('#diagnose-form');
  const followupEl = $('#followup');
  const reportEl = $('#report');
  const loadingEl = $('#loading');
  const optionsStatus = $('#options-status');
  const submitBtn = $('#diagnose-btn');
  const formError = $('#form-error');
  const followupPrompt = $('#followup-prompt');
  const followupHelp = $('#followup-help');
  const followupProgress = $('#followup-progress');
  const followupOptionsEl = $('#followup-options');
  const followupError = $('#followup-error');
  const followupSubmit = $('#followup-submit');
  const followupSkip = $('#followup-skip');
  const followupRestart = $('#followup-restart');

  const state = {
    meta: null,
    vehicle: { brand: '', model: '', year: '', engineType: '', engineDetail: '' },
    symptoms: new Set(),
    contexts: new Set(),
    lights: new Set(),
    answers: [],
    followup: null,
    followupSelected: new Set(),
    lastReport: null,
    activeRequest: 0,
    busy: false,
  };

  const reducedMotion = () =>
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function scrollToEl(el, focusEl) {
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    if (focusEl && typeof focusEl.focus === 'function') {
      try {
        focusEl.focus({ preventScroll: true });
      } catch {
        focusEl.focus();
      }
    }
  }

  /* ---------------- meta / option rendering ---------------- */

  async function loadMeta() {
    optionsStatus.hidden = false;
    optionsStatus.textContent = 'Loading diagnostic options…';
    submitBtn.disabled = true;
    try {
      const res = await fetch('/api/meta', { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const meta = await res.json();
      if (!meta || !Array.isArray(meta.symptoms) || !Array.isArray(meta.engineTypes)) {
        throw new Error('unexpected metadata shape');
      }
      state.meta = meta;
      populateMeta(meta);
      optionsStatus.hidden = true;
      submitBtn.disabled = false;
      hideFormError();
    } catch {
      optionsStatus.hidden = false;
      optionsStatus.textContent = 'Diagnostic options could not be loaded. Check your connection and reload the page.';
      showFormError('The diagnostic options could not be loaded from the server. Please reload the page and try again.');
    }
  }

  function populateMeta(meta) {
    const engineSelect = $('#engine-type');
    engineSelect.innerHTML =
      '<option value="" selected disabled>Select engine type</option>' +
      meta.engineTypes.map((e) => `<option value="${esc(e.id)}">${esc(e.label)}</option>`).join('');

    const yearInput = $('#year');
    if (meta.limits && meta.limits.yearMin) yearInput.min = String(meta.limits.yearMin);
    if (meta.limits && meta.limits.yearMax) yearInput.max = String(meta.limits.yearMax);
    const desc = $('#description');
    if (meta.limits && meta.limits.descriptionMax) desc.maxLength = Number(meta.limits.descriptionMax);

    renderChips($('#symptom-chips'), meta.symptoms, state.symptoms, 'symptom');
    renderChips($('#context-chips'), meta.contexts, state.contexts, 'context');
    renderChips($('#light-chips'), meta.lights, state.lights, 'light');
  }

  function renderChips(container, items, set, kind) {
    container.innerHTML = '';
    for (const item of items) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip';
      btn.dataset.value = item.id;
      btn.dataset.kind = kind;
      btn.textContent = item.label;
      btn.setAttribute('aria-pressed', set.has(item.id) ? 'true' : 'false');
      container.appendChild(btn);
    }
  }

  function toggleChip(btn) {
    const kind = btn.dataset.kind;
    const value = btn.dataset.value;
    const target = kind === 'symptom' ? state.symptoms : kind === 'context' ? state.contexts : state.lights;
    if (target.has(value)) target.delete(value);
    else target.add(value);
    btn.setAttribute('aria-pressed', target.has(value) ? 'true' : 'false');
  }

  [['#symptom-chips', 'symptom'], ['#context-chips', 'context'], ['#light-chips', 'light']].forEach(([sel, kind]) => {
    const container = $(sel);
    container.addEventListener('click', (event) => {
      const btn = event.target.closest('button.chip');
      if (!btn || !container.contains(btn) || btn.dataset.kind !== kind) return;
      toggleChip(btn);
    });
  });

  function clearAllChipGroups() {
    state.symptoms.clear();
    state.contexts.clear();
    state.lights.clear();
    document.querySelectorAll('#symptom-chips .chip, #context-chips .chip, #light-chips .chip').forEach((btn) => {
      btn.setAttribute('aria-pressed', 'false');
    });
  }

  /* ---------------- errors / busy ---------------- */

  function showFormError(message, extraItems = []) {
    const items = Array.isArray(extraItems) ? extraItems : [];
    formError.innerHTML =
      `<strong>Please check the form:</strong> ${esc(message)}` +
      (items.length ? `<ul><li>${items.map((i) => esc(i)).join('</li><li>')}</li></ul>` : '');
    formError.hidden = false;
  }

  function hideFormError() {
    formError.hidden = true;
    formError.innerHTML = '';
    form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
  }

  function showFollowupError(message) {
    followupError.textContent = message;
    followupError.hidden = false;
  }

  function hideFollowupError() {
    followupError.hidden = true;
    followupError.textContent = '';
  }

  function setBusy(busy) {
    state.busy = busy;
    submitBtn.disabled = busy || !state.meta;
    $('#reset-btn').disabled = busy;
    followupSubmit.disabled = busy;
    followupSkip.disabled = busy;
    followupRestart.disabled = busy;
    loadingEl.hidden = !busy;
    if (busy) {
      submitBtn.setAttribute('aria-busy', 'true');
    } else {
      submitBtn.removeAttribute('aria-busy');
    }
  }

  /* ---------------- validation ---------------- */

  function readForm() {
    const brand = $('#brand').value.trim();
    const model = $('#model').value.trim();
    const yearRaw = $('#year').value.trim();
    const engineType = $('#engine-type').value;
    const engineDetail = $('#engine-detail').value.trim();
    const description = $('#description').value.trim();

    const limits = (state.meta && state.meta.limits) || { yearMin: 1950, yearMax: new Date().getFullYear() + 1 };
    const errors = [];
    const invalidFieldIds = [];

    if (!brand) {
      errors.push('Enter the car brand, for example Toyota.');
      invalidFieldIds.push('brand');
    }
    if (!model) {
      errors.push('Enter the car model, for example Corolla.');
      invalidFieldIds.push('model');
    }
    const yearNum = /^\d{4}$/.test(yearRaw) ? Number(yearRaw) : NaN;
    if (!Number.isInteger(yearNum) || yearNum < limits.yearMin || yearNum > limits.yearMax) {
      errors.push(`Enter a model year between ${limits.yearMin} and ${limits.yearMax}.`);
      invalidFieldIds.push('year');
    }
    const validEngines = (state.meta && state.meta.engineTypes ? state.meta.engineTypes : []).map((e) => e.id);
    if (!engineType || !validEngines.includes(engineType)) {
      errors.push('Choose the engine type (for example petrol, diesel, hybrid or electric).');
      invalidFieldIds.push('engine-type');
    }

    return {
      errors,
      invalidFieldIds,
      vehicle: { brand, model, year: yearNum, engineType, engineDetail },
      description,
    };
  }

  /* ---------------- diagnose flow ---------------- */

  async function handleSubmit(event) {
    event.preventDefault();
    if (state.busy) return;
    if (!state.meta) {
      showFormError('The diagnostic options have not loaded yet. Please reload the page and try again.');
      return;
    }
    const parsed = readForm();
    hideFormError();
    if (parsed.errors.length) {
      parsed.invalidFieldIds.forEach((id) => $('#' + id).setAttribute('aria-invalid', 'true'));
      showFormError('Some details are missing or invalid before we can diagnose.', parsed.errors);
      const first = $('#' + parsed.invalidFieldIds[0]);
      if (first) scrollToEl(form, first);
      return;
    }

    state.vehicle = parsed.vehicle;
    state.answers = [];
    state.followup = null;
    state.lastReport = null;
    state.description = parsed.description;
    hideFollowupError();
    reportEl.hidden = true;
    reportEl.innerHTML = '';
    followupEl.hidden = true;

    await requestDiagnosis(false);
  }

  function buildPayload(forceResults) {
    return {
      vehicle: {
        brand: state.vehicle.brand,
        model: state.vehicle.model,
        year: Number(state.vehicle.year),
        engineType: state.vehicle.engineType,
        engineDetail: state.vehicle.engineDetail,
      },
      symptoms: [...state.symptoms],
      contexts: [...state.contexts],
      lights: [...state.lights],
      description: state.description,
      answers: state.answers,
      forceResults: Boolean(forceResults),
    };
  }

  function currentView() {
    if (!followupEl.hidden) return 'followup';
    if (!reportEl.hidden) return 'report';
    return 'form';
  }

  async function requestDiagnosis(forceResults) {
    const token = ++state.activeRequest;
    setBusy(true);
    form.hidden = true;
    followupEl.hidden = true;
    reportEl.hidden = true;

    let res;
    let data = null;
    try {
      res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(buildPayload(forceResults)),
      });
      try {
        data = await res.json();
      } catch {
        data = null;
      }
    } catch {
      if (token !== state.activeRequest) return;
      setBusy(false);
      handleRequestFailure(
        'Could not reach the diagnostic service. Check your internet connection and try again.',
        [],
      );
      return;
    }
    if (token !== state.activeRequest) return;
    setBusy(false);

    if (!res.ok) {
      const message =
        data && typeof data.error === 'string' && data.error
          ? data.error
          : 'The diagnostic service could not process your request. Please try again.';
      const fields =
        data && Array.isArray(data.fields)
          ? data.fields
          : data && Array.isArray(data.invalidFields)
            ? data.invalidFields
            : [];
      handleRequestFailure(message, fields);
      return;
    }

    if (!data || (data.status !== 'followup' && data.status !== 'results')) {
      handleRequestFailure('The diagnostic service returned an unexpected response. Please try again.', []);
      return;
    }

    if (data.status === 'followup' && data.question && Array.isArray(data.question.options)) {
      state.followup = data;
      state.followupSelected = new Set();
      renderFollowup(data);
      return;
    }

    if (data.status === 'results') {
      state.followup = null;
      state.lastReport = data;
      renderReport(data);
      return;
    }

    handleRequestFailure('The diagnostic service returned an unexpected response. Please try again.', []);
  }

  function handleRequestFailure(message, fields) {
    if (currentView() === 'followup' && state.followup) {
      followupEl.hidden = false;
      showFollowupError(message);
      scrollToEl(followupEl, followupPrompt);
      return;
    }
    // Return to the form so vehicle field problems can be fixed.
    form.hidden = false;
    followupEl.hidden = true;
    reportEl.hidden = true;
    const fieldIds = [];
    const readable = [];
    const map = {
      brand: ['brand', 'Brand'],
      model: ['model', 'Model'],
      year: ['year', 'Year'],
      engineType: ['engine-type', 'Engine type'],
      description: ['description', 'Description'],
      symptoms: ['symptom-label', 'Symptoms'],
      answers: ['followup-prompt', 'Answers'],
    };
    for (const field of fields) {
      if (map[field]) {
        fieldIds.push(map[field][0]);
        readable.push(`Check the ${map[field][1].toLowerCase()} field.`);
      }
    }
    fieldIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && ['INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) el.setAttribute('aria-invalid', 'true');
    });
    showFormError(message, readable);
    const focusTarget = fieldIds.length ? document.getElementById(fieldIds[0]) : formTitle;
    scrollToEl(form, focusTarget);
  }

  const formTitle = $('#form-title');

  /* ---------------- follow-up handling ---------------- */

  function renderFollowup(data) {
    const q = data.question;
    form.hidden = true;
    reportEl.hidden = true;
    followupEl.hidden = false;
    hideFollowupError();
    hideFormError();

    const answered = Number.isFinite(data.answeredCount) ? data.answeredCount : 0;
    const max = Number.isFinite(data.maxFollowUps) ? data.maxFollowUps : 4;
    const remaining = Math.max(1, max - answered);
    followupProgress.textContent = remaining === 1 ? '· last one' : `· ${remaining} possible`;

    followupPrompt.textContent = q.prompt;
    followupHelp.textContent = q.help || '';
    followupHelp.hidden = !q.help;

    followupOptionsEl.innerHTML = '';
    followupOptionsEl.dataset.multi = q.multi ? 'true' : 'false';
    for (const option of q.options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip chip-option';
      btn.dataset.option = option.id;
      btn.textContent = option.label;
      btn.setAttribute('aria-pressed', 'false');
      followupOptionsEl.appendChild(btn);
    }

    followupSkip.hidden = q.id === 'main_symptom';
    followupSubmit.disabled = true;
    setBusy(false);
    scrollToEl(followupEl, followupPrompt);
  }

  followupOptionsEl.addEventListener('click', (event) => {
    const btn = event.target.closest('button.chip-option');
    if (!btn || !followupOptionsEl.contains(btn)) return;
    const multi = followupOptionsEl.dataset.multi === 'true';
    const id = btn.dataset.option;
    if (multi) {
      if (state.followupSelected.has(id)) state.followupSelected.delete(id);
      else state.followupSelected.add(id);
    } else if (state.followupSelected.has(id)) {
      state.followupSelected.clear();
    } else {
      state.followupSelected.clear();
      state.followupSelected.add(id);
    }
    hideFollowupError();
    syncFollowupSelection();
  });

  function syncFollowupSelection() {
    followupOptionsEl.querySelectorAll('button.chip-option').forEach((btn) => {
      btn.setAttribute('aria-pressed', state.followupSelected.has(btn.dataset.option) ? 'true' : 'false');
    });
    followupSubmit.disabled = state.busy || state.followupSelected.size === 0;
  }

  function upsertAnswer(questionId, optionIds) {
    const existing = state.answers.find((a) => a.questionId === questionId);
    if (existing) existing.optionIds = optionIds;
    else state.answers.push({ questionId, optionIds });
  }

  async function handleFollowupSubmit() {
    if (state.busy || !state.followup) return;
    if (state.followupSelected.size === 0) {
      showFollowupError('Select at least one option to continue. If you are not sure, choose "Not sure" or use "Skip & show best guess".');
      return;
    }
    hideFollowupError();
    const q = state.followup.question;
    upsertAnswer(q.id, [...state.followupSelected]);
    await requestDiagnosis(false);
  }

  async function handleFollowupSkip() {
    if (state.busy || !state.followup) return;
    hideFollowupError();
    await requestDiagnosis(true);
  }

  function restartToForm({ clearVehicle = false } = {}) {
    state.activeRequest += 1;
    setBusy(false);
    state.answers = [];
    state.followup = null;
    state.followupSelected = new Set();
    state.lastReport = null;
    state.description = '';
    clearAllChipGroups();
    $('#description').value = '';
    if (clearVehicle) {
      form.reset();
      const engineSelect = $('#engine-type');
      if (engineSelect) engineSelect.value = '';
    }
    hideFormError();
    hideFollowupError();
    followupEl.hidden = true;
    reportEl.hidden = true;
    reportEl.innerHTML = '';
    form.hidden = false;
    const firstInput = $('#brand');
    scrollToEl(form, firstInput);
  }

  /* ---------------- report rendering ---------------- */

  const CAUSE_SAFETY_LABELS = {
    stop: 'Stop driving',
    inspect: 'Inspect soon',
    check: 'Monitor',
  };

  function formatDate(iso) {
    const date = iso ? new Date(iso) : new Date();
    if (Number.isNaN(date.getTime())) return '';
    try {
      return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    } catch {
      return date.toLocaleString();
    }
  }

  function safetyLevelOf(level) {
    return ['stop', 'inspect', 'check'].includes(level) ? level : 'check';
  }

  function confidenceOf(level) {
    return ['high', 'moderate', 'low'].includes(level) ? level : 'low';
  }

  function renderReport(data) {
    const vehicle = data.vehicle || {};
    const safety = data.safety || {};
    const level = safetyLevelOf(safety.level);
    const conf = confidenceOf(data.confidence);
    const causes = Array.isArray(data.causes) ? data.causes : [];
    const checks = Array.isArray(data.checks) ? data.checks : [];
    const questions = Array.isArray(data.mechanicQuestions) ? data.mechanicQuestions : [];
    const notes = Array.isArray(data.notes) ? data.notes.filter(Boolean) : [];
    const evidence = Array.isArray(data.evidence) ? data.evidence : [];
    const dateText = formatDate(data.generatedAt);

    const title = `${vehicle.brand || 'Vehicle'} ${vehicle.model || ''}`.trim();
    const metaParts = [vehicle.year, vehicle.engineLabel || vehicle.engineType];
    if (vehicle.engineDetail) metaParts.push(vehicle.engineDetail);
    const engineLine = [vehicle.engineLabel || vehicle.engineType, vehicle.engineDetail]
      .filter(Boolean)
      .join(' · ');

    const causesHtml = causes.length
      ? `<ol class="cause-list">
        ${causes
          .map((cause) => {
            const causeLevel = safetyLevelOf(cause.safety);
            const pct = Math.max(0, Math.min(100, Number(cause.matchPercent) || 0));
            const confidenceLabel = cause.confidenceLabel || 'Possible';
            const badgeClass = cause.rank === 1 ? 'badge-first' : 'badge-rank';
            return `<li class="cause-card">
              <div class="cause-head">
                <span class="cause-rank" aria-hidden="true">${esc(cause.rank)}</span>
                <div class="cause-main">
                  <div class="cause-badges">
                    <span class="badge ${badgeClass}">${esc(confidenceLabel)}</span>
                    <span class="badge badge-${causeLevel}">${esc(CAUSE_SAFETY_LABELS[causeLevel])}</span>
                  </div>
                  <h4>${esc(cause.name)}</h4>
                  <p class="cause-cat">${esc(cause.category || 'General')}${cause.likelihood ? ` · ${esc(cause.likelihood)} likelihood` : ''}</p>
                </div>
                <div class="cause-match">
                  <span class="match-num">${esc(pct)}%</span>
                  <span class="match-label">match</span>
                </div>
              </div>
              <div class="meter" role="img" aria-label="Match strength ${esc(pct)} percent">
                <span class="meter-fill" data-pct="${esc(pct)}"></span>
              </div>
              <p class="cause-explain">${esc(cause.explanation)}</p>
            </li>`;
          })
          .join('')}
      </ol>`
      : `<p class="empty-state">No specific cause could be ranked from the information given. Add a main symptom or answer the follow-up question, then diagnose again.</p>`;

    const checksHtml = checks.length
      ? `<ul class="check-list">
          ${checks
            .map(
              (check) => `<li>
                <h4>${esc(check.title)}</h4>
                <p>${esc(check.how)}</p>
                ${check.forCause ? `<p class="for-cause">Helps check: ${esc(check.forCause)}</p>` : ''}
              </li>`,
            )
            .join('')}
        </ul>`
      : '';

    const questionsHtml = questions.length
      ? `<ol class="ask-list">
          ${questions
            .map(
              (q) => `<li>
                <p>${esc(q.text)}</p>
                ${q.forCause ? `<p class="for-cause">Relates to: ${esc(q.forCause)}</p>` : ''}
              </li>`,
            )
            .join('')}
        </ol>`
      : '';

    const fullText = `${title} ${metaParts.join(' ')} ${engineLine} ${vehicle.engineDetail || ''} ${data.disclaimer || ''}`;
    const longReport = fullText.length > 140;

    reportEl.innerHTML = `
      <div class="report-head">
        <div>
          <p class="eyebrow">Diagnostic report</p>
          <h2 id="report-title" tabindex="-1">${esc(title)}</h2>
          <p class="report-meta">
            ${esc(metaParts.filter(Boolean).join(' · '))}${dateText ? ` · ${esc(dateText)}` : ''}
          </p>
        </div>
        <div class="report-actions print-hide">
          <button type="button" class="btn btn-primary" data-action="print">Print report</button>
          <button type="button" class="btn btn-outline" data-action="new">New diagnosis</button>
        </div>
      </div>

      <p class="confidence-line">
        Overall confidence:
        <span class="badge badge-${conf}">${esc(data.confidenceLabel || conf)}</span>
        ${data.limitedInfo ? '<span class="badge badge-inspect">Limited information</span>' : ''}
        ${data.followUpAsked ? `<span class="small">· ${esc(data.followUpAsked)} follow-up ${Number(data.followUpAsked) === 1 ? 'answer' : 'answers'} used</span>` : ''}
      </p>

      ${longReport ? '<p class="muted small print-only-note">If this report is several pages long, enable "Headers and footers" in your browser print dialog.</p>' : ''}

      <section class="verdict verdict-${level}" aria-label="Safety verdict">
        <p class="verdict-kicker">Safety verdict</p>
        <h3>${esc(safety.label || 'Get the car inspected')}</h3>
        <p>${esc(safety.summary || '')}</p>
        ${
          Array.isArray(safety.reasons) && safety.reasons.length
            ? `<ul class="verdict-reasons">${safety.reasons.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>`
            : ''
        }
        ${
          level === 'stop'
            ? '<p class="verdict-urgent">If you smell fuel or burning, see heavy smoke, or notice brakes or steering behaving abnormally, stop in a safe place and call for roadside help.</p>'
            : ''
        }
      </section>

      ${
        notes.length
          ? `<div class="callout callout-note" role="note">
              <strong>Please note</strong>
              <ul>${notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
            </div>`
          : ''
      }

      <section class="report-section" aria-label="Most likely causes">
        <h3>Most likely causes, ranked</h3>
        <p class="muted small">Ranked from the built-in database using the symptoms and answers you provided.</p>
        ${causesHtml}
      </section>

      <div class="report-grid">
        <section aria-label="Safe checks you can do">
          <h3>Safe checks you can do</h3>
          <p class="check-note">Only do these when it is safe: work on a flat surface with the engine off and cool, never open a hot coolant cap, and never get under a car held only by a jack.</p>
          ${checksHtml || '<p class="empty-state">No specific checks for this case — ask your mechanic to inspect the car.</p>'}
        </section>
        <section aria-label="What to ask your mechanic">
          <h3>What to ask your mechanic</h3>
          <p class="check-note">Read or show these questions at the workshop.</p>
          ${questionsHtml || '<p class="empty-state">Ask your mechanic for a full inspection and fault-code scan.</p>'}
        </section>
      </div>

      <section class="report-section evidence" aria-label="Information used">
        <h3>Information used</h3>
        ${
          evidence.length
            ? `<div class="chips">${evidence.map((e) => `<span class="chip-static">${esc(e)}</span>`).join('')}</div>`
            : '<p class="muted small">No symptoms were recorded; the report is based on the vehicle details only.</p>'
        }
      </section>

      <section class="disclaimer" aria-label="Disclaimer">
        <p>${esc(data.disclaimer || 'This report is general guidance from a built-in rule-based database, not a substitute for a hands-on inspection by a qualified mechanic.')}</p>
        <p>Generated ${esc(dateText)} by Yasser Boulmeltout · Free built-in diagnostic database, no paid services.</p>
      </section>
    `;

    reportEl.querySelectorAll('.meter-fill[data-pct]').forEach((fill) => {
      const pct = Math.max(0, Math.min(100, Number(fill.dataset.pct) || 0));
      const step = Math.round(pct / 5) * 5;
      fill.classList.add(`meter-w-${step}`);
    });

    form.hidden = true;
    followupEl.hidden = true;
    reportEl.hidden = false;
    reportEl.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    const heading = $('#report-title', reportEl);
    if (heading) {
      try {
        heading.focus({ preventScroll: true });
      } catch {
        heading.focus();
      }
    }
  }

  reportEl.addEventListener('click', (event) => {
    const actionBtn = event.target.closest('[data-action]');
    if (!actionBtn || !reportEl.contains(actionBtn)) return;
    const action = actionBtn.dataset.action;
    if (action === 'print') {
      window.print();
    } else if (action === 'new') {
      restartToForm({ clearVehicle: false });
    }
  });

  /* ---------------- form events ---------------- */

  form.addEventListener('submit', handleSubmit);

  form.addEventListener('reset', (event) => {
    event.preventDefault();
    state.activeRequest += 1;
    setBusy(false);
    form.reset();
    const engineSelect = $('#engine-type');
    if (engineSelect) engineSelect.value = '';
    clearAllChipGroups();
    hideFormError();
    optionsStatus.hidden = !state.meta;
  });

  followupSubmit.addEventListener('click', handleFollowupSubmit);
  followupSkip.addEventListener('click', handleFollowupSkip);
  followupRestart.addEventListener('click', () => restartToForm({ clearVehicle: false }));

  loadMeta();
})();
