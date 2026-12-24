/**
 * Built-in automotive fault database for Yasser Boulmeltout.
 *
 * Each cause declares how strongly it is supported by evidence tags from
 * vocab.js (`weights`), how urgent it is (`safety`), safe checks a driver can
 * do, and questions worth asking a mechanic. `appliesTo` limits a cause to
 * certain engine types; when omitted it applies to every engine type.
 *
 * Scoring is additive over matching tags. A tag weight of 0 should be omitted.
 * `safety` is one of 'check', 'inspect' or 'stop' (see SAFETY_LEVELS).
 */
export const CAUSES = [
  // ------------------------------------------------------------------ engine
  {
    id: 'low_oil_or_oil_pressure',
    name: 'Low oil level or failing oil pressure',
    category: 'Engine',
    summary: 'The engine may be low on oil or losing oil pressure.',
    explanation:
      'Low oil level, a worn oil pump or a stuck pressure valve starves the bearings and valve train, which causes ticking or deep knocking and can destroy the engine within minutes.',
    safety: 'stop',
    safetyNote:
      'A red oil-pressure light or deep engine knocking can mean oil starvation. Stop driving as soon as it is safe and have the car recovered.',
    weights: {
      warning_light: 1,
      light_oil_pressure: 8,
      noise: 2,
      noise_knock: 4,
      noise_ticking: 3,
      oil_leak: 2.5,
      burning_smell: 1.5,
      idle: 1.5,
      accel: 1,
    },
    checks: [
      {
        title: 'Check the engine oil level on level ground',
        how: 'Switch the engine off, wait five minutes, pull the dipstick, wipe it, push it fully back in and read the level. If it is below the minimum mark, top up with the grade in your owner’s handbook before driving.',
      },
      {
        title: 'Look for fresh oil under the car',
        how: 'After the car has been parked for a while, look for dark drips or a puddle under the engine. Do not crawl under a car supported only by a jack.',
      },
    ],
    askMechanic: [
      'What oil pressure did you measure with a mechanical gauge?',
      'Could the oil pump pickup be blocked or the pressure switch be faulty?',
    ],
  },
  {
    id: 'engine_misfire',
    name: 'Engine misfire (spark plugs, coils or injectors)',
    category: 'Engine',
    appliesTo: ['petrol', 'hybrid'],
    summary: 'One or more cylinders are not burning fuel properly.',
    explanation:
      'Worn spark plugs, a failing ignition coil, a clogged injector or low compression makes a cylinder misfire, giving shaking, rough idle, hesitation and a check-engine light that may flash.',
    safety: 'inspect',
    safetyNote:
      'A flashing check-engine light usually means an active misfire that can overheat and damage the catalytic converter; drive gently and get it inspected promptly.',
    weights: {
      power_loss: 2,
      misfire_shake: 5,
      rough_idle: 3,
      light_check_engine: 3,
      light_check_flashing: 6,
      hesitation: 3,
      accel: 2.5,
      idle: 2,
      poor_fuel_economy: 2,
      fuel_smell: 1.5,
      stalling: 1.5,
      cold_start: 1.5,
      smoke_black: 1,
    },
    checks: [
      {
        title: 'Note when the shaking happens',
        how: 'Write down whether it happens at idle, on acceleration, on cold start or all the time, and whether the warning light is steady or flashing. This helps the mechanic find the affected cylinder.',
      },
      {
        title: 'Check for a loose intake hose',
        how: 'With the engine off and cool, look for a disconnected or split rubber hose on the air intake and make sure the oil cap and dipstick are fully seated.',
      },
    ],
    askMechanic: [
      'Which cylinder or cylinders are misfiring according to the fault codes?',
      'Is the cause spark plugs, coil packs, injectors or compression? What are the compression readings?',
    ],
  },
  {
    id: 'intake_vacuum_leak',
    name: 'Intake or vacuum air leak',
    category: 'Engine',
    appliesTo: ['petrol', 'hybrid'],
    summary: 'Unmetered air is entering the intake through a cracked or loose hose.',
    explanation:
      'A split rubber hose, loose intake pipe or leaking gasket lets extra air into the engine, so the fuel mixture becomes too lean and idle turns rough or uneven.',
    safety: 'inspect',
    weights: {
      rough_idle: 4,
      idle: 3,
      noise_hiss: 4,
      hesitation: 3,
      low_power_uphill: 2,
      light_check_engine: 2.5,
      poor_fuel_economy: 2,
      stalling: 2,
      cold_start: 1.5,
      accel: 1.5,
    },
    checks: [
      {
        title: 'Look over the rubber hoses',
        how: 'With the engine off and cool, trace the rubber intake and vacuum hoses around the engine for cracks, splits, loose clamps or a disconnected end.',
      },
      {
        title: 'Note any hiss or whistling at idle',
        how: 'At idle, listen for a steady hiss or whistle from the engine bay; do not reach into a running engine.',
      },
    ],
    askMechanic: [
      'Can you run a smoke test on the intake system?',
      'Were there lean-mixture codes stored (for example P0171 or P0174)?',
    ],
  },
  {
    id: 'dirty_throttle_or_maf',
    name: 'Dirty throttle body or airflow sensor',
    category: 'Engine',
    appliesTo: ['petrol', 'hybrid'],
    summary: 'Carbon build-up or a dirty sensor is confusing the air-flow measurement.',
    explanation:
      'Deposits on the throttle body or a contaminated mass-airflow sensor make the engine control unit misread airflow, causing rough idle, hesitation and poor economy.',
    safety: 'check',
    weights: {
      rough_idle: 3,
      idle: 3,
      hesitation: 2.5,
      poor_fuel_economy: 2,
      light_check_engine: 2,
      stalling: 2,
      accel: 1.5,
    },
    checks: [
      {
        title: 'Check the air filter',
        how: 'Open the air-box clips with the engine off and check that the filter is not blocked or full of leaves. Reclose the lid properly.',
      },
      {
        title: 'Note when the idle stumbles',
        how: 'Write down whether the rough idle happens only when cold, after a restart, or with the air-conditioning on.',
      },
    ],
    askMechanic: [
      'Can you check the throttle body and MAF sensor readings and clean them if needed?',
      'Is the air filter due for replacement?',
    ],
  },
  {
    id: 'timing_belt_or_chain_wear',
    name: 'Timing belt, chain or tensioner wear',
    category: 'Engine',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The timing belt, chain or tensioner may be worn or stretched.',
    explanation:
      'A worn timing component rattles, ticks or slips, which upsets valve timing and can cause power loss, rough running or, if a belt snaps, severe engine damage.',
    safety: 'inspect',
    safetyNote:
      'A badly worn timing belt or chain can fail suddenly and damage the engine. Avoid high revs until a mechanic has checked it.',
    weights: {
      noise_ticking: 4.5,
      noise_rattle: 3.5,
      noise: 2,
      cold_start: 3,
      obs_quiet_when_warm: 2,
      rough_idle: 2,
      power_loss: 2,
      light_check_engine: 2,
      warning_light: 1.5,
      start_only_cold: 1,
      start_cranks_no_start: 1.5,
      obs_recent_service: 1.5,
      idle: 1.5,
    },
    checks: [
      {
        title: 'Listen from the top of the engine on cold start',
        how: 'Note whether the ticking or rattling is loudest in the first few seconds after a cold start, and whether it fades once warm. Do not rev the engine to test it.',
      },
      {
        title: 'Check the service history',
        how: 'Look for when the timing belt or chain was last replaced; the replacement interval is in your owner’s handbook or service book.',
      },
    ],
    askMechanic: [
      'When were the timing belt or chain and tensioner last replaced?',
      'Can you check cam/crank correlation and timing readings?',
    ],
  },
  {
    id: 'oil_burning_worn_engine',
    name: 'Oil burning through worn piston rings or valve seals',
    category: 'Engine',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'Oil is getting into the cylinder and burning with the fuel.',
    explanation:
      'Worn piston rings, valve stem seals or a failing PCV system let engine oil into the combustion chamber, producing blue or grey smoke and reducing oil level between services.',
    safety: 'inspect',
    safetyNote:
      'If blue smoke gets heavy and the oil level keeps dropping, the engine may be damaged by low oil. Check the dipstick regularly until inspected.',
    weights: {
      smoke: 3,
      smoke_blue: 6,
      oil_leak: 4,
      burning_smell: 2.5,
      power_loss: 1.5,
      noise_ticking: 1,
      light_check_engine: 1.5,
      poor_fuel_economy: 1,
      accel: 1.5,
      low_power_uphill: 1,
      idle: 1.5,
    },
    checks: [
      {
        title: 'Check the oil level and when the smoke appears',
        how: 'Read the dipstick with the engine off and level. Note whether the smoke appears on cold start, after idling, or under acceleration.',
      },
      {
        title: 'Look for leaks and check the PCV hose',
        how: 'With the engine off, check for oil at the engine block, valve cover and breather hoses; do not remove the oil cap while running.',
      },
    ],
    askMechanic: [
      'Can you check compression and do a leak-down test on the cylinders?',
      'Are the valve stem seals or PCV system at fault?',
    ],
  },

  // ------------------------------------------------ electrical & starting
  {
    id: 'battery_or_charging_fault',
    name: 'Weak battery or charging fault (alternator)',
    category: 'Electrical & starting',
    summary: 'The battery is weak or the alternator is not charging it properly.',
    explanation:
      'An ageing battery, loose terminal or failing alternator cannot supply enough current for cranking and electronics, so starting is slow, lights dim and a battery warning can appear.',
    safety: 'inspect',
    safetyNote:
      'A charging fault can drain the battery and make the car stall or refuse to start. Have the battery and alternator tested soon.',
    weights: {
      starting: 2,
      start_cranks_slow: 4.5,
      start_no_crank: 2,
      lights_dim: 4.5,
      light_battery: 6,
      stalling: 2,
      warning_light: 1,
      idle: 1,
      cold_start: 1,
    },
    checks: [
      {
        title: 'Check the battery terminals',
        how: 'With the engine off, confirm both battery clamps are tight and free of white or green crust. Do not touch terminals while the engine is running.',
      },
      {
        title: 'Note when lights dim',
        how: 'Notice if headlights dim or flicker when you turn the key, use the heater or idle in traffic, and note it for the mechanic.',
      },
    ],
    askMechanic: [
      'Can you test the battery and alternator output under load and check the belt tension?',
      'Is the battery due for replacement, or is the alternator failing?',
    ],
  },
  {
    id: 'starter_motor_fault',
    name: 'Starter motor or solenoid fault',
    category: 'Electrical & starting',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The starter motor is not turning the engine over.',
    explanation:
      'Worn starter brushes, a failed solenoid or a bad starter relay can cause a single loud click or silence when you turn the key, even though the battery may still be reasonably strong.',
    safety: 'inspect',
    weights: {
      starting: 2.5,
      start_no_crank: 5,
      lights_dim: 1,
      light_battery: 1,
      cold_start: 1,
    },
    checks: [
      {
        title: 'Listen to the sound when turning the key',
        how: 'With lights and radio off, listen once for a single loud click or silence. Do not keep cranking repeatedly; a long crank overheats the starter.',
      },
      {
        title: 'Confirm the starter is allowed to run',
        how: 'Make sure the gearbox is in Park or Neutral (clutch pressed for manual) and that the battery terminals are tight and clean.',
      },
    ],
    askMechanic: [
      'Was the starter solenoid clicking and what did the battery load test show?',
      'Is the starter relay, immobiliser or ignition switch at fault?',
    ],
  },
  {
    id: 'ignition_switch_or_immobiliser',
    name: 'Ignition switch, key or immobiliser problem',
    category: 'Electrical & starting',
    summary: 'The car is not accepting the key or the ignition signal is not reaching the starter.',
    explanation:
      'A worn ignition switch, a flat key-fob transponder battery or a faulty immobiliser ring can block starting and light up the security symbol.',
    safety: 'inspect',
    weights: {
      starting: 3,
      start_no_crank: 4,
      light_security: 7,
      warning_light: 1,
      lights_dim: 1.5,
    },
    checks: [
      {
        title: 'Try the spare key',
        how: 'Lock and unlock with the spare key, then try starting once. If the spare works, the original key’s battery or transponder is likely the problem.',
      },
      {
        title: 'Look for the security light',
        how: 'Note whether the security/immobiliser symbol stays on or flashes when the key is turned, and whether the red key symbol is lit on the dashboard.',
      },
    ],
    askMechanic: [
      'Does the immobiliser recognise both keys and are any security codes stored?',
      'Could the ignition switch or key reader ring be worn?',
    ],
  },
  {
    id: 'serpentine_belt_wear',
    name: 'Worn or loose accessory drive belt',
    category: 'Electrical & starting',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The belt that drives the alternator, power steering and cooling may be worn or loose.',
    explanation:
      'A glazed, cracked or loose serpentine belt slips and squeals, especially on cold start or when turning, and can stop the alternator or water pump charging and cooling.',
    safety: 'inspect',
    safetyNote:
      'If the drive belt snaps it can take the alternator or water pump with it. Have it checked before a long trip.',
    weights: {
      noise_squeal: 5,
      noise: 2,
      cold_start: 3,
      obs_quiet_when_warm: 2.5,
      idle: 1.5,
      turn: 2,
      accel: 1.5,
      light_battery: 2,
      lights_dim: 1.5,
      light_temp: 1,
      obs_recent_service: 1,
    },
    checks: [
      {
        title: 'Inspect the belt with the engine cold and off',
        how: 'Shine a torch on the belt and look for shiny glazing, frayed edges or cracks. Never reach near belts or pulleys with the engine running.',
      },
      {
        title: 'Note when the squeal appears',
        how: 'Write down whether the squeal is only in the morning, when turning the wheel, or when the air-conditioning is on.',
      },
    ],
    askMechanic: [
      'Is the belt glazed or loose and is the tensioner pulley worn?',
      'Should the belt and tensioner be replaced together?',
    ],
  },

  // --------------------------------------------------- fuel & exhaust
  {
    id: 'fuel_supply_fault',
    name: 'Fuel pump, filter or pressure fault',
    category: 'Fuel & exhaust',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'Not enough fuel is reaching the engine at the right pressure.',
    explanation:
      'A weak in-tank fuel pump, a blocked fuel filter or low rail pressure causes long cranking, power loss uphill, hesitation and stalling.',
    safety: 'inspect',
    weights: {
      starting: 2,
      start_cranks_no_start: 4.5,
      stalling: 3,
      power_loss: 3,
      low_power_uphill: 4,
      uphill: 2.5,
      hesitation: 2.5,
      poor_fuel_economy: 2,
      light_check_engine: 1.5,
      accel: 1.5,
      cold_start: 1,
    },
    checks: [
      {
        title: 'Listen for the fuel pump prime',
        how: 'With a quiet cabin and the ignition switched on (do not crank), listen for a short low hum from the fuel tank for two or three seconds. Note whether it is absent or irregular.',
      },
      {
        title: 'Confirm fuel type and level',
        how: 'Check there is enough fuel of the correct type in the tank, and whether the car was recently refuelled somewhere unusual.',
      },
    ],
    askMechanic: [
      'What are the fuel rail pressure readings and the condition of the fuel filter?',
      'Could the pump, filter or a pressure sensor be failing?',
    ],
  },
  {
    id: 'turbocharger_fault',
    name: 'Turbocharger or boost fault',
    category: 'Fuel & exhaust',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The turbo is not boosting properly or is leaking oil.',
    explanation:
      'A worn turbo bearing, split boost hose or stuck actuator reduces boost pressure (power loss and whistle) and can pass oil into the intake or exhaust.',
    safety: 'inspect',
    safetyNote:
      'If the engine suddenly loses most power or starts smoking heavily, avoid fast roads and have the turbo checked; a failing turbo can send debris into the engine.',
    weights: {
      low_power_uphill: 4.5,
      power_loss: 3.5,
      uphill: 2.5,
      smoke_black: 3,
      smoke_blue: 3,
      noise_whine: 3,
      light_check_engine: 2,
      limp_mode: 2.5,
      oil_leak: 1.5,
      poor_fuel_economy: 1.5,
      accel: 1.5,
      stalling: 0.5,
    },
    checks: [
      {
        title: 'Note how the power loss happens',
        how: 'Write down whether power is lost all at once (surge/limp mode) or gradually, and whether it returns after switching the engine off and on.',
      },
      {
        title: 'Listen for the turbo whistle',
        how: 'Accelerate gently with the window open and note any loud whistle, hiss or whine; do not free-rev the engine.',
      },
    ],
    askMechanic: [
      'Can you check turbo boost pressure and the actuator and wastegate operation?',
      'Are the boost hoses split or is the turbo passing oil into the intake?',
    ],
  },
  {
    id: 'catalytic_converter_blocked',
    name: 'Blocked catalytic converter',
    category: 'Fuel & exhaust',
    appliesTo: ['petrol', 'hybrid'],
    summary: 'The exhaust catalyst may be partially blocked, choking the engine.',
    explanation:
      'A clogged or melted catalytic converter raises exhaust back-pressure so the engine cannot breathe, causing power loss under load, poor economy and a check-engine light.',
    safety: 'inspect',
    weights: {
      low_power_uphill: 4,
      power_loss: 3,
      light_check_engine: 3,
      poor_fuel_economy: 2,
      limp_mode: 2,
      rough_idle: 1.5,
      smoke_black: 1.5,
      uphill: 1.5,
      misfire_shake: 1,
    },
    checks: [
      {
        title: 'Note whether power loss worsens when hot',
        how: 'After a gentle drive, note whether acceleration gets weaker as the car warms up; avoid high-speed driving until checked.',
      },
      {
        title: 'Check for roof or engine light patterns',
        how: 'Write down the warning lights and whether the smell or heat around the rear of the car is unusual when parked.',
      },
    ],
    askMechanic: [
      'Could an exhaust back-pressure test show a blocked catalytic converter?',
      'Was the upstream oxygen sensor or misfire history checked before replacing the converter?',
    ],
  },
  {
    id: 'dpf_blocked',
    name: 'Blocked diesel particulate filter (DPF)',
    category: 'Fuel & exhaust',
    appliesTo: ['diesel'],
    summary: 'The DPF may be clogged with soot and restricting the exhaust.',
    explanation:
      'Short town trips stop the DPF regenerating, so soot builds up, raises back-pressure and triggers limp mode, black smoke and poor fuel economy.',
    safety: 'inspect',
    safetyNote:
      'A heavily blocked DPF can force limp mode and damage the turbo. Avoid motorways until a workshop checks the soot loading.',
    weights: {
      low_power_uphill: 4,
      limp_mode: 4.5,
      smoke_black: 4,
      light_check_engine: 3,
      light_glow_plug: 1.5,
      poor_fuel_economy: 3,
      rough_idle: 2,
      power_loss: 3,
      warning_light: 1,
      uphill: 2,
      idle: 1,
    },
    checks: [
      {
        title: 'Check the handbook for DPF regeneration',
        how: 'Look up the manufacturer’s DPF regeneration procedure in the owner’s handbook. Never ignore a flashing DPF light; follow the handbook exactly.',
      },
      {
        title: 'Note your recent driving pattern',
        how: 'Count how often the car does longer steady-speed runs, as short trips are the main cause of DPF blocking.',
      },
    ],
    askMechanic: [
      'Can you read the DPF soot loading, ash level and run a forced regeneration?',
      'Is the differential pressure sensor or EGR system also involved?',
    ],
  },
  {
    id: 'glow_plug_fault',
    name: 'Failing glow plugs or preheat system',
    category: 'Fuel & exhaust',
    appliesTo: ['diesel'],
    summary: 'The glow plugs are not heating the cylinder properly for cold starts.',
    explanation:
      'When one or more glow plugs or the glow-plug relay fail, the diesel engine struggles to start in the cold, runs rough when cold and emits white smoke until warm.',
    safety: 'inspect',
    weights: {
      starting: 2.5,
      start_only_cold: 5,
      start_cranks_no_start: 2,
      cold_start: 4,
      light_glow_plug: 5.5,
      smoke_white: 2,
      rough_idle: 2.5,
      obs_quiet_when_warm: 2,
      obs_only_when_cold: 2,
      poor_fuel_economy: 1,
      idle: 1.5,
    },
    checks: [
      {
        title: 'Watch the glow-plug light',
        how: 'Switch the ignition on and wait for the glow-plug symbol to go out before cranking. Note if the light stays on for an unusually long time or flashes.',
      },
      {
        title: 'Check the battery is well charged',
        how: 'A weak battery turns the engine too slowly for a cold diesel start; if lights are dim see the battery checks too.',
      },
    ],
    askMechanic: [
      'Which glow plugs are failing and can you test their resistance and current draw?',
      'Is the glow-plug relay or controller also faulty?',
    ],
  },
  {
    id: 'exhaust_leak',
    name: 'Exhaust leak or broken gasket',
    category: 'Fuel & exhaust',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'Exhaust gases may be leaking from a joint, flex pipe or manifold.',
    explanation:
      'A cracked exhaust manifold, leaking gasket or split flex pipe makes a hissing or ticking noise (loudest on cold start) and can trigger a check-engine light or fumes inside the cabin.',
    safety: 'inspect',
    safetyNote:
      'Exhaust fumes contain carbon monoxide. If you smell fumes inside the cabin, drive with the windows down and have the leak fixed before long trips.',
    weights: {
      noise_hiss: 3.5,
      noise_rattle: 1.5,
      burning_smell: 2,
      fuel_smell: 1.5,
      light_check_engine: 2,
      cold_start: 2.5,
      idle: 2,
      poor_fuel_economy: 1.5,
      low_power_uphill: 1,
      noise: 1.5,
      accel: 1,
    },
    checks: [
      {
        title: 'Listen to the exhaust on cold start',
        how: 'With the car parked in a ventilated area, listen for a ticking or hissing near the engine bay that fades as the engine warms. Never reach near exhaust parts or touch them.',
      },
      {
        title: 'Look for soot marks around joints',
        how: 'With the engine cold and off, shine a torch on the exhaust manifold area for black soot streaks around joints; do not crawl under a lifted car.',
      },
    ],
    askMechanic: [
      'Can you check the exhaust manifold, flex pipe and gaskets for a leak?',
      'Are any exhaust fumes entering the cabin?',
    ],
  },
  {
    id: 'evap_or_fuel_cap_issue',
    name: 'Loose fuel cap or evaporative-emission fault',
    category: 'Fuel & exhaust',
    appliesTo: ['petrol', 'hybrid'],
    summary: 'A loose fuel cap or small vapour leak can turn on the check-engine light.',
    explanation:
      'A missing or badly sealed fuel cap, or a faulty purge valve, lets fuel vapour escape and triggers an evaporative-emission code without making the car feel different.',
    safety: 'check',
    weights: {
      light_check_engine: 3.5,
      fuel_smell: 3.5,
      poor_fuel_economy: 1.5,
      warning_light: 1,
      rough_idle: 1,
      idle: 1,
    },
    checks: [
      {
        title: 'Check the fuel filler cap',
        how: 'Open the filler flap and check the cap is present and turns until it clicks. Drive normally for a few trips and see if the light clears; do not buy parts yet.',
      },
      {
        title: 'Note when the fuel smell occurs',
        how: 'Write down whether the smell is only after filling up or only when parked on a slope; avoid topping off beyond the nozzle’s automatic stop.',
      },
    ],
    askMechanic: [
      'Which evaporative-emission code is stored, and has the fuel cap or purge valve been tested?',
      'Should the system be smoke-tested for a small vapour leak?',
    ],
  },

  // ----------------------------------------------------------- cooling
  {
    id: 'low_coolant_or_leak',
    name: 'Low coolant or cooling-system leak',
    category: 'Cooling system',
    summary: 'Coolant is low or escaping from a hose, radiator or cap.',
    explanation:
      'When coolant leaks out of a hose, radiator, cap or housing the engine cannot shed heat, so temperature rises, the heater can blow cold and steam or white smoke may appear.',
    safety: 'inspect',
    safetyNote:
      'Never open a hot coolant cap. If the temperature gauge reaches the red or steam appears, pull over and switch the engine off to avoid a warped head or failed head gasket.',
    weights: {
      overheating: 4,
      light_temp: 5,
      temp_gauge_high: 4,
      coolant_loss: 4.5,
      low_coolant: 3.5,
      sweet_smell: 2.5,
      smoke_white: 2.5,
      fluid_leak: 2.5,
      heat_cabin_cold: 1.5,
      overheat_in_traffic: 2,
      overheat_at_speed: 2,
      fan_not_running: 0.5,
    },
    checks: [
      {
        title: 'Check the coolant level only when cold',
        how: 'Wait until the engine is completely cold, then read the reservoir against the MIN and MAX marks. Top up with the coolant type in your handbook if it is below MIN. Never open the cap while warm.',
      },
      {
        title: 'Look for drips under the car',
        how: 'After parking, look for fresh puddles and check whether the colour matches coolant. Note where the drip falls (front, middle or rear of the engine bay).',
      },
    ],
    askMechanic: [
      'Can you pressure-test the cooling system and check the cap, hoses, radiator and water pump?',
      'Is there a leak from the heater matrix or the coolant housing?',
    ],
  },
  {
    id: 'thermostat_fault',
    name: 'Stuck coolant thermostat',
    category: 'Cooling system',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The thermostat is opening at the wrong temperature.',
    explanation:
      'A thermostat stuck open keeps the engine cold, so the heater blows cold; stuck closed it stops coolant circulation and causes overheating, especially at speed.',
    safety: 'inspect',
    safetyNote:
      'If the temperature gauge rises above normal, stop and let the engine cool; a stuck-closed thermostat can overheat the engine quickly.',
    weights: {
      overheating: 2.5,
      temp_gauge_high: 3.5,
      heat_cabin_cold: 4.5,
      light_temp: 2.5,
      overheat_at_speed: 3,
      overheat_in_traffic: 1,
      coolant_loss: 1,
    },
    checks: [
      {
        title: 'Watch the gauge on a gentle drive',
        how: 'Note how long the temperature gauge takes to reach normal; if it never does, takes a very long time or drops on the motorway, the thermostat is likely stuck open.',
      },
      {
        title: 'Check coolant level when cold',
        how: 'Read the reservoir with the engine fully cold and note if it needs topping up; use only the coolant type in the handbook.',
      },
    ],
    askMechanic: [
      'Can you check the thermostat opening temperature on a live scan or temperature test?',
      'Could the coolant temperature sensor or heater valve be at fault?',
    ],
  },
  {
    id: 'radiator_fan_fault',
    name: 'Radiator fan or fan switch fault',
    category: 'Cooling system',
    summary: 'The radiator fan is not running when the engine needs it.',
    explanation:
      'Air only flows through the radiator when the car moves, so a failed fan motor, relay or coolant-temperature switch makes the engine overheat while stopped in traffic.',
    safety: 'inspect',
    safetyNote:
      'If the temperature gauge climbs while stationary, switch the engine off before it overheats. Keep hands away from the fan, which can start without warning.',
    weights: {
      fan_not_running: 6,
      overheat_in_traffic: 5,
      overheating: 3,
      temp_gauge_high: 3,
      light_temp: 2.5,
      idle: 1.5,
      overheat_at_speed: 0.5,
      sweet_smell: 0.5,
    },
    checks: [
      {
        title: 'Look at the fan with the engine off and cold',
        how: 'Check the fan blades for debris or damage and the electrical connector for looseness. Never put hands near the fan; it can start automatically.',
      },
      {
        title: 'Note when the temperature rises',
        how: 'Notice whether temperature climbs only while stationary or in slow traffic and falls once you drive. In traffic, switch the heater to hot full-blast to help cool while safe to do so.',
      },
    ],
    askMechanic: [
      'Is the fan motor, relay or coolant temperature sensor failing?',
      'Does the fan come on at the correct temperature on a live test?',
    ],
  },
  {
    id: 'water_pump_fault',
    name: 'Weak or leaking water pump',
    category: 'Cooling system',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The water pump may not be circulating coolant properly.',
    explanation:
      'A worn water-pump bearing whines or rumbles from the front of the engine and a failing seal leaks coolant, which can lead to overheating.',
    safety: 'inspect',
    safetyNote:
      'If the pump seizes it can throw the drive belt and trigger rapid overheating. Check for coolant leaks and strange belt-area noises soon.',
    weights: {
      noise_whine: 4,
      noise_grinding: 2,
      noise_rattle: 1,
      overheating: 3,
      coolant_loss: 3,
      fluid_leak: 2.5,
      sweet_smell: 1.5,
      light_temp: 2.5,
      temp_gauge_high: 2.5,
      idle: 1,
      accel: 1.5,
    },
    checks: [
      {
        title: 'Look for coolant weeping near the belt',
        how: 'With the engine off and cold, look for a chalky or wet coolant trail near the front of the engine. Never put hands near the belt or pulleys while running.',
      },
      {
        title: 'Listen around the belt with the engine idling',
        how: 'Stand next to the closed bonnet and note a whine or grinding from the belt area that rises with engine speed; do not touch the engine bay.',
      },
    ],
    askMechanic: [
      'Is the water pump leaking or has the bearing worn?',
      'Does the timing belt or drive belt need replacing at the same time?',
    ],
  },
  {
    id: 'head_gasket_failure',
    name: 'Head gasket failure',
    category: 'Cooling system',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The head gasket may be leaking between the cooling system and a cylinder.',
    explanation:
      'A failed head gasket lets coolant into the cylinder (white smoke, sweet smell, coolant loss) and combustion gas into the cooling system (overheating, bubbling, rough running).',
    safety: 'stop',
    safetyNote:
      'White smoke with a sweet smell and coolant loss can mean a failed head gasket. Stop driving to avoid severe engine damage.',
    weights: {
      smoke: 2,
      smoke_white: 5,
      sweet_smell: 3.5,
      coolant_loss: 4,
      overheating: 3,
      temp_gauge_high: 2.5,
      light_temp: 2,
      rough_idle: 2.5,
      misfire_shake: 1.5,
      stalling: 1.5,
      oil_leak: 1.5,
      fluid_leak: 1,
      light_check_engine: 1,
      low_coolant: 2,
    },
    checks: [
      {
        title: 'Inspect coolant and oil with the engine cold',
        how: 'Never open a warm coolant cap. With the engine cold, look for an oily film or bubbles in the coolant and check the dipstick for a milky or foamy look.',
      },
      {
        title: 'Notice the exhaust and coolant together',
        how: 'Note if the exhaust smells sweet or produces white smoke while the coolant level keeps dropping; do not run the engine to test it if it is overheating.',
      },
    ],
    askMechanic: [
      'Can you test for combustion gases in the coolant and do a cylinder leak-down test?',
      'Is the head gasket or a warped cylinder head the cause?',
    ],
  },

  // ------------------------------------------------------------ hybrid & EV
  {
    id: 'ev_high_voltage_battery_fault',
    name: 'Hybrid/EV high-voltage battery or system fault',
    category: 'Hybrid & EV',
    appliesTo: ['hybrid', 'electric'],
    summary: 'The high-voltage battery, inverter or cooling system may have a fault.',
    explanation:
      'A weak battery module, overheating pack, coolant-pump fault or inverter issue makes the car cut power, enter limp mode and turn on the hybrid/EV system warning.',
    safety: 'inspect',
    safetyNote:
      'High-voltage faults need a trained technician. Do not touch orange cables or open the battery pack, and drive gently if power is limited.',
    weights: {
      power_loss: 3,
      limp_mode: 4,
      light_ev: 7,
      warning_light: 1,
      poor_fuel_economy: 3,
      overheating: 2,
      low_power_uphill: 2.5,
      stalling: 1.5,
      idle: 0.5,
    },
    checks: [
      {
        title: 'Do not touch high-voltage components',
        how: 'Never open the battery pack or touch orange cables. Note whether the system warning is steady or flashing and check the handbook for what it means.',
      },
      {
        title: 'Note when the power loss happened',
        how: 'Write down if it happened under hard acceleration, after charging, or when the battery was very low or very hot.',
      },
    ],
    askMechanic: [
      'Can you read the hybrid/EV battery fault codes, module voltages and cooling system status?',
      'Is a battery module, coolant pump or inverter at fault?',
    ],
  },

  {
    id: 'ev_drive_unit_fault',
    name: 'Hybrid/EV drive unit or reduction gearbox fault',
    category: 'Hybrid & EV',
    appliesTo: ['hybrid', 'electric'],
    summary: 'The electric drive unit, reduction gearbox or its cooling may have a fault.',
    explanation:
      'The motor, reduction gear and inverter work as one sealed drive unit; a bearing, oil or control fault makes it whine, jerk or refuse to engage Drive, and often turns on the hybrid/EV warning.',
    safety: 'inspect',
    safetyNote:
      'If the drive unit makes grinding noises or refuses to stay in Drive, drive gently and avoid fast roads; these units need a trained hybrid/EV technician.',
    weights: {
      transmission: 2.5,
      trans_whine: 4.5,
      trans_no_shift: 3.5,
      trans_slip: 3,
      trans_hard_shift: 2,
      noise_whine: 3.5,
      noise_grinding: 2,
      noise_rattle: 1.5,
      light_ev: 2.5,
      vibration: 1.5,
      cruise: 1.5,
      accel: 1,
    },
    checks: [
      {
        title: 'Note exactly what the drive unit does',
        how: 'Write down whether the car whines in all gears, jerks when selecting Drive or Reverse, or shows a message on the display. Do not keep repeating the gear selection.',
      },
      {
        title: 'Check for fluid leaks under the centre of the car',
        how: 'After parking, look for oil or coolant drips under the middle of the car. Never open the orange high-voltage cables or the drive-unit cover.',
      },
    ],
    askMechanic: [
      'What fault codes are stored in the hybrid/EV drive unit controller?',
      'Is the noise from the reduction gearbox bearings or the electric motor?',
    ],
  },

  // ------------------------------------------------------------- brakes
  {
    id: 'brake_pads_worn',
    name: 'Worn brake pads or brake discs',
    category: 'Brakes',
    summary: 'The brake pads may be worn down or glazed.',
    explanation:
      'Worn friction material, glazed pads or scored discs cause squealing or metal grinding when braking and reduce stopping performance.',
    safety: 'inspect',
    safetyNote:
      'Metal grinding when braking usually means the pads are worn through. Stop driving and have the brakes inspected immediately.',
    weights: {
      noise: 2,
      noise_squeal: 4.5,
      noise_grinding: 4,
      brake: 3.5,
      vib_brake_pedal: 2,
      obs_only_low_speed: 1.5,
      decel: 2,
      poor_fuel_economy: 0.5,
      vibration: 1,
    },
    checks: [
      {
        title: 'Check the brake pedal feel with engine off',
        how: 'Press the brake pedal firmly with the engine off; it should feel firm. If it sinks slowly to the floor or feels spongy, do not drive and arrange an inspection.',
      },
      {
        title: 'Look at the pads through the wheel spokes',
        how: 'With the engine off, look for thick friction material on the brake pads; new pads are around 10–12 mm, and below 3 mm they need replacing. Do not dismantle brakes without proper tools.',
      },
    ],
    askMechanic: [
      'What are the brake pad and disc thicknesses at each wheel?',
      'Are the discs scored or below the minimum thickness?',
    ],
  },
  {
    id: 'brake_rotor_or_caliper_fault',
    name: 'Warped brake disc or sticking caliper',
    category: 'Brakes',
    summary: 'A disc may be warped or a caliper may be sticking.',
    explanation:
      'Uneven disc thickness makes the brake pedal or steering wheel pulse under braking, while a sticky caliper drags, overheats that wheel and can smell of burning.',
    safety: 'inspect',
    safetyNote:
      'If one wheel is much hotter than the others or the car pulls to one side when braking, have the brakes checked before driving far.',
    weights: {
      brake: 3.5,
      vib_brake_pedal: 5,
      vibration: 2,
      noise_grinding: 2,
      burning_smell: 3.5,
      vib_steering_wheel: 2,
      decel: 2,
      poor_fuel_economy: 1.5,
      fuel_smell: 0.5,
      noise_clunk: 0.5,
    },
    checks: [
      {
        title: 'Feel each wheel area for unusual heat after a short drive',
        how: 'After a gentle drive with little braking, carefully hold your hand near (never on) each wheel centre. A wheel that is far hotter than the others may have a sticking caliper.',
      },
      {
        title: 'Note whether the vibration happens only when braking',
        how: 'Write down if the steering wheel shakes only while braking (warped disc) or also at steady speed (wheel balance).',
      },
    ],
    askMechanic: [
      'Are the discs warped or is a caliper sticking, and what are the rotor thicknesses?',
      'Are the caliper slide pins and brake hose in good condition?',
    ],
  },
  {
    id: 'abs_sensor_fault',
    name: 'ABS wheel speed sensor or module fault',
    category: 'Brakes',
    summary: 'The anti-lock braking system has a sensor or module fault.',
    explanation:
      'A dirty or failed wheel-speed sensor, damaged ring or ABS module fault turns on the ABS warning and disables anti-lock assistance.',
    safety: 'inspect',
    safetyNote:
      'While the ABS light is on, anti-lock braking may not work in an emergency. Leave extra braking distance and have the system checked.',
    weights: {
      light_abs: 7,
      brake: 2,
      warning_light: 1,
      turn: 0.5,
    },
    checks: [
      {
        title: 'Look for visible sensor wiring damage',
        how: 'With the engine off, look near the hubs for chafed or disconnected wheel-speed sensor wires; do not unplug ABS connectors or drive fast on wet roads.',
      },
      {
        title: 'Note if the pedal pulses or the light clears on restart',
        how: 'Drive slowly on a quiet road if it is safe and note whether the ABS light stays on continuously or only lights when the car starts moving.',
      },
    ],
    askMechanic: [
      'Which wheel speed sensor or ABS pump fault code is stored?',
      'Is the sensor ring (tone ring) dirty, cracked or missing?',
    ],
  },

  // -------------------------------------------- steering & suspension
  {
    id: 'wheel_bearing_wear',
    name: 'Worn wheel bearing',
    category: 'Steering & suspension',
    summary: 'A wheel bearing is rough, dry or worn.',
    explanation:
      'A damaged wheel bearing rumbles like a noisy tyre, hums louder with speed and often changes when turning, because the load on the bearing shifts.',
    safety: 'inspect',
    safetyNote:
      'If the noise gets much louder quickly, the wheel feels loose or steering wanders, have the bearing checked urgently before driving on a motorway.',
    weights: {
      noise: 2,
      noise_rumble: 5,
      noise_whine: 4,
      cruise: 3,
      turn: 3,
      obs_worse_when_turning: 3,
      vib_high_speed: 2.5,
      vib_steering_wheel: 1.5,
      noise_grinding: 1.5,
      accel: 1,
      decel: 1,
    },
    checks: [
      {
        title: 'Note how the noise changes with speed and direction',
        how: 'Write down whether the hum changes when turning left or right and at what speed it starts; do not weave in traffic to test it.',
      },
      {
        title: 'Check tyre pressures and tread',
        how: 'Check all tyres when cold for correct pressure, flat spots or embedded objects, since a bad tyre can sound similar to a bearing.',
      },
    ],
    askMechanic: [
      'Can you test each wheel bearing for play and roughness?',
      'Could a brake disc backing plate or tyre be causing the noise instead?',
    ],
  },
  {
    id: 'worn_cv_joint',
    name: 'Worn constant-velocity (CV) joint',
    category: 'Steering & suspension',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'A front axle CV joint may be worn or its boot split.',
    explanation:
      'A worn CV joint clicks or clunks rhythmically on tight turns and acceleration, and a split rubber boot throws grease and lets grit inside.',
    safety: 'inspect',
    safetyNote:
      'A badly worn CV joint can fail and leave the car unable to drive. Drive gently and avoid full-lock acceleration until checked.',
    weights: {
      noise: 2,
      noise_clunk: 4,
      noise_ticking: 4,
      turn: 4,
      obs_worse_when_turning: 3.5,
      accel: 3,
      gear_shift: 1.5,
      uphill: 1.5,
      vib_steering_wheel: 1,
    },
    checks: [
      {
        title: 'Note whether clicking follows wheel speed on turns',
        how: 'Write down whether the clicking is rhythmic with wheel speed and worse on tight, slow turns; do not jack the car up without a proper stand and tools.',
      },
      {
        title: 'Look for a split rubber CV boot',
        how: 'With the engine off and the wheel straight, look behind each front wheel for a rubber boot with grease around it or a split.',
      },
    ],
    askMechanic: [
      'Which CV boot is split or which joint is clicking?',
      'Is the joint worn enough to need replacing, or does the boot need renewing?',
    ],
  },
  {
    id: 'worn_suspension_or_bushings',
    name: 'Worn suspension bush, drop link or ball joint',
    category: 'Steering & suspension',
    summary: 'A suspension joint or rubber bush is worn and moving.',
    explanation:
      'Worn rubber bushes, drop links, top mounts or ball joints clunk or rattle over bumps and when slowing down, and can affect steering precision.',
    safety: 'inspect',
    safetyNote:
      'Worn ball joints or suspension parts can affect steering. Ask for a suspension safety inspection.',
    weights: {
      noise: 2,
      noise_clunk: 4,
      noise_rattle: 3,
      noise_squeal: 1.5,
      decel: 2,
      brake: 1.5,
      turn: 2,
      obs_worse_when_turning: 2,
      obs_only_low_speed: 2,
      vib_steering_wheel: 1.5,
      vibration: 1.5,
      accel: 1,
      idle: 1.5,
    },
    checks: [
      {
        title: 'Bounce each corner gently with the engine off',
        how: 'Push down firmly on each corner of the car a few times; the car should settle smoothly without clunks or continued bouncing.',
      },
      {
        title: 'Listen over speed humps at low speed',
        how: 'Note which corner the clunk comes from when driving slowly over a bump or speed hump.',
      },
    ],
    askMechanic: [
      'Which bushes, drop links or ball joints have play or cracked rubber?',
      'Are the shock absorbers or top mounts also worn?',
    ],
  },
  {
    id: 'loose_exhaust_heat_shield',
    name: 'Loose exhaust or heat shield',
    category: 'Exhaust',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'A heat shield, bracket or exhaust pipe is loose and rattling.',
    explanation:
      'A loose heat-shield bolt, broken exhaust hanger or loose pipe clamp rattles at idle and at low speed, often going quiet once the engine warms or the revs rise.',
    safety: 'check',
    safetyNote:
      'A hanging exhaust or shield is rarely dangerous but can fall onto the road. Have it secured at the next service.',
    weights: {
      noise: 2,
      noise_rattle: 4,
      idle: 3,
      cold_start: 2.5,
      obs_only_low_speed: 1.5,
      obs_quiet_when_warm: 3,
      accel: 1.5,
      decel: 1.5,
      vibration: 0.5,
    },
    checks: [
      {
        title: 'Gently wiggle the tailpipe with the engine cold and off',
        how: 'With the engine cold and off, gently move the tailpipe by hand and listen for loose heat shields or hangers. Never touch exhaust parts when warm.',
      },
      {
        title: 'Note when the rattle happens',
        how: 'Write down whether it rattles at idle, under the car at low speed, or goes quiet when the engine warms.',
      },
    ],
    askMechanic: [
      'Can you check the exhaust hangers, heat-shield bolts and flex pipe?',
      'Is a heat shield or bracket loose rather than an internal exhaust fault?',
    ],
  },

  // ------------------------------------------------- implicit tyre issue
  {
    id: 'tyre_or_wheel_issue',
    name: 'Tyre or wheel imbalance / damage',
    category: 'Tyres & wheels',
    summary: 'A tyre may be unbalanced, unevenly worn or damaged.',
    explanation:
      'Wrong tyre pressure, uneven wear, a lost wheel-balance weight or a buckled rim makes the car vibrate or hum at speed and can trigger the tyre-pressure warning.',
    safety: 'check',
    safetyNote:
      'A bulging or damaged tyre can fail suddenly. Do not drive fast and get the tyre inspected before a long trip.',
    weights: {
      light_tpms: 6.5,
      vib_high_speed: 4.5,
      vib_steering_wheel: 3.5,
      cruise: 3,
      vib_seat_floor: 1.5,
      noise_rumble: 3.5,
      noise_whine: 2,
      poor_fuel_economy: 1.5,
      turn: 1,
      obs_only_low_speed: 1,
      vibration: 2,
    },
    checks: [
      {
        title: 'Check tyre pressures when cold',
        how: 'Set all tyres to the pressure shown on the label in the driver’s door frame using an accurate gauge, and check after the car has been parked a few hours.',
      },
      {
        title: 'Look for bulges, uneven wear or embedded objects',
        how: 'Inspect each tyre sidewall and tread for bumps, cuts, uneven wear or a nail or screw. If you find a foreign object, do not pull it out; get it inspected.',
      },
    ],
    askMechanic: [
      'Can you balance the wheels and check for a buckled rim or tyre separation?',
      'Is the tread wear uneven, which could point to alignment or suspension wear?',
    ],
  },

  // ------------------------------------------------------ transmission
  {
    id: 'low_or_burnt_transmission_fluid',
    name: 'Low or burnt transmission fluid',
    category: 'Transmission',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The automatic gearbox may be low on fluid or the fluid is burnt.',
    explanation:
      'Low or degraded automatic transmission fluid causes slipping, delayed engagement and harsh shifts; a burnt smell and dark colour show the gearbox has been overheating.',
    safety: 'inspect',
    safetyNote:
      'A gearbox that slips badly or delays engaging may leave you without drive in traffic. Check the fluid level and book an inspection.',
    weights: {
      transmission: 2,
      trans_slip: 4.5,
      trans_hard_shift: 3.5,
      trans_delay_engage: 4,
      fluid_brown: 5,
      fluid_leak: 3,
      burning_smell: 2,
      gear_shift: 2.5,
      noise_whine: 1,
      automatic_only: 2,
    },
    checks: [
      {
        title: 'Check the automatic fluid level if a dipstick is fitted',
        how: 'Follow the handbook exactly: usually with the engine idling in Park after a short drive. Note if the fluid is dark or burnt-smelling. Many modern gearboxes have no dipstick and need a workshop check.',
      },
      {
        title: 'Look for transmission fluid drips under the car',
        how: 'After parking, look for red, brown or dark oily drips under the middle of the car and note the colour and location.',
      },
    ],
    askMechanic: [
      'Is the fluid burnt or low, and does the manufacturer have a service procedure for this gearbox?',
      'Could the transmission cooler or a seal be leaking?',
    ],
  },
  {
    id: 'automatic_transmission_fault',
    name: 'Automatic gearbox control or internal fault',
    category: 'Transmission',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The automatic gearbox has an internal, solenoid or control-unit fault.',
    explanation:
      'Worn clutch packs, failing solenoids or a transmission control-unit fault cause harsh shifts, refusal to shift, limp mode or a transmission warning light.',
    safety: 'inspect',
    safetyNote:
      'A gearbox that refuses to shift or drops repeatedly into limp mode may leave you stranded. Plan a gentle trip to a workshop and avoid motorways.',
    weights: {
      transmission: 2.5,
      trans_no_shift: 5.5,
      trans_hard_shift: 4,
      trans_slip: 3.5,
      trans_delay_engage: 3.5,
      limp_mode: 3.5,
      light_trans: 6.5,
      gear_shift: 2.5,
      stalling: 1.5,
      warning_light: 1,
      automatic_only: 2.5,
    },
    checks: [
      {
        title: 'Note exactly when the gearbox misbehaves',
        how: 'Write down whether it happens when cold, after stopping, on inclines or in a particular gear, and whether the transmission warning light comes on.',
      },
      {
        title: 'Check for fluid leaks under the gearbox',
        how: 'After parking, look under the middle of the car for fresh fluid leaks. Do not tow a trailer or carry heavy loads until the gearbox is inspected.',
      },
    ],
    askMechanic: [
      'What fault codes are stored in the transmission control unit?',
      'Is the issue hydraulic (solenoids/valve body) or a worn clutch pack?',
    ],
  },
  {
    id: 'worn_clutch',
    name: 'Worn clutch or clutch release fault',
    category: 'Transmission',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The clutch is slipping or not releasing cleanly.',
    explanation:
      'A worn clutch friction plate, weak pressure plate or failing release cylinder makes the engine rev without matching acceleration, causes gear grinding and a burning smell.',
    safety: 'inspect',
    safetyNote:
      'A slipping clutch can burn out completely and leave you unable to select gears. Drive gently and avoid hills and heavy loads until inspected.',
    weights: {
      transmission: 2,
      gear_grind: 4.5,
      trans_slip: 4.5,
      noise_clunk: 0.5,
      power_loss: 2,
      uphill: 3,
      gear_shift: 3.5,
      smoke: 1,
      burning_smell: 3,
      poor_fuel_economy: 1,
      accel: 2,
      manual_only: 3,
    },
    checks: [
      {
        title: 'Note whether the engine revs without accelerating',
        how: 'On a quiet road, note if the revs climb in third or fourth gear without matching acceleration, or if the bite point is very high. This suggests clutch slip.',
      },
      {
        title: 'Check the clutch fluid and pedal travel if accessible',
        how: 'Look at the brake/clutch fluid reservoir level when cold; on the pedal, note if the bite point is very low or the pedal feels spongy.',
      },
    ],
    askMechanic: [
      'Is the clutch friction plate worn and is the release bearing noisy?',
      'Are the master or slave cylinder leaking or at fault?',
    ],
  },
  {
    id: 'gearbox_whine_or_fault',
    name: 'Manual gearbox or differential wear',
    category: 'Transmission',
    appliesTo: ['petrol', 'diesel', 'hybrid'],
    summary: 'The manual gearbox or final drive may be worn or low on oil.',
    explanation:
      'Low gearbox oil or worn bearings in the gearbox or differential produce a whine that rises with speed or appears in particular gears, sometimes with crunching when shifting.',
    safety: 'inspect',
    safetyNote:
      'Whining gearboxes can seize if oil is low. Have the gearbox oil level checked soon.',
    weights: {
      transmission: 2,
      trans_whine: 5.5,
      noise_whine: 4,
      gear_shift: 3,
      cruise: 3,
      noise: 2,
      gear_grind: 3,
      obs_only_low_speed: 1,
      decel: 2,
      accel: 1,
      manual_only: 1.5,
    },
    checks: [
      {
        title: 'Note which gears whine and when',
        how: 'Write down whether the whine changes with engine speed or wheel speed and whether it appears in specific gears. Only coast in neutral where it is safe and legal.',
      },
      {
        title: 'Check the gearbox area for oil leaks',
        how: 'After parking, look for oil drips under the middle of the car; do not crawl under a car supported only by a jack.',
      },
    ],
    askMechanic: [
      'Is the gearbox oil level correct and is the whine from the gearbox or differential?',
      'Could a worn release bearing or gearbox input bearing be the cause?',
    ],
  },
];
