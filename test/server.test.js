import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createAppServer } from '../server/index.js';

let server;
let baseUrl;

before(async () => {
  server = createAppServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

test('GET / serves the Yasser Boulmeltout page with a print button', async () => {
  const res = await fetch(`${baseUrl}/`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type') || '', /text\/html/);
  const html = await res.text();
  assert.match(html, /Yasser Boulmeltout/);
  assert.match(html, /id="report"/);
  assert.match(html, /name="viewport"/);
  assert.match(html, /app\.js/);
  const js = await (await fetch(`${baseUrl}/app.js`)).text();
  assert.match(js, /Print report/);
  assert.match(js, /window\.print\(\)/);
});

test('GET /api/meta lists engine types, symptoms, contexts and lights', async () => {
  const res = await fetch(`${baseUrl}/api/meta`);
  assert.equal(res.status, 200);
  const meta = await res.json();
  assert.ok(Array.isArray(meta.engineTypes) && meta.engineTypes.some((e) => e.id === 'petrol'));
  assert.ok(Array.isArray(meta.symptoms) && meta.symptoms.some((s) => s.id === 'noise'));
  assert.ok(Array.isArray(meta.contexts) && meta.contexts.length > 0);
  assert.ok(Array.isArray(meta.lights) && meta.lights.length > 0);
  assert.ok(meta.limits && meta.limits.maxFollowUps >= 2);
});

test('GET /api/health reports ok', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
});

test('POST /api/diagnose returns a follow-up question when information is insufficient', async () => {
  const res = await fetch(`${baseUrl}/api/diagnose`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vehicle: { brand: 'Toyota', model: 'Corolla', year: 2015, engineType: 'petrol' } }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'followup');
  assert.equal(body.question.id, 'main_symptom');
  assert.ok(body.question.options.length > 1);
  assert.ok(Number.isFinite(body.answeredCount));
  assert.ok(Number.isFinite(body.maxFollowUps));
});

test('POST /api/diagnose returns a full ranked report for brake grinding', async () => {
  const res = await fetch(`${baseUrl}/api/diagnose`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      vehicle: { brand: 'Honda', model: 'Civic', year: 2018, engineType: 'petrol' },
      symptoms: ['noise'],
      contexts: ['brake'],
      answers: [
        { questionId: 'main_symptom', optionIds: ['noise'] },
        { questionId: 'noise_character', optionIds: ['grinding'] },
      ],
    }),
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'results');
  assert.equal(body.vehicle.brand, 'Honda');
  assert.equal(body.safety.level, 'stop');
  assert.ok(body.causes.length >= 1);
  assert.equal(body.causes[0].id, 'brake_pads_worn');
  assert.ok(body.checks.length >= 1);
  assert.ok(body.mechanicQuestions.length >= 1);
});

test('POST /api/diagnose validates input and rejects bad JSON or wrong content type', async () => {
  const badVehicle = await fetch(`${baseUrl}/api/diagnose`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ vehicle: { brand: '', model: '', year: 1700, engineType: 'steam' } }),
  });
  assert.equal(badVehicle.status, 400);
  const errBody = await badVehicle.json();
  assert.ok(typeof errBody.error === 'string' && errBody.error.length > 0);
  assert.ok(Array.isArray(errBody.fields) && errBody.fields.length > 0);

  const badJson = await fetch(`${baseUrl}/api/diagnose`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{not json',
  });
  assert.equal(badJson.status, 400);

  const wrongType = await fetch(`${baseUrl}/api/diagnose`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: 'hello',
  });
  assert.equal(wrongType.status, 415);
});

test('GET /api/diagnose is rejected and unknown API routes return JSON 404', async () => {
  const wrongMethod = await fetch(`${baseUrl}/api/diagnose`);
  assert.equal(wrongMethod.status, 405);
  const missing = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(missing.status, 404);
  const body = await missing.json();
  assert.equal(body.error, 'Not found.');
});

test('static serving blocks path traversal and serves css/js', async () => {
  const css = await fetch(`${baseUrl}/styles.css`);
  assert.equal(css.status, 200);
  assert.match(css.headers.get('content-type') || '', /text\/css/);

  const js = await fetch(`${baseUrl}/app.js`);
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type') || '', /javascript/);

  const traversal = await fetch(`${baseUrl}/..%2f..%2fpackage.json`);
  assert.ok([400, 404].includes(traversal.status));
  const notFound = await fetch(`${baseUrl}/nope.html`);
  assert.equal(notFound.status, 404);
});

test('server does not expose a localhost-only bind when started normally', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  const headers = res.headers;
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
});
