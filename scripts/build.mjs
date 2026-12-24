import { existsSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { CAUSES } from '../engine/causes.js';
import { QUESTIONS } from '../engine/questions.js';
import { isKnownTag } from '../engine/vocab.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const problems = [];

function fail(message) {
  problems.push(message);
}

// ---- 1. JavaScript syntax check for every source file that ships ----
const jsFiles = [
  'engine/vocab.js',
  'engine/causes.js',
  'engine/questions.js',
  'engine/parse.js',
  'engine/analyze.js',
  'server/index.js',
  'public/app.js',
  'scripts/build.mjs',
];
for (const relative of jsFiles) {
  const target = path.join(root, relative);
  if (!existsSync(target)) {
    fail(`missing source file: ${relative}`);
    continue;
  }
  const check = spawnSync(process.execPath, ['--check', target], { encoding: 'utf8' });
  if (check.status !== 0) {
    fail(`syntax error in ${relative}: ${(check.stderr || '').split('\n').slice(0, 4).join(' | ')}`);
  }
}

// ---- 2. Database integrity: causes only reference known vocabulary tags ----
if (CAUSES.length < 10) fail('cause database is unexpectedly small');
const seenCauseIds = new Set();
for (const cause of CAUSES) {
  if (!cause.id || seenCauseIds.has(cause.id)) fail(`invalid or duplicate cause id: ${cause.id}`);
  seenCauseIds.add(cause.id);
  for (const field of ['name', 'summary', 'explanation', 'category']) {
    if (!cause[field] || typeof cause[field] !== 'string') fail(`cause ${cause.id} missing ${field}`);
  }
  if (!['stop', 'inspect', 'check'].includes(cause.safety)) fail(`cause ${cause.id} has invalid safety ${cause.safety}`);
  if (!cause.weights || Object.keys(cause.weights).length === 0) fail(`cause ${cause.id} has no weights`);
  for (const tag of Object.keys(cause.weights || {})) {
    if (!isKnownTag(tag)) fail(`cause ${cause.id} references unknown tag: ${tag}`);
  }
  if (!Array.isArray(cause.checks) || cause.checks.length === 0) fail(`cause ${cause.id} has no safe checks`);
  if (!Array.isArray(cause.askMechanic) || cause.askMechanic.length === 0) {
    fail(`cause ${cause.id} has no mechanic questions`);
  }
  for (const engine of cause.appliesTo || []) {
    if (!['petrol', 'diesel', 'hybrid', 'electric'].includes(engine)) {
      fail(`cause ${cause.id} has invalid engine type ${engine}`);
    }
  }
}

// ---- 3. Question bank integrity: options use known tags, ids unique ----
const seenQuestionIds = new Set();
for (const question of QUESTIONS) {
  if (!question.id || seenQuestionIds.has(question.id)) fail(`invalid or duplicate question id: ${question.id}`);
  seenQuestionIds.add(question.id);
  if (!Array.isArray(question.options) || question.options.length < 2) {
    fail(`question ${question.id} needs at least two options`);
  }
  const optionIds = new Set();
  for (const option of question.options || []) {
    if (!option.id || optionIds.has(option.id)) fail(`question ${question.id} has invalid/duplicate option ${option.id}`);
    optionIds.add(option.id);
    for (const tag of option.tags || []) {
      if (!isKnownTag(tag)) fail(`question ${question.id} option ${option.id} references unknown tag ${tag}`);
    }
  }
}

// ---- 4. Frontend asset wiring ----
const publicDir = path.join(root, 'public');
for (const asset of ['index.html', 'styles.css', 'app.js', 'favicon.svg']) {
  const target = path.join(publicDir, asset);
  if (!existsSync(target)) fail(`missing public asset: ${asset}`);
}
const html = await readFile(path.join(publicDir, 'index.html'), 'utf8');
for (const ref of ['styles.css', 'app.js', 'favicon.svg']) {
  if (!html.includes(ref)) fail(`index.html does not reference ${ref}`);
}
if (!/<meta[^>]+viewport/i.test(html)) fail('index.html is missing a responsive viewport meta tag');
if (!/id="report"/.test(html)) fail('index.html is missing the report section');
const appJs = await readFile(path.join(publicDir, 'app.js'), 'utf8');
if (!appJs.includes('Print report') || !appJs.includes('data-action="print"') || !appJs.includes('window.print()')) {
  fail('app.js does not render a working print report button');
}
if (!appJs.includes('/api/diagnose') || !appJs.includes('/api/meta')) {
  fail('app.js is not wired to the diagnostic API');
}
if (/https?:\/\//.test(appJs) && !appJs.includes('localhost')) {
  // The app must not call paid or third-party APIs from the browser.
  const external = appJs.match(/https?:\/\/[^\s'"`]+/g) || [];
  if (external.length) fail(`app.js references external URLs: ${external.join(', ')}`);
}

// ---- 5. Required HTML element ids used by app.js exist ----
const requiredIds = [
  'diagnose-form', 'followup', 'report', 'loading', 'options-status', 'diagnose-btn', 'form-error',
  'followup-prompt', 'followup-help', 'followup-progress', 'followup-options', 'followup-error',
  'followup-submit', 'followup-skip', 'followup-restart', 'brand', 'model', 'year', 'engine-type',
  'engine-detail', 'description', 'symptom-chips', 'context-chips', 'light-chips', 'reset-btn',
  'form-title', 'symptom-label',
];
for (const id of requiredIds) {
  if (!new RegExp(`id="${id}"`).test(html)) fail(`index.html is missing element id="${id}" needed by app.js`);
}

// ---- 6. Server entry exists and is runnable ----
const serverStat = existsSync(path.join(root, 'server/index.js'));
if (!serverStat) fail('server/index.js is missing');

if (problems.length) {
  console.error('Build validation failed:');
  for (const problem of problems) console.error(` - ${problem}`);
  process.exit(1);
}
console.log(
  `Build validation passed: ${CAUSES.length} causes, ${QUESTIONS.length} follow-up questions, static assets wired.`,
);
