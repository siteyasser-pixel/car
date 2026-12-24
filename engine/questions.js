import {
  SYMPTOMS,
  CONTEXTS,
  LIGHTS,
  PRIMARY_SYMPTOM_IDS,
  CONTEXT_IDS,
  LIGHT_IDS,
} from './vocab.js';

const primaryOptions = SYMPTOMS.map((s) => ({ id: s.id, label: s.label, tags: [s.id] }));
const contextOptions = CONTEXTS.map((c) => ({ id: c.id, label: c.label, tags: [c.id] }));
const lightOptions = LIGHTS.map((l) => ({ id: l.id, label: l.label, tags: [l.id] }));

const NOISE_TAGS = [
  'noise_grinding',
  'noise_squeal',
  'noise_ticking',
  'noise_knock',
  'noise_rattle',
  'noise_hiss',
  'noise_clunk',
  'noise_whine',
  'noise_rumble',
];
const START_TAGS = ['start_no_crank', 'start_cranks_slow', 'start_cranks_no_start', 'start_only_cold'];
const SMOKE_TAGS = ['smoke_white', 'smoke_blue', 'smoke_black'];
const VIB_TAGS = [
  'vib_steering_wheel',
  'vib_brake_pedal',
  'vib_seat_floor',
  'vib_high_speed',
  'vib_at_idle',
  'vib_hard_accel',
];
const OVERHEAT_TAGS = [
  'overheat_in_traffic',
  'overheat_at_speed',
  'temp_gauge_high',
  'fan_not_running',
  'heat_cabin_cold',
  'coolant_loss',
  'low_coolant',
];
const TRANS_TAGS = [
  'trans_slip',
  'trans_hard_shift',
  'trans_delay_engage',
  'trans_no_shift',
  'trans_whine',
  'gear_grind',
];
const POWER_TAGS = [
  'low_power_uphill',
  'hesitation',
  'misfire_shake',
  'limp_mode',
  'stalling',
  'rough_idle',
];
const PATTERN_TAGS = [
  'obs_quiet_when_warm',
  'obs_only_when_cold',
  'obs_only_low_speed',
  'obs_worse_when_turning',
  'start_only_cold',
  'overheat_in_traffic',
  'overheat_at_speed',
];

const unsure = (multi) => ({ id: 'unsure', label: 'Not sure / something else', tags: [] });

/**
 * Follow-up questions, in the order they should be tried.
 *
 * phase 'missing'   : asked when no primary symptom is known yet.
 * phase 'qualifier' : asked to pin down a primary symptom that has no detail yet.
 * phase 'refine'    : asked only while the ranking is still ambiguous, to break ties.
 *
 * `symptoms` lists tags (primary or otherwise) that must be present for the
 * question to be relevant; `missing` lists tags that make the question
 * unnecessary once they are already known. Answers are sent back as option ids
 * and resolved here, so the client never supplies raw scoring tags.
 */
export const QUESTIONS = [
  {
    id: 'main_symptom',
    phase: 'missing',
    prompt: 'What is the main problem you notice?',
    help: 'Pick one or more symptoms so the diagnosis can start.',
    multi: true,
    symptoms: [],
    missing: [],
    options: [...primaryOptions, { id: 'other', label: 'Something else / not sure', tags: [] }],
  },
  {
    id: 'noise_character',
    phase: 'qualifier',
    prompt: 'What does the noise sound like?',
    help: 'Choose the closest description; pick more than one if you hear a mix.',
    multi: true,
    symptoms: ['noise'],
    missing: NOISE_TAGS,
    options: [
      { id: 'grinding', label: 'Metal grinding or scraping', tags: ['noise_grinding'] },
      { id: 'squeal', label: 'Squeal, squeak or chirp', tags: ['noise_squeal'] },
      { id: 'ticking', label: 'Ticking or tapping', tags: ['noise_ticking'] },
      { id: 'knock', label: 'Deep knocking', tags: ['noise_knock'] },
      { id: 'rattle', label: 'Rattle or buzz', tags: ['noise_rattle'] },
      { id: 'hiss', label: 'Hiss or air leak', tags: ['noise_hiss'] },
      { id: 'clunk', label: 'Clunk or thud', tags: ['noise_clunk'] },
      { id: 'whine', label: 'Whine or hum that rises with speed', tags: ['noise_whine'] },
      { id: 'rumble', label: 'Rumble like a bad wheel bearing', tags: ['noise_rumble'] },
      unsure(true),
    ],
  },
  {
    id: 'starting_behavior',
    phase: 'qualifier',
    prompt: 'What happens when you turn the key or press start?',
    help: 'Pick the closest match. Do not keep cranking repeatedly.',
    multi: false,
    symptoms: ['starting'],
    missing: START_TAGS,
    options: [
      { id: 'no_crank', label: 'No crank at all — just a click or nothing', tags: ['start_no_crank'] },
      { id: 'cranks_slow', label: 'Cranks slowly, sounds weak', tags: ['start_cranks_slow'] },
      {
        id: 'cranks_no_start',
        label: 'Cranks normally but will not start',
        tags: ['start_cranks_no_start'],
      },
      { id: 'only_cold', label: 'Hard to start only when cold', tags: ['start_only_cold'] },
      unsure(false),
    ],
  },
  {
    id: 'smoke_color',
    phase: 'qualifier',
    prompt: 'What colour is the smoke?',
    help: 'Look at the exhaust while the engine is running in a ventilated area, or recall what you saw.',
    multi: false,
    symptoms: ['smoke'],
    missing: SMOKE_TAGS,
    options: [
      { id: 'white', label: 'White smoke or steam', tags: ['smoke_white'] },
      { id: 'blue', label: 'Blue or grey smoke', tags: ['smoke_blue'] },
      { id: 'black', label: 'Black smoke', tags: ['smoke_black'] },
      unsure(false),
    ],
  },
  {
    id: 'overheating_when',
    phase: 'qualifier',
    prompt: 'When does the engine overheat, and what else do you notice?',
    help: 'Pick everything that applies. Never open the coolant cap while the engine is warm.',
    multi: true,
    symptoms: ['overheating', 'light_temp', 'temp_gauge_high'],
    missing: OVERHEAT_TAGS,
    options: [
      { id: 'temp_gauge_high', label: 'Temperature gauge goes high', tags: ['temp_gauge_high'] },
      { id: 'in_traffic', label: 'Overheats in traffic or when stopped', tags: ['overheat_in_traffic'] },
      { id: 'at_speed', label: 'Overheats at speed or uphill', tags: ['overheat_at_speed'] },
      { id: 'fan_not_running', label: 'Radiator fan does not run', tags: ['fan_not_running'] },
      { id: 'heater_cold', label: 'Heater blows cold', tags: ['heat_cabin_cold'] },
      { id: 'coolant_loss', label: 'Coolant level drops / needs topping up', tags: ['coolant_loss'] },
      { id: 'sweet_smell', label: 'Sweet syrup smell', tags: ['sweet_smell'] },
      unsure(true),
    ],
  },
  {
    id: 'vibration_location',
    phase: 'qualifier',
    prompt: 'Where do you feel the vibration, and when?',
    help: 'Pick everything that applies.',
    multi: true,
    symptoms: ['vibration'],
    missing: VIB_TAGS,
    options: [
      { id: 'steering', label: 'In the steering wheel', tags: ['vib_steering_wheel'] },
      { id: 'pedal', label: 'Through the brake pedal', tags: ['vib_brake_pedal'] },
      { id: 'seat', label: 'In the seat or floor', tags: ['vib_seat_floor'] },
      { id: 'idle', label: 'At idle / stopped', tags: ['vib_at_idle'] },
      { id: 'high_speed', label: 'At highway speed', tags: ['vib_high_speed'] },
      { id: 'hard_accel', label: 'Under hard acceleration', tags: ['vib_hard_accel'] },
      unsure(true),
    ],
  },
  {
    id: 'warning_light_which',
    phase: 'qualifier',
    prompt: 'Which warning light is showing on the dashboard?',
    help: 'Pick every light you can see. If you are unsure, check your owner’s handbook.',
    multi: true,
    symptoms: ['warning_light'],
    missing: LIGHT_IDS,
    options: [...lightOptions, unsure(true)],
  },
  {
    id: 'transmission_behavior',
    phase: 'qualifier',
    prompt: 'What is the gearbox doing?',
    help: 'Pick everything that applies.',
    multi: true,
    symptoms: ['transmission'],
    missing: TRANS_TAGS,
    options: [
      { id: 'slip', label: 'Gearbox slips or engine revs flare', tags: ['trans_slip'] },
      { id: 'hard_shift', label: 'Harsh or jerky shifts', tags: ['trans_hard_shift'] },
      {
        id: 'delay_engage',
        label: 'Long pause before drive or reverse engages',
        tags: ['trans_delay_engage'],
      },
      { id: 'no_shift', label: 'Will not shift into a gear / stuck in gear', tags: ['trans_no_shift'] },
      { id: 'whine', label: 'Gearbox whine', tags: ['trans_whine'] },
      { id: 'gear_grind', label: 'Gear grinding or crunch', tags: ['gear_grind'] },
      unsure(true),
    ],
  },
  {
    id: 'power_loss_behavior',
    phase: 'qualifier',
    prompt: 'How does the loss of power show up?',
    help: 'Pick everything that applies.',
    multi: true,
    symptoms: ['power_loss'],
    missing: POWER_TAGS,
    options: [
      { id: 'uphill', label: 'Power drops uphill or under load', tags: ['low_power_uphill'] },
      { id: 'hesitation', label: 'Hesitation or flat spot', tags: ['hesitation'] },
      { id: 'misfire', label: 'Shaking like a misfire', tags: ['misfire_shake'] },
      { id: 'limp', label: 'Reduced power / limp mode', tags: ['limp_mode'] },
      { id: 'stalling', label: 'Stalls or cuts out', tags: ['stalling'] },
      { id: 'rough_idle', label: 'Rough or uneven idle', tags: ['rough_idle'] },
      unsure(true),
    ],
  },
  {
    id: 'gearbox_type',
    phase: 'qualifier',
    prompt: 'Is the gearbox manual or automatic?',
    help: 'This changes which gearbox causes are likely.',
    multi: false,
    symptoms: ['transmission'],
    missing: ['manual_only', 'automatic_only'],
    options: [
      { id: 'manual', label: 'Manual gearbox', tags: ['manual_only'] },
      { id: 'automatic', label: 'Automatic or CVT gearbox', tags: ['automatic_only'] },
      unsure(false),
    ],
  },
  {
    id: 'context_when',
    phase: 'refine',
    prompt: 'When does it happen most?',
    help: 'Knowing the situation helps rank the likely causes.',
    multi: true,
    symptoms: [...PRIMARY_SYMPTOM_IDS],
    missing: [...CONTEXT_IDS],
    options: [...contextOptions, unsure(true)],
  },
  {
    id: 'warning_light_presence',
    phase: 'refine',
    prompt: 'Is any warning light showing on the dashboard?',
    help: 'Pick every light that is on, or choose none.',
    multi: true,
    symptoms: [...PRIMARY_SYMPTOM_IDS],
    missing: [...LIGHT_IDS],
    options: [...lightOptions, { id: 'none', label: 'No warning light is on', tags: [] }],
  },
  {
    id: 'pattern_refinement',
    phase: 'refine',
    prompt: 'Does the problem change with temperature, speed or turning?',
    help: 'Pick everything that applies, or choose not sure.',
    multi: true,
    symptoms: ['noise', 'vibration', 'smoke', 'starting', 'overheating'],
    missing: PATTERN_TAGS,
    options: [
      { id: 'quiet_warm', label: 'Quiets down once the engine is warm', tags: ['obs_quiet_when_warm'] },
      { id: 'only_cold', label: 'Only when the car is cold', tags: ['obs_only_when_cold'] },
      { id: 'only_low_speed', label: 'Only at low speed', tags: ['obs_only_low_speed'] },
      {
        id: 'worse_turning',
        label: 'Changes or gets worse when turning',
        tags: ['obs_worse_when_turning'],
      },
      unsure(true),
    ],
  },
  {
    id: 'recent_change',
    phase: 'refine',
    prompt: 'Did the problem start after a recent service or repair?',
    help: 'For example after an oil change, brake job or battery replacement.',
    multi: false,
    symptoms: [...PRIMARY_SYMPTOM_IDS],
    missing: ['obs_recent_service'],
    options: [
      { id: 'yes', label: 'Yes, it started after recent work', tags: ['obs_recent_service'] },
      { id: 'no', label: 'No, nothing recent', tags: [] },
      unsure(false),
    ],
  },
];

export const QUESTION_BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

export function publicQuestion(question) {
  return {
    id: question.id,
    prompt: question.prompt,
    help: question.help,
    multi: question.multi,
    options: question.options.map(({ id, label }) => ({ id, label })),
  };
}
