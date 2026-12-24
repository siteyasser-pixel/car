import { isKnownTag } from './vocab.js';

/**
 * Free-text symptom parser. Maps common English phrasing to vocabulary tags so
 * a visitor can describe the problem in their own words instead of (or as well
 * as) picking chips. Only tags that already exist in vocab.js are ever emitted.
 */
const RULES = [
  // --- warning lights (specific before generic) ---
  {
    tag: 'light_check_flashing',
    re: /\bflashing (check engine|engine light|cel|warning light)\b|\b(check engine|cel|engine light) (light )?(is )?flash(es|ing)\b/i,
  },
  {
    tag: 'light_check_engine',
    re: /\bcheck engine\b|\bengine light\b|\bcel\b|\bservice engine soon\b/i,
  },
  {
    tag: 'light_oil_pressure',
    re: /\b(oil (pressure|light|warning|can)|red oil (light|can|warning))\b/i,
  },
  {
    tag: 'light_temp',
    re: /\b(coolant|temp(erature)?) (warning )?light\b|\btemperature warning\b|\btemp light\b/i,
  },
  {
    tag: 'light_battery',
    re: /\bbattery (light|warning|symbol)\b|\bcharging (light|warning)\b|\balternator light\b/i,
  },
  {
    tag: 'light_tpms',
    re: /\btpms\b|\btyre pressure (light|warning|system)\b|\btire pressure (light|warning|system)\b/i,
  },
  {
    tag: 'light_abs',
    re: /\babs (light|warning)\b|\babs\b/i,
  },
  {
    tag: 'light_trans',
    re: /\b(transmission|gearbox|gear) (warning |fault )?light\b|\btransmission warning\b/i,
  },
  {
    tag: 'light_glow_plug',
    re: /\bglow plug\b|\bpreheat\b/i,
  },
  {
    tag: 'light_ev',
    re: /\b(hybrid|ev|high[- ]voltage)\b.*\b(warning|light|fault)\b|\bev warning\b/i,
  },
  {
    tag: 'light_security',
    re: /\b(security|immobilis(er|ed)|immobiliz(er|ed))\b|\bkey (light|warning|symbol)\b/i,
  },
  {
    tag: 'warning_light',
    re: /\bwarning light\b|\bdashboard light\b|\blight (came|comes|is) on\b|\bengine light\b|\bcheck engine\b|\bcel\b|\b(tpms|abs) light\b/i,
  },

  // --- starting ---
  {
    tag: 'start_no_crank',
    re: /\b(no crank|won'?t crank|will not crank|doesn'?t crank|not cranking|single click|one click|just clicks?)\b/i,
  },
  {
    tag: 'start_cranks_slow',
    re: /\bcranks? (slow|sluggish|weak)|slow cranking|turns over slowly|battery sounds weak\b/i,
  },
  {
    tag: 'start_cranks_no_start',
    re: /\bcranks? (but|yet|and) (will not|won'?t|doesn'?t|does not) (start|fire)|turns over but (won'?t|doesn'?t|will not) start|no start\b/i,
  },
  {
    tag: 'start_only_cold',
    re: /\b(hard|difficult|rough|slow) (to )?start .*(when|if) .*cold\b|\bonly (when|if) (it('?s| is) )?cold\b.*\bstart|\bonly on cold starts?\b/i,
  },
  {
    tag: 'starting',
    exclude: /\bstarted (after|when|since)\b/i,
    re: /\b(start(s|ing|ed)?|crank(s|ing)?|turn(s|ing)? over|won'?t fire|ignition)\b/i,
  },
  {
    tag: 'lights_dim',
    re: /\bdim(ming|s)?\b|\bflicker(ing|s)?\b|\blights (are )?(weak|drain)/i,
  },

  // --- transmission ---
  {
    tag: 'trans_slip',
    re: /\bslip(s|ping|ped|page)?\b|\brevs? (flare|racing|high)\b|\brevolution(s)? flare\b|\brpm (flare|jump)\b/i,
  },
  {
    tag: 'trans_hard_shift',
    re: /\b(gear|shift|gearbox|transmission)\b.*\b(harsh|hard|rough|jerky|bang|slam)\w*\b|\b(harsh|hard|rough|jerky|bang|slam)\w*\b.*\b(shift|gear|gears|gearbox|transmission)\b/i,
  },
  {
    tag: 'trans_delay_engage',
    re: /\bdelay(ed|s)?\b.*\b(drive|reverse|gear|engag)\w*|\blong pause\b.*\b(drive|reverse|gear)|\bhesitat(e|es|ing)\w*\b.*\b(drive|reverse|gear)|\btakes? (a while|time)\b.*\b(gear|drive|reverse)/i,
  },
  {
    tag: 'trans_no_shift',
    re: /\b(won'?t|will not|doesn'?t|does not|refus(e|es|ing))\b.*\bshift\b|\bstuck in (a )?gear\b|\bno gears?\b/i,
  },
  {
    tag: 'trans_whine',
    re: /\b(gear|gearbox|transmission)\b.*\bwhin(e|es|ing)\w*\b|\bwhin(e|es|ing)\w*\b.*\b(gear|gearbox|transmission)\b/i,
  },
  {
    tag: 'gear_grind',
    re: /\bgears?\b.*\b(grind|grinds|grinding|crunch|crunching)|\b(grind|grinds|grinding|crunch|crunching)\b.*\bgears?\b/i,
  },
  {
    tag: 'manual_only',
    re: /\bmanual (gearbox|transmission|shift|car)\b|\bstick shift\b/i,
  },
  {
    tag: 'automatic_only',
    re: /\b(automatic|auto|semi[- ]automatic) (gearbox|transmission|gear ?box)\b|\bcvt\b|\bdsg\b|\btiptronic\b/i,
  },
  {
    tag: 'transmission',
    re: /\b(transmission|gearbox|gear ?box|shifting|shifts|gear change|slip(s|ping)?|stuck in gear)\b/i,
  },
  {
    tag: 'transmission',
    re: /\bwill not shift\b|\bwon'?t shift\b|\bgear grinding\b/i,
  },

  // --- cooling ---
  {
    tag: 'heat_cabin_cold',
    re: /\bheat(er)?\b.*\b(cold|blow(s|ing)? cold|not (working|hot))|\bno heat\b|\bheater cold\b/i,
  },
  {
    tag: 'fan_not_running',
    re: /\b(fan)\b.*\b(not|doesn'?t|never|isn'?t|fail)\w*|\bradiator fan\b|\bcooling fan\b/i,
  },
  {
    tag: 'temp_gauge_high',
    re: /\b(temp|temperature) gauge\b.*\b(high|hot|red|max|ris(e|es|ing)|climb|above)|\bgoes? (into the )?red\b|\btemperature gauge (high|hot|red)\b/i,
  },
  {
    tag: 'overheat_in_traffic',
    re: /\boverheat(s|ing|ed)?\b.*\b(traffic|stopped|jam|idle|stationary|standing)|\b(temp|temperature)\b.*\b(ris(e|es)|climb)\w*\b.*\b(traffic|stopped|idle)\b/i,
  },
  {
    tag: 'overheat_at_speed',
    re: /\boverheat(s|ing|ed)?\b.*\b(speed|motorway|highway|uphill|hill|load|driving fast)|\b(temp|temperature)\b.*\b(ris(e|es)|climb)\w*\b.*\b(speed|uphill|load)\b/i,
  },
  {
    tag: 'coolant_loss',
    re: /\bcoolant\b.*\b(drop|low|losing|leak|lost|need|top)|\b(losing|low|leak(s|ing)?)\b.*\bcoolant\b/i,
  },
  {
    tag: 'low_coolant',
    re: /\blow coolant\b|\bcoolant (is )?low\b|\bcoolant (level|reservoir)\b.*\blow\b|\bneeds? coolant\b/i,
  },
  {
    tag: 'sweet_smell',
    re: /\bsweet\b.*\bsmell\b|\bsmell(s)? (of )?sweet\b|\bmaple\b/i,
  },
  {
    tag: 'overheating',
    re: /\boverheat(s|ing|ed)?\b|\bengine (is )?(too )?hot\b|\bsteam(ing)?\b/i,
  },

  // --- smoke / fluids / smells ---
  {
    tag: 'smoke_white',
    re: /\bwhite\b.*\bsmoke\b|\bsmoke\b.*\bwhite\b|\bwhite (smoke|vapou?r)\b/i,
  },
  {
    tag: 'smoke_blue',
    re: /\b(blue|grey|gray|bluish)\b.*\bsmoke\b|\bsmoke\b.*\b(blue|grey|gray)\b/i,
  },
  {
    tag: 'smoke_black',
    re: /\bblack\b.*\bsmoke\b|\bsmoke\b.*\bblack\b|\b(heavy )?soot\b|\bsooty\b/i,
  },
  {
    tag: 'smoke',
    re: /\bsmoke\b|\bexhaust fumes?\b/i,
  },
  {
    tag: 'burning_smell',
    re: /\bburn(ing|t|s)\b.*\bsmell\b|\bsmell(s)? (of )?(burning|burnt|rubber|hot)\b/i,
  },
  {
    tag: 'fuel_smell',
    re: /\b(fuel|petrol|gasoline|gas|diesel)\b.*\bsmell\b|\bsmell(s)? (of )?(fuel|petrol|gasoline|diesel|gas)\b/i,
  },
  {
    tag: 'oil_leak',
    re: /\boil\b.*\b(leak|consum\w*|burn\w*|low|level|drop|drip)|\bburn(s|ing)? oil\b|\buses oil\b/i,
  },
  {
    tag: 'fluid_brown',
    re: /\b(brown|dark|burnt|black) (transmission|gearbox|atf)? ?fluid\b|\b(transmission|gearbox) fluid\b.*\b(burnt|brown|dark|black)\b|\bburnt atf\b/i,
  },
  {
    tag: 'fluid_leak',
    re: /\bleak(s|ing|ed)?\b|\bdrip(s|ping|ped)?\b|\bpuddle\b/i,
  },

  // --- running behaviour ---
  {
    tag: 'rough_idle',
    re: /\brough\b.*\bidl(e|ing)\b|\bidl(e|ing)\b.*\b(rough|uneven|unstable|jump\w*|surge|lumpy|low)\b|\blumpy\b|\buneven idle\b/i,
  },
  {
    tag: 'stalling',
    re: /\bstall(s|ing|ed)?\b|\bcuts? out\b|\bdies\b|\bengine shuts off\b/i,
  },
  {
    tag: 'hesitation',
    re: /\bhesitat(e|es|ing|ion)\b|\bflat ?spot\b|\bstumbl(e|es|ing)\b|\bbog(s|ging|ged)? down\b/i,
  },
  {
    tag: 'limp_mode',
    re: /\blimp (mode)?\b|\breduced power\b|\bpower (is )?limited\b/i,
  },
  {
    tag: 'misfire_shake',
    re: /\bmisfir(e|es|ing)\b|\bengine (shake|shakes|shaking|shudders?)\b|\bjudder(s|ing)?\b/i,
  },
  {
    tag: 'low_power_uphill',
    re: /\b(uphill|hill|incline)\b.*\b(power|slow|struggl|lack)|\b(lack|loss|lost|no|weak|low) (of )?power\b.*\b(uphill|hill|load|accelerat)|\bstruggl(e|es|ing)\b.*\b(uphill|hill|accelerat)/i,
  },
  {
    tag: 'poor_fuel_economy',
    re: /\bfuel (economy|consumption|use)\b.*\b(worse|bad|high|increase|drain|poor)|\busing (more|too much) (fuel|petrol|gas|diesel)\b|\bmpg\b.*\b(bad|poor|low|dropped)|\bhigh fuel consumption\b/i,
  },
  {
    tag: 'power_loss',
    re: /\b(lack|loss|lost|losing) (of )?power\b|\bno power\b|\bsluggish\b|\bwon'?t (go|rev|accelerat)\w*\b|\bweak acceleration\b|\bpoor acceleration\b|\bcan'?t (go|accelerat)\w*\b/i,
  },

  // --- noise character ---
  {
    tag: 'noise_grinding',
    re: /\bgrind(s|ing|ed)?\b|\bscrap(e|ing|es)\b/i,
  },
  {
    tag: 'noise_squeal',
    re: /\bsqueal(s|ing|ed|y)?\b|\bsqueak(s|ing|y)?\b|\bchirp(s|ing)?\b/i,
  },
  {
    tag: 'noise_ticking',
    exclude: /\b(no crank|won'?t crank|will not crank|single click|one click|just clicks?)\b/i,
    re: /\btick(s|ing|ed|over)?\b|\btap(s|ping|ped)?\b|\bclick(s|ing|ty)?\b/i,
  },
  {
    tag: 'noise_knock',
    re: /\bknock(s|ing|ed)?\b|\bpiston slap\b/i,
  },
  {
    tag: 'noise_rattle',
    re: /\brattl(e|es|ing|ed)?\b/i,
  },
  {
    tag: 'noise_hiss',
    re: /\bhiss(es|ing|ed)?\b|\bair leak\b|\bsuction noise\b/i,
  },
  {
    tag: 'noise_clunk',
    re: /\bclunk(s|ing|ed)?\b|\bthud(s|ing)?\b|\bbang(s|ing)?\b/i,
  },
  {
    tag: 'noise_whine',
    re: /\bwhin(e|es|ing|ed)?\b|\bhigh[- ]pitched\b|\bsiren\b/i,
  },
  {
    tag: 'noise_rumble',
    re: /\brumbl(e|es|ing|ed)?\b|\bdrone\b|\broad noise\b/i,
  },
  {
    tag: 'noise',
    exclude: /\b(no crank|won'?t crank|will not crank|single click|just clicks?|one click)\b/i,
    re: /\bnoise(s|y)?\b|\bsound(s)?\b|\b(rattl|knock|whin|grind|squeal|click|clunk|hiss|hum|rumbl)\w+/i,
  },

  // --- vibration ---
  {
    tag: 'vib_brake_pedal',
    re: /\b(brake pedal|pedal)\b.*\b(vibrat\w*|pulsat\w*|shak\w*|judder\w*)|\bpulsat\w*\b.*\bbrak\w*/i,
  },
  {
    tag: 'vib_steering_wheel',
    re: /\b(steering wheel|steering)\b.*\b(vibrat\w*|shak\w*|shimm\w*|wobbl\w*)|\bshimmy\b/i,
  },
  {
    tag: 'vib_seat_floor',
    re: /\b(seat|floor|whole car|body)\b.*\b(vibrat\w*|shak\w*)|\bvibrat\w*\b.*\b(seat|floor|whole car)\b/i,
  },
  {
    tag: 'vib_high_speed',
    re: /\b(vibrat\w*|shak\w*|shimm\w*)\b.*\b(high speed|highway|motorway|fast|at \d{2,3})\b|\b(highway|motorway|high speed)\b.*\b(vibrat\w*|shak\w*|shimm\w*)/i,
  },
  {
    tag: 'vib_at_idle',
    re: /\b(vibrat\w*|shak\w*)\b.*\b(idle|stationary|stopped)\b|\bidle\b.*\b(vibrat\w*|shak\w*)/i,
  },
  {
    tag: 'vib_hard_accel',
    re: /\b(vibrat\w*|shak\w*)\b.*\b(hard accel\w*|accelerat\w*|full throttle|under load)\b|\b(accel\w*|throttle)\b.*\b(vibrat\w*|shak\w*)/i,
  },
  {
    tag: 'vibration',
    re: /\bvibrat(e|es|ing|ion|ions)\b|\bshak(e|es|ing|y)\b|\bshimmy\b|\bjudder(s|ing)?\b|\bwobbl(e|es|ing|y)\b/i,
  },

  // --- situation / pattern observations ---
  {
    tag: 'obs_quiet_when_warm',
    re: /\b(quiet\w*|go(es)? away|stop(s)?|disappear\w*|fade(s)?)\b.*\b(warm|warmed up|hot)\b|\bwhen warm\b.*\b(quiet|stops|goes away)\b/i,
  },
  {
    tag: 'obs_only_low_speed',
    re: /\bonly (at )?low speeds?\b|\bunder \d+ ?(km\/h|mph)\b/i,
  },
  {
    tag: 'obs_only_when_cold',
    re: /\bonly (when|if|in) (it('?s| is) )?cold\b|\bonly (when|if) the (car|engine) is cold\b/i,
  },
  {
    tag: 'obs_worse_when_turning',
    re: /\b(worse|changes?|noise)\b.*\bturn(ing|s)?\b|\bwhen turning\b/i,
  },
  {
    tag: 'obs_recent_service',
    re: /\b(after|since) (a )?(recent )?(service|repair|oil change|fix|work|brake job|battery)\b|\bstarted after (a )?(recent )?(service|repair)\b/i,
  },

  // --- contexts ---
  {
    tag: 'accel',
    re: /\baccelerat(e|es|ing|ion)\b|\bhard on the (gas|throttle)\b|\bpressing the (gas|throttle)\b/i,
  },
  {
    tag: 'brake',
    re: /\bbrak(e|es|ing)\b|\bstopping\b/i,
  },
  {
    tag: 'cold_start',
    re: /\bcold start\b|\bwhen (it('?s| is) )?cold\b|\bfirst start (in|of) the morning\b|\bfrom cold\b|\bovernight\b/i,
  },
  {
    tag: 'idle',
    re: /\bidl(e|ing)\b|\bat a (red )?light\b|\bstationary\b|\bat a standstill\b|\bstopped in traffic\b/i,
  },
  {
    tag: 'cruise',
    re: /\bcruis(e|es|ing)\b|\bmotorway\b|\bhighway\b|\bsteady speed\b|\bconstant speed\b/i,
  },
  {
    tag: 'turn',
    re: /\bturn(s|ing)?\b|\bcorner(ing)?\b|\bsteering lock\b|\bfull lock\b/i,
  },
  {
    tag: 'gear_shift',
    re: /\bshifting\b|\bwhen changing gear\b|\bgear change\b|\bchanges? gear\b|\bbetween gears\b/i,
  },
  {
    tag: 'uphill',
    re: /\buphill\b|\bgoing up ?hill\b|\bon a hill\b|\bunder load\b|\bclimbing\b|\bincline\b/i,
  },
  {
    tag: 'decel',
    re: /\bdecelerat(e|es|ing|ion)\b|\bslowing down\b|\bcoasting\b|\bcoming to a stop\b|\boff the throttle\b/i,
  },
];

export const PARSE_RULES = RULES;

export function parseDescription(text) {
  if (typeof text !== 'string') return [];
  const input = text.slice(0, 2000);
  if (!input.trim()) return [];

  const tags = new Set();
  for (const rule of RULES) {
    if (!isKnownTag(rule.tag)) continue;
    if (rule.exclude && rule.exclude.test(input)) continue;
    if (rule.re.test(input)) tags.add(rule.tag);
  }

  // A recognised warning light is also a warning-light symptom.
  if ([...tags].some((t) => t.startsWith('light_'))) tags.add('warning_light');
  // Every detected specific noise implies the generic noise symptom.
  if ([...tags].some((t) => t.startsWith('noise_'))) tags.add('noise');
  // Every detected smoke colour implies the generic smoke symptom.
  if ([...tags].some((t) => t.startsWith('smoke_'))) tags.add('smoke');

  return [...tags];
}
