/**
 * Shared evidence vocabulary for the Yasser Boulmeltout diagnostic engine.
 *
 * Every piece of evidence a user can give -- a selected symptom, the situation
 * it happens in, a warning light, a detail parsed out of free text, or an
 * answer to a follow-up question -- is expressed as a tag from this vocabulary.
 * Causes in causes.js declare how strongly each tag supports them. Adding a new
 * tag here plus weights in causes.js is all that is needed to extend the engine.
 */

export const ENGINE_TYPES = [
  { id: 'petrol', label: 'Petrol / Gasoline' },
  { id: 'diesel', label: 'Diesel' },
  { id: 'hybrid', label: 'Hybrid (petrol + electric)' },
  { id: 'electric', label: 'Electric (battery only)' },
];

export const ENGINE_IDS = ENGINE_TYPES.map((e) => e.id);

/** Primary selectable symptoms. */
export const SYMPTOMS = [
  { id: 'noise', label: 'Noise', icon: 'noise' },
  { id: 'vibration', label: 'Vibration', icon: 'vibration' },
  { id: 'smoke', label: 'Smoke', icon: 'smoke' },
  { id: 'overheating', label: 'Overheating', icon: 'temperature' },
  { id: 'starting', label: 'Starting problems', icon: 'key' },
  { id: 'power_loss', label: 'Loss of power', icon: 'gauge' },
  { id: 'warning_light', label: 'Warning light', icon: 'warning' },
  { id: 'transmission', label: 'Transmission problems', icon: 'gears' },
];

/** When the symptom happens. */
export const CONTEXTS = [
  { id: 'accel', label: 'During acceleration' },
  { id: 'brake', label: 'During braking' },
  { id: 'cold_start', label: 'Cold start' },
  { id: 'idle', label: 'At idle / stopped' },
  { id: 'cruise', label: 'Steady cruising / highway' },
  { id: 'turn', label: 'While turning' },
  { id: 'gear_shift', label: 'When changing gear' },
  { id: 'uphill', label: 'Uphill / under load' },
  { id: 'decel', label: 'When slowing down' },
];

/** Warning lights the driver can see on the dashboard. */
export const LIGHTS = [
  { id: 'light_check_engine', label: 'Check engine (steady)' },
  { id: 'light_check_flashing', label: 'Check engine (flashing)' },
  { id: 'light_oil_pressure', label: 'Oil pressure (red oil can)' },
  { id: 'light_temp', label: 'Coolant temperature warning' },
  { id: 'light_battery', label: 'Battery / charging warning' },
  { id: 'light_abs', label: 'ABS' },
  { id: 'light_tpms', label: 'Tyre pressure (TPMS)' },
  { id: 'light_trans', label: 'Transmission / gearbox warning' },
  { id: 'light_glow_plug', label: 'Glow plug / preheat (diesel)' },
  { id: 'light_ev', label: 'Hybrid / EV system warning' },
  { id: 'light_security', label: 'Security / immobiliser' },
];

/**
 * Detail and qualifier tags. These refine a primary symptom: they are produced
 * by free-text parsing, by follow-up answers, or by both.
 */
export const DETAIL_TAGS = {
  // noise character
  noise_grinding: 'Metal grinding noise',
  noise_squeal: 'Squeal or squeak',
  noise_ticking: 'Ticking or tapping',
  noise_knock: 'Deep knocking',
  noise_rattle: 'Rattle',
  noise_hiss: 'Hiss or air leak sound',
  noise_clunk: 'Thud or clunk',
  noise_whine: 'Whine or hum that rises with speed',
  noise_rumble: 'Rumble like a bad wheel bearing',
  // vibration
  vib_steering_wheel: 'Vibration felt in the steering wheel',
  vib_brake_pedal: 'Vibration felt through the brake pedal',
  vib_seat_floor: 'Vibration felt in the seat or floor',
  vib_high_speed: 'Vibration at highway speed',
  vib_at_idle: 'Vibration at idle',
  vib_hard_accel: 'Vibration under hard acceleration',
  // smoke / fluids / smells
  smoke_white: 'White smoke',
  smoke_blue: 'Blue or grey oil smoke',
  smoke_black: 'Black smoke',
  coolant_loss: 'Coolant level drops',
  low_coolant: 'Coolant reservoir runs low',
  sweet_smell: 'Sweet syrup smell',
  burning_smell: 'Burning oil or rubber smell',
  fuel_smell: 'Raw fuel smell',
  oil_leak: 'Oil leak or oil consumption',
  fluid_leak: 'Visible fluid leak',
  fluid_brown: 'Dark or burnt transmission fluid',
  // starting
  start_no_crank: 'No crank at all (click or nothing)',
  start_cranks_slow: 'Cranks slowly',
  start_cranks_no_start: 'Cranks but will not start',
  start_only_cold: 'Hard to start only when cold',
  lights_dim: 'Lights dim or flicker',
  // running
  rough_idle: 'Rough or uneven idle',
  stalling: 'Stalls or cuts out',
  hesitation: 'Hesitation or flat spot',
  limp_mode: 'Reduced power / limp mode',
  misfire_shake: 'Shaking like a misfire',
  low_power_uphill: 'Power drops uphill or under load',
  poor_fuel_economy: 'Fuel or energy use got worse',
  // transmission
  trans_slip: 'Gearbox slips or engine revs flare',
  trans_hard_shift: 'Harsh or jerky shifts',
  trans_delay_engage: 'Delay engaging drive or reverse',
  trans_no_shift: 'Will not shift into a gear',
  trans_whine: 'Gearbox whine',
  gear_grind: 'Gear grinding or crunch',
  // cooling
  heat_cabin_cold: 'Heater blows cold',
  temp_gauge_high: 'Temperature gauge goes high',
  fan_not_running: 'Radiator fan does not run',
  overheat_in_traffic: 'Overheats in traffic or when stopped',
  overheat_at_speed: 'Overheats at speed or under load',
  // observations
  obs_quiet_when_warm: 'Quiets down once warm',
  obs_worse_when_turning: 'Changes or gets worse when turning',
  obs_only_low_speed: 'Only at low speed',
  obs_only_when_cold: 'Only when the car is cold',
  obs_recent_service: 'Started after recent service or repair',
  // drivetrain shape
  manual_only: 'Manual gearbox',
  automatic_only: 'Automatic or CVT gearbox',
};

const tagLabels = {};
for (const s of SYMPTOMS) tagLabels[s.id] = s.label.toLowerCase();
for (const c of CONTEXTS) tagLabels[c.id] = c.label.toLowerCase();
for (const l of LIGHTS) tagLabels[l.id] = l.label;
for (const [id, label] of Object.entries(DETAIL_TAGS)) tagLabels[id] = label;

export const TAG_LABELS = tagLabels;

export const PRIMARY_SYMPTOM_IDS = SYMPTOMS.map((s) => s.id);
export const CONTEXT_IDS = CONTEXTS.map((c) => c.id);
export const LIGHT_IDS = LIGHTS.map((l) => l.id);
export const DETAIL_IDS = Object.keys(DETAIL_TAGS);

export const SAFETY_LEVELS = {
  stop: {
    id: 'stop',
    label: 'Stop driving',
    summary: 'Stop driving as soon as it is safe to do so and have the vehicle inspected.',
  },
  inspect: {
    id: 'inspect',
    label: 'Professional inspection needed',
    summary: 'The car can usually be driven carefully to a workshop, but have it inspected before longer trips.',
  },
  check: {
    id: 'check',
    label: 'Further checks needed',
    summary: 'No immediate stop signal was reported. Run the safe checks below and monitor the symptom.',
  },
};

export const SAFETY_RANK = { check: 1, inspect: 2, stop: 3 };

export function isKnownTag(tag) {
  return Object.prototype.hasOwnProperty.call(tagLabels, tag);
}

export function labelForTag(tag) {
  return tagLabels[tag] || tag.replace(/_/g, ' ');
}
