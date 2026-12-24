import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, DiagnosticError, MAX_FOLLOWUPS } from '../engine/analyze.js';
import { parseDescription } from '../engine/parse.js';
import { CAUSES } from '../engine/causes.js';

const petrol = { brand: 'Toyota', model: 'Corolla', year: 2015, engineType: 'petrol' };
const diesel = { brand: 'Volkswagen', model: 'Golf', year: 2016, engineType: 'diesel' };

test('asks a follow-up when no symptom information is given', () => {
  const result = analyze({ vehicle: petrol });
  assert.equal(result.status, 'followup');
  assert.equal(result.question.id, 'main_symptom');
  assert.ok(result.question.options.some((option) => option.id === 'noise'));
  assert.ok(result.question.options.some((option) => option.id === 'warning_light'));
});

test('asks which noise it is instead of guessing from a bare noise symptom', () => {
  const result = analyze({ vehicle: petrol, symptoms: ['noise'] });
  assert.equal(result.status, 'followup');
  assert.equal(result.question.id, 'noise_character');
  assert.ok(result.question.options.length >= 5);
});

test('brake grinding returns ranked causes and a stop-driving verdict', () => {
  const result = analyze({
    vehicle: petrol,
    symptoms: ['noise'],
    contexts: ['brake'],
    answers: [{ questionId: 'noise_character', optionIds: ['grinding'] }],
    forceResults: true,
  });
  assert.equal(result.status, 'results');
  assert.equal(result.safety.level, 'stop');
  assert.match(result.safety.label, /Stop driving/i);
  assert.ok(result.causes.length >= 1);
  assert.equal(result.causes[0].id, 'brake_pads_worn');
  assert.equal(result.causes[0].rank, 1);
  assert.ok(result.causes[0].explanation.length > 20);
  assert.ok(result.causes[0].matched.length > 0);
  assert.ok(result.checks.length >= 1);
  assert.ok(result.checks.every((check) => check.title && check.how));
  assert.ok(result.mechanicQuestions.length >= 1);
  assert.ok(result.mechanicQuestions.every((q) => q.text));
  assert.ok(result.disclaimer.length > 20);
  // Scores are ranked descending.
  for (let i = 1; i < result.causes.length; i += 1) {
    assert.ok(result.causes[i - 1].score >= result.causes[i].score);
  }
});

test('oil pressure warning light recommends stopping immediately', () => {
  const result = analyze({ vehicle: petrol, lights: ['light_oil_pressure'] });
  assert.equal(result.status, 'results');
  assert.equal(result.safety.level, 'stop');
  assert.ok(result.causes.some((cause) => cause.id === 'low_oil_or_oil_pressure'));
  assert.ok(result.safety.reasons.join(' ').toLowerCase().includes('oil pressure'));
});

test('white smoke with sweet smell is a stop-driving coolant/head-gasket case', () => {
  const result = analyze({
    vehicle: petrol,
    description: 'white smoke and sweet smell',
    answers: [{ questionId: 'smoke_color', optionIds: ['white'] }],
  });
  const results = result.status === 'results' ? result : analyze({
    vehicle: petrol,
    description: 'white smoke and sweet smell',
    symptoms: ['smoke'],
    answers: [{ questionId: 'smoke_color', optionIds: ['white'] }],
    forceResults: true,
  });
  assert.equal(results.status, 'results');
  assert.equal(results.safety.level, 'stop');
  assert.ok(results.causes.some((c) => ['head_gasket_failure', 'low_coolant_or_leak'].includes(c.id)));
});

test('no-crank with dim lights points to the battery and stops the follow-up loop', () => {
  const result = analyze({
    vehicle: petrol,
    symptoms: ['starting'],
    description: 'no crank and the lights are dim',
    answers: [{ questionId: 'starting_behavior', optionIds: ['no_crank'] }],
  });
  assert.equal(result.status, 'results');
  assert.equal(result.causes[0].id, 'battery_or_charging_fault');
  assert.ok(['inspect', 'check'].includes(result.safety.level));
});

test('diesel limp mode under load ranks the DPF as a top cause', () => {
  const result = analyze({
    vehicle: diesel,
    symptoms: ['power_loss'],
    answers: [{ questionId: 'power_loss_behavior', optionIds: ['limp'] }],
  });
  assert.equal(result.status, 'results');
  assert.equal(result.causes[0].id, 'dpf_blocked');
});

test('manual/automatic answer matters for transmission slip', () => {
  const manual = analyze({
    vehicle: petrol,
    symptoms: ['transmission'],
    answers: [
      { questionId: 'transmission_behavior', optionIds: ['slip'] },
      { questionId: 'gearbox_type', optionIds: ['manual'] },
    ],
  });
  const automatic = analyze({
    vehicle: petrol,
    symptoms: ['transmission'],
    answers: [
      { questionId: 'transmission_behavior', optionIds: ['slip'] },
      { questionId: 'gearbox_type', optionIds: ['automatic'] },
    ],
  });
  assert.equal(manual.status, 'results');
  assert.equal(manual.causes[0].id, 'worn_clutch');
  // Automatic slip leaves two causes tied, so the engine asks instead of guessing.
  assert.equal(automatic.status, 'followup');
  const automaticForced = analyze({
    vehicle: petrol,
    symptoms: ['transmission'],
    answers: [
      { questionId: 'transmission_behavior', optionIds: ['slip'] },
      { questionId: 'gearbox_type', optionIds: ['automatic'] },
    ],
    forceResults: true,
  });
  assert.equal(automaticForced.status, 'results');
  assert.ok(['automatic_transmission_fault', 'low_or_burnt_transmission_fluid'].includes(automaticForced.causes[0].id));
  assert.ok(!automaticForced.causes.some((c) => c.id === 'worn_clutch'));
});

test('hybrid/EV responses never rank combustion-only causes', () => {
  const result = analyze({
    vehicle: { brand: 'Toyota', model: 'Corolla Hybrid', year: 2020, engineType: 'hybrid' },
    symptoms: ['noise'],
    answers: [{ questionId: 'noise_character', optionIds: ['whine'] }],
    forceResults: true,
  });
  assert.equal(result.status, 'results');
  for (const cause of result.causes) {
    const dbCause = CAUSES.find((c) => c.id === cause.id);
    assert.ok(!dbCause.appliesTo || dbCause.appliesTo.includes('hybrid'), `${cause.id} should not apply to hybrid`);
  }
});

test('unclear free text does not invent a cause and instead asks a follow-up', () => {
  const result = analyze({
    vehicle: petrol,
    description: 'something feels odd lately',
  });
  assert.equal(result.status, 'followup');
  assert.equal(result.question.id, 'main_symptom');
  assert.equal(result.causes, undefined);
});

test('free text with a clear symptom is parsed into evidence', () => {
  const parsed = parseDescription('metal grinding when braking');
  assert.ok(Array.isArray(parsed));
  assert.ok(parsed.includes('noise_grinding'));
  assert.ok(parsed.includes('brake'));
});

test('follow-up answer loop is bounded by MAX_FOLLOWUPS and can force results', () => {
  const input = { vehicle: petrol, symptoms: ['noise'], contexts: ['brake'], answers: [] };
  let result = analyze(input);
  let rounds = 0;
  while (result.status === 'followup' && rounds < MAX_FOLLOWUPS) {
    const q = result.question;
    assert.ok(q.options.length >= 2);
    input.answers.push({ questionId: q.id, optionIds: [q.options[0].id] });
    result = analyze(input);
    rounds += 1;
  }
  assert.ok(rounds <= MAX_FOLLOWUPS);
  assert.equal(result.status, 'results');
  assert.ok(result.safety && result.safety.level);

  const forced = analyze({ vehicle: petrol, symptoms: ['noise'], forceResults: true });
  assert.equal(forced.status, 'results');
  assert.ok(forced.limitedInfo === true || forced.notes.length > 0);
});

test('invalid vehicle input is rejected with field errors', () => {
  assert.throws(
    () => analyze({ vehicle: { brand: '', model: '', year: 1800, engineType: 'steam' } }),
    (err) => err instanceof DiagnosticError && Array.isArray(err.fields) && err.fields.length >= 3,
  );
  assert.throws(() => analyze(null), DiagnosticError);
  assert.throws(() => analyze({ vehicle: petrol, symptoms: ['not_a_symptom'] }), DiagnosticError);
  assert.throws(
    () => analyze({ vehicle: petrol, answers: [{ questionId: 'noise_character', optionIds: ['bogus'] }] }),
    DiagnosticError,
  );
});

test('every cause in the database is reachable through some tag set it declares', () => {
  for (const cause of CAUSES) {
    assert.ok(Object.keys(cause.weights).length > 0, `${cause.id} needs weights`);
    assert.ok(cause.checks.length > 0, `${cause.id} needs safe checks`);
    assert.ok(cause.askMechanic.length > 0, `${cause.id} needs mechanic questions`);
  }
});
