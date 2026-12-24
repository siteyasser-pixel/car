import {
  ENGINE_IDS,
  ENGINE_TYPES,
  PRIMARY_SYMPTOM_IDS,
  CONTEXT_IDS,
  LIGHT_IDS,
  DETAIL_IDS,
  SAFETY_LEVELS,
  SAFETY_RANK,
  labelForTag,
} from './vocab.js';
import { CAUSES } from './causes.js';
import { QUESTIONS, QUESTION_BY_ID, publicQuestion } from './questions.js';
import { parseDescription } from './parse.js';

/** Maximum number of follow-up questions asked before returning best-effort results. */
export const MAX_FOLLOWUPS = 4;

const MAX_YEAR = new Date().getFullYear() + 1;
const MIN_YEAR = 1950;
const PRIMARY_SET = new Set(PRIMARY_SYMPTOM_IDS);
const CONTEXT_SET = new Set(CONTEXT_IDS);
const LIGHT_SET = new Set(LIGHT_IDS);
const ENGINE_LABELS = Object.fromEntries(ENGINE_TYPES.map((e) => [e.id, e.label]));
const ENGINE_ID_SET = new Set(ENGINE_IDS);
const BLOCKED_OPTION_IDS = new Set(['other', 'unsure', 'none', 'not_sure']);

export const DISCLAIMER =
  'This report is general guidance from a built-in rule-based database, not a substitute for a hands-on inspection by a qualified mechanic.';

export class DiagnosticError extends Error {
  constructor(message, fields = []) {
    super(message);
    this.name = 'DiagnosticError';
    this.statusCode = 400;
    this.fields = fields;
  }
}

/** Red-flag rules that raise the overall safety level from the raw symptoms. */
export const RED_FLAG_RULES = [
  {
    id: 'oil_pressure_light',
    anyTags: ['light_oil_pressure'],
    level: 'stop',
    reason:
      'The red oil-pressure light can mean the engine is losing oil pressure. Stop as soon as it is safe and check the oil level only once parked.',
  },
  {
    id: 'overheat_gauge',
    anyTags: ['light_temp', 'temp_gauge_high'],
    level: 'stop',
    reason:
      'A high temperature gauge or coolant warning means the engine is overheating. Pull over safely and switch it off before the head gasket or engine is damaged.',
  },
  {
    id: 'brake_metal_grinding',
    allTags: ['brake', 'noise_grinding'],
    level: 'stop',
    reason:
      'Metal grinding while braking usually means the pads are worn through to metal. Do not continue driving; arrange recovery or an immediate inspection.',
  },
  {
    id: 'head_gasket_signs',
    allTags: ['smoke_white'],
    anyTags: ['sweet_smell', 'coolant_loss', 'overheating'],
    level: 'stop',
    reason:
      'White smoke together with a sweet smell, coolant loss or overheating can mean a failed head gasket. Stop driving to avoid severe engine damage.',
  },
  {
    id: 'overheat_with_coolant_loss',
    allTags: ['overheating', 'coolant_loss'],
    level: 'stop',
    reason:
      'Overheating together with coolant loss risks severe engine damage; stop driving and let it cool before inspection.',
  },
  {
    id: 'flashing_check_engine',
    anyTags: ['light_check_flashing'],
    level: 'inspect',
    reason:
      'A flashing check-engine light usually means an active misfire that can damage the catalytic converter; drive gently and get it inspected promptly.',
  },
  {
    id: 'fuel_smell',
    anyTags: ['fuel_smell'],
    level: 'inspect',
    reason:
      'A raw fuel smell can mean a leak near hot engine parts. Have it checked before longer drives and keep the cabin ventilated.',
  },
  {
    id: 'burning_smell',
    anyTags: ['burning_smell'],
    level: 'inspect',
    reason:
      'A burning smell can come from brakes, a slipping clutch or an electrical fault. Identify it at a workshop before a long trip.',
  },
  {
    id: 'charging_fault',
    anyTags: ['light_battery', 'lights_dim'],
    level: 'inspect',
    reason:
      'Dim or flickering lights and a battery warning point to a charging fault; the battery may go flat and the car could stall.',
  },
  {
    id: 'abs_warning',
    anyTags: ['light_abs'],
    level: 'inspect',
    reason:
      'While the ABS light is on, anti-lock braking may not work in an emergency; leave extra distance and have the system checked.',
  },
  {
    id: 'trans_warning',
    anyTags: ['light_trans'],
    level: 'inspect',
    reason:
      'A transmission warning light can mean the gearbox is protecting itself and may limit drive; plan a gentle trip to a workshop.',
  },
  {
    id: 'ev_warning',
    anyTags: ['light_ev'],
    level: 'inspect',
    reason:
      'A hybrid/EV system warning needs a high-voltage qualified technician. Do not touch orange cables or open the battery pack.',
  },
  {
    id: 'limp_mode',
    anyTags: ['limp_mode'],
    level: 'inspect',
    reason:
      'Limp mode means the car has limited power and is protecting the engine or gearbox; avoid motorways and have it inspected.',
  },
  {
    id: 'slow_crank_dim_lights',
    allTags: ['start_no_crank', 'lights_dim'],
    level: 'inspect',
    reason:
      'No crank with dim lights points to a weak battery or poor connection; charge or replace the battery rather than cranking repeatedly.',
  },
];

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function asStringArray(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((item) => typeof item === 'string').slice(0, 40);
}

export function normalizeVehicle(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new DiagnosticError('Vehicle details are required.', ['vehicle']);
  }
  const errors = [];
  const brand = cleanText(raw.brand, 60);
  const model = cleanText(raw.model, 60);
  if (!brand) errors.push('brand');
  if (!model) errors.push('model');

  const yearNumber = Number(raw.year);
  if (!Number.isInteger(yearNumber) || yearNumber < MIN_YEAR || yearNumber > MAX_YEAR) {
    errors.push('year');
  }

  const engineType = typeof raw.engineType === 'string' ? raw.engineType.trim().toLowerCase() : '';
  if (!ENGINE_ID_SET.has(engineType)) errors.push('engineType');

  const engineDetail = cleanText(raw.engineDetail, 60);

  if (errors.length > 0) {
    throw new DiagnosticError(`Please check these vehicle details: ${errors.join(', ')}.`, errors);
  }
  return { brand, model, year: yearNumber, engineType, engineDetail };
}

/**
 * Normalizes a raw request into validated vehicle data, evidence tags and
 * answered follow-up ids. Never trusts tag ids coming from the client: only
 * ids from vocab.js / the question bank are accepted.
 */
export function normalizeInput(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new DiagnosticError('A diagnosis request body is required.');
  }
  const vehicle = normalizeVehicle(input.vehicle);
  const description = typeof input.description === 'string' ? input.description.slice(0, 2000) : '';

  const requestedSymptoms = asStringArray(input.symptoms);
  const requestedContexts = asStringArray(input.contexts);
  const requestedLights = asStringArray(input.lights);
  const invalidFields = [];
  if (requestedSymptoms.some((s) => !PRIMARY_SET.has(s))) invalidFields.push('symptoms');
  if (requestedContexts.some((s) => !CONTEXT_SET.has(s))) invalidFields.push('contexts');
  if (requestedLights.some((s) => !LIGHT_SET.has(s))) invalidFields.push('lights');
  if (invalidFields.length > 0) {
    throw new DiagnosticError(`Unrecognised selection: ${invalidFields.join(', ')}.`, invalidFields);
  }
  const symptomIds = requestedSymptoms;
  const contextIds = requestedContexts;
  const lightIds = requestedLights;

  const tagSet = new Set();
  for (const id of [...symptomIds, ...contextIds, ...lightIds]) tagSet.add(id);
  for (const tag of parseDescription(description)) tagSet.add(tag);

  // A reported warning light is also the primary "warning light" symptom.
  if ([...tagSet].some((t) => LIGHT_SET.has(t))) tagSet.add('warning_light');

  const answeredIds = new Set();
  const implicitSymptoms = new Set();
  const answers = Array.isArray(input.answers) ? input.answers.slice(0, 20) : [];
  for (const answer of answers) {
    if (!answer || typeof answer !== 'object') continue;
    const question = QUESTION_BY_ID.get(answer.questionId);
    if (!question) {
      throw new DiagnosticError('That follow-up question is not recognised.', ['answers']);
    }
    const chosenIds = asStringArray(answer.optionIds);
    const chosen = question.options.filter((option) => chosenIds.includes(option.id));
    if (chosenIds.length > 0 && chosen.length === 0) {
      throw new DiagnosticError('Some follow-up answers are not recognised.', ['answers']);
    }
    answeredIds.add(question.id);
    // The main-symptom answer itself records which primary symptoms were chosen
    // (so picking "noise" then overriding it is handled by replacing earlier answers below).
    for (const option of chosen) {
      if (question.id === 'main_symptom' && PRIMARY_SET.has(option.id)) {
        implicitSymptoms.add(option.id);
      }
      for (const tag of option.tags || []) {
        if (PRIMARY_SET.has(tag) || DETAIL_IDS.includes(tag) || LIGHT_SET.has(tag)) tagSet.add(tag);
      }
    }
  }
  for (const id of implicitSymptoms) tagSet.add(id);
  // Adding a light via a follow-up answer also implies the warning-light symptom.
  if ([...tagSet].some((t) => LIGHT_SET.has(t))) tagSet.add('warning_light');

  const orderedTags = [
    ...PRIMARY_SYMPTOM_IDS,
    ...CONTEXT_IDS,
    ...LIGHT_IDS,
    ...DETAIL_IDS,
  ].filter((tag) => tagSet.has(tag));

  // Remember which symptoms were present (primary symptom tags) even when a
  // follow-up answer such as "not sure" adds no further tags. Used to route
  // the next question, and to recognise when a user explicitly said "other".
  const primarySymptoms = PRIMARY_SYMPTOM_IDS.filter((id) => tagSet.has(id));

  return {
    vehicle,
    description,
    tags: orderedTags,
    primarySymptoms,
    answeredIds,
    forceResults: input.forceResults === true,
  };
}

function causeExcludedByReason(cause, tags) {
  // Manual gearbox evidence rules out automatic-only causes and vice versa.
  if (cause.weights.manual_only != null && tags.has('automatic_only')) return true;
  if (cause.weights.automatic_only != null && tags.has('manual_only')) return true;
  return false;
}

function scoreCause(cause, tags) {
  let score = 0;
  const matched = [];
  for (const [tag, weight] of Object.entries(cause.weights)) {
    if (weight > 0 && tags.has(tag)) {
      score += weight;
      matched.push(tag);
    }
  }
  if (score <= 0) return null;
  return { cause, score, matched };
}

function sortScored(list) {
  return list.sort((a, b) => b.score - a.score || a.cause.id.localeCompare(b.cause.id));
}

/**
 * Scores the built-in cause database for a set of evidence tags and engine
 * type. Falls back to all causes when nothing matches the engine-specific
 * subset, flagging that the fallback was used.
 */
export function rankCandidates(tags, engineType) {
  const tagSet = new Set(tags);
  const specific = [];
  for (const cause of CAUSES) {
    if (cause.appliesTo && !cause.appliesTo.includes(engineType)) continue;
    if (causeExcludedByReason(cause, tagSet)) continue;
    const scored = scoreCause(cause, tagSet);
    if (scored) specific.push(scored);
  }
  let ranked = sortScored(specific);
  let fallback = false;
  if (ranked.length === 0) {
    const generic = [];
    for (const cause of CAUSES) {
      if (causeExcludedByReason(cause, tagSet)) continue;
      const scored = scoreCause(cause, tagSet);
      if (scored) generic.push(scored);
    }
    ranked = sortScored(generic);
    fallback = ranked.length > 0;
  }
  return { ranked, fallback };
}

/** True when the ranked evidence is too thin or too close to call one answer. */
export function isUncertain(ranked) {
  if (ranked.length === 0) return true;
  const top = ranked[0];
  const second = ranked[1];
  if (top.score < 5.5) return true;
  if (second && top.score - second.score < 2) return true;
  return false;
}

function matchesRule(rule, tags) {
  if (rule.allTags && !rule.allTags.every((t) => tags.has(t))) return false;
  if (rule.anyTags && !rule.anyTags.some((t) => tags.has(t))) return false;
  return true;
}

/**
 * Finds the next question of a phase for the current evidence. `symptoms` of a
 * question is the set of primary symptoms it helps with; `contexts` optionally
 * limits questions to particular situations (for example only in traffic).
 */
function findQuestion(phase, tags, answeredIds) {
  for (const question of QUESTIONS) {
    if (question.phase !== phase) continue;
    if (answeredIds.has(question.id)) continue;
    if (question.id === 'main_symptom') continue;
    if (!question.symptoms.some((s) => tags.has(s))) continue;
    if ((question.missing || []).some((t) => tags.has(t))) continue;
    if ((question.contexts || []).length > 0 && !question.contexts.some((c) => tags.has(c))) continue;
    if ((question.lights || []).length > 0 && !question.lights.some((l) => tags.has(l))) continue;
    return question;
  }
  return null;
}

function safetyFor(level) {
  return SAFETY_LEVELS[level] || SAFETY_LEVELS.check;
}

function buildResults({ vehicle, tags, answeredIds, uncertain, forceNote, fallback, noPrimary }) {
  const { ranked, fallback: usedFallback } = rankCandidates(tags, vehicle.engineType);
  const fallbackUsed = Boolean(fallback || usedFallback);

  // Weak incidental matches (for example a generic warning-light tag worth 1
  // point) are not real candidates; only show causes with a meaningful score,
  // keeping the best one when everything is below the threshold.
  let displayed = ranked.filter((entry) => entry.score >= 2.5).slice(0, 3);
  if (displayed.length === 0 && ranked.length > 0) displayed = ranked.slice(0, 1);
  const topThree = displayed;
  const topScore = topThree.length > 0 ? topThree[0].score : 0;
  const tagSet = new Set(tags);

  // ---- overall safety verdict ------------------------------------------
  const safetyContribs = [];
  let level = 'check';
  for (const rule of RED_FLAG_RULES) {
    if (!matchesRule(rule, tagSet)) continue;
    safetyContribs.push({ level: rule.level, text: rule.reason });
    if (SAFETY_RANK[rule.level] > SAFETY_RANK[level]) level = rule.level;
  }
  for (const entry of topThree) {
    const cause = entry.cause;
    const causeLevel = cause.safety || 'check';
    if (SAFETY_RANK[causeLevel] > SAFETY_RANK[level]) level = causeLevel;
    if (causeLevel !== 'check' && cause.safetyNote) {
      safetyContribs.push({ level: causeLevel, text: cause.safetyNote });
    }
  }
  safetyContribs.sort((a, b) => SAFETY_RANK[b.level] - SAFETY_RANK[a.level]);
  const reasons = [];
  for (const contrib of safetyContribs) {
    if (!reasons.includes(contrib.text)) reasons.push(contrib.text);
    if (reasons.length >= 4) break;
  }
  if (reasons.length === 0) {
    reasons.push(
      level === 'check'
        ? 'No urgent red flags were reported for this combination of symptoms, but keep monitoring the car and run the safe checks below.'
        : 'The causes that match your symptoms recommend a professional inspection before the problem gets worse.',
    );
  }
  const safety = safetyFor(level);

  // ---- ranked causes -----------------------------------------------------
  const causes = topThree.map((entry, index) => {
    const cause = entry.cause;
    const matchedTags = [...entry.matched]
      .sort((a, b) => (cause.weights[b] || 0) - (cause.weights[a] || 0) || a.localeCompare(b))
      .map((t) => ({ id: t, label: labelForTag(t) }));
    const ratio = topScore > 0 ? entry.score / topScore : 0;
    const likelihood =
      index === 0
        ? entry.score >= 7
          ? 'high'
          : entry.score >= 4.5
            ? 'moderate'
            : 'low'
        : ratio >= 0.65 && entry.score >= 4
          ? 'moderate'
          : 'low';
    const confidenceLabel = index === 0 ? 'Most likely' : index === 1 ? 'Possible' : 'Less likely';
    const fit = matchedTags
      .slice(0, 4)
      .map((m) => m.label.toLowerCase())
      .join(', ');
    return {
      rank: index + 1,
      id: cause.id,
      name: cause.name,
      category: cause.category,
      likelihood,
      confidenceLabel,
      score: Number(entry.score.toFixed(2)),
      matchPercent: topScore > 0 ? Math.max(5, Math.min(100, Math.round(ratio * 100))) : 0,
      explanation: `${cause.summary} ${cause.explanation} Why it fits: ${fit}.`,
      matched: matchedTags,
      safety: cause.safety || 'check',
    };
  });

  // ---- safe checks -------------------------------------------------------
  const checks = [];
  const seenChecks = new Set();
  for (const cause of topThree.map((entry) => entry.cause)) {
    for (const check of cause.checks || []) {
      const key = check.title.toLowerCase();
      if (seenChecks.has(key)) continue;
      seenChecks.add(key);
      checks.push({ title: check.title, how: check.how, forCause: cause.name });
      if (checks.length >= 5) break;
    }
    if (checks.length >= 5) break;
  }
  if (checks.length === 0) {
    checks.push({
      title: 'Note when and how the symptom appears',
      how: 'Write down when the problem happens, any sounds or smells, and whether any dashboard warning lights are on. This helps a mechanic reproduce it.',
      forCause: 'General advice',
    });
  }

  // ---- questions for the mechanic ---------------------------------------
  const mechanicQuestions = [];
  const seenQuestions = new Set();
  for (const cause of topThree.map((entry) => entry.cause)) {
    for (const question of cause.askMechanic || []) {
      const key = question.toLowerCase();
      if (seenQuestions.has(key)) continue;
      seenQuestions.add(key);
      mechanicQuestions.push({ text: question, forCause: cause.name });
      if (mechanicQuestions.length >= 6) break;
    }
    if (mechanicQuestions.length >= 6) break;
  }
  if (mechanicQuestions.length === 0) {
    mechanicQuestions.push({
      text: 'Can you inspect the car and check for fault codes related to my symptoms?',
      forCause: 'General advice',
    });
  }

  // ---- overall confidence ------------------------------------------------
  const limitedInfo = Boolean(noPrimary || uncertain || causes.length === 0);
  const top = topThree[0];
  const gap = top ? top.score - (topThree[1] ? topThree[1].score : 0) : 0;
  let confidence = 'low';
  if (top && !limitedInfo) {
    if (top.score >= 7 && gap >= 2.5) confidence = 'high';
    else if (top.score >= 5.5 && gap >= 1.5) confidence = 'moderate';
  }
  const confidenceLabel =
    confidence === 'high' ? 'High' : confidence === 'moderate' ? 'Moderate' : 'Low';

  // ---- notes -------------------------------------------------------------
  const notes = [];
  if (noPrimary) {
    notes.push(
      'No symptom was provided, so no cause could be ranked. Run the diagnosis again and select at least one symptom.',
    );
  }
  if (!noPrimary && limitedInfo && causes.length > 0) {
    notes.push(
      forceNote ||
        'There was not enough information for one confident answer. The causes above are the closest matches from the built-in database — treat them as a starting point for inspection, not a final diagnosis.',
    );
  }
  if (fallbackUsed) {
    notes.push(
      'Few engine-specific rules matched this engine type, so generic causes are shown instead.',
    );
  }
  if (!noPrimary && causes.length === 0) {
    notes.push(
      'The reported combination did not match any entry in the built-in database. Try describing the symptoms differently or have the car inspected.',
    );
  }

  // ---- evidence -----------------------------------------------------------
  const evidence = tags.map((tag) => ({ id: tag, label: labelForTag(tag) }));

  return {
    status: 'results',
    vehicle: {
      brand: vehicle.brand,
      model: vehicle.model,
      year: vehicle.year,
      engineType: vehicle.engineType,
      engineLabel: ENGINE_LABELS[vehicle.engineType] || vehicle.engineType,
      engineDetail: vehicle.engineDetail,
    },
    generatedAt: new Date().toISOString(),
    confidence,
    confidenceLabel,
    limitedInfo,
    followUpAsked: answeredIds.size,
    safety: {
      level: safety.id,
      label: safety.label,
      summary: safety.summary,
      reasons,
    },
    causes,
    checks,
    mechanicQuestions,
    evidence,
    notes,
    disclaimer: DISCLAIMER,
  };
}

function followUpResponse(question, answeredIds) {
  return {
    status: 'followup',
    question: publicQuestion(question),
    answeredCount: answeredIds.size,
    maxFollowUps: MAX_FOLLOWUPS,
  };
}

/** Merge the latest main_symptom answer into the raw symptoms, replacing earlier picks. */
function withAnsweredMainSymptom(input) {
  const answers = Array.isArray(input.answers) ? input.answers : [];
  const main = answers.find((a) => a && a.questionId === 'main_symptom');
  if (!main) return input;
  const chosenIds = asStringArray(main.optionIds);
  const options = publicQuestion(QUESTION_BY_ID.get('main_symptom')).options;
  const valid = options.filter((o) => chosenIds.includes(o.id)).map((o) => o.id).filter((id) => PRIMARY_SET.has(id));
  if (chosenIds.length > 0 && valid.length === 0) {
    // "other" / "unsure" explicitly chosen: no primary symptom.
    const stripped = { ...input, symptoms: [] };
    return stripped;
  }
  if (!Array.isArray(input.symptoms) || input.symptoms.length === 0) {
    return { ...input, symptoms: valid };
  }
  return input;
}

/**
 * Main engine entry point. Returns either a follow-up question (when the
 * information is not yet enough) or a completed diagnostic report.
 */
export function analyze(rawInput) {
  if (!rawInput || typeof rawInput !== 'object' || Array.isArray(rawInput)) {
    throw new DiagnosticError('A diagnosis request body is required.');
  }
  const input = withAnsweredMainSymptom(rawInput);
  const { vehicle, tags, primarySymptoms, answeredIds, forceResults } = normalizeInput(input);
  const answeredCount = answeredIds.size;
  const tagSet = new Set(tags);
  const primaryPresent = primarySymptoms.length > 0;
  const canAsk = !forceResults && answeredCount < MAX_FOLLOWUPS;

  // 1. No symptom at all: ask what the main problem is (unless already answered).
  if (!primaryPresent && canAsk && !answeredIds.has('main_symptom')) {
    return followUpResponse(QUESTION_BY_ID.get('main_symptom'), answeredIds);
  }

  // 2. Rank and decide whether one answer is clear.
  const { ranked, fallback } = rankCandidates(tags, vehicle.engineType);
  const uncertain = isUncertain(ranked);

  // Enough information already: return results without asking further questions.
  if (primaryPresent && !uncertain && !forceResults && ranked.length > 0) {
    return buildResults({ vehicle, tags, answeredIds, uncertain: false, fallback, noPrimary: false });
  }

  // 3. Ask the most useful qualifier (essential detail such as which noise,
  // which warning light, manual/automatic), then a refinement question.
  if (primaryPresent && canAsk) {
    const qualifierQuestion = findQuestion('qualifier', tagSet, answeredIds);
    if (qualifierQuestion) return followUpResponse(qualifierQuestion, answeredIds);
    const refineQuestion = findQuestion('refine', tagSet, answeredIds);
    if (refineQuestion) return followUpResponse(refineQuestion, answeredIds);
  }

  // 4. Out of questions (or user skipped): return best-effort results.
  let forceNote;
  if (!primaryPresent) {
    forceNote = undefined; // no primary symptom: handled by the noPrimary note
  } else if (forceResults) {
    forceNote =
      'Results were requested without answering every follow-up question. Treat them as an early, limited assessment.';
  } else if (answeredCount >= MAX_FOLLOWUPS) {
    forceNote =
      'The follow-up questions are exhausted and more than one cause still fits. The causes above are the closest matches from the built-in database — treat them as a starting point for inspection.';
  }

  return buildResults({
    vehicle,
    tags,
    answeredIds,
    uncertain,
    forceNote,
    fallback,
    noPrimary: !primaryPresent,
  });
}
