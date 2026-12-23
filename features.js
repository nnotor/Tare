/* Tare feature module: coaching programs, recipes, label scanning, tracking, and insights. */
window.TARE_FEATURES_BUILD = "48";
// A page from an older release cannot safely run this code, so reload it into the matching version.
if (window.TARE_BUILD !== window.TARE_FEATURES_BUILD && !window.repairTareBuild) {
  try {
    const key = "tare-build-repair", tries = Number(sessionStorage.getItem(key) || 0);
    if (tries < 2) {
      sessionStorage.setItem(key, String(tries + 1));
      const reload = () => location.reload(), worker = navigator.serviceWorker;
      if (worker) worker.getRegistration().then(r => r && r.update()).catch(() => {}).finally(() => setTimeout(reload, 700));
      else reload();
    }
  } catch (e) {}
}
// Nutrients beyond calories and macros. col is the column in foods.json, off the Open Food Facts key (per gram),
// x converts grams to the unit shown. goal holds the default adult goal for men and women: a target to reach, or a
// ceiling for nutrients to limit. Nutrients with no goal are shown without a bar.
const MICROS = [
  { k: "fiber", col: 7, grp: "Carbohydrates", off: "fiber", label: "Fiber", u: "g", x: 1, dv: 28, goal: [38, 25] },
  { k: "sugar", col: 8, grp: "Carbohydrates", off: "sugars", label: "Sugar", u: "g", x: 1, dv: 50, limit: [50, 50] },
  { k: "addsugar", col: 17, grp: "Carbohydrates", off: "added-sugars", label: "Added sugar", u: "g", x: 1, dv: 50, limit: [50, 50] },
  { k: "satfat", col: 9, grp: "Fats", off: "saturated-fat", label: "Saturated fat", u: "g", x: 1, dv: 20, limit: [20, 20] },
  { k: "mono", col: 18, grp: "Fats", off: "monounsaturated-fat", label: "Monounsaturated fat", u: "g", x: 1 },
  { k: "poly", col: 19, grp: "Fats", off: "polyunsaturated-fat", label: "Polyunsaturated fat", u: "g", x: 1 },
  { k: "trans", col: 20, grp: "Fats", off: "trans-fat", label: "Trans fat", u: "g", x: 1, limit: [2, 2] },
  { k: "omega3", col: 21, grp: "Fats", off: "omega-3-fat", label: "Omega-3", u: "g", x: 1, goal: [1.6, 1.1] },
  { k: "chol", col: 11, grp: "Fats", off: "cholesterol", label: "Cholesterol", u: "mg", x: 1000, dv: 300, limit: [300, 300] },
  { k: "sodium", col: 10, grp: "Minerals", off: "sodium", label: "Sodium", u: "mg", x: 1000, dv: 2300, limit: [2300, 2300] },
  { k: "potassium", col: 12, grp: "Minerals", off: "potassium", label: "Potassium", u: "mg", x: 1000, dv: 4700, goal: [3400, 2600] },
  { k: "calcium", col: 13, grp: "Minerals", off: "calcium", label: "Calcium", u: "mg", x: 1000, dv: 1300, goal: [1000, 1000] },
  { k: "iron", col: 14, grp: "Minerals", off: "iron", label: "Iron", u: "mg", x: 1000, dv: 18, goal: [8, 18] },
  { k: "magnesium", col: 22, grp: "Minerals", off: "magnesium", label: "Magnesium", u: "mg", x: 1000, dv: 420, goal: [420, 320] },
  { k: "zinc", col: 23, grp: "Minerals", off: "zinc", label: "Zinc", u: "mg", x: 1000, dv: 11, goal: [11, 8] },
  { k: "phosphorus", col: 24, grp: "Minerals", off: "phosphorus", label: "Phosphorus", u: "mg", x: 1000, dv: 1250, goal: [700, 700] },
  { k: "copper", col: 25, grp: "Minerals", off: "copper", label: "Copper", u: "mg", x: 1000, dv: .9, goal: [.9, .9] },
  { k: "manganese", col: 26, grp: "Minerals", off: "manganese", label: "Manganese", u: "mg", x: 1000, dv: 2.3, goal: [2.3, 1.8] },
  { k: "selenium", col: 27, grp: "Minerals", off: "selenium", label: "Selenium", u: "mcg", x: 1000000, dv: 55, goal: [55, 55] },
  { k: "vita", col: 28, grp: "Vitamins", off: "vitamin-a", label: "Vitamin A", u: "mcg", x: 1000000, dv: 900, goal: [900, 700] },
  { k: "vitc", col: 15, grp: "Vitamins", off: "vitamin-c", label: "Vitamin C", u: "mg", x: 1000, dv: 90, goal: [90, 75] },
  { k: "vitd", col: 16, grp: "Vitamins", off: "vitamin-d", label: "Vitamin D", u: "mcg", x: 1000000, dv: 20, goal: [15, 15] },
  { k: "vite", col: 29, grp: "Vitamins", off: "vitamin-e", label: "Vitamin E", u: "mg", x: 1000, dv: 15, goal: [15, 15] },
  { k: "vitk", col: 30, grp: "Vitamins", off: "vitamin-k", label: "Vitamin K", u: "mcg", x: 1000000, dv: 120, goal: [120, 90] },
  { k: "b1", col: 31, grp: "Vitamins", off: "vitamin-b1", label: "Thiamin (B1)", u: "mg", x: 1000, dv: 1.2, goal: [1.2, 1.1] },
  { k: "b2", col: 32, grp: "Vitamins", off: "vitamin-b2", label: "Riboflavin (B2)", u: "mg", x: 1000, dv: 1.3, goal: [1.3, 1.1] },
  { k: "b3", col: 33, grp: "Vitamins", off: "vitamin-pp", label: "Niacin (B3)", u: "mg", x: 1000, dv: 16, goal: [16, 14] },
  { k: "b5", col: 34, grp: "Vitamins", off: "pantothenic-acid", label: "Pantothenic acid (B5)", u: "mg", x: 1000, dv: 5, goal: [5, 5] },
  { k: "b6", col: 35, grp: "Vitamins", off: "vitamin-b6", label: "Vitamin B6", u: "mg", x: 1000, dv: 1.7, goal: [1.3, 1.3] },
  { k: "b12", col: 36, grp: "Vitamins", off: "vitamin-b12", label: "Vitamin B12", u: "mcg", x: 1000000, dv: 2.4, goal: [2.4, 2.4] },
  { k: "folate", col: 37, grp: "Vitamins", off: "vitamin-b9", label: "Folate", u: "mcg", x: 1000000, dv: 400, goal: [400, 400] },
  { k: "choline", col: 38, grp: "Vitamins", off: "choline", label: "Choline", u: "mg", x: 1000, dv: 550, goal: [550, 425] },
  { k: "caffeine", col: 39, grp: "Other", off: "caffeine", label: "Caffeine", u: "mg", x: 1000, limit: [400, 400] },
  { k: "alcohol", col: 40, grp: "Other", off: "alcohol-g", label: "Alcohol", u: "g", x: 1, limit: [28, 14] },
  { k: "water", col: 41, grp: "Other", off: "water", label: "Water in food", u: "g", x: 1 }
];
const MICRO_BY_KEY = Object.fromEntries(MICROS.map(m => [m.k, m]));
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_TYPES = { normal: ["Normal", 1], high: ["High", 1.15], low: ["Low", .85], fast: ["Fasting", .3] };
const MEASURES = [["waist", "Waist"], ["chest", "Chest"], ["hips", "Hips"], ["arm", "Arm"], ["thigh", "Thigh"]];
const OCR = {
  script: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js",
  scriptIntegrity: "sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F",
  worker: "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js",
  core: "https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.0",
  lang: code => `https://cdn.jsdelivr.net/npm/@tesseract.js-data/${code}@1.0.0/4.0.0_best_int`
};
// Languages the label reader can read. Each downloads its own reading data the first time it is used.
const LABEL_LANGS = [["eng", "English"], ["deu", "German"], ["fra", "French"], ["spa", "Spanish"], ["ita", "Italian"], ["por", "Portuguese"], ["nld", "Dutch"], ["swe", "Swedish"], ["pol", "Polish"]];
// Training type in setup presets a protein level; the protein choice can still be changed after.
const TRAINING = { none: ["Not training", 1.6], cardio: ["Mostly cardio or sports", 1.8], lifting: ["Mostly lifting", 2.2], both: ["Lifting and cardio", 2.2] };
function trainingField(p) {
  return `<label class="coachOnly">Training<select id="training" name="training">${opt("", "Choose", p.training || "")}${Object.entries(TRAINING).map(([k, v]) => opt(k, v[0], p.training || "")).join("")}</select></label>`;
}
const labelLang = () => LABEL_LANGS.some(l => l[0] === S.profile?.labelLang) ? S.profile.labelLang : "eng";
let clip = null, insightRange = 30, contributor = "kcal", ocrLoad = null, photoUrls = [], confirmPhoto = "";

/* Safe backup restore */
const oneOf = (value, allowed, fallback) => allowed.includes(value) ? value : fallback;
const isDateKey = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
const safeNumber = (v, min, max, fallback = 0) => { const n = Number(v); return Number.isFinite(n) ? clamp(n, min, max) : fallback; };
const isClock = v => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const safeWeek = w => Array.isArray(w) && w.length === 7 ? w.map(x => oneOf(x, Object.keys(DAY_TYPES), "normal")) : undefined;
function cleanPlan(plan) {
  const x = plan && typeof plan === "object" ? plan : {};
  return { kcal: Math.round(safeNumber(x.kcal, 0, 10000)), p: Math.round(safeNumber(x.p, 0, 1000)), c: Math.round(safeNumber(x.c, 0, 2000)), f: Math.round(safeNumber(x.f, 0, 1000)), setOn: isDateKey(x.setOn) ? x.setOn : today(), floored: x.floored === true };
}
function cleanProfile(raw) {
  const x = raw && typeof raw === "object" ? raw : {}, modes = ["coached", "collab", "manual", "off"], out = {
    unit: oneOf(x.unit, ["lb", "kg"], "lb"), sex: oneOf(x.sex, ["m", "f"], "m"),
    activity: oneOf(Number(x.activity), [1.2, 1.375, 1.55, 1.725, 1.9], 1.55), goal: cleanGoal(x.goal), protein: oneOf(Number(x.protein), [1.6, 1.8, 2.2], 1.8),
    plan: cleanPlan(x.plan), nudge: safeNumber(x.nudge, -300, 300), diet: oneOf(x.diet, ["balanced", "lowcarb", "keto", "carb"], "balanced"), useTargets: x.useTargets === true, hideMeals: x.hideMeals === true
  };
  if (Number(x.age) > 0) out.age = safeNumber(x.age, 1, 120);
  if (Number(x.heightCm) > 0) out.heightCm = safeNumber(x.heightCm, 20, 300);
  if (modes.includes(x.mode)) out.mode = x.mode;
  if (modes.includes(x.lastMode)) out.lastMode = x.lastMode;
  if (modes.includes(x.lastCoachMode)) out.lastCoachMode = x.lastCoachMode;
  if (Number(x.startKg) > 0) out.startKg = safeNumber(x.startKg, 10, 700);
  if (Number(x.goalKg) > 0) out.goalKg = safeNumber(x.goalKg, 10, 700);
  if (x.manual) { const { setOn, floored, ...manual } = cleanPlan(x.manual); out.manual = manual; }
  const week = safeWeek(x.week); if (week) out.week = week;
  if (isDateKey(x.lastBackup)) out.lastBackup = x.lastBackup;
  if (x.hideFasting === true) out.hideFasting = true;
  if (x.predictive === true) out.predictive = true;
  if (x.stepMod === true) out.stepMod = true;
  if (x.timeline === true && x.hideMeals === true) out.timeline = true;
  if (["data", "blend", "goal"].includes(x.trend)) out.trend = x.trend;
  if (TRAINING[x.training]) out.training = x.training;
  if (LABEL_LANGS.some(l => l[0] === x.labelLang && l[0] !== "eng")) out.labelLang = x.labelLang;
  if (Number(x.goalPromptOff) > 0) out.goalPromptOff = Number(x.goalPromptOff);
  if (Number(x.goalSetKg) > 0) out.goalSetKg = safeNumber(x.goalSetKg, 10, 700);
  if (Array.isArray(x.goalLog)) out.goalLog = x.goalLog.filter(g => g && isDateKey(g.on) && Number.isFinite(Number(g.d))).slice(-40).map(g => ({ on: g.on, d: +clamp(Number(g.d), -3, 3).toFixed(3), ...(g.r ? { r: 1 } : {}) }));
  const fasting = cleanFasting(x.fasting); if (fasting) out.fasting = fasting;
  const favs = cleanFavs(x.favs); if (favs.length) out.favs = favs;
  const split = cleanSplit(x.mealSplit); if (split) out.mealSplit = split;
  const repeats = cleanRepeats(x.repeats); if (repeats.length) out.repeats = repeats;
  if (x.rollover === true) out.rollover = true;
  if (x.floor === "off") out.floor = "off"; else if (Number(x.floor) >= 800) out.floor = Math.round(safeNumber(x.floor, 800, 4000));
  if (Array.isArray(x.cards)) { const cards = [...new Set(x.cards.filter(k => LOG_CARDS.some(c => c[0] === k)))]; if (cards.length) out.cards = cards; }
  const ngoals = cleanNutrientGoals(x.ngoals); if (ngoals) out.ngoals = ngoals;
  if (Array.isArray(x.pins)) { const pins = [...new Set(x.pins.filter(k => MICRO_BY_KEY[k]))].slice(0, PIN_MAX); if (pins.length) out.pins = pins; }
  if (x.showConsumed === true) out.showConsumed = true;
  if (x.netCarbs === true) out.netCarbs = true;
  if (x.amtUnit === "oz" || x.amtUnit === "serv") out.amtUnit = x.amtUnit;
  if (x.hideWater === true) out.hideWater = true;
  if (Number(x.waterGoal) >= 500) out.waterGoal = Math.round(safeNumber(x.waterGoal, 500, 10000));
  if (x.checkInDay !== "" && x.checkInDay != null && Number.isInteger(Number(x.checkInDay)) && Number(x.checkInDay) >= 0 && Number(x.checkInDay) <= 6) out.checkInDay = Number(x.checkInDay);
  if (x.theme === "light" || x.theme === "auto") out.theme = x.theme;
  if (Array.isArray(x.planHistory)) out.planHistory = x.planHistory.filter(h => h && (h.from === "0000-00-00" || isDateKey(h.from))).slice(-400).map(h => { const { kcal, p, c, f } = cleanPlan(h); return { from: h.from, kcal, p, c, f, week: safeWeek(h.week) || null }; });
  return out;
}
function cleanCustom(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(f => f && typeof f === "object" && String(f.name || "").trim()).slice(0, 300).map(f => {
    const n = cleanN(f.n), barcode = String(f.barcode || "").replace(/\D/g, "").slice(0, 14);
    const items = f.recipe === true && Array.isArray(f.items) ? f.items.filter(i => i && i.food && String(i.food.name || "").trim() && num(i.qty) > 0).slice(0, 80).map(i => ({ food: cleanIngredient(i.food), qty: safeNumber(i.qty, .001, 1000, 1) })) : [];
    return { name: String(f.name).trim().slice(0, 100), serv: String(f.serv || "1 serving").slice(0, 50), kcal: safeNumber(f.kcal, 0, 20000), p: safeNumber(f.p, 0, 1000), c: safeNumber(f.c, 0, 2000), f: safeNumber(f.f, 0, 1000), ...(barcode ? { barcode } : {}), ...(f.recipe === true ? { recipe: true } : {}), ...(n ? { n } : {}), ...(items.length ? { items, servings: safeNumber(f.servings, .1, 1000, 1) } : {}), ...(f.recipe === true && typeof f.steps === "string" && f.steps.trim() ? { steps: f.steps.trim().slice(0, STEPS_MAX) } : {}) };
  });
}
function cleanIngredient(f) {
  const n = cleanN(f.n);
  return { name: String(f.name).trim().slice(0, 100), serv: String(f.serv || "1 serving").slice(0, 50), kcal: safeNumber(f.kcal, 0, 20000), p: safeNumber(f.p, 0, 1000), c: safeNumber(f.c, 0, 2000), f: safeNumber(f.f, 0, 1000), ...(n ? { n } : {}), ...(f.db === true ? { db: true } : {}) };
}
function cleanEntry(e) {
  const n = cleanN(e && e.n);
  return { id: uid(), ...(isClock(e?.t) ? { t: e.t } : {}), name: String(e?.name ?? "Food").slice(0, 100), serv: String(e?.serv || "1 serving").slice(0, 50), qty: safeNumber(e?.qty, .01, 1000, 1), meal: MEALS.includes(e?.meal) ? e.meal : "Snacks", ...(typeof e?.rep === "string" && e.rep ? { rep: e.rep.slice(0, 30) } : {}), ...(typeof e?.note === "string" && e.note.trim() ? { note: e.note.slice(0, 200) } : {}), kcal: safeNumber(e?.kcal, 0, 50000), p: safeNumber(e?.p, 0, 5000), c: safeNumber(e?.c, 0, 5000), f: safeNumber(e?.f, 0, 5000), ...(n ? { n } : {}) };
}
function restoreBackup(x) {
  if (!x || typeof x !== "object" || !x.profile?.plan || !x.days || typeof x.days !== "object" || Array.isArray(x.days)) throw new Error("backup");
  const days = {};
  for (const [k, v] of Object.entries(x.days)) {
    if (!isDateKey(k) || !v || !Array.isArray(v.foods)) continue;
    days[k] = { ...(Number(v.w) > 0 ? { w: safeNumber(v.w, 10, 700) } : {}), ...(v.skip === true ? { skip: true } : {}), ...cleanDayExtras(v), foods: v.foods.slice(0, 500).map(cleanEntry) };
  }
  const wasDemo = S.demo;
  const restored = Array.isArray(x.custom) ? cleanCustom(x.custom) : [], foodId = f => f.barcode ? "b:" + f.barcode : "n:" + f.name;
  const custom = wasDemo ? restored : [...restored, ...S.custom.filter(c => !restored.some(r => foodId(r) === foodId(c)))].slice(0, 300);
  S = { demo: false, profile: cleanProfile(x.profile), days: wasDemo ? days : { ...S.days, ...days }, custom };
  clearSessionData();
  cursor = today();
  applyRepeats();
  touchAll();
  render();
  setSave(wasDemo ? "Backup restored" : "Backup restored. Its days replaced the same days here, and everything else was kept.");
}
function clearSessionData() {
  clearUndo(); clip = null; editing = null; servState = null; keptPlate = null; sharedFood = null; noteOpen = ""; microSrc = null; heroTab = "day"; productCache.clear(); confirmPhoto = "";
  photoUrls.forEach(u => URL.revokeObjectURL(u)); photoUrls = [];
  if (!$("#dlg")?.open) M = null;
}

/* Keep Log on the current day after the app resumes */
let watchedDay = "";
function syncToday() {
  const now = today();
  if (now === watchedDay) return;
  // An open add or edit sheet keeps logging to the day it was opened for. The day change waits until it closes,
  // so the Log still moves to the new day afterward instead of staying on yesterday.
  if ($("#dlg")?.open) return;
  if (cursor === watchedDay) cursor = now;
  watchedDay = now;
  if (applyRepeats()) touch(now);
  render();
}
function startDayWatch() {
  watchedDay = today();
  if (applyRepeats()) { touch(watchedDay); render(); }
  document.addEventListener("visibilitychange", () => { if (!document.hidden) syncToday(); });
  addEventListener("focus", syncToday);
  addEventListener("pageshow", syncToday);
  setInterval(() => { if (!document.hidden) syncToday(); }, 30000);
}

/* Targets stay attached to the dates they were used */
function syncPlanHistory() {
  const p = S.profile; if (S.demo || !p?.plan) return;
  const h = p.planHistory || (p.planHistory = []), week = p.mode === "off" ? null : safeWeek(p.week) || null, entry = { kcal: p.plan.kcal, p: p.plan.p, c: p.plan.c, f: p.plan.f, week };
  const same = a => a && a.kcal === entry.kcal && a.p === entry.p && a.c === entry.c && a.f === entry.f && JSON.stringify(a.week || null) === JSON.stringify(week);
  if (!h.length) { h.push({ from: "0000-00-00", ...entry }); return; }
  if (same(h[h.length - 1])) return;
  const from = today();
  if (h[h.length - 1].from === from) h[h.length - 1] = { from, ...entry };
  else h.push({ from, ...entry });
}
function planForDate(date) {
  const p = S.profile, current = { ...p.plan, week: p.mode === "off" ? null : p.week };
  if (date >= today() || !p.planHistory?.length) return current;
  let found = null;
  for (const h of p.planHistory) if (h.from <= date) found = h;
  return found ? { ...p.plan, kcal: found.kcal, p: found.p, c: found.c, f: found.f, week: found.week } : current;
}

/* Tracking-only mode */
const coachingOff = () => S.profile?.mode === "off";
function trackingPlan() {
  const p = S.profile;
  if (p.useTargets && p.manual) return { ...p.manual, setOn: today(), floored: false };
  return { kcal: 0, p: 0, c: 0, f: 0, setOn: today(), floored: false };
}
function syncCoachFields() {
  const sw = $("#coachSwitch"); if (!sw) return;
  const off = sw.value === "off";
  document.querySelectorAll(".coachOnly").forEach(el => { el.hidden = off; el.querySelectorAll("input,select").forEach(i => { i.disabled = off; }); });
  const w = $("#kg"); if (w) { w.required = !off; w.placeholder = off ? "Optional" : ""; }
  syncRateRow();
}
function targetsPanel(g, e, setupMode) {
  const off = !setupMode && coachingOff();
  if (off && !g.kcal) return `<section class="label"><h2>Tracking</h2><div class="cal"><div><b style="font:800 16px var(--display)">Coaching</b></div><b style="font-size:30px">Off</b></div><p class="muted" style="margin:9px 0 0;font-size:13px">Tare is recording calories and macros without daily targets. Add targets on this screen if you want them.</p></section>`;
  const ciDay = S.profile?.checkInDay, ciNote = ciDay != null ? `Check-ins run every ${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][ciDay]}.` : "Check-ins run every 7 days.";
  return `<section class="label"><h2>Targets</h2><div class="cal"><div><b style="font:800 16px var(--display)">Calories</b></div><b>${fmt(g.kcal)}</b></div><div class="row"><b>Protein</b><span class="mono">${g.p} g</span></div><div class="row"><b>Carbs</b><span class="mono">${g.c} g</span></div><div class="row"><b>Fat</b><span class="mono">${g.f} g</span></div>${off ? "" : `<div class="row"><span>Expenditure</span><span class="mono">${fmt(e.tdee)} kcal</span></div>`}${!off && !setupMode && S.profile?.goal === 0 && S.profile.mode !== "manual" && maintenanceNudge(latestTrend()) ? `<div class="row"><span>Maintenance correction</span><span class="mono">${signed(maintenanceNudge(latestTrend()), 0)} kcal</span></div>` : ""}<p class="muted" style="margin:9px 0 0;font-size:13px">${off ? "Your own targets. Coaching is off, so Tare will not change them." : `Set ${esc(short(g.setOn))}. ${g.floored ? "Held at the minimum calorie floor. Consider a slower rate." : ciNote}`}</p></section>`;
}
function trackingTargets() {
  const p = S.profile, m = p.manual || { kcal: "", p: "", c: "", f: "" }, on = !!p.useTargets;
  return `<form class="card form" data-form="tracktargets"><h2 class="full">Daily targets</h2><label class="full" style="display:flex;align-items:center;gap:8px"><input id="useTargets" name="use" type="checkbox" style="width:auto" ${on ? "checked" : ""}>Show my own calorie and macro targets</label>
  <div class="full form" id="trackTargetRow" ${on ? "" : "hidden"}><label class="half">Calories<input id="tk" name="kcal" type="number" min="1" max="8000" value="${esc(m.kcal)}" ${on ? "" : "disabled"}></label><label class="half">Protein (g)<input id="tp" name="p" type="number" min="0" max="500" value="${esc(m.p)}" ${on ? "" : "disabled"}></label><label class="half">Carbs (g)<input id="tc" name="c" type="number" min="0" max="1000" value="${esc(m.c)}" ${on ? "" : "disabled"}></label><label class="half">Fat (g)<input id="tf" name="f" type="number" min="0" max="400" value="${esc(m.f)}" ${on ? "" : "disabled"}></label></div>
  <div class="full" id="trackRollRow" ${on ? "" : "hidden"}>${rolloverFields(p)}</div>
  <p class="err full" id="trackErr" hidden></p><div class="full"><button class="btn primary">Save targets</button></div></form>`;
}

/* Programs and day targets */
function applyDiet(t, kg) {
  const p = S.profile;
  if (p.mode === "manual" && p.manual) return { ...p.manual, setOn: today(), floored: false };
  const floor = calorieFloor();
  let kcal = t.kcal;
  if (p.mode === "collab") kcal += clamp(num(p.nudge), -300, 300);
  const floored = t.floored || kcal < floor;
  kcal = Math.round(Math.max(kcal, floor) / 10) * 10;
  const pr = t.p, left = g => Math.round((kcal - pr * 4 - g) / 9);
  let c = t.c, f = t.f;
  if (p.diet === "lowcarb") { c = Math.round(kcal * .2 / 4); f = left(c * 4); }
  else if (p.diet === "keto") { c = 30; f = left(120); }
  else if (p.diet === "carb") { f = Math.round(.6 * kg); c = Math.round((kcal - pr * 4 - f * 9) / 4); }
  else c = Math.round((kcal - pr * 4 - f * 9) / 4);
  if (f < 0) f = 0;
  if (c < 0) c = 0;
  // At high body weights protein and fat alone can pass the calorie target. Fat gives way first, down to a fifth of calories, then protein.
  let pro = pr;
  if (pro * 4 + c * 4 + f * 9 > kcal + 5) {
    f = Math.min(f, Math.max(Math.round(kcal * .2 / 9), Math.floor((kcal - pro * 4 - c * 4) / 9)));
    pro = Math.min(pro, Math.max(0, Math.floor((kcal - c * 4 - f * 9) / 4)));
  }
  return { kcal, p: pro, c, f, setOn: t.setOn, floored };
}
// The lowest calorie target the coach will set: the standard floor, your own number, or none.
function calorieFloor() {
  const p = S.profile || {};
  if (p.floor === "off") return 800;
  if (Number(p.floor) > 0) return Number(p.floor);
  return p.sex === "f" ? 1200 : 1500;
}
// With rollover on, calories left over or eaten beyond the target on finished days of the week (Sunday to Saturday)
// are spread over the days left, within 40% of each day's own target. Days with no food logged carry nothing.
// Rollover never takes a day below the calorie floor, and fasting days keep their own target.
function dayPlan(date) {
  const g = baseDayPlan(date);
  if (!S.profile?.rollover || !g.kcal || g.type === "fast") return g;
  const dow = parse(date).getDay(), start = add(date, -dow), end = add(start, 6), cut = date < today() ? date : today();
  if (cut > end) return g;
  let carry = 0;
  for (let d = start; d < cut; d = add(d, 1)) { const x = peek(d); if (countsDay(x) && !x.skip) carry += baseDayPlan(d).kcal - totals(d).kcal; }
  const left = between(cut, end) + 1, low = Math.max(g.kcal * .6, Math.min(g.kcal, calorieFloor())), kcal = Math.round(clamp(g.kcal + carry / left, low, g.kcal * 1.4) / 10) * 10, delta = kcal - g.kcal;
  if (!delta) return g;
  const share = g.c * 4 + g.f * 9 || 1, c = Math.max(0, Math.round(g.c + delta * (g.c * 4 / share) / 4)), f = Math.max(0, Math.round(g.f + delta * (g.f * 9 / share) / 9));
  return { ...g, kcal, c, f, rolled: delta };
}
function baseDayPlan(date) {
  const { week, ...g } = planForDate(date);
  if (!week || week.every(x => x === "normal")) return { ...g, type: "normal" };
  const mult = t => (DAY_TYPES[t] || DAY_TYPES.normal)[1], sum = week.reduce((a, t) => a + mult(t), 0);
  const type = week[parse(date).getDay()], kcal = Math.max(500, Math.round(g.kcal * mult(type) * 7 / sum / 10) * 10);
  const pr = type === "fast" ? Math.min(g.p, Math.round(kcal * .4 / 4)) : g.p;
  let f = type === "fast" ? Math.round(kcal * .3 / 9) : g.f, c = Math.round((kcal - pr * 4 - f * 9) / 4);
  if (c < 0) { c = 0; f = Math.max(0, Math.round((kcal - pr * 4) / 9)); }
  return { ...g, kcal, p: pr, c, f, type };
}
const dayLabel = date => { const t = dayPlan(date).type; return t === "normal" ? "Target" : `${DAY_TYPES[t][0]} day target`; };
/* Weekly rate of change. Presets cover the usual choices, and a custom amount covers the rest. */
const GOAL_PRESETS = [[-1, "Lose 1% per week"], [-.75, "Lose 0.75% per week"], [-.5, "Lose 0.5% per week"], [-.25, "Lose 0.25% per week"], [0, "Maintain"], [.25, "Gain 0.25% per week"], [.5, "Gain 0.5% per week"]];
const GOAL_MIN = -1.5, GOAL_MAX = 1;
const cleanGoal = v => Number.isFinite(Number(v)) && v !== null && v !== "" ? +clamp(Number(v), GOAL_MIN, GOAL_MAX).toFixed(3) : -.5;
function goalField(p, refKg, unitName) {
  const g = num(p.goal, -.5), preset = GOAL_PRESETS.some(o => o[0] === g), kind = preset ? String(g) : g < 0 ? "lose" : "gain";
  const amt = !preset && refKg > 0 ? (unitName === "kg" ? Math.abs(g) / 100 * refKg : Math.abs(g) / 100 * refKg * LB).toFixed(2) : "";
  return `<label class="coachOnly">Goal<select id="goal" name="goal">${GOAL_PRESETS.map(o => opt(o[0], o[1], kind)).join("")}${opt("lose", "Lose a custom amount", kind)}${opt("gain", "Gain a custom amount", kind)}</select></label>
  <label id="rateRow" ${preset ? "hidden" : ""}>Amount per week (<span id="ru">${unitName}</span>)<input id="rateAmt" name="rateAmt" type="number" inputmode="decimal" step="any" min="0.05" max="10" value="${amt}" ${preset ? "disabled" : ""}></label>
  <p class="muted full" id="rateHint" style="margin:0;font-size:13px" ${preset ? "hidden" : ""}></p>`;
}
// The custom amount is stored as a share of body weight, like the presets, so it scales as weight changes.
function readGoal(d, kg) {
  const v = String(d.get("goal") || "");
  if (v !== "lose" && v !== "gain") return cleanGoal(v);
  const amt = num(d.get("rateAmt")), u = d.get("unit") === "kg" ? "kg" : "lb", perKg = u === "kg" ? amt : amt / LB, ref = kg > 0 ? kg : latestTrend();
  if (!(amt > 0) || !(ref > 0)) return v === "lose" ? -.5 : .25;
  return cleanGoal((v === "lose" ? -1 : 1) * perKg / ref * 100);
}
function syncRateRow() {
  const sel = $("#goal"), row = $("#rateRow"), hint = $("#rateHint"); if (!sel || !row) return;
  const custom = sel.value === "lose" || sel.value === "gain", off = $("#coachSwitch")?.value === "off", show = custom && !off;
  row.hidden = !show; $("#rateAmt").disabled = !show; hint.hidden = !show;
  if (!show) return;
  const u = $("#unit")?.value === "kg" ? "kg" : "lb", amt = num($("#rateAmt").value), w = num($("#kg")?.value), ref = w > 0 ? (u === "kg" ? w : w / LB) : latestTrend();
  if (!(amt > 0) || !(ref > 0)) { hint.textContent = `Enter how many ${u} to ${sel.value} each week.`; return; }
  const pct = (u === "kg" ? amt : amt / LB) / ref * 100, cap = sel.value === "lose" ? -GOAL_MIN : GOAL_MAX;
  hint.textContent = pct > cap ? `That is ${pct.toFixed(2)}% of your weight per week. Tare caps this at ${cap}% per week (${(cap / 100 * ref * (u === "kg" ? 1 : LB)).toFixed(1)} ${u}).` : `About ${pct.toFixed(2)}% of your body weight per week.`;
}

/* Dynamic maintenance: hold intake near expenditure, and nudge it when the trend leaves a band around the weight to maintain */
const MAINT_BAND_KG = .7;
function maintenanceNudge(kg) {
  const p = S.profile;
  if (!p || p.goal !== 0 || !p.goalKg || !weights().length) return 0;
  const drift = kg - p.goalKg;
  if (Math.abs(drift) <= MAINT_BAND_KG) return 0;
  // Close the gap over about four weeks, capped so the correction stays small.
  return Math.round(clamp(-drift * KCAL_PER_KG / 28, -250, 250));
}
function maintenanceStatus() {
  const p = S.profile, now = latestTrend(), drift = now - p.goalKg, band = toUser(MAINT_BAND_KG).toFixed(1), nudge = maintenanceNudge(now);
  const range = `Maintaining ${toUser(p.goalKg).toFixed(1)} ${unit()}, give or take ${band}. Trend: ${toUser(now).toFixed(1)} ${unit()}.`;
  if (p.mode === "manual") return `${range} Manual mode keeps your own targets, so Tare does not correct for drift. Switch to Coached or Collaborative for dynamic maintenance.`;
  if (!nudge) return `${range} You are inside the range, so targets match your expenditure.`;
  return `${range} Your trend is ${drift > 0 ? "above" : "below"} the range, so targets include a small ${nudge < 0 ? "deficit" : "surplus"} of ${Math.abs(nudge)} kcal a day to bring it back.`;
}
// Goal changes are logged so the predictive modifier can phase them in. A switch to maintenance gets a weight to hold.
function noteGoalChange(from, to, isSetup) {
  const p = S.profile, start = isSetup || from == null ? 0 : num(from, 0), trend = latestTrend();
  if (start !== to) { const log = p.goalLog || (p.goalLog = []); log.push({ on: today(), d: +(to - start).toFixed(3), ...(isSetup || from == null ? { r: 1 } : {}) }); p.goalLog = log.slice(-40); }
  if (start !== to || isSetup) p.goalSetKg = +trend.toFixed(3);
  if (to === 0 && start !== to && (!p.goalKg || Math.abs(p.goalKg - trend) / trend > .05)) p.goalKg = +fromUser(+toUser(trend).toFixed(1)).toFixed(3);
}
function goalReached() {
  const p = S.profile;
  if (S.demo || !p || p.mode === "off" || p.mode === "manual" || !p.goalKg || !p.goal || p.goalPromptOff === p.goalKg || !weights().length) return false;
  const t = latestTrend(), from = p.goalSetKg;
  return p.goal < 0 ? t <= p.goalKg + .1 && (from == null || from > p.goalKg + .5) : t >= p.goalKg - .1 && (from == null || from < p.goalKg - .5);
}
function goalReachedNotice() {
  return `<div class="notice"><span>You reached your goal weight of <b>${toUser(S.profile.goalKg).toFixed(1)} ${unit()}</b>. Switch to dynamic maintenance to hold it?</span><span class="btnrow"><button class="btn" data-pro="goalmaintain">Maintain this weight</button><button class="btn" data-pro="goalstay">Not now</button></span></div>`;
}

/* Expenditure modifier: after a goal change, expenditure usually moves before the scale shows it.
   Each change is expected to shift expenditure by about 4% per 1% of weekly rate, phased in over 2 weeks.
   The data-driven part of the estimate averages the last 28 days, so it already holds part of that shift;
   only the part it has not seen yet is added. Once 28 days of post-change data exist, the data carries it. */
const goalRamp = (g, t) => t < 0 ? 0 : g.r ? 1 : Math.min(1, t / 14);
/* Weight trend. Standard is a moving average that follows each weigh-in. Responsive models weight as a level that
   changes at a slope, filters forward through every day, then smooths back, so it lags less and revises past days
   as new weigh-ins arrive. The slope can come from your data, your goal rate, or a blend of both. */
const TREND_MODES = [["standard", "Standard"], ["data", "Responsive, from your data"], ["blend", "Responsive, data and goal rate"], ["goal", "Responsive, goal rate"]];
const trendMode = () => TREND_MODES.some(t => t[0] === S.profile?.trend) ? S.profile.trend : "standard";
function smoothTrend(ws) {
  const mode = trendMode(), first = ws[0].d, last = ws[ws.length - 1].d, n = between(first, last) + 1, byDay = new Map(ws.map(x => [x.d, x.w]));
  const r = (.006 * ws[0].w) ** 2, ql = .011 * r, qs = 4e-6;
  const goalRate = S.profile?.mode === "off" ? 0 : num(S.profile?.goal) / 100 * ws[ws.length - 1].w / 7, slopeVar = mode === "goal" ? 1e-8 : mode === "blend" ? 2.5e-5 : 0;
  const xs = [], Ps = [], xp = [], Pp = [];
  let x = [ws[0].w, mode === "data" ? 0 : goalRate], P = [[r, 0], [0, 1e-3]];
  for (let k = 0; k < n; k++) {
    if (k) { // predict one day ahead
      x = [x[0] + x[1], x[1]];
      P = [[P[0][0] + 2 * P[0][1] + P[1][1] + ql, P[0][1] + P[1][1]], [P[0][1] + P[1][1], P[1][1] + qs]];
    }
    xp.push(x); Pp.push(P);
    const w = byDay.get(add(first, k));
    if (w != null) { // weigh-in updates the level
      const S0 = P[0][0] + r, k0 = P[0][0] / S0, k1 = P[1][0] / S0, e = w - x[0];
      x = [x[0] + k0 * e, x[1] + k1 * e];
      P = [[(1 - k0) * P[0][0], (1 - k0) * P[0][1]], [P[1][0] - k1 * P[0][0], P[1][1] - k1 * P[0][1]]];
    }
    if (slopeVar) { // the goal rate pulls the slope toward it
      const S1 = P[1][1] + slopeVar, k0 = P[0][1] / S1, k1 = P[1][1] / S1, e = goalRate - x[1];
      x = [x[0] + k0 * e, x[1] + k1 * e];
      P = [[P[0][0] - k0 * P[1][0], P[0][1] - k0 * P[1][1]], [(1 - k1) * P[1][0], (1 - k1) * P[1][1]]];
    }
    xs.push(x); Ps.push(P);
  }
  const m = {}; let sx = xs[n - 1], sP = Ps[n - 1];
  m[last] = sx[0];
  for (let k = n - 2; k >= 0; k--) { // smooth backward
    const P = Ps[k], Pn = Pp[k + 1], det = Pn[0][0] * Pn[1][1] - Pn[0][1] * Pn[1][0];
    if (!det) { m[add(first, k)] = xs[k][0]; sx = xs[k]; sP = P; continue; }
    const inv = [[Pn[1][1] / det, -Pn[0][1] / det], [-Pn[1][0] / det, Pn[0][0] / det]];
    const PF = [[P[0][0] + P[0][1], P[0][1]], [P[1][0] + P[1][1], P[1][1]]];
    const C = [[PF[0][0] * inv[0][0] + PF[0][1] * inv[1][0], PF[0][0] * inv[0][1] + PF[0][1] * inv[1][1]], [PF[1][0] * inv[0][0] + PF[1][1] * inv[1][0], PF[1][0] * inv[0][1] + PF[1][1] * inv[1][1]]];
    const d0 = sx[0] - xp[k + 1][0], d1 = sx[1] - xp[k + 1][1];
    sx = [xs[k][0] + C[0][0] * d0 + C[0][1] * d1, xs[k][1] + C[1][0] * d0 + C[1][1] * d1];
    m[add(first, k)] = sx[0];
  }
  return m;
}
function trendPicker() {
  return `<label class="trendpick"><span class="sr-only">Weight trend method</span><select id="trendMode" aria-label="Weight trend method">${TREND_MODES.map(([v, l]) => opt(v, l, trendMode())).join("")}</select></label>`;
}

/* Steps and body fat */
const avgOf = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
// Step-informed updates: when your steps over the last week clearly differ from the three weeks before, and a
// 14-day estimate has moved the same way, lean partly toward that faster estimate. Steps are never turned into calories.
function stepInformed(end, obs) {
  if (!S.profile?.stepMod) return obs;
  const recent = [], before = [];
  for (let i = 1; i <= 28; i++) { const v = num(peek(add(end, -i)).steps); if (v > 0) (i <= 7 ? recent : before).push(v); }
  if (recent.length < 5 || before.length < 10) return obs;
  const change = (avgOf(recent) - avgOf(before)) / avgOf(before);
  if (Math.abs(change) < .1) return obs;
  const start = add(end, -13); let sum = 0, n = 0;
  for (let d = start; d <= end; d = add(d, 1)) { if (d === today()) continue; const x = peek(d); if (countsDay(x) && !x.skip) { sum += totals(d).kcal; n++; } }
  const pts = weights(end).filter(p => p.d >= start);
  if (n < 7 || pts.length < 4) return obs;
  const fast = sum / n - slope(pts, start) * KCAL_PER_KG;
  if (Math.sign(fast - obs) !== Math.sign(change)) return obs;
  return obs + Math.min(1, Math.abs(change) / .3) * .5 * (fast - obs);
}
const VISUAL_BF = { m: [[8, "6 to 9%: very lean, abs and veins clearly visible"], [12, "10 to 14%: lean, abs visible"], [17, "15 to 19%: fit, outline of abs"], [22, "20 to 24%: soft midsection, little ab definition"], [27, "25 to 29%: rounder waist, no ab outline"], [33, "30% or more: fuller waist and face"]],
  f: [[15, "14 to 17%: very lean, abs and muscle lines visible"], [20, "18 to 22%: lean, some ab outline"], [25, "23 to 27%: fit, soft curves"], [30, "28 to 32%: softer waist and hips"], [35, "33 to 37%: fuller waist, hips, and arms"], [40, "38% or more: fuller throughout"]] };
function bodyFatCard(x) {
  const sex = S.profile?.sex === "f" ? "f" : "m", cur = x.vbf || "";
  return `<form class="card form" data-form="vbf"><h2 class="full">Visual body fat</h2><p class="muted full" style="margin:0;font-size:13px">Pick the description that looks most like you in the mirror or a progress photo. It is a rough estimate. Log your scale's reading with your weight on Log.</p><label class="full">Estimate<select name="vbf"><option value="">Not set</option>${VISUAL_BF[sex].map(([v, l]) => opt(v, l, cur)).join("")}${cur && !VISUAL_BF[sex].some(([v]) => v === cur) ? opt(cur, `${cur}%`, cur) : ""}</select></label><div class="full"><button class="btn primary">Save</button></div></form>`;
}
function dayStatsForm(x) {
  return `<form class="daystats" data-form="daystats"><label>Steps<input name="steps" type="number" inputmode="numeric" min="0" max="200000" step="1" value="${x.steps || ""}" placeholder="0"></label><label>Body fat %<input name="bf" type="number" inputmode="decimal" min="2" max="75" step="any" value="${x.bf || ""}" placeholder="Scale"></label><button class="btn small">Save</button></form>`;
}
function bodyChartCards() {
  const has = k => Object.values(S.days).some(x => num(x[k]) > 0);
  return `${has("steps") ? `<section class="card"><div class="charthead"><h2>Steps</h2></div><div class="readout" id="r3">Hover or tap the chart for daily values</div><div class="chart" id="c3"></div></section>` : ""}${has("bf") || has("vbf") ? `<section class="card"><div class="charthead"><h2>Body fat</h2><div class="legend"><span><i style="background:var(--carbs);height:6px;width:6px;border-radius:50%"></i>Scale</span><span><i style="background:var(--fat);height:6px;width:6px;border-radius:50%"></i>Visual</span></div></div><div class="readout" id="r4">Hover or tap the chart for daily values</div><div class="chart" id="c4"></div></section>` : ""}`;
}
function drawBodyCharts(dates, W, H, x) {
  const h = 170;
  if ($("#c3")) {
    const st = dates.map(d => num(peek(d).steps)), mx = Math.max(1000, ...st) * 1.1, y = scale(0, mx, h - 28, 10), bw = dates.length > 1 ? Math.min(28, Math.max(1.5, (x(1) - x(0)) * .62)) : 18;
    const bars = st.map((v, i) => v ? `<rect x="${(x(i) - bw / 2).toFixed(1)}" y="${y(v).toFixed(1)}" width="${bw.toFixed(1)}" height="${(h - 28 - y(v)).toFixed(1)}" rx="2" fill="var(--carbs)" opacity=".75"/>` : "").join("");
    $("#c3").innerHTML = `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="Daily steps">${frame(W, h, dates, ticks(0, mx), x, y, v => v >= 1000 ? `${+(v / 1000).toFixed(1)}k` : fmt(v))}${bars}<line class="guide" y1="8" y2="${h - 26}" stroke="var(--muted)" opacity="0"/></svg>`;
    wire("#c3", "#r3", dates, x, i => `${short(dates[i])}: ${st[i] ? `${fmt(st[i])} steps` : "steps not logged"}`);
  }
  if ($("#c4")) {
    const sc = dates.map(d => num(peek(d).bf) || null), vi = dates.map(d => num(peek(d).vbf) || null), all = [...sc, ...vi].filter(Boolean);
    if (!all.length) { $("#c4").innerHTML = `<p class="muted">No body fat logged in this range.</p>`; return; }
    let a = Math.min(...all) - 2, b = Math.max(...all) + 2; const y = scale(a, b, h - 28, 10);
    const dots = (vals, color) => vals.map((v, i) => v ? `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="3.2" fill="var(${color})"/>` : "").join("");
    $("#c4").innerHTML = `<svg width="${W}" height="${h}" viewBox="0 0 ${W} ${h}" role="img" aria-label="Body fat percentage">${frame(W, h, dates, ticks(a, b), x, y, v => `${Math.round(v)}%`)}<line class="guide" y1="8" y2="${h - 26}" stroke="var(--muted)" opacity="0"/>${dots(sc, "--carbs")}${dots(vi, "--fat")}</svg>`;
    wire("#c4", "#r4", dates, x, i => `${short(dates[i])}: ${[sc[i] ? `scale ${sc[i]}%` : "", vi[i] ? `visual about ${vi[i]}%` : ""].filter(Boolean).join(", ") || "not logged"}`);
  }
}
function predictiveShift(end, conf) {
  const p = S.profile;
  if (!p?.predictive || !p.goalLog?.length || p.mode === "off") return 0;
  let s = 0;
  for (const g of p.goalLog) {
    const d = between(g.on, end); if (d < 0) continue;
    let seen = 0; for (let t = d - 27; t <= d; t++) seen += goalRamp(g, t);
    s += .04 * g.d * (goalRamp(g, d) - conf * seen / 28);
  }
  return clamp(s, -.12, .12);
}
function predictiveNote() {
  const base = "Expenditure often shifts within two weeks of a new goal, before the scale shows it. With this on, Tare phases that shift in when you change your rate: about 4% for each 1% per week, fading as new data arrives.";
  const e = estimate(), shift = e.shift || 0;
  return Math.abs(shift) >= .001 ? `${base} Right now it is ${shift < 0 ? "lowering" : "raising"} your estimate by ${Math.abs(shift * 100).toFixed(1)}% (${signed(e.tdee - e.tdee / (1 + shift), 0)} kcal).` : base;
}
function goalEta() {
  const p = S.profile;
  if (p.mode === "off" || !p.goalKg) return "";
  if (p.goal === 0) return weights().length ? maintenanceStatus() : "";
  const now = latestTrend(), gap = p.goalKg - now, e = estimate();
  if (Math.abs(gap) < .25) return "You are at your goal weight.";
  const perWeek = e.conf >= .3 ? e.rate * 7 : p.goal / 100 * now;
  if (!perWeek || Math.sign(perWeek) !== Math.sign(gap)) return `${toUser(Math.abs(gap)).toFixed(1)} ${unit()} to go. Your current trend is not moving toward this goal.`;
  const weeks = gap / perWeek;
  if (!Number.isFinite(weeks) || weeks > 520) return `${toUser(Math.abs(gap)).toFixed(1)} ${unit()} to go. Your current trend is nearly flat.`;
  const date = add(today(), Math.round(weeks * 7));
  return `${toUser(Math.abs(gap)).toFixed(1)} ${unit()} to go. Estimated arrival: ${parse(date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}.`;
}
function rolloverFields(p) {
  const fl = p.floor === "off" ? "off" : Number(p.floor) > 0 ? "custom" : "standard", coached = !coachingOff() && p.mode !== "manual";
  return `<div class="full stack" style="gap:8px"><label style="display:flex;align-items:center;gap:10px;color:var(--ink)"><input name="rollover" type="checkbox" ${p.rollover ? "checked" : ""}>Roll unused or extra calories into the rest of the week</label><p class="muted" style="margin:0;font-size:13px">Finished days that came in under or over target move the difference to the days left this week, within 40% of each day's target. Days without food logged carry nothing.</p></div>
  ${coached ? `<div class="full form"><label class="half">Calorie floor<select id="pfloor" name="floor">${opt("standard", `Standard (${p.sex === "f" ? "1,200" : "1,500"})`, fl)}${opt("custom", "My own", fl)}${opt("off", "Lowest (800)", fl)}</select></label><label class="half" id="floorRow" ${fl === "custom" ? "" : "hidden"}>Floor (kcal)<input id="pfloorkcal" name="floorKcal" type="number" min="800" max="4000" step="10" value="${Number(p.floor) > 0 ? p.floor : ""}" ${fl === "custom" ? "" : "disabled"}></label><p class="muted full" style="margin:0;font-size:13px">The coach never sets a target below the floor. Lower it only with care, and talk with a clinician before eating under 1,200 calories a day.</p></div>` : ""}`;
}
function readRollover(p, d, err) {
  if (d.get("rollover")) p.rollover = true; else delete p.rollover;
  const fl = d.get("floor"); if (fl == null) return true;
  if (fl === "off") p.floor = "off";
  else if (fl === "custom") { const v = Math.round(num(d.get("floorKcal"))); if (!(v >= 800 && v <= 4000)) { err.textContent = "Enter a calorie floor from 800 to 4,000."; err.hidden = false; return false; } p.floor = v; }
  else delete p.floor;
  return true;
}
function planExtras() {
  if (coachingOff()) return trackingTargets();
  const p = S.profile, m = p.manual || p.plan, week = p.week || Array(7).fill("normal"), mode = p.mode || "coached", eta = goalEta();
  return `<form class="card form" data-form="coach"><h2 class="full">Macro program</h2>
  <label>Coaching mode<select id="pmode" name="mode">${opt("coached", "Coached", mode)}${opt("collab", "Collaborative", mode)}${opt("manual", "Manual", mode)}</select></label>
  <label>Diet style<select id="pdiet" name="diet">${opt("balanced", "Balanced", p.diet || "balanced")}${opt("lowcarb", "Low-carb", p.diet)}${opt("keto", "Keto", p.diet)}${opt("carb", "Carb-focused", p.diet)}</select></label>
  <label class="full">Weekly check-in day<select id="pcheckin" name="checkInDay">${opt("", "Every 7 days", p.checkInDay ?? "")}${["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((d, i) => opt(String(i), d, p.checkInDay ?? "")).join("")}</select></label>
  <label class="full">${p.goal === 0 ? `Weight to maintain (${unit()})` : `Goal weight (${unit()}, optional)`}<input id="pgoal" name="goalWeight" type="number" inputmode="decimal" step="any" min="20" max="1000" value="${p.goalKg ? toUser(p.goalKg).toFixed(1) : ""}"></label>
  ${eta ? `<p class="muted full" style="margin:0">${esc(eta)}</p>` : ""}
  ${p.goal === 0 ? `<p class="muted full" style="margin:0;font-size:13px">Dynamic maintenance keeps your intake at your expenditure while your trend stays within ${toUser(MAINT_BAND_KG).toFixed(1)} ${unit()} of this weight. Outside that range, it adds a small deficit or surplus until you are back.</p>` : ""}
  <div class="full"><label style="display:flex;align-items:center;gap:10px;color:var(--ink)"><input id="ppredict" name="predictive" type="checkbox" ${p.predictive ? "checked" : ""}>Expenditure modifier: predict goal changes</label><p class="muted" style="margin:6px 0 0;font-size:13px">${esc(predictiveNote())}</p></div>
  <div class="full"><label style="display:flex;align-items:center;gap:10px;color:var(--ink)"><input name="stepMod" type="checkbox" ${p.stepMod ? "checked" : ""}>Expenditure modifier: step-informed updates</label><p class="muted" style="margin:6px 0 0;font-size:13px">When your daily steps change clearly from one week to the next, the estimate responds faster to matching changes in your intake and weight. Steps are never counted as calories. Log steps beside your weight on Log.</p></div>
  <label class="full" id="nudgeRow" ${mode === "collab" ? "" : "hidden"}>Adjust coach's calories (-300 to +300)<input id="pnudge" name="nudge" type="number" step="any" min="-300" max="300" value="${num(p.nudge)}" ${mode === "collab" ? "" : "disabled"}></label>
  <div class="full form" id="manualRow" ${mode === "manual" ? "" : "hidden"}><label class="half">Calories<input id="mk" name="mk" type="number" min="800" max="8000" value="${m.kcal}" ${mode === "manual" ? "" : "disabled"}></label><label class="half">Protein (g)<input id="mp" name="mp" type="number" min="0" max="500" value="${m.p}" ${mode === "manual" ? "" : "disabled"}></label><label class="half">Carbs (g)<input id="mc" name="mc" type="number" min="0" max="1000" value="${m.c}" ${mode === "manual" ? "" : "disabled"}></label><label class="half">Fat (g)<input id="mf" name="mf" type="number" min="0" max="400" value="${m.f}" ${mode === "manual" ? "" : "disabled"}></label></div>
  <div class="full"><b style="font-size:13px">Weekly day types</b><div class="weekgrid">${DAY_NAMES.map((d, i) => `<label>${d}<select id="wk${i}" name="wk${i}">${Object.entries(DAY_TYPES).map(([k, v]) => opt(k, v[0], week[i])).join("")}</select></label>`).join("")}</div><p class="muted" style="margin:6px 0 0;font-size:13px">High, low, and fasting days keep your weekly calorie average the same. Tare allows up to 2 fasting days per week.</p></div>
  ${rolloverFields(p)}
  <p class="err full" id="coachErr" hidden></p><div class="full"><button class="btn primary">Save program</button></div></form>`;
}

/* Food data */
function microsFrom(n, suffix, qty) {
  const out = {};
  for (const m of MICROS) {
    let v = n[m.off + suffix];
    if ((v === "" || v == null) && suffix === "_serving" && qty > 0) { const h = n[m.off + "_100g"]; if (h !== "" && h != null) v = Number(h) * qty / 100; }
    if (v !== "" && v != null && Number.isFinite(Number(v))) out[m.k] = +(Number(v) * m.x).toFixed(2);
  }
  return Object.keys(out).length ? out : undefined;
}
function scaleN(n, q) { const o = {}; for (const k in n) o[k] = +(num(n[k]) * q).toFixed(2); return o; }
function cleanN(n) { if (!n || typeof n !== "object") return undefined; const o = {}; for (const m of MICROS) if (Number.isFinite(Number(n[m.k])) && n[m.k] != null) o[m.k] = clamp(Number(n[m.k]), 0, 1000000); return Object.keys(o).length ? o : undefined; }
function cleanDayExtras(v) {
  const o = {};
  if (v.period) o.period = true;
  if (Array.isArray(v.rep)) { const rep = [...new Set(v.rep.filter(x => typeof x === "string" && x).map(x => x.slice(0, 30)))].slice(0, 60); if (rep.length) o.rep = rep; }
  if (typeof v.note === "string" && v.note.trim()) o.note = v.note.slice(0, 1000);
  if (num(v.steps) > 0) o.steps = Math.round(clamp(num(v.steps), 0, 200000));
  if (num(v.water) > 0) o.water = Math.round(clamp(num(v.water), 0, 20000));
  if (num(v.bf) >= 2) o.bf = +clamp(num(v.bf), 2, 75).toFixed(1);
  if (num(v.vbf) >= 2) o.vbf = Math.round(clamp(num(v.vbf), 2, 75));
  if (v.m && typeof v.m === "object") { const m = {}; for (const [k] of MEASURES) if (num(v.m[k]) > 0) m[k] = clamp(num(v.m[k]), 1, 400); if (Object.keys(m).length) o.m = m; }
  return o;
}
/* Autocomplete search */
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, row[j]);
    }
    if (best > max) return max + 1;
    prev = row;
  }
  return prev[b.length];
}
// Accents fold to plain letters, so "café", "açaí" and "jalapeño" match the database spelling.
const fold = text => String(text ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").toLowerCase();
const searchTokens = text => fold(text).split(/[^a-z0-9%]+/).filter(Boolean);
// Plural and singular forms share a stem, so "eggs" finds "Egg, large" and "blueberry" finds "Blueberries".
function stemWord(w) {
  if (w.length < 4) return w;
  if (w.endsWith("ies")) return w.slice(0, -3) + "i";
  if (w.endsWith("ie")) return w.slice(0, -2) + "i";
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + "i";
  if (/(oes|ches|shes|xes|sses|zes)$/.test(w)) return w.slice(0, -2);
  if (w.endsWith("s") && !/(ss|us)$/.test(w)) return w.slice(0, -1);
  return w;
}
// Common shorthand people type for foods.
const SHORTHAND = [[/\b(pb\s*&\s*j|pbj|pb\s+and\s+j|pb\s+n\s+j)\b/gi, "peanut butter and jelly sandwich"], [/\bpb\b/gi, "peanut butter"], [/\bblts?\b/gi, "blt sandwich"]];
// Meals people name in one phrase, written out for Describe as the foods they are made of.
const MEAL_WORDS = [[/\bhalf\s*(?:and|&|n)\s*half\b/gi, "halfandhalf"], [/\bavocado toasts?\b/gi, "toast with half an avocado"], [/\bfish\s*(?:and|&|n)\s*chips\b/gi, "fried fish, french fries"], [/\b(bacon|sausage|ham)\s*(?:and|&|n)\s*eggs\b(?!\s+(?:and\s+cheese\s+)?(?:sandwich|biscuit|burrito|omelet|muffin|bagel|roll|wrap|taco|croissant|salad|quiche))/gi, "$1, 2 fried eggs"], [/^\s*eggs\s*(?:and|&|n)\s*(bacon|sausage|ham)\b(?!\s+(?:and\s+cheese\s+)?(?:sandwich|biscuit|burrito|omelet|muffin|bagel|roll|wrap|taco|croissant|salad|quiche))/gi, "2 fried eggs, $1"], [/\beggs\s*(?:and|&|n)\s*(bacon|sausage|ham)\b(?!\s+(?:and\s+cheese\s+)?(?:sandwich|biscuit|burrito|omelet|muffin|bagel|roll|wrap|taco|croissant|salad|quiche))/gi, "eggs, $1"], [/\bbiscuits?\s*(?:and|&|n)\s*gravy\b/gi, "biscuit with gravy"],
  [/\b(coffee|tea)\s+with\s+(?:a (?:bit|little|splash) of\s+)?((?:[a-z]+ )?milk|cream|halfandhalf|creamer)\b/gi, "$1 and a splash of $2"]];
// Dishes missing from the food list and the nearest one that is there. They always carry the closest-match note.
const NEAR_DISHES = [[/^(chicken )?(tikka masala|butter chicken|korma|vindaloo)$/, "chicken curry"], [/^(impossible|beyond) burgers?$/, "veggie burger on bun"], [/^lobster rolls?$/, "lobster salad"], [/^quest bars?$/, "protein bar"], [/^((chicken|beef|lamb) )?shawarmas?( wrap)?$/, "gyro sandwich"], [/^(spring|summer) rolls?$/, "egg roll meatless"]];
const expandShorthand = s => SHORTHAND.reduce((t, [re, to]) => t.replace(re, to), String(s || ""));
function searchQuery(text) {
  const whole = fold(expandShorthand(text).trim()), words = searchTokens(whole), stems = words.map(stemWord);
  return { whole, words, stems, phrase: stems.join(" ") };
}
function fuzzyHit(word, tokens) {
  const max = word.length >= 7 ? 2 : word.length >= 4 ? 1 : 0;
  return !!max && tokens.some(t => editDistance(word, t, max) <= max || editDistance(word, t.slice(0, word.length), max) <= max);
}
// Whole words beat prefixes, and a match on the first word of a name beats one later in it.
function matchScore(lower, tokens, stems, joined, q, fuzzy) {
  // "Fried eggplant" only starts like "fried egg", so it gets less than a name that starts with the whole words.
  const whole = (text, start) => text.startsWith(start) ? /^[a-z0-9]/.test(text.slice(start.length)) && q.words.length > 1 ? 5 : 40 : 0;
  let score = Math.max(whole(lower, q.whole), whole(joined, q.phrase));
  for (let i = 0; i < q.words.length; i++) {
    const w = q.words[i], st = q.stems[i];
    if (tokens[0] === w || stems[0] === st) score += 70;
    else if (tokens[0]?.startsWith(w)) score += 45;
    else if (tokens.includes(w) || stems.includes(st)) score += 35;
    else if (tokens.some(t => t.startsWith(w))) score += 25;
    else if (lower.includes(w)) score += 10;
    else if (fuzzy && fuzzyHit(w, tokens)) score += 4;
    else return null;
  }
  return score;
}
function scoreFood(name, q) {
  const lower = fold(name), tokens = searchTokens(lower), stems = tokens.map(stemWord);
  const score = matchScore(lower, tokens, stems, stems.join(" "), q, true);
  return score == null ? null : score - Math.min(lower.length, 40) / 10;
}
function rankFoods(query) { return rankFoodsScored(query).map(x => x.food); }
function rankFoodsScored(query) {
  const q = searchQuery(query);
  return q.words.length ? rankFoodsFor(q) : [];
}
// For the search box only: when every word must match and one matches nothing ("café latte"),
// show the closest results without that word, and say which words they are for.
function rankFoodsLoose(query) {
  const q = searchQuery(query);
  let ranked = q.words.length ? rankFoodsFor(q) : [];
  // "2 eggs" means eggs, unless the number is part of a food's name.
  const uncounted = String(query).replace(/^\s*\d+(?:\.\d+)?\s+(?=[^\W\d]{3})/, "");
  if (uncounted !== String(query)) { const plain = rankFoodsFor(searchQuery(uncounted)); if (plain.length && plain[0].score > (ranked[0]?.score ?? -99) + 20) ranked = plain; }
  if (ranked.length || q.words.length < 2 || q.words.length > 6) return { foods: ranked.map(x => x.food), used: null };
  let best = [], used = null;
  for (let i = 0; i < q.words.length; i++) {
    const words = q.words.filter((_, j) => j !== i).join(" "), tryRank = rankFoodsFor(searchQuery(words));
    if (tryRank.length && (!best.length || tryRank[0].score > best[0].score)) { best = tryRank; used = words; }
  }
  return { foods: best.map(x => x.food), used };
}
function rankFoodsFor(q) {
  const usual = smartFoods(M.meal, 60), boost = new Map(usual.map((f, i) => [f.name, 26 - Math.min(i, 20)])), seen = new Set(), ranked = [];
  for (const food of [...S.custom, ...usual.filter(f => !dbEntry(f)), ...FOODS]) {
    const plain = `n:${food.name}|${food.serv}`, key = food.barcode ? `b:${food.barcode}` : plain;
    if (seen.has(key)) continue;
    seen.add(key); seen.add(plain);
    const base = scoreFood(food.name, q);
    // Saved foods and Tare's everyday list come with sensible servings, so they edge out similar USDA rows.
    if (base != null) ranked.push({ food, score: base + (boost.get(food.name) || 0) + (S.custom.includes(food) ? 8 : FOODS.includes(food) ? 12 : 0) });
  }
  for (const { entry, score } of searchFoodDb(q)) {
    const food = dbFood(entry), key = `n:${food.name}|${food.serv}`;
    if (!seen.has(key)) { seen.add(key); ranked.push({ food, score: score + (boost.get(food.name) || 0) }); }
  }
  return ranked.sort((a, b) => b.score - a.score || a.food.name.localeCompare(b.food.name)).slice(0, 30);
}
const foodKey = f => f.barcode ? `b:${f.barcode}` : `n:${f.name}|${f.serv}`;
function highlightName(name, query = M?.q) {
  const text = String(name).normalize("NFC"), folded = fold(text), lower = folded.length === text.length ? folded : text.toLowerCase(), marks = new Array(text.length).fill(false);
  for (const typed of searchTokens(query || "")) {
    const stem = stemWord(typed), word = lower.includes(typed) || !lower.includes(stem) ? typed : stem;
    const at = lower.search(new RegExp(`(^|[^a-z0-9%])${word.replace(/[%]/g, "\\$&")}`));
    const start = at < 0 ? lower.indexOf(word) : at + (/[a-z0-9%]/.test(lower[at]) ? 0 : 1);
    if (start >= 0) marks.fill(true, start, start + word.length);
  }
  let out = "", open = false;
  for (let i = 0; i < text.length; i++) {
    if (marks[i] !== open) { out += marks[i] ? "<mark>" : "</mark>"; open = marks[i]; }
    out += esc(text[i]);
  }
  return out + (open ? "</mark>" : "");
}
function smartFoods(meal, limit = 10) {
  const score = new Map(), now = today();
  for (const d of Object.keys(S.days)) {
    const age = between(d, now);
    if (age < 0 || age > 120) continue;
    for (const e of S.days[d].foods || []) {
      // Unnamed quick adds are one-off numbers, not a food to suggest again.
      if (!e.qty || e.name === "Quick add") continue;
      const hit = score.get(e.name) || { s: 0, f: { name: e.name, serv: e.serv, kcal: e.kcal / e.qty, p: e.p / e.qty, c: e.c / e.qty, f: e.f / e.qty, ...(e.n ? { n: scaleN(e.n, 1 / e.qty) } : {}) } };
      hit.s += (e.meal === meal ? 3 : 1) * Math.exp(-age / 21);
      score.set(e.name, hit);
    }
  }
  return [...score.values()].sort((a, b) => b.s - a.s).slice(0, limit).map(x => currentFood(x.f, true));
}
/* On-device USDA food database. Searches never leave the phone. */
let foodDb = null, foodDbNames = new Map(), foodDbLoad = null, foodDbFailed = false;
// The database entry a logged food came from. Your own food can share a name ("Lasagna"), so the serving has to give a weight
// and the calories have to agree.
function dbEntry(f) {
  const e = f && foodDbNames.get(f.name), w = e ? parseServing(f.serv) : null;
  if (!w || w.unit === "ml") return null;
  const want = e.row[1] * w.amt * (w.unit === "oz" ? SERVING_UNITS.oz : 1) / 100;
  return Math.abs(num(f.kcal) - want) <= Math.max(1.5, want * .05) ? e : null;
}
function dbFood(entry) {
  if (entry.food) return entry.food;
  const r = entry.row, n = {};
  for (const m of MICROS) { const v = r[m.col]; if (v != null) n[m.k] = v; }
  return entry.food = { name: r[0], serv: "100 g", kcal: r[1], p: r[2], c: r[3], f: r[4], ...(Object.keys(n).length ? { n } : {}), db: true, portion: r[5] || "", portionGrams: r[6] || 0, ...(r[42] > 0 ? { typical: r[42] } : {}) };
}
function foodDbMessage() {
  if (foodDb) return `${fmt(foodDb.length)} USDA foods are saved on this phone.`;
  return foodDbFailed ? "The food database is not saved yet. Connect once, then reopen Tare." : "Loading the food database.";
}
function refreshFoodSearch() {
  const status = $("#foodDbStatus"), results = $("#res");
  if (status) status.textContent = foodDbMessage();
  if (results && M?.tab === "search") results.innerHTML = resultsHTML();
}
function loadFoodDb() {
  if (foodDb) return Promise.resolve(foodDb);
  return foodDbLoad || (foodDbLoad = fetch("foods.json").then(r => { if (!r.ok) throw new Error("food database"); return r.json(); }).then(data => {
    if (!Array.isArray(data.foods)) throw new Error("food database");
    // Rows from data.survey[0] on are USDA survey foods: everyday dishes first, then plain foods the other rows already cover in detail.
    const [dishes, basics] = data.survey || [Infinity, Infinity];
    foodDb = data.foods.map((row, i) => { if (/RACC|NLEA/.test(row[5])) row[5] = row[5].replace(/(\S)\s+1 NLEA serving$/i, "$1").replace(/\s*NLEA serving/i, " serving").replace(/\bRACC\b/, "standard serving"); const tokens = searchTokens(row[0]), stems = tokens.map(stemWord); return { row, lower: String(row[0]).toLowerCase(), tokens, stems, joined: stems.join(" "), survey: i >= basics ? 2 : i >= dishes ? 1 : 0, food: null }; });
    foodDbNames = new Map(foodDb.map(e => [e.row[0], e]));
    foodDbFailed = false;
    refreshFoodSearch();
    return foodDb;
  }).catch(e => { foodDbLoad = null; foodDbFailed = true; refreshFoodSearch(); throw e; }));
}
// Everyday versions of foods appear before less common USDA variations.
const COMMON_DB_FOODS = new Set(["rice, white, long-grain, regular, enriched, cooked", "rice, brown, long-grain, cooked (includes foods for usda's food distribution program)", "egg, whole, raw, fresh", "egg, whole, cooked, hard-boiled", "chicken, broilers or fryers, breast, meat only, cooked, roasted", "fish, salmon, atlantic, farmed, cooked, dry heat", "sweet potato, cooked, baked in skin, flesh, without salt", "potatoes, baked, flesh and skin, without salt", "milk, whole, 3.25% milkfat, with added vitamin d", "milk, reduced fat, fluid, 2% milkfat, with added vitamin a and vitamin d", "oil, olive, salad or cooking", "butter, salted", "bread, white, commercially prepared (includes soft bread crumbs)", "bread, whole-wheat, commercially prepared", "bread, white, commercially prepared, toasted", "bread, whole-wheat, commercially prepared, toasted", "pasta, cooked, enriched, without added salt", "beef, ground, 90% lean meat / 10% fat, patty, cooked, broiled", "beef, ground, 80% lean meat / 20% fat, patty, cooked, broiled", "apples, gala, with skin, raw", "oranges, raw, all commercial varieties", "avocados, raw, all commercial varieties", "broccoli, cooked, boiled, drained, without salt", "spinach, raw", "tomatoes, red, ripe, raw, year round average", "peanut butter, smooth style, without salt", "yogurt, greek, plain, nonfat", "bananas, raw", "tea, hot, leaf, black"]);
const PROCESSED_FOOD = /\b(dehydrated|powder|dry mix|mix|meatless|imitation|substitute|formulated|babyfood|concentrate|frozen mixture)\b/;
const RESTAURANT_FOOD = /\b(restaurant|fast foods?|mcdonald'?s|burger king|kfc|wendy'?s|subway|taco bell|pizza hut|domino'?s|papa john'?s|denny'?s|applebee'?s|popeyes|chick-fil-a|carl'?s jr|dairy queen|starbucks|panera)\b/;
const BRAND_NAME = /\b(?!USDA)[A-Z][A-Z'&-]{3,}/;
const MADE_FROM = /\b(chip|cream cheese|sauce|dip|fondue|sandwich|batter|filling|shell|mix|topping|spread|dressing|bar|baby|vegetarian|vegetables?)\b/;
function quickFoodScore(entry, q) {
  return matchScore(entry.lower, entry.tokens, entry.stems, entry.joined, q, false);
}
function adjustFoodScore(entry, score, q) {
  const commas = (entry.lower.match(/,/g) || []).length, odd = entry.lower.match(PROCESSED_FOOD);
  let out = score - Math.min(entry.lower.length, 60) / 10 - commas * 1.2 + (/\braw\b/.test(entry.lower) ? 6 : 0);
  // The everyday version wins only when its main word is what was searched, so "sal" does not surface salted butter.
  if (COMMON_DB_FOODS.has(entry.lower) && (entry.tokens[0]?.startsWith(q.words[0]) || entry.stems[0] === q.stems[0])) out += 130;
  if (RESTAURANT_FOOD.test(entry.lower) && !RESTAURANT_FOOD.test(q.whole)) out -= 10;
  if (BRAND_NAME.test(entry.row[0])) out -= 10;
  if (/^salad dressing/.test(entry.lower) && !/dress/.test(q.whole)) out -= 60;
  // The survey's plain foods ("Spinach, cooked") repeat foods that are already here with fuller data.
  // An exact name wins, and a sauce, sandwich, or mixed drink waits until it is asked for.
  const exact = entry.survey && entry.joined === q.phrase;
  if (exact) out += 10;
  if (entry.survey === 2 && !exact) out -= 14;
  if (entry.survey && !exact) { const made = entry.lower.replace(/\bchips\b/g, "chip").match(MADE_FROM); if (made && !q.whole.includes(made[1])) out -= 45; if (/ and /.test(entry.lower) && !/\band\b|&/.test(q.whole)) out -= 12; }
  if (odd && !q.whole.includes(odd[1])) out -= 8;
  if (/mature seeds, raw/.test(entry.lower) && !/\b(raw|dry|dried|uncooked)\b/.test(q.whole)) out -= 14;
  return out;
}
function searchFoodDb(q) {
  if (!foodDb) return [];
  let found = [];
  for (const entry of foodDb) { const score = quickFoodScore(entry, q); if (score != null) found.push({ entry, score: adjustFoodScore(entry, score, q) }); }
  if (found.length < 6 && q.words.some(w => w.length >= 4)) {
    const have = new Set(found.map(x => x.entry));
    for (const entry of foodDb) { if (have.has(entry)) continue; const score = matchScore(entry.lower, entry.tokens, entry.stems, entry.joined, q, true); if (score != null) found.push({ entry, score: adjustFoodScore(entry, score, q) - 10 }); }
  }
  return found.sort((a, b) => b.score - a.score).slice(0, 40);
}
function dbChooserHTML(f) {
  const grams = usualAmount(f), pref = amtUnit(), hasPortion = !!(f.portion && f.portionGrams), u = pref === "oz" ? "oz" : pref === "serv" && hasPortion ? "portion" : "g";
  const amount = u === "portion" ? +(grams ? grams / f.portionGrams : 1).toFixed(2) : u === "oz" ? +((grams || 100) / SERVING_UNITS.oz).toFixed(1) : unitRound("w", grams || 100);
  return `<div class="dbamount"><label>Amount<input id="qty" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${amount}"></label><label>Unit<select id="qtyUnit" data-prev="${u}">${opt("g", "grams", u)}${opt("oz", "ounces", u)}${hasPortion ? `<option value="portion" ${u === "portion" ? "selected" : ""}>${esc(f.portion)} (${f.portionGrams} g)</option>` : ""}${nutrientOptions(f, 1)}</select></label></div><div class="chooser dbchoice"><span><b>${esc(f.name)}</b><br><span class="muted mono" id="qtyInfo"></span></span>${chooserActions(f)}</div><div id="impact"></div>${foodManageLinks(f)}<div id="microInfo"></div>`;
}
function dbGrams() {
  const amount = num($("#qty")?.value), unitName = $("#qtyUnit")?.value;
  if (BY_NUTRIENT.some(b => b[0] === unitName)) return num(M.sel[unitName]) > 0 ? amount / num(M.sel[unitName]) * 100 : 0;
  return unitName === "oz" ? amount * SERVING_UNITS.oz : unitName === "portion" ? amount * M.sel.portionGrams : amount;
}
function updateDbAmount() {
  const f = M.sel, factor = Math.max(0, dbGrams()) / 100, el = $("#qtyInfo");
  if (el) el.innerHTML = `${$("#qtyUnit")?.value !== "g" ? `<b class="weighout">${weightText(factor * 100, "g")}</b> · ` : ""}${fmt(f.kcal * factor)} kcal · ${Math.round(f.p * factor)}P ${Math.round(f.c * factor)}C ${Math.round(f.f * factor)}F`;
  setMicroPanel("#microInfo", f.n, factor);
}
function addDbFood() {
  const r = resolveSel(); if (!r) return false;
  addEntry(r.f, r.q);
  return true;
}
function searchTools() {
  return `<p class="muted" id="foodDbStatus" role="status" style="margin:0;font-size:13px">${esc(foodDbMessage())}</p>`;
}

/* Search home and grouped results. With nothing typed, search opens on favorites, the foods usually eaten
   around this time, and the latest foods, each with the amount used last. Typed searches group matches
   into favorites, history, saved foods, and common foods, so the foods you eat come first. */
const FAV_MAX = 40;
const favorites = () => S.profile?.favs || [];
// A favorite is a food at one amount, so the same food can be saved at several amounts (a 12 oz and a 16 oz latte).
const favId = x => `${x.name}\u0000${x.serv}\u0000${+num(x.qty ?? x.lastQty ?? 1).toFixed(3)}`;
function selFavIndex() {
  const r = resolveSel(); if (!r) return -1;
  const id = favId({ name: r.f.name, serv: r.f.serv, qty: r.q });
  return favorites().findIndex(x => favId(x) === id);
}
function syncFavBtn() {
  const btn = $("#dlg .favbtn"), f = M?.sel; if (!btn || !f) return;
  const fav = selFavIndex() >= 0, others = favorites().some(x => x.name === f.name);
  btn.setAttribute("aria-pressed", fav);
  btn.setAttribute("aria-label", fav ? `Remove this amount of ${f.name} from favorites` : others ? `Save this amount of ${f.name} as another favorite` : `Save ${f.name} to favorites with this amount`);
}
const amountFood = (f, qty) => ({ name: f.name, serv: f.serv, kcal: f.kcal, p: f.p, c: f.c, f: f.f, ...(f.n ? { n: f.n } : {}), ...(qty && qty !== 1 ? { lastQty: qty } : {}) });
function cleanFavs(list) {
  if (!Array.isArray(list)) return [];
  return list.filter(x => x && String(x.name || "").trim()).slice(0, FAV_MAX).map(x => ({ ...cleanIngredient(x), qty: Number(x.qty) > 0 ? safeNumber(x.qty, .01, 1000, 1) : 1 })).map(({ db, ...x }) => x);
}
// A food you saved and later edited uses its saved numbers, scaled to the amount it was logged or favorited at.
function currentFood(f, swap) {
  const own = savedFood(f.name); if (!own) return f;
  const a = servingWeight(f), b = servingWeight(own), k = f.serv === own.serv ? 1 : a && b && a.unit === b.unit ? a.amt / b.amt : 0;
  if (!k) return swap ? amountFood(own) : f;
  return { ...f, kcal: own.kcal * k, p: own.p * k, c: own.c * k, f: own.f * k, n: own.n ? scaleN(own.n, k) : undefined };
}
// Every food logged in the last 180 days. Each food carries the amount you usually have in this context:
// the latest amount logged in this meal, or near this time of day when meals are off, else the latest amount.
function foodHistory() {
  if (M?.hist) return M.hist;
  const now = today(), map = new Map(), hourly = mealsOff(), d0 = new Date(), ref = d0.getHours() * 60 + d0.getMinutes();
  for (const d of Object.keys(S.days)) {
    const age = between(d, now);
    if (age < 0 || age > 180) continue;
    (S.days[d].foods || []).forEach((e, i) => {
      if (!e.qty || e.name === "Quick add") return;
      let h = map.get(e.name);
      if (!h) map.set(e.name, h = { at: "", ctxAt: "", uses: [] });
      h.uses.push({ d, age, t: e.t, meal: e.meal });
      const at = `${d} ${e.t || "--"} ${String(i).padStart(3, "0")}`, food = () => amountFood({ name: e.name, serv: e.serv, kcal: e.kcal / e.qty, p: e.p / e.qty, c: e.c / e.qty, f: e.f / e.qty, ...(e.n ? { n: scaleN(e.n, 1 / e.qty) } : {}) }, e.qty);
      if (at > h.at) { h.at = at; h.latest = food(); }
      const inContext = hourly ? !!e.t && Math.min(Math.abs(clockMinutes(e.t) - ref), 1440 - Math.abs(clockMinutes(e.t) - ref)) <= 120 : e.meal === M?.meal;
      if (inContext && at > h.ctxAt) { h.ctxAt = at; h.usual = food(); }
    });
  }
  for (const h of map.values()) h.food = currentFood(h.usual || h.latest, true);
  if (M) M.hist = map;
  return map;
}
// The amount usually eaten of a food, in its own serving, or null if it has not been logged.
function usualAmount(f) {
  const h = foodHistory().get(f?.name); if (!h) return null;
  const q = h.food.lastQty || 1;
  if (f.db) {
    const had = parseServing(h.food.serv);
    return had && had.unit !== "ml" ? had.amt * (had.unit === "oz" ? SERVING_UNITS.oz : 1) * q : null;
  }
  if (h.food.serv === f.serv) return q;
  // Logged by weight ("150 g") while the food is listed by serving ("1 medium"), or the other way around.
  const a = servingWeight(h.food), b = servingWeight(f);
  return a && b && a.unit === b.unit ? +(q * a.amt / b.amt).toFixed(3) : null;
}
const clockMinutes = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
// Go-tos: foods eaten on at least two days around this time of day, or in this meal when adding to another meal.
function goToFoods() {
  const hourly = cursor === today() && (mealsOff() || M.meal === mealForNow()), d = new Date(), ref = d.getHours() * 60 + d.getMinutes(), out = [];
  for (const h of foodHistory().values()) {
    const days = new Set(); let score = 0;
    for (const u of h.uses) {
      const near = hourly ? !!u.t && Math.min(Math.abs(clockMinutes(u.t) - ref), 1440 - Math.abs(clockMinutes(u.t) - ref)) <= 90 : u.meal === M.meal;
      if (near) { days.add(u.d); score += Math.exp(-u.age / 30); }
    }
    if (days.size >= 2) out.push({ f: h.food, score });
  }
  return { title: hourly ? "Usual around this time" : `Usual for ${M.meal.toLowerCase()}`, foods: out.sort((a, b) => b.score - a.score).slice(0, 8).map(x => x.f) };
}
function resultRow(f, i) {
  const q = f.lastQty || 1, amount = `${q !== 1 ? `${+q.toFixed(2)} × ` : ""}${f.serv}`;
  return `<div class="resrow"><button type="button" class="result" data-act="pick" data-i="${i}" aria-pressed="false"><span class="fooditem">${foodIcon(f.name)}<span><b>${highlightName(f.name)}</b><small>${esc(amount)} · ${Math.round(f.p * q)}P ${Math.round(f.c * q)}C ${Math.round(f.f * q)}F</small></span></span><span class="mono">${fmt(f.kcal * q)}</span></button><button type="button" class="iconbtn quiet plateplus" data-pro="plateadd" data-i="${i}" aria-label="Add ${esc(f.name)}, ${esc(amount)}, to plate">${ICONS.plus}</button></div>`;
}
function searchResultsHTML() {
  const list = [], typed = M.q.trim(), taken = new Set(), open = M.open || (M.open = new Set());
  M.list = list;
  const row = f => resultRow(f, list.push(f) - 1);
  const keep = foods => foods.filter(f => !taken.has(f.name) && taken.add(f.name));
  const section = (key, title, foods, show) => {
    if (!foods.length) return "";
    const shown = open.has(key) ? foods : foods.slice(0, show), more = foods.length - shown.length;
    return `<section class="ressec" aria-label="${esc(title)}"><h3>${esc(title)}</h3>${shown.map(row).join("")}${more > 0 ? `<button type="button" class="resmore" data-pro="resmore" data-s="${key}">Show ${more} more</button>` : ""}</section>`;
  };
  const favs = favorites().map(x => amountFood(currentFood(x), x.qty)), hist = [...foodHistory().values()];
  const dupName = name => favs.filter(f => f.name === name).length > 1, favAmount = f => `${f.lastQty && f.lastQty !== 1 ? `${+f.lastQty.toFixed(2)} × ` : ""}${f.serv}`;
  if (!typed) {
    favs.forEach(f => taken.add(f.name));
    const chips = favs.length ? `<section class="favbar" aria-label="Favorites"><h3>Favorites</h3><div class="favchips">${favs.map(f => { const i = list.push(f) - 1; return `<button type="button" class="favchip" data-act="pick" data-i="${i}" aria-pressed="false"><b>${esc(f.name)}</b><small>${dupName(f.name) ? `${esc(favAmount(f))} · ` : ""}${fmt(f.kcal * (f.lastQty || 1))} kcal</small></button>`; }).join("")}</div></section>` : "";
    const go = goToFoods(), goFoods = keep(go.foods), latest = keep(hist.sort((a, b) => b.at.localeCompare(a.at)).map(h => h.food)).slice(0, 15);
    const mine = keep(S.custom.slice(0, 40)), common = hist.length < 12 ? keep(FOODS.slice(0, 12)) : [];
    return chips + section("goto", go.title, goFoods, 5) + section("latest", "Latest", latest, 5) + section("mine", "My foods and recipes", mine, 3) + section("common", "Common foods", common, 6) || `<p class="muted" style="padding:10px;margin:0">Type a food to search.</p>`;
  }
  // A saved or past food leads its group only when the words were typed, not just a close typo.
  const q = searchQuery(typed), min = q.words.length * 15;
  const personal = foods => keep(foods.map(f => ({ f, s: scoreFood(f.name, q) })).filter(x => x.s != null && x.s >= min).sort((a, b) => b.s - a.s).map(x => x.f));
  const favHit = favs.map(f => ({ f, s: scoreFood(f.name, q) })).filter(x => x.s != null && x.s >= min).sort((a, b) => b.s - a.s).map(x => x.f);
  favHit.forEach(f => taken.add(f.name));
  const histHit = personal(hist.map(h => h.food)), mineHit = personal(S.custom), loose = rankFoodsLoose(typed), common = keep(loose.foods.filter(f => !S.custom.includes(f)));
  const html = section("fav", "Favorites", favHit, 3) + section("hist", "From your history", histHit, 4) + section("mine", "My foods and recipes", mineHit, 3) + section("common", loose.used && !favHit.length && !histHit.length && !mineHit.length ? `No exact match. Closest for "${loose.used}"` : "Common foods", common, 8);
  return html || `<p class="muted" style="padding:10px;margin:0">No match. Try Describe, Scan, or Quick add.</p>`;
}
function refreshResults() {
  const res = $("#res"); if (!res) return;
  res.innerHTML = searchResultsHTML();
  const i = M.sel ? M.list.indexOf(M.sel) : -1;
  if (i >= 0) res.querySelectorAll(`[data-act=pick][data-i="${i}"]`).forEach(b => b.setAttribute("aria-pressed", "true"));
}
// The chosen food at the chosen amount, ready to log: a USDA food becomes a gram serving.
function resolveSel() {
  const f = M?.sel; if (!f) return null;
  if (f.db) {
    const grams = dbGrams(), amount = num($("#qty")?.value), unitName = $("#qtyUnit")?.value;
    if (!(grams > 0)) return null;
    const factor = grams / 100, shown = +amount.toFixed(2), serv = unitName === "portion" ? `${shown} × ${f.portion} (${+grams.toFixed(1)} g)` : unitName === "g" || unitName === "oz" ? `${shown} ${unitName}` : `${+grams.toFixed(1)} g`;
    return { f: { name: f.name, serv, kcal: f.kcal * factor, p: f.p * factor, c: f.c * factor, f: f.f * factor, ...(f.n ? { n: scaleN(f.n, factor) } : {}) }, q: 1 };
  }
  const q = +selServings().toFixed(3);
  if (!(q > 0)) return null;
  if (untouchedServings() != null) return { f, q };
  const u = $("#qtyUnit")?.value || "serv", a = num($("#qty")?.value);
  if (u === "w" || u === "oz" || u === "portion") {
    const sw = servingWeight(f), db = dbPortion(f), shown = +a.toFixed(2);
    const serv = u === "portion" && db ? `${shown} × ${db.portion} (${+(a * db.portionGrams).toFixed(1)} g)` : u === "oz" ? `${shown} oz` : `${shown} ${sw?.unit || "g"}`;
    return { f: { name: f.name, serv, kcal: f.kcal * q, p: f.p * q, c: f.c * q, f: f.f * q, ...(f.n ? { n: scaleN(f.n, q) } : {}) }, q: 1 };
  }
  return { f, q };
}
function chooserActions(f) {
  const fav = favorites().some(x => favId(x) === favId({ name: f.name, serv: f.serv, qty: f.lastQty || 1 }));
  return `<span class="chooseracts"><button type="button" class="iconbtn quiet favbtn" data-pro="favtoggle" aria-pressed="${fav}" aria-label="${fav ? `Remove ${esc(f.name)} from favorites` : `Save ${esc(f.name)} to favorites with this amount`}">${ICONS.heart}</button><button class="btn primary" data-act="addsel">${M?.plate?.length ? "Add to plate" : "Add"}</button></span>`;
}
function toggleFavorite(btn) {
  const f = M?.sel; if (!f || !S.profile) return;
  const i = selFavIndex();
  if (i >= 0) { S.profile.favs = favorites().filter((_, j) => j !== i); setSave("Removed this amount from favorites"); }
  else {
    const r = resolveSel(); if (!amountOK(r)) return;
    const another = favorites().some(x => x.name === r.f.name);
    S.profile.favs = [{ ...amountFood(r.f), qty: +r.q.toFixed(3) }, ...favorites()].slice(0, FAV_MAX);
    setSave(favorites().length >= FAV_MAX ? `Saved. You can keep up to ${FAV_MAX} favorites.` : another ? "Saved this amount as another favorite" : "Saved to favorites with this amount");
  }
  touch(); refreshResults(); syncFavBtn();
}
// What the day will add up to after this food, and anything waiting on the plate.
function impactHTML() {
  const r = resolveSel(); if (!r) return "";
  const t = totals(cursor), p = plateTotals(), g = dayPlan(cursor), k = key => t[key] + p[key] + r.f[key] * r.q;
  if (!g.kcal) return `<p class="impact muted">Day after adding: ${fmt(k("kcal"))} kcal · ${Math.round(k("p"))}P ${Math.round(k("c"))}C ${Math.round(k("f"))}F</p>`;
  const cols = [["Calories", "kcal", "--ink", ""], ["Protein", "p", "--protein", " g"], ["Carbs", "c", "--carbs", " g"], ["Fat", "f", "--fat", " g"]];
  return `<div class="impact" role="group" aria-label="Day totals after adding">${cols.map(([label, key, color, u]) => {
    const goal = g[key], before = t[key] + p[key], after = k(key), was = goal ? clamp(before / goal * 100, 0, 100) : 0, now = goal ? clamp(after / goal * 100, 0, 100) : 0;
    return `<div class="${goal && after > goal * 1.05 ? "over" : ""}"><span>${label}</span><b>${fmt(after)}<small> / ${fmt(goal)}${u}</small></b><span class="impbar"><i style="width:${was}%;background:var(${color});opacity:.4"></i><i style="width:${now - was}%;background:var(${color})"></i></span></div>`;
  }).join("")}</div>`;
}
function updateImpact() { const el = $("#impact"); if (el) el.innerHTML = impactHTML(); syncFavBtn(); $("#qtyerr")?.remove(); $("#qty")?.removeAttribute("aria-invalid"); }

/* The plate collects several foods so they log together. It stays with its day and meal if the sheet closes. */
let keptPlate = null;
const platedFor = meal => keptPlate && keptPlate.date === cursor && keptPlate.meal === meal ? keptPlate.items : [];
function plateTotals(items = M?.plate || []) {
  return items.reduce((t, x) => ({ kcal: t.kcal + x.f.kcal * x.q, p: t.p + x.f.p * x.q, c: t.c + x.f.c * x.q, f: t.f + x.f.f * x.q }), { kcal: 0, p: 0, c: 0, f: 0 });
}
function plateAdd(f, q) {
  if (!M.plate) M.plate = [];
  M.fit = "";
  M.plate.push({ id: uid(), f: { ...amountFood(f), ...(f.items ? { items: f.items } : {}) }, q });
  keptPlate = { date: cursor, meal: M.meal, items: M.plate };
  refreshPlate();
}
function plateHTML() {
  const items = M?.plate || [];
  if (!items.length) return "";
  const t = plateTotals(items), n = items.length, foods = `${n} ${n === 1 ? "food" : "foods"}`;
  const goal = dayPlan(cursor).kcal > 0, fit = M.fit;
  const list = M.plateOpen ? `<div class="platelist">${items.map(x => { const u = plateUnit(x.f); return `<div class="plateitem"><span class="fooditem">${foodIcon(x.f.name)}<span><b>${esc(x.f.name)}</b><small>${u.unit === "×" ? `${esc(x.f.serv)} · ` : ""}${fmt(x.f.kcal * x.q)} kcal</small></span></span><label class="plateamt"><input type="text" inputmode="decimal" autocomplete="off" value="${plateAmount(x)}" data-plateamt="${x.id}" aria-label="Amount of ${esc(x.f.name)}"><span>${u.unit}</span></label>${goal ? `<button type="button" class="iconbtn quiet platelock" data-pro="platelock" data-id="${x.id}" aria-pressed="${!!x.lock}" aria-label="Keep ${esc(x.f.name)} at this amount when fitting">${x.lock ? ICONS.lock : ICONS.unlock}</button>` : ""}<button type="button" class="iconbtn quiet" data-pro="platedel" data-id="${x.id}" aria-label="Take ${esc(x.f.name)} off the plate">${ICONS.close}</button></div>`; }).join("")}</div>` : "";
  const fitRow = goal ? `<div class="fitrow"><select id="fitTo" aria-label="Fit amounts to">${fitChoices().map(([k, l]) => opt(k, l, fitChoice())).join("")}</select><button type="button" class="btn small" data-pro="platefit">Fit amounts</button>${items.some(x => x.base) ? `<button type="button" class="btn small" data-pro="plateunfit">Undo</button>` : ""}</div>${fit ? `<p class="fitnote" role="status">${esc(fit)}</p>` : ""}` : "";
  return `${list}${fitRow}<div class="platebar"><button type="button" class="platesum" data-pro="platetoggle" aria-expanded="${!!M.plateOpen}"><b>Plate · ${foods}</b><small>${fmt(t.kcal)} kcal · ${Math.round(t.p)}P ${Math.round(t.c)}C ${Math.round(t.f)}F</small></button><button type="button" class="btn primary" data-pro="platelog">Log ${foods}</button></div>`;
}
function refreshPlate() {
  const el = $("#plate"); if (el) el.innerHTML = plateHTML();
  const add = $("#chooser [data-act=addsel]"); if (add) add.textContent = M.plate?.length ? "Add to plate" : "Add";
  updateImpact();
}
function logPlate() {
  const items = M?.plate || []; if (!items.length) return;
  items.forEach(x => addEntry(x.f, x.q));
  keptPlate = null; M.plate = [];
  $("#dlg").close(); render();
  setSave(`Logged ${items.length} ${items.length === 1 ? "food" : "foods"}`);
}
// The + on a result adds it at the amount it was last logged, or its listed serving, without opening it.
function quickPlate(btn) {
  const f = M?.list?.[+btn.dataset.i]; if (!f) return;
  const q = f.lastQty || 1;
  if (f.kcal * q > ENTRY_KCAL_MAX) { setSave("That amount looks too large. Open the food to adjust it."); return; }
  plateAdd(f, q);
  btn.innerHTML = ICONS.check; btn.classList.add("done");
  setTimeout(() => { if (btn.isConnected) { btn.innerHTML = ICONS.plus; btn.classList.remove("done"); } }, 900);
}
document.addEventListener("close", ev => {
  if (ev.target.id !== "dlg") return;
  editing = null;
  if (!M?.plate?.length) return;
  const n = M.plate.length;
  setSave(`${n} ${n === 1 ? "food is" : "foods are"} still on your plate for ${mealsOff() ? "this day" : M.meal}. Open Add to log ${n === 1 ? "it" : "them"}.`);
}, true);

/* Nutrition label scanner */
function loadOCR() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return ocrLoad || (ocrLoad = new Promise((res, rej) => { const s = document.createElement("script"); s.src = OCR.script; s.integrity = OCR.scriptIntegrity; s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer"; s.onload = () => res(window.Tesseract); s.onerror = () => { ocrLoad = null; s.remove(); rej(new Error("ocr")); }; document.head.append(s); }));
}
// Nutrient names on labels in the languages the label reader supports, for labels that are not in English.
const LABEL_WORDS = {
  fat: "fett|matières grasses|matieres grasses|lipides|grasas|grassi|gorduras?|lípidos|lipidos|vet|tłuszcz|tluszcz",
  sat: "gesättigt|gesattigt|saturés|satures|saturad|saturi|saturados|verzadigd|mättat|mattat|nasycone",
  carb: "kohlenhydrate|glucides|hidratos de carbono|carboidrati|carboidratos|koolhydraten|kolhydrat|węglowodany|weglowodany",
  sugar: "zucker|sucres|azúcares|azucares|zuccheri|açúcares|acucares|suikers|sockerarter|socker|cukry",
  fiber: "ballaststoffe|fibres alimentaires|fibres|fibra alimentaria|fibra|fibre|vezels|kostfiber|błonnik|blonnik",
  protein: "eiweiß|eiweiss|protéines|proteines|proteínas|proteinas|proteine|eiwitten|eiwit|białko|bialko",
  salt: "salz|sel|sal|sale|zout|salt|sól|sol"
};
const LABEL_NUM = "([\\dOolI]+(?:[.,]\\d+)?)";
function parseLabel(raw) {
  const text = String(raw || "").replace(/[|]/g, " ").replace(/\r/g, ""), lines = text.split("\n");
  const fix = s => { const v = String(s).replace(/[Oo]/g, "0").replace(/[lI]/g, "1"); return Number(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(v) ? v.replace(/,/g, "") : v.replace(/,/g, ".")); };
  const grab = (re, line = false) => { for (const l of line ? lines : [text]) { const m = l.match(re); if (m) { const v = fix(m[1]); if (Number.isFinite(v)) return v; } } return null; };
  const unitFix = (v, u) => v == null ? null : /^mcg|^ug|^µg/i.test(u || "") ? v / 1000 : /^g/i.test(u || "") ? v * 1000 : v;
  const mg = re => { const m = text.match(re); return m ? unitFix(fix(m[1]), m[2]) : null; };
  const out = {
    serv: (text.match(/serving size[:\s]*([^\n]{1,32})/i)?.[1] || "1 serving").trim(),
    kcal: grab(/calories(?!\s*from)[^\d\n]{0,12}(\d{1,3},\d{3}|[\dOo]{1,4})/i, true) ?? grab(/^\s*calories\s*\n\s*(\d{1,3},\d{3}|\d{1,4})\s*$/im) ?? grab(/energy[^\n]*?([\d]{1,4})\s*kcal/i, true),
    f: grab(/total\s*fat[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/i, true) ?? grab(/^\s*fat[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/im, true),
    c: grab(/(?:total\s*)?carb[a-z.]*[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/i, true),
    p: grab(/protein[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/i, true)
  };
  const n = {
    fiber: grab(/fib(?:er|re)[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/i, true),
    sugar: grab(/(?:total\s*)?sugars?[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/i, true),
    addsugar: grab(/([\dOolI]+(?:[.,]\d+)?)\s*g\s*(?:of\s*)?added\s*sugars?/i, true),
    satfat: grab(/sat(?:urated)?\.?\s*fat[^\d\n]{0,6}([\dOolI]+(?:[.,]\d+)?)\s*g/i, true),
    sodium: mg(/sodium[^\d\n]{0,6}([\d,.]+)\s*(mg|g)/i),
    chol: mg(/cholest[a-z.]*[^\d\n]{0,6}([\d,.]+)\s*(mg|g)/i),
    potassium: mg(/potassium[^\d\n]{0,6}([\d,.]+)\s*(mg|g)/i),
    calcium: mg(/calcium[^\d\n]{0,6}([\d,.]+)\s*(mg|g)/i),
    iron: mg(/iron[^\d\n]{0,6}([\d,.]+)\s*(mg|g)/i)
  };
  const vd = text.match(/vitamin\s*d[^\d\n]{0,6}([\d.,]+)\s*(mcg|ug|µg)/i);
  if (vd) { const v = fix(vd[1]); if (Number.isFinite(v)) n.vitd = v; }
  // Other languages: European labels list values per 100 g, name nutrients in their own language, and give salt, not sodium.
  const word = (k, after = "") => new RegExp(`^\\s*(?:[-–•]\\s*)?(?:(?:davon|dont|de los cuales|de las cuales|di cui|dos quais|das quais|waarvan|varav|w tym)\\s*:?\\s*)?(?:${LABEL_WORDS[k]})${after}[^\\d\\n]{0,24}${LABEL_NUM}\\s*g`, "im");
  const notSat = l => !new RegExp(LABEL_WORDS.sat, "i").test(l);
  const lineGrab = (re, ok = () => true) => { for (const l of lines) { if (!ok(l)) continue; const m = l.match(re); if (m) { const v = fix(m[1]); if (Number.isFinite(v)) return v; } } return null; };
  out.kcal ??= lineGrab(/(\d{1,4})\s*kcal/i);
  if (out.kcal == null) { const kj = lineGrab(/(\d{1,5})\s*kJ\b/i); if (kj != null) out.kcal = Math.round(kj / 4.184); }
  out.f ??= lineGrab(word("fat"), notSat);
  out.c ??= lineGrab(word("carb"));
  out.p ??= lineGrab(word("protein"));
  n.satfat ??= lineGrab(new RegExp(`(?:${LABEL_WORDS.sat})[^\\d\\n]{0,24}${LABEL_NUM}\\s*g`, "i"));
  n.sugar ??= lineGrab(word("sugar"));
  n.fiber ??= lineGrab(word("fiber"));
  if (n.sodium == null) { const salt = lineGrab(word("salt")); if (salt != null) n.sodium = Math.round(salt * 400); }
  if (!/serving size/i.test(text) && /(?:per|pro|pour|por|je|för|na|in)\s*100\s*g/i.test(text)) out.serv = "100 g";
  else if (!/serving size/i.test(text) && /(?:per|pro|pour|por|je|för|na|in)\s*100\s*ml/i.test(text)) out.serv = "100 ml";
  for (const k in n) if (n[k] == null) delete n[k];
  out.n = Object.keys(n).length ? n : undefined;
  return out;
}
function labelBody() {
  const s = M.label || {};
  return `<p class="muted" style="margin:0">Take a straight, well-lit photo of the Nutrition Facts panel. Tare reads it on this phone and lets you review every value.</p><label style="max-width:260px">Label language<select id="labelLang">${LABEL_LANGS.map(([v, l]) => opt(v, l, labelLang())).join("")}</select></label><div><label class="btn primary filebtn" for="labelPhoto">Take label photo</label><input id="labelPhoto" type="file" accept="image/*" capture="environment" hidden></div>${s.msg ? `<p class="${s.err ? "err" : "muted"}" role="status" style="margin:0">${esc(s.msg)}</p>` : ""}`;
}
async function ocrText(file, onProgress) {
  const T = await loadOCR();
  const lang = labelLang(), worker = await T.createWorker(lang, 1, { workerPath: OCR.worker, corePath: OCR.core, langPath: OCR.lang(lang), logger: l => { if (l.status === "recognizing text") onProgress?.(l.progress); } });
  try { const bitmap = await shrinkImage(file, 1800), { data } = await worker.recognize(bitmap); return data.text; }
  finally { try { await worker.terminate(); } catch (e) {} }
}
async function readLabel(file) {
  M.label = { msg: "Preparing the label reader. The first use downloads about 15 MB." }; renderDlg();
  try {
    const text = await ocrText(file, pct => { const el = $("#dlg [role=status]"); if (el) el.textContent = `Reading the label: ${Math.round(pct * 100)}%`; }), parsed = parseLabel(text);
    if (!M) return;
    if (parsed.kcal == null && parsed.p == null && parsed.c == null && parsed.f == null) { M.label = { err: true, msg: "Tare could not find nutrition values. Retake it straight on with less glare." }; renderDlg(); return; }
    M.prefill = { ...parsed, fromLabel: true }; M.label = null; M.tab = "custom"; renderDlg();
  } catch (e) { if (M) { M.label = { err: true, msg: "The label reader could not run. Connect to the internet once, then try again." }; renderDlg(); } }
}
function shrinkImage(file, max) {
  return new Promise((res, rej) => { const url = URL.createObjectURL(file), img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c); }; img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("image")); }; img.src = url; });
}
/* Serving amount scaling */
const SERVING_UNITS = { g: 1, ml: 1, oz: 28.3495 };
let servState = null;
function parseServing(text) {
  const hits = [...String(text || "").matchAll(/(\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)\s*(kg|grams?|g|ml|l|oz)\b/gi)].map(m => {
    const raw = m[1], v = Number(/^\d{1,3}(,\d{3})+/.test(raw) ? raw.replace(/,/g, "") : raw.replace(",", ".")), u = m[2].toLowerCase();
    if (u === "kg") return { amt: v * 1000, unit: "g" };
    if (u === "l") return { amt: v * 1000, unit: "ml" };
    return { amt: v, unit: u.startsWith("g") ? "g" : u };
  }).filter(x => x.amt > 0);
  // A weight in closing parentheses is the total: "6 cracker 1 cracker = 6.5g (39 g)".
  if (hits.length > 1 && /\(\s*[\d.,]+\s*(g|ml)\s*\)\s*$/i.test(String(text))) return hits[hits.length - 1];
  return hits.find(x => x.unit !== "oz") || hits[0] || null;
}
const servIds = () => $("#sserv") ? { s: "#sserv", k: "#sk", p: "#sp", c: "#sc", f: "#sf" } : $("#cserv") ? { s: "#cserv", k: "#ck", p: "#cp", c: "#cc", f: "#cf" } : null;
const servGrams = () => { const a = num($("#servAmt")?.value), u = $("#servUnit")?.value; return a > 0 && SERVING_UNITS[u] ? a * SERVING_UNITS[u] : 0; };
const roundAmount = v => String(+Number(v).toFixed(2));
function readServingBase() {
  const x = servState.ids, n = {};
  document.querySelectorAll("#customMicros input[name^='n-']").forEach(i => { if (i.value !== "") n[i.name] = num(i.value); });
  servState.base = { g: servState.curG || servGrams(), k: num($(x.k).value), p: num($(x.p).value), c: num($(x.c).value), f: num($(x.f).value), n };
}
function initServing() {
  const ids = servIds();
  if (!ids) { servState = null; return; }
  const text = $(ids.s);
  if (!$("#servAmt")) {
    text.type = "hidden";
    const row = document.createElement("span");
    row.className = "servrow";
    row.innerHTML = `<input id="servAmt" type="number" inputmode="decimal" min="0" step="any" placeholder="Amount" aria-label="Serving amount"><select id="servUnit" aria-label="Serving unit"><option value="g">g</option><option value="ml">ml</option><option value="oz">oz</option></select>`;
    text.after(row);
    for (const key of ["k", "p", "c", "f"]) $(ids[key]).dataset.servMacro = "1";
  }
  const parsed = parseServing(text.value);
  $("#servAmt").value = parsed ? roundAmount(parsed.amt) : "";
  $("#servAmt").placeholder = parsed ? "Amount" : (text.value || "Amount");
  $("#servUnit").value = parsed?.unit || (amtUnit() === "oz" ? "oz" : "g");
  const startG = parsed ? parsed.amt * SERVING_UNITS[parsed.unit] : 0;
  servState = { ids, origG: startG, curG: startG, base: null };
  readServingBase();
  mountFormMicros();
}
function applyServingAmount() {
  if (!servState) return;
  const g = servGrams(), x = servState.ids;
  if (!(g > 0)) return;
  servState.curG = g;
  $(x.s).value = `${roundAmount($("#servAmt").value)} ${$("#servUnit").value}`;
  if (!servState.origG) servState.origG = g;
  if (!servState.base.g) { servState.base.g = g; return; }
  const factor = g / servState.base.g, b = servState.base, filled = id => $(id).value !== "";
  if (filled(x.k)) $(x.k).value = Math.round(b.k * factor);
  for (const key of ["p", "c", "f"]) if (filled(x[key])) $(x[key]).value = +(b[key] * factor).toFixed(1);
  if (b.n) document.querySelectorAll("#customMicros input[name^='n-']").forEach(i => { if (i.value !== "" && b.n[i.name] != null) i.value = +(b.n[i.name] * factor).toFixed(2); });
}
function changeServingUnit(el) {
  if (!servState) return;
  const amt = $("#servAmt");
  if (servState.curG > 0 && amt.value !== "") {
    amt.value = roundAmount(servState.curG / SERVING_UNITS[el.value]);
    $(servState.ids.s).value = `${amt.value} ${el.value}`;
  }
}
function scaledMicros(n) {
  if (!n) return n;
  return servState?.origG > 0 && servState.curG > 0 ? scaleN(n, servState.curG / servState.origG) : n;
}
// On the scan form, calories to eat set the servings eaten, even after the serving size or calories change.
function syncEat() {
  const per = num($("#sk")?.value), want = num($("#seat")?.value);
  if (per > 0 && want > 0 && $("#sqty")) $("#sqty").value = +(want / per).toFixed(3);
  updateEatInfo();
}
// Total weight and calories for the servings entered on the scan form.
function updateEatInfo() {
  const el = $("#seatInfo"); if (!el) return;
  const q = num($("#sqty")?.value), per = num($("#sk")?.value), amt = num($("#servAmt")?.value), u = $("#servUnit")?.value;
  if (!(q > 0)) { el.textContent = ""; return; }
  const weight = amt > 0 && u ? weightText(q * amt * (u === "oz" ? SERVING_UNITS.oz : 1), u === "ml" ? "ml" : "g") : "";
  el.innerHTML = `${weight ? `<b class="weighout">${esc(weight)}</b> · ` : ""}${+q.toFixed(2)} ${q === 1 ? "serving" : "servings"}${per > 0 ? ` · ${fmt(per * q)} kcal` : ""}${!weight && num($("#seat")?.value) > 0 ? ". Add the serving size in g or ml to see the weight." : ""}`;
}
function afterDlg() {
  fillLabelPrefill();
  initServing();
  updateEatInfo();
  fitAddTabs();
}
// The six add methods sit in one row when they fit, and two rows of three when they do not.
function fitAddTabs() {
  const seg = $("#dlg .seg.addtabs"); if (!seg) return;
  seg.classList.remove("rows");
  if (seg.scrollWidth > seg.clientWidth + 1) seg.classList.add("rows");
}
function fillLabelPrefill() {
  if (M?.tab !== "custom" || !M.prefill) return;
  const f = M.prefill, set = (id, v) => { const el = $(id); if (el && v != null) el.value = v; };
  if (f.name != null) set("#cname", String(f.name).slice(0, 80));
  set("#cserv", String(f.serv).slice(0, 40)); set("#ck", f.kcal); set("#cp", f.p); set("#cc", f.c); set("#cf", f.f);
  const form = $("[data-form=custom]");
  if (f.fromLabel && form && !$("#labelNote")) { const note = document.createElement("p"); note.id = "labelNote"; note.className = "warn full"; note.style.margin = "0"; note.textContent = "Read from your photo. Check every value against the label, then name the food."; form.prepend(note); }
  $("#cname")?.focus();
}

/* Recipes */
function recipeTotals(r) { const t = { kcal: 0, p: 0, c: 0, f: 0, n: {} }; for (const i of r.items) { for (const k of ["kcal", "p", "c", "f"]) t[k] += i.food[k] * i.qty; if (i.food.n) for (const k in i.food.n) t.n[k] = (t.n[k] || 0) + i.food.n[k] * i.qty; } return t; }
function recipeTotalText(r) {
  const t = recipeTotals(r), s = Math.max(.1, num(r.servings, 1)), g = num(r.cooked) / s;
  return `Per serving${g > 0 ? ` (${fmt(g)} g)` : ""}: ${fmt(t.kcal / s)} kcal · ${Math.round(t.p / s)}P ${Math.round(t.c / s)}C ${Math.round(t.f / s)}F`;
}
function recipeResults(r) {
  const q = r.q.trim(), found = q ? rankFoods(q).filter(f => !f.recipe).slice(0, 8) : [];
  M.recipeFound = found;
  return found.length ? `<div class="results">${found.map((f, i) => `<button type="button" class="result" data-pro="ringadd" data-i="${i}"><span class="fooditem">${foodIcon(f.name)}<span><b>${highlightName(f.name, q)}</b><small>${esc(f.serv)}</small></span></span><span class="mono">${fmt(f.kcal)}</span></button>`).join("")}</div>` : "";
}
function recipeBody() {
  const r = M.recipe || (M.recipe = { name: "", servings: 4, q: "", items: [] }), t = recipeTotals(r), s = Math.max(.1, num(r.servings, 1));
  return `<div class="form recipehead"><label>Recipe name<input id="rname" maxlength="70" value="${esc(r.name)}" placeholder="Turkey chili"></label><label>Servings made<input id="rserv" type="number" inputmode="decimal" min="0.5" step="any" value="${esc(r.servings)}"></label><label class="full">Cooked weight (g), optional<input id="rcooked" type="number" inputmode="decimal" min="1" step="any" value="${esc(r.cooked || "")}" placeholder="Finished weight, to log by grams"></label><label class="full">Directions, optional<textarea id="rsteps" rows="3" maxlength="${STEPS_MAX}" placeholder="Steps to make it">${esc(r.steps || "")}</textarea></label></div>
  ${recipeImportHTML()}
  <input id="rq" type="search" placeholder="Add an ingredient" aria-label="Add an ingredient" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" value="${esc(r.q)}">
  <div id="rRes">${recipeResults(r)}</div>
  ${r.items.length ? `<div class="stack" style="gap:6px">${r.items.map((it, i) => `<div class="chooser" style="grid-template-columns:76px minmax(0,1fr) auto"><input aria-label="Amount of ${esc(it.food.name)}" data-ring="${i}" type="text" inputmode="decimal" min="0.05" step="any" value="${it.qty}"><span><b>${esc(it.food.name)}</b><br><small class="muted">${it.food.db ? "× 100 g" : esc(it.food.serv)}</small></span><button type="button" class="iconbtn quiet" data-pro="ringdel" data-i="${i}" aria-label="Remove ${esc(it.food.name)}">${ICONS.close}</button></div>`).join("")}</div><p class="mono muted" id="rTotal" style="margin:0">${recipeTotalText(r)}</p><p class="err" id="rErr" hidden></p><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primary" data-pro="rsave" data-add="1">Save and add 1 serving</button><button type="button" class="btn" data-pro="rsave">${r.editingName ? "Save changes" : "Save recipe"}</button></div>` : `<p class="muted" style="margin:0">Search above to add your first ingredient.</p>`}`;
}
function saveRecipe(addIt) {
  const r = M.recipe, name = String(r.name).trim(), s = num(r.servings), err = $("#rErr");
  if (!name || !(s > 0)) { if (err) { err.textContent = "Add a recipe name and a serving count."; err.hidden = false; } return; }
  const t = recipeTotals(r), n = {}; for (const k in t.n) n[k] = +(t.n[k] / s).toFixed(2);
  if (Math.round(t.kcal / s) > ENTRY_KCAL_MAX) { if (err) { err.textContent = "That amount looks too large. Check the ingredients or servings and try again."; err.hidden = false; } return; }
  const cooked = num(r.cooked), food = { name: name.slice(0, 80), serv: cooked > 0 ? `1 serving (${+(cooked / s).toFixed(cooked / s >= 10 ? 0 : 1)} g)` : "1 serving", kcal: Math.round(t.kcal / s), p: +(t.p / s).toFixed(1), c: +(t.c / s).toFixed(1), f: +(t.f / s).toFixed(1), recipe: true, ...(Object.keys(n).length ? { n } : {}), ...(String(r.steps || "").trim() ? { steps: String(r.steps).trim().slice(0, STEPS_MAX) } : {}), servings: s, items: r.items.filter(i => i.qty > 0).slice(0, 80).map(i => ({ food: slimFood(i.food), qty: +num(i.qty).toFixed(3) })) };
  const oldName = r.editingName;
  S.custom = [food, ...S.custom.filter(c => (c.barcode || c.name !== food.name) && (!oldName || c.name !== oldName))].slice(0, 300); touch();
  if (addIt) addEntry(food, 1);
  $("#dlg").close(); render();
  if (oldName && !addIt) setSave(`Saved ${food.name}`);
}

/* Micronutrient details */
const MICRO_LIMITS = new Set(MICROS.filter(m => m.limit).map(m => m.k));
const microAmount = (v, m) => `${v >= 100 ? fmt(v) : v >= 10 ? Math.round(v) : v >= 1 ? +v.toFixed(1) : +v.toFixed(2)} ${m.u}`;
// A nutrient's goal: your own floor, target, and ceiling if you set them, else the default for your sex.
function nutrientGoal(k) {
  const m = MICRO_BY_KEY[k], own = S.profile?.ngoals?.[k], sex = S.profile?.sex === "f" ? 1 : 0;
  if (own) return own;
  return m?.limit ? { hi: m.limit[sex] } : m?.goal ? { tgt: m.goal[sex] } : {};
}
function goalState(v, g) {
  const ref = g.tgt || g.hi || g.lo || 0;
  return { ref, pct: ref ? v / ref * 100 : 0, over: g.hi != null && v > g.hi, low: g.lo != null && v < g.lo, limit: !g.tgt && g.hi != null };
}
// With foods given (the Log card), a nutrient with intake opens to show which of the day's foods supplied it.
let microSrc = null;
function microRows(values, onlyKeys, foods) {
  let grp = "";
  return MICROS.filter(m => !onlyKeys || onlyKeys.includes(m.k)).map(m => {
    const v = values[m.k], has = v != null, g = goalState(has ? v : 0, nutrientGoal(m.k));
    const head = !onlyKeys && m.grp !== grp ? `<h3 class="microgrp">${esc(grp = m.grp)}</h3>` : "";
    const inner = `<span>${m.label}</span><b>${has ? microAmount(v, m) : "–"}</b><em>${has && g.ref ? Math.round(g.pct) + "%" : ""}</em>${g.ref ? `<div class="bar"><i style="width:${clamp(g.pct, 0, 100)}%;background:var(${g.over ? "--bad" : g.limit ? "--fat" : "--carbs"})"></i></div>` : ""}`;
    if (!foods || !(v > 0)) return `${head}<div class="microrow">${inner}</div>`;
    const open = microSrc === m.k;
    return `${head}<button type="button" class="microrow microbtn" data-pro="microsrc" data-k="${m.k}" aria-expanded="${open}">${inner}</button>${open ? microSources(foods, m, v) : ""}`;
  }).join("");
}
function microSources(foods, m, total) {
  const rows = foods.filter(e => num(e.n?.[m.k]) > 0).map(e => ({ name: e.name, v: num(e.n[m.k]) })).sort((a, b) => b.v - a.v);
  return `<div class="microsrc" role="list" aria-label="Foods that supplied ${esc(m.label)}">${rows.map(r => `<div role="listitem"><span>${esc(r.name)}</span><b>${microAmount(r.v, m)}</b><em>${Math.round(r.v / total * 100)}%</em></div>`).join("")}</div>`;
}
function setMicroPanel(selector, n, factor = 1) {
  const host = $(selector); if (!host) return;
  const open = !!host.querySelector("details")?.open, values = n ? scaleN(n, factor) : {}, count = Object.keys(values).length;
  host.innerHTML = count
    ? `<details class="micropanel" ${open ? "open" : ""}><summary>Micronutrients <span>${count} listed</span></summary><div class="microlist">${microRows(values, MICROS.filter(m => values[m.k] != null).map(m => m.k))}</div><p>Percentages are of your nutrient goals.</p></details>`
    : `<p class="micronone">No micronutrient data for this food.</p>`;
}
function currentFormMicros() {
  if ($("#editTotal")) return editing?.perN;
  if ($("#sserv")) { const foods = M?.scan?.food?.bases || [], id = $("#sbasis")?.value; return (foods.find(b => b.id === id) || foods[0])?.n; }
  return M?.prefill?.n;
}
function refreshFormMicros() {
  if (!$("#formMicro")) return;
  const q = num(($("#sqty") || $("#eqty"))?.value, 1) || 1;
  setMicroPanel("#formMicro", scaledMicros(currentFormMicros()), q);
}
function mountFormMicros() {
  if (!$("#sserv") && !$("#editTotal")) return;
  if (!$("#formMicro")) {
    const before = $("#scanWarn") || $("#editTotal") || $("[data-form=custom] .full:last-child");
    if (!before) return;
    const host = document.createElement("div"); host.id = "formMicro"; host.className = "full"; before.before(host);
  }
  refreshFormMicros();
}
let microsExpanded = false;
function microsCard(x) {
  const foods = x.foods || [], withData = foods.filter(e => e.n && Object.keys(e.n).length).length, totals = {};
  for (const e of foods) for (const k in e.n || {}) totals[k] = (totals[k] || 0) + num(e.n[k]);
  const keys = microsExpanded ? null : ["fiber", "sugar", "satfat", "sodium"];
  const note = !foods.length ? "Log food to see micronutrients." : !withData ? `None of ${cursor === today() ? "today's" : "this day's"} foods include micronutrient data. USDA foods, scanned products, and labels usually do.` : withData < foods.length ? `Based on ${withData} of ${foods.length} foods, so true totals may be higher.` : `Based on all ${foods.length} foods.`;
  return `<section class="card microcard"><div class="mealtitle"><h2>Micronutrients</h2><button class="link" data-pro="ngoals">Goals</button><button class="link" data-pro="microtoggle" aria-expanded="${microsExpanded}">${microsExpanded ? "Show less" : "Show all"}</button></div><div class="microlist">${microRows(totals, keys, foods)}</div><p class="micronote">${esc(note)}</p></section>`;
}

/* Share a saved food or recipe as a link. Its details travel in the part of the link after #, which browsers
   never send to a server, so sharing does not go through any service. */
const savedFood = name => S.custom.find(c => c.name === name);
const toB64 = text => btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64 = code => new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0)));
async function shareFood() {
  const f = savedFood(M?.sel?.name); if (!f) return;
  const slim = { ...f, ...(f.items ? { items: f.items.map(i => ({ food: (({ n, ...x }) => x)(i.food), qty: i.qty })) } : {}) };
  const url = `${location.origin}${location.pathname}#share=${toB64(JSON.stringify({ v: 1, food: slim }))}`, what = f.recipe ? "recipe" : "food";
  try {
    if (navigator.share) { await navigator.share({ title: f.name, text: `${f.name} in Tare`, url }); return; }
    await navigator.clipboard.writeText(url); setSave(`Link to this ${what} copied`);
  } catch (e) { if (e?.name !== "AbortError") setSave("Could not share. Copy the link from the address bar instead."); }
}
let sharedFood = null;
function openSharedFromLink() {
  const m = location.hash.match(/^#share=(.*)$/s); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  const code = m[1].replace(/=+$/, "");
  try { if (!/^[A-Za-z0-9_-]{4,60000}$/.test(code)) throw new Error("link"); const x = JSON.parse(fromB64(code)); sharedFood = x?.v === 1 ? cleanCustom([x.food])[0] : null; } catch (e) { sharedFood = null; }
  if (!sharedFood) { setSave("That shared link is not a Tare food or recipe."); return; }
  const f = sharedFood, have = savedFood(f.name), what = f.recipe ? "recipe" : "food";
  M = null;
  $("#dlg").setAttribute("aria-label", `Shared ${what}`);
  $("#dlg").innerHTML = `<div class="dlgwrap"><div class="dlghead"><div class="mealhead"><div class="titlebox"><h2>Shared ${what}</h2></div></div>${closeButton()}</div><div class="dlgbody stack"><p style="margin:0"><b>${esc(f.name)}</b><br><span class="muted">${esc(f.serv)} · ${fmt(f.kcal)} kcal · ${Math.round(f.p)}P ${Math.round(f.c)}C ${Math.round(f.f)}F</span></p>${f.items?.length ? `<div class="stack" style="gap:2px"><b style="font-size:13px">${f.items.length} ingredients</b>${f.items.map(i => `<span class="muted" style="font-size:13px">${esc(+i.qty.toFixed(2))} × ${esc(i.food.serv)} ${esc(i.food.name)}</span>`).join("")}</div>` : ""}<p class="muted" style="margin:0;font-size:13px">${have ? `You already have a ${what} with this name. Saving replaces it.` : `Save it to My foods to log it like your own.`}${S.demo ? " You are viewing example data, so set up your plan first to keep it." : ""}</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-pro="sharedsave">Save to My foods</button><button class="btn" data-act="close">Not now</button></div></div></div>`;
  if (!$("#dlg").open) $("#dlg").showModal();
}
addEventListener("DOMContentLoaded", openSharedFromLink);
addEventListener("hashchange", openSharedFromLink);

/* Nutrient goals and pins. Each nutrient can have a floor, target, and ceiling; up to 4 can be pinned to Log. */
const PIN_MAX = 4;
const pinned = () => (S.profile?.pins || []).filter(k => MICRO_BY_KEY[k]);
function cleanNutrientGoals(x) {
  if (!x || typeof x !== "object") return undefined;
  const out = {};
  for (const m of MICROS) {
    const g = x[m.k]; if (!g || typeof g !== "object") continue;
    const o = {}; for (const b of ["lo", "tgt", "hi"]) if (Number(g[b]) > 0) o[b] = safeNumber(g[b], 0, 100000);
    out[m.k] = o;
  }
  return Object.keys(out).length ? out : undefined;
}
function openNutrientGoals() {
  const own = S.profile.ngoals || {}, pins = pinned(), sex = S.profile.sex === "f" ? 1 : 0;
  M = null;
  let grp = "";
  const rows = MICROS.map(m => {
    const def = m.limit ? { hi: m.limit[sex] } : m.goal ? { tgt: m.goal[sex] } : {}, g = own[m.k] || def, v = b => g[b] != null ? +g[b] : "";
    const head = m.grp !== grp ? `<h3 class="microgrp">${esc(grp = m.grp)}</h3>` : "";
    return `${head}<fieldset class="ngoal" data-k="${m.k}"><legend>${esc(m.label)} <span class="muted">${esc(m.u)}</span></legend><label class="pin"><input type="checkbox" name="pin-${m.k}" ${pins.includes(m.k) ? "checked" : ""}>Pin</label>${["lo", "tgt", "hi"].map((b, i) => `<label>${["Floor", "Target", "Ceiling"][i]}<input name="${b}-${m.k}" type="number" min="0" step="any" inputmode="decimal" value="${v(b)}"></label>`).join("")}</fieldset>`;
  }).join("");
  $("#dlg").setAttribute("aria-label", "Nutrient goals");
  $("#dlg").innerHTML = `<div class="dlgwrap"><div class="dlghead"><div class="mealhead"><div class="titlebox"><h2>Nutrient goals</h2></div></div>${closeButton()}</div><div class="dlgbody"><form class="stack" data-form="ngoals"><p class="muted" style="margin:0;font-size:13px">Defaults are adult recommended intakes for your sex, with ceilings for nutrients to limit. Set a floor, target, or ceiling to match your plan or a clinician's advice, and leave a box empty for no limit there. Pin up to ${PIN_MAX} nutrients to show them beside your macros on Log.</p>${rows}<p class="err" id="ngoalErr" hidden></p><div class="ngoalactions"><button class="btn primary">Save goals</button><button type="button" class="btn" data-pro="ngoalreset">Reset to defaults</button></div></form></div></div>`;
  if (!$("#dlg").open) $("#dlg").showModal();
}
function saveNutrientGoals(form) {
  const d = new FormData(form), sex = S.profile.sex === "f" ? 1 : 0, out = {}, pins = [];
  for (const m of MICROS) {
    const def = m.limit ? { hi: m.limit[sex] } : m.goal ? { tgt: m.goal[sex] } : {}, g = {};
    for (const b of ["lo", "tgt", "hi"]) { const v = num(d.get(`${b}-${m.k}`)); if (v > 0) g[b] = v; }
    if (g.lo && g.hi && g.lo > g.hi) { const err = $("#ngoalErr"); err.textContent = `${m.label}: the floor is above the ceiling.`; err.hidden = false; form.querySelector(`[name=lo-${m.k}]`).focus(); return; }
    if (JSON.stringify(g) !== JSON.stringify(def)) out[m.k] = g;
    if (d.get(`pin-${m.k}`)) pins.push(m.k);
  }
  if (pins.length > PIN_MAX) { const err = $("#ngoalErr"); err.textContent = `Pin up to ${PIN_MAX} nutrients.`; err.hidden = false; return; }
  if (Object.keys(out).length) S.profile.ngoals = out; else delete S.profile.ngoals;
  if (pins.length) S.profile.pins = pins; else delete S.profile.pins;
  touch(); $("#dlg").close(); render(); setSave("Nutrient goals saved");
}
function pinnedColumns(foods) {
  return pinned().map(k => {
    const m = MICRO_BY_KEY[k], v = foods.reduce((a, e) => a + num(e.n?.[k]), 0), g = goalState(v, nutrientGoal(k));
    return `<div class="macrocol"><span>${esc(m.label)}</span><b>${microAmount(v, m).replace(` ${m.u}`, "")}<small>${g.ref ? ` / ${microAmount(g.ref, m)}` : ` ${m.u}`}</small></b>${g.ref ? `<div class="bar"><i style="width:${clamp(g.pct, 0, 100)}%;background:var(${g.over ? "--bad" : g.limit ? "--fat" : "--carbs"})"></i></div>` : ""}</div>`;
  }).join("");
}

/* Manual macro goals */
function openGoals() {
  const p = S.profile, g = p.plan || {}, off = coachingOff(), manual = p.mode === "manual";
  M = { meal: "Goals", tab: "goals", q: "", sel: null, scan: { state: "idle" } };
  $("#dlg").setAttribute("aria-label", "Macro goals");
  const value = v => g.kcal ? v : "";
  $("#dlg").innerHTML = `<div class="dlgwrap"><div class="dlghead"><div class="mealhead"><h2>Macro goals</h2></div>${closeButton()}</div><div class="dlgbody"><form class="form" data-form="goals">
  <div class="full trio"><label>Protein (g)<input id="gp" name="p" type="number" inputmode="numeric" min="0" max="500" step="any" required value="${value(g.p)}"></label>
  <label>Carbs (g)<input id="gc" name="c" type="number" inputmode="numeric" min="0" max="1000" step="any" required value="${value(g.c)}"></label>
  <label>Fat (g)<input id="gf" name="f" type="number" inputmode="numeric" min="0" max="400" step="any" required value="${value(g.f)}"></label></div>
  <div class="goaltotal full"><span>Daily calories</span><b id="gKcal">0</b></div>
  ${off || manual ? "" : `<p class="warn full" style="margin:0">Saving switches coaching to Manual, so weekly check-ins will stop changing your targets. You can return to the coach here anytime.</p>`}
  <p class="err full" id="goalErr" hidden></p>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary">Save goals</button>${manual ? `<button type="button" class="btn" data-pro="goalscoach">Use coach targets</button>` : ""}${off && p.useTargets ? `<button type="button" class="btn danger" data-pro="goalsclear">Remove goals</button>` : ""}</div></form></div></div>`;
  $("#dlg").showModal();
  updateGoalTotal();
}
const goalCalories = () => Math.round(num($("#gp")?.value) * 4 + num($("#gc")?.value) * 4 + num($("#gf")?.value) * 9);
function updateGoalTotal() { const el = $("#gKcal"); if (el) el.textContent = fmt(goalCalories()); }
function saveGoals(d) {
  const p = S.profile, manual = { p: Math.round(num(d.get("p"))), c: Math.round(num(d.get("c"))), f: Math.round(num(d.get("f"))) };
  manual.kcal = manual.p * 4 + manual.c * 4 + manual.f * 9;
  if (manual.kcal < 800) { const err = $("#goalErr"); err.textContent = "These goals add up to under 800 calories. Raise at least one macro."; err.hidden = false; return; }
  p.manual = manual;
  if (coachingOff()) { p.useTargets = true; p.plan = trackingPlan(); }
  else { if (p.mode !== "manual") p.lastCoachMode = p.mode || "coached"; p.mode = "manual"; p.plan = targets(); }
  touch(); $("#dlg").close(); render();
}

/* Log dashboard */
const svgIcon = body => `<svg viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const ICONS = {
  back: svgIcon('<path d="m15 18-6-6 6-6"/>'),
  next: svgIcon('<path d="m9 18 6-6-6-6"/>'),
  plus: svgIcon('<path d="M12 5v14M5 12h14"/>'),
  scan: svgIcon('<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M8 8v8M12 8v8M16 8v8"/>'),
  copy: svgIcon('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V6a2 2 0 0 1 2-2h9v1"/>'),
  close: svgIcon('<path d="M18 6 6 18M6 6l12 12"/>'),
  up: svgIcon('<path d="m6 15 6-6 6 6"/>'),
  down: svgIcon('<path d="m6 9 6 6 6-6"/>'),
  heart: svgIcon('<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>'),
  repeat: svgIcon('<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4"/>'),
  lock: svgIcon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  unlock: svgIcon('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2"/>'),
  check: svgIcon('<path d="m5 12.5 4.5 4.5L19 7.5"/>')
};
// Back, forward, and close are round buttons kept on the right edge of the screen.
const closeButton = () => `<button type="button" class="edgebtn dlgclose" data-act="close" aria-label="Close">${ICONS.close}</button>`;
function dateHeader(step, unitLabel) {
  const isToday = cursor === today(), atEnd = cursor >= maxDay();
  return `<div class="today-head"><div class="titlebox"><h1>${esc(long(cursor))}</h1>${isToday ? "" : `<button type="button" class="link backtoday" data-pro="gotoday">Back to today</button>`}</div><div class="weeknav"><button type="button" class="edgebtn" data-act="day" data-n="${-step}" aria-label="Previous ${unitLabel}">${ICONS.back}</button><button type="button" class="edgebtn" data-act="day" data-n="${step}" aria-label="Next ${unitLabel}" ${atEnd ? "disabled" : ""}>${ICONS.next}</button></div></div>`;
}
function dayChip(d) {
  const g = dayPlan(d), kcal = totals(d).kcal, r = 13, len = 2 * Math.PI * r, pct = g.kcal ? Math.min(1, kcal / g.kcal) : kcal > 0 ? 1 : 0, over = g.kcal && kcal > g.kcal * 1.05, date = parse(d), future = d > lastDay();
  return `<button class="daychip" data-pro="goday" data-d="${d}" ${d === cursor ? 'aria-current="date"' : ""} ${future ? "disabled" : ""} aria-label="${esc(date.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }))}"><span>${DAY_NAMES[date.getDay()].slice(0, 1)}</span><span class="daywrap"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="${r}" fill="none" stroke="var(--raised)" stroke-width="3"/>${pct ? `<circle cx="16" cy="16" r="${r}" fill="none" stroke="var(${over ? "--bad" : "--ink"})" stroke-width="3" stroke-linecap="round" stroke-dasharray="${(pct * len).toFixed(1)} ${len.toFixed(1)}"/>` : ""}</svg><b>${date.getDate()}</b></span></button>`;
}
function macroColumn(name, value, goal, color, forceConsumed = false) {
  const pct = goal ? clamp(value / goal * 100, 0, 100) : 0, consumed = forceConsumed || !!S.profile?.showConsumed;
  if (!goal || consumed) return `<div class="macrocol"><span>${name}</span><b>${Math.round(value)}<small>${goal ? ` / ${goal} g` : " g"}</small></b>${goal ? `<div class="bar"><i style="width:${pct}%;background:var(${color})"></i></div>` : ""}</div>`;
  const rem = goal - value;
  return `<div class="macrocol"><span>${name}</span><b>${Math.round(Math.abs(rem))}<small>${rem >= 0 ? " g left" : " g over"}</small></b><div class="bar"><i style="width:${pct}%;background:var(${color})"></i></div></div>`;
}
const mealsOff = () => S.profile?.hideMeals === true;
const logStyle = () => !mealsOff() ? "meals" : S.profile?.timeline ? "hours" : "list";
const hourLabel = h => new Date(2000, 0, 1, h).toLocaleTimeString(undefined, { hour: "numeric" });
// The timeline: foods grouped under the hour they were eaten, each hour with its own add button.
function hourGroups(foods, meal) {
  const groups = new Map();
  for (const e of byTime(foods)) { const h = e.t ? +e.t.slice(0, 2) : -1; if (!groups.has(h)) groups.set(h, []); groups.get(h).push(e); }
  return [...groups].sort((a, b) => (a[0] < 0) - (b[0] < 0) || a[0] - b[0]).map(([h, es]) => `<div class="hourhead"><b>${h < 0 ? "No time" : hourLabel(h)}</b><span class="muted">${fmt(es.reduce((a, e) => a + e.kcal, 0))} kcal</span>${h < 0 ? "" : `<button class="iconbtn quiet" data-act="add" data-meal="${meal}" data-at="${pad2(h)}:00" aria-label="Add food at ${hourLabel(h)}">${ICONS.plus}</button>`}</div>${es.map(entryRow).join("")}`).join("");
}
function mealForNow() { const h = new Date().getHours(); return h < 11 ? "Breakfast" : h < 16 ? "Lunch" : h < 21 ? "Dinner" : "Snacks"; }
const byTime = list => list.slice().sort((a, b) => (a.t || "").localeCompare(b.t || ""));
function entryRow(e) {
  return `<div class="entry"><button class="entrymain" data-pro="editentry" data-id="${esc(e.id)}" aria-label="Edit ${esc(e.name)}"><span class="fooditem">${foodIcon(e.name)}<span><b>${esc(e.name)}</b><small>${e.rep ? `<span class="repmark" role="img" aria-label="Added by a repeat">${ICONS.repeat}</span>` : ""}${e.t ? esc(clockLabel(e.t)) + " · " : ""}${e.qty !== 1 ? esc(e.qty) + " × " : ""}${esc(e.serv)} · ${Math.round(e.p)}P ${Math.round(e.c)}C ${Math.round(e.f)}F</small>${e.note ? `<small class="entrynote">${esc(e.note)}</small>` : ""}</span></span></button><span class="entrykcal">${fmt(e.kcal)}</span><button class="iconbtn quiet" data-pro="copyentry" data-id="${esc(e.id)}" aria-label="Copy ${esc(e.name)}">${ICONS.copy}</button><button class="iconbtn quiet" data-act="remove" data-id="${esc(e.id)}" aria-label="Remove ${esc(e.name)}">${ICONS.close}</button></div>`;
}
function flatFoodCard(x) {
  const foods = x.foods, sum = k => foods.reduce((a, e) => a + e[k], 0), meal = mealForNow();
  const paste = clip && clip.type !== "day" ? `<div class="mealtools"><button class="link" data-pro="pasteflat">Paste ${clip.items.length === 1 ? "food" : clip.items.length + " foods"}</button><button class="link" data-pro="pastedates">Paste to dates</button></div>` : "";
  return `<section class="card mealcard"><div class="mealtitle"><div><h2>Food</h2><p>${foods.length ? `${fmt(sum("kcal"))} kcal · ${Math.round(sum("p"))}P ${Math.round(sum("c"))}C ${Math.round(sum("f"))}F` : "Nothing logged"}</p></div><div class="mealactions"><button class="iconbtn soft" data-act="add" data-meal="${meal}" data-tab="scan" aria-label="Scan food">${ICONS.scan}</button><button class="iconbtn add" data-act="add" data-meal="${meal}" aria-label="Add food">${ICONS.plus}</button></div></div>${S.profile?.timeline ? hourGroups(foods, meal) : byTime(foods).map(entryRow).join("")}${paste}</section>`;
}
function weighCard(x, hasWeight) {
  return `<section class="card weighcard"><form class="weigh" data-form="weight"><div><b>Weight</b><span>${hasWeight ? `Trend ${toUser(latestTrend(cursor)).toFixed(1)} ${unit()}` : `Log in ${unit()}`}</span></div><input id="w" name="w" type="number" inputmode="decimal" step="any" min="20" max="1000" aria-label="Weight in ${unit()}" value="${x.w ? toUser(x.w).toFixed(1) : ""}" placeholder="0.0"><button class="btn small">Save</button></form>${dayStatsForm(x)}</section>`;
}
/* Log dashboard cards: their order is yours to set under Plan > Log layout. */
const LOG_CARDS = [["weight", "Weight"], ["water", "Water"], ["fasting", "Fasting timer"], ["micros", "Micronutrients"], ["note", "Day note"]];
function cardOrder() {
  const own = (S.profile?.cards || []).filter(k => LOG_CARDS.some(c => c[0] === k));
  return [...own, ...LOG_CARDS.map(c => c[0]).filter(k => !own.includes(k))];
}
function moveCard(k, step) {
  const o = cardOrder(), i = o.indexOf(k), j = i + step;
  if (i < 0 || j < 0 || j >= o.length) return;
  [o[i], o[j]] = [o[j], o[i]]; S.profile.cards = o; touch(); render();
  $(`[data-pro=cardmove][data-k="${k}"][data-d="${step}"]`)?.focus();
}
function cardOrderHTML() {
  const o = cardOrder(), name = k => LOG_CARDS.find(c => c[0] === k)[1];
  return `<div class="cardorder"><b>Card order beside your food</b>${o.map((k, i) => `<div class="cardrow"><span>${name(k)}</span><button type="button" class="iconbtn quiet" data-pro="cardmove" data-k="${k}" data-d="-1" aria-label="Move ${name(k)} up" ${i === 0 ? "disabled" : ""}>${ICONS.up}</button><button type="button" class="iconbtn quiet" data-pro="cardmove" data-k="${k}" data-d="1" aria-label="Move ${name(k)} down" ${i === o.length - 1 ? "disabled" : ""}>${ICONS.down}</button></div>`).join("")}</div>`;
}
function dayNoteCard(x) {
  const text = x.note || "", open = !!text || noteOpen === cursor;
  return `<section class="card notecard">${open ? `<label class="stack" style="gap:6px"><b>Day note</b><textarea id="dayNote" rows="3" maxlength="1000" placeholder="Sleep, training, travel, how you felt">${esc(text)}</textarea></label>` : `<button type="button" class="link" data-pro="noteopen">Add a note for this day</button>`}</section>`;
}
let noteOpen = "", heroTab = "day";
function logLayoutCard() {
  const theme = S.profile?.theme || "dark", metric = unit() === "kg", wg = metric ? waterGoalMl() : Math.round(waterGoalMl() / 29.5735);
  return `<section class="card stack"><h2>Log layout</h2><label>Food log<select id="logStyle">${opt("meals", "By meal", logStyle())}${opt("list", "One list", logStyle())}${opt("hours", "Timeline by hour", logStyle())}</select></label><p class="muted" style="margin:0;font-size:13px">One list and the timeline hide Breakfast, Lunch, Dinner, and Snacks. The timeline groups foods by the hour you ate them. Switch back anytime and your foods are still sorted by meal.</p><label>Default food unit<select id="amtUnit">${opt("g", "Grams (ml for drinks)", amtUnit())}${opt("oz", "Ounces", amtUnit())}${opt("serv", "Servings", amtUnit())}</select></label><p class="muted" style="margin:0;font-size:13px">The unit selected when you pick a food in search. Foods without a known weight open in servings, and you can still change the unit for any food.</p><label>Appearance<select id="themeMode">${opt("dark", "Dark", theme)}${opt("light", "Light", theme)}${opt("auto", "Match device", theme)}</select></label><label style="display:flex;align-items:center;gap:10px"><input id="netCarbs" type="checkbox" ${S.profile?.netCarbs ? "checked" : ""}>Show net carbs (carbs minus fiber)</label><label style="display:flex;align-items:center;gap:10px"><input id="showWater" type="checkbox" ${waterOn() ? "checked" : ""}>Show the water tracker on Log</label><label id="waterGoalRow" ${waterOn() ? "" : "hidden"}>Daily water goal (${metric ? "ml" : "oz"})<input id="waterGoal" type="number" inputmode="numeric" min="${metric ? 500 : 17}" max="${metric ? 10000 : 338}" step="any" value="${wg}"></label><label style="display:flex;align-items:center;gap:10px"><input id="showFasting" type="checkbox" ${fastingOn() ? "checked" : ""}>Show the fasting timer on Log</label>${cardOrderHTML()}</section>`;
}
function logView() {
  const t = totals(cursor), g = dayPlan(cursor), left = g.kcal - t.kcal, x = peek(cursor), canCopy = !x.foods.some(e => !e.rep) && peek(add(cursor, -1)).foods.length;
  const weekStart = add(cursor, -parse(cursor).getDay()), week = Array.from({ length: 7 }, (_, i) => add(weekStart, i));
  const r = 52, len = 2 * Math.PI * r, pct = g.kcal ? Math.min(1, t.kcal / g.kcal) : 0, hasWeight = weights(cursor).length > 0;
  const tools = dayTools(canCopy), planned = cursor > today(), consumed = !!S.profile?.showConsumed;
  const fiber = x.foods.reduce((a, e) => a + num(e.n?.fiber), 0), useNet = !!S.profile?.netCarbs, carbVal = useNet ? Math.max(0, t.c - fiber) : t.c;
  const tab = heroTab === "balance" && coachingOff() ? "day" : heroTab;
  const heroTabs = `<div class="seg herotabs" role="group" aria-label="Summary view">${[["day", cursor === today() ? "Today" : "Day"], ["week", "Week"], ...(coachingOff() ? [] : [["balance", "Balance"]])].map(([k, l]) => `<button type="button" data-pro="herotab" data-t="${k}" aria-pressed="${tab === k}">${l}</button>`).join("")}</div>`;
  const heroBody = tab === "week" ? weekHeroHTML(week) : tab === "balance" ? balanceHeroHTML() : `
    <div class="herobar">${g.kcal ? `<button class="btn small" data-pro="toggleconsumed" aria-pressed="${consumed}">${consumed ? "Consumed" : "Remaining"}</button>` : "<span></span>"}<button class="btn small herogoals" data-pro="goals">${g.kcal ? "Edit goals" : "Set goals"}</button></div>
    <div class="ringbox"><svg viewBox="0 0 120 120" role="img" aria-label="${fmt(t.kcal)} calories eaten"><circle class="ringtrack" cx="60" cy="60" r="${r}"/>${pct ? `<circle class="ringfill ${left < 0 ? "over" : ""}" cx="60" cy="60" r="${r}" stroke-dasharray="${len.toFixed(1)}" stroke-dashoffset="${(len * (1 - pct)).toFixed(1)}"/>` : ""}</svg><div class="ringtext"><b>${fmt(g.kcal && !consumed ? Math.abs(left) : t.kcal)}</b><span>${!g.kcal ? "calories eaten" : consumed ? `of ${fmt(g.kcal)} kcal` : left >= 0 ? "calories left" : "calories over"}</span></div></div>
    ${g.kcal ? `<div class="calstats"><div><b>${fmt(t.kcal)}</b><span>Eaten</span></div><div><b>${fmt(g.kcal)}</b><span>${esc(dayLabel(cursor))}</span></div></div>${g.rolled ? `<p class="rollnote">${g.rolled > 0 ? `Includes ${fmt(g.rolled)} kcal left over` : `${fmt(-g.rolled)} kcal less, for extra eaten`} earlier this week</p>` : ""}` : ""}
    <div class="macros">${macroColumn("Protein", t.p, g.p, "--protein")}${macroColumn(useNet ? "Net carbs" : "Carbs", carbVal, g.c, "--carbs")}${macroColumn("Fat", t.f, g.f, "--fat")}</div>${pinned().length ? `<div class="macros pins">${pinnedColumns(x.foods)}</div>` : ""}`;
  return `${dateHeader(7, "week")}
  <div class="weekstrip">${week.map(dayChip).join("")}</div>
  ${planned ? `<p class="notice plannote">Planning ahead. Foods you add here count toward this day when it arrives, and stay out of your averages and expenditure estimate until then.</p>` : ""}
  <div class="dash"><div class="dash-side"><section class="card hero" aria-label="Daily totals">${heroTabs}${heroBody}</section>
  ${cardOrder().map(k => k === "weight" ? (planned ? "" : weighCard(x, hasWeight)) : k === "water" ? (waterOn() && !planned ? waterCard(x) : "") : k === "fasting" ? (fastingOn() && !planned ? fastCard() : "") : k === "micros" ? microsCard(x) : dayNoteCard(x)).join("")}</div>
  <div class="dash-log">${tools ? `<div class="daytools">${tools}</div>` : ""}
  ${mealsOff() ? flatFoodCard(x) : MEALS.map(m => {
    const es = x.foods.filter(e => e.meal === m), sum = k => es.reduce((a, e) => a + e[k], 0);
    return `<section class="card mealcard"><div class="mealtitle"><div><h2>${m}</h2><p>${mealGoal(m, g) ? mealGoalText(mealGoal(m, g), es) : es.length ? `${fmt(sum("kcal"))} kcal · ${Math.round(sum("p"))}P ${Math.round(sum("c"))}C ${Math.round(sum("f"))}F` : "Nothing logged"}</p></div><div class="mealactions"><button class="iconbtn soft" data-act="add" data-meal="${m}" data-tab="scan" aria-label="Scan food for ${m}">${ICONS.scan}</button><button class="iconbtn add" data-act="add" data-meal="${m}" aria-label="Add food to ${m}">${ICONS.plus}</button></div></div>
    ${byTime(es).map(entryRow).join("")}${mealTools(m, es)}</section>`;
  }).join("")}
  ${coachingOff() || planned ? "" : `<label class="card skipcard"><input id="skip" type="checkbox" data-change="skip" ${x.skip ? "checked" : ""}>Leave this incomplete day out of my expenditure estimate</label>`}</div></div>`;
}

/* Edit logged foods */
let editing = null;
function openEdit(id) {
  const e = peek(cursor).foods.find(x => x.id === id);
  if (!e) return;
  // Per-serving values are rounded for reading. Unchanged fields keep the exact logged totals when saved.
  const q = e.qty > 0 ? e.qty : 1, per = x => +(num(x) / q).toFixed(1), shown = { qty: q, kcal: String(Math.round(num(e.kcal) / q)), p: String(per(e.p)), c: String(per(e.c)), f: String(per(e.f)) };
  M = { meal: e.meal, tab: "edit", q: "", sel: null, scan: { state: "idle" } };
  editing = { id, date: cursor, perN: e.n ? scaleN(e.n, 1 / q) : undefined, confirmDelete: false, shown };
  $("#dlg").setAttribute("aria-label", "Edit food");
  $("#dlg").innerHTML = `<div class="dlgwrap"><div class="dlghead"><div class="mealhead"><h2>Edit food</h2></div>${closeButton()}</div><div class="dlgbody"><form class="form" data-form="editentry">
  <label class="full">Name<input id="ename" name="name" required maxlength="100" value="${esc(e.name)}"></label>
  <label class="half" ${mealsOff() ? "hidden" : ""}>Meal<select id="emeal" name="meal">${MEALS.map(m => opt(m, m, e.meal)).join("")}</select></label>
  <label class="half">Date<input id="edate" name="date" type="date" required max="${lastDay()}" value="${esc(cursor)}"></label>
  <label class="${mealsOff() ? "half" : "full"}">Time<input id="etime" name="time" type="time" value="${esc(e.t || "")}"></label>
  <label class="half">Serving<input id="cserv" name="serv" required maxlength="50" value="${esc(e.serv)}"></label>
  <label class="half">Servings eaten<input id="eqty" name="qty" type="text" inputmode="decimal" autocomplete="off" required value="${q}"></label>${fracButtons("eqty")}
  <label class="half">Calories per serving<input id="ck" name="kcal" type="number" min="0" max="20000" step="any" inputmode="decimal" required value="${shown.kcal}"></label>
  <label class="half">Protein (g)<input id="cp" name="p" type="number" min="0" step="any" inputmode="decimal" required value="${shown.p}"></label>
  <label class="half">Carbs (g)<input id="cc" name="c" type="number" min="0" step="any" inputmode="decimal" required value="${shown.c}"></label>
  <label class="half">Fat (g)<input id="cf" name="f" type="number" min="0" step="any" inputmode="decimal" required value="${shown.f}"></label>
  <label class="full">Note<input id="enote" name="note" maxlength="200" value="${esc(e.note || "")}" placeholder="Brand, how it was cooked, how you felt"></label>
  ${repeatField(e)}
  <p class="mono muted full" id="editTotal" style="margin:0"></p><p class="err full" id="editErr" hidden></p>
  <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary">Save changes</button><button type="button" class="btn danger" id="editDelete" data-pro="editdel">Delete food</button></div>${savedRecipe(e.name) ? `<div class="full"><button type="button" class="link" data-pro="splitrecipe">Split into ingredients</button><p class="muted" style="margin:0;font-size:12px">Replaces this entry with each ingredient so you can change them for this meal. Your saved recipe stays the same.</p></div>` : ""}</form></div></div>`;
  $("#dlg").showModal();
  initServing();
  updateEditTotal();
}
function updateEditTotal() {
  const el = $("#editTotal"); if (!el) return;
  // Fields left as shown keep the exact logged totals, as saveEdit does, so the preview matches the log
  const q = num($("#eqty").value), e = editing && peek(editing.date).foods.find(x => x.id === editing.id);
  const v = (id, k) => e && q === editing.shown?.qty && $(id).value === editing.shown[k] ? num(e[k]) : num($(id).value) * q;
  el.textContent = `Total: ${fmt(v("#ck", "kcal"))} kcal · ${Math.round(v("#cp", "p"))}P ${Math.round(v("#cc", "c"))}C ${Math.round(v("#cf", "f"))}F`;
}
function saveEdit(d) {
  const err = $("#editErr"), fail = text => { err.textContent = text; err.hidden = false; };
  const from = peek(editing.date), index = from.foods.findIndex(x => x.id === editing.id), date = String(d.get("date")), qty = num(d.get("qty")), name = String(d.get("name")).trim();
  if (index < 0) return fail("This food is no longer in your log.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > lastDay()) return fail("Choose a date no more than a year ahead.");
  if (!(qty > 0) || !name) return fail("Enter a name and a serving count.");
  const e = from.foods[index], perN = scaledMicros(editing.perN), same = k => qty === editing.shown?.qty && String(d.get(k)) === editing.shown[k];
  const total = (k, round) => same(k) ? e[k] : round(num(d.get(k)) * qty), tenth = v => +v.toFixed(1);
  const next = { ...e, name: name.slice(0, 100), serv: String(d.get("serv")).trim().slice(0, 50), qty, meal: MEALS.includes(d.get("meal")) ? d.get("meal") : e.meal, kcal: total("kcal", Math.round), p: total("p", tenth), c: total("c", tenth), f: total("f", tenth) };
  if (next.kcal > ENTRY_KCAL_MAX) return fail("That amount looks too large. Check it and try again.");
  if (perN) next.n = scaleN(perN, qty); else delete next.n;
  const time = String(d.get("time") || ""); if (isClock(time)) next.t = time; else delete next.t;
  const note = String(d.get("note") || "").trim(); if (note) next.note = note.slice(0, 200); else delete next.note;
  if (date === editing.date) from.foods[index] = next;
  else { from.foods.splice(index, 1); day(date).foods.push(next); }
  const said = saveRepeat(d, e, next, date);
  touch(date);
  const moved = date !== editing.date ? `Moved to ${short(date)}` : "";
  editing = null;
  $("#dlg").close();
  render();
  if (said || moved) setSave([said, moved].filter(Boolean).join(". "));
}

/* Undo deleted foods */
const UNDO_MS = 10000;
let undoStack = [], undoTimer = null;
function showUndo() {
  const bar = $("#toast"); if (!bar) return;
  clearTimeout(undoTimer);
  const last = undoStack[undoStack.length - 1];
  if (!last) { bar.hidden = true; bar.replaceChildren(); return; }
  const text = document.createElement("span"), button = document.createElement("button");
  text.textContent = undoStack.length > 1 ? `Removed ${last.entry.name} (${undoStack.length} to undo)` : `Removed ${last.entry.name}`;
  button.type = "button"; button.dataset.pro = "undo"; button.textContent = "Undo";
  bar.replaceChildren(text, button);
  bar.hidden = false;
  undoTimer = setTimeout(clearUndo, UNDO_MS);
}
function clearUndo() { undoStack = []; clearTimeout(undoTimer); const bar = $("#toast"); if (bar) { bar.hidden = true; bar.replaceChildren(); } }
function removeEntry(date, id) {
  const x = day(date), index = x.foods.findIndex(e => e.id === id);
  if (index < 0) return;
  const [entry] = x.foods.splice(index, 1);
  undoStack.push({ date, index, entry });
  touch(date);
  render();
  showUndo();
}
function undoRemove() {
  const item = undoStack.pop(); if (!item) return;
  const x = day(item.date);
  x.foods.splice(Math.min(item.index, x.foods.length), 0, item.entry);
  cursor = item.date;
  touch(item.date);
  render();
  showUndo();
}

/* Copy and paste */
const copyItem = e => { const { id, rep, ...rest } = e; return rest; };
const sameFood = (a, b) => a.name === b.name && a.meal === b.meal;
// Yesterday's foods, without doubling a repeating food that is already here.
function copyPreviousDay() {
  const x = day(cursor);
  x.foods = [...x.foods, ...peek(add(cursor, -1)).foods.filter(e => !x.foods.some(f => sameFood(e, f))).map(e => ({ ...copyItem(e), id: uid() }))];
}
function dayTools(canCopy) {
  const has = peek(cursor).foods.length;
  const b = [];
  if (canCopy) b.push(`<button class="btn small" data-act="copyday">Copy previous day</button>`);
  if (has) b.push(`<button class="btn small" data-pro="copyday">Copy day</button>`);
  if (clip?.type === "day") { b.push(`<button class="btn small primary" data-pro="pasteday">Paste day (${clip.items.length})</button>`); b.push(`<button class="btn small" data-pro="pastedates">Paste to dates</button>`); }
  return b.join("");
}
function mealTools(m, es) {
  const b = [];
  if (es.length) b.push(`<button class="link" data-pro="copymeal" data-meal="${m}">Copy meal</button>`);
  if (es.length >= 2) b.push(`<button class="link" data-pro="mealtorecipe" data-meal="${m}">Save as recipe</button>`);
  if (clip && clip.type !== "day") { b.push(`<button class="link" data-pro="pastemeal" data-meal="${m}">Paste ${clip.items.length === 1 ? "food" : clip.items.length + " foods"}</button>`); b.push(`<button class="link" data-pro="pastedates" data-meal="${m}">Paste to dates</button>`); }
  return b.length ? `<div class="mealtools">${b.join("")}</div>` : "";
}

/* Tracking */
const lenUser = cm => unit() === "kg" ? cm : cm / 2.54, lenStore = v => unit() === "kg" ? v : v * 2.54, lenUnit = () => unit() === "kg" ? "cm" : "in";
function latestMeasure(k, before) { const ds = Object.keys(S.days).filter(d => S.days[d].m?.[k] && (!before || d < before)).sort(); return ds.length ? { d: ds[ds.length - 1], v: S.days[ds[ds.length - 1]].m[k] } : null; }
function cycleInfo() {
  const days = Object.keys(S.days).filter(d => S.days[d].period).sort(), starts = days.filter(d => !S.days[add(d, -1)]?.period);
  if (!starts.length) return "Mark period days to see your cycle length and next estimate.";
  const gaps = starts.slice(1).map((d, i) => between(starts[i], d)).filter(g => g >= 15 && g <= 60), last = starts[starts.length - 1];
  if (!gaps.length) return `Last period started ${short(last)}. Log another cycle to see an estimate.`;
  const avg = Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
  return `Average cycle: ${avg} days. Next period estimate: ${short(add(last, avg))}. This is not a method of birth control.`;
}
function trackView() {
  const x = peek(cursor), m = x.m || {};
  return `${dateHeader(1, "day")}
  <div class="grid2"><form class="card form" data-form="track"><h2 class="full">Body measurements</h2>
  ${MEASURES.map(([k, l]) => { const prev = latestMeasure(k, cursor), delta = m[k] && prev ? lenUser(m[k] - prev.v) : null; return `<label class="half">${l} (${lenUnit()})${delta != null && Math.abs(delta) >= .05 ? ` <span class="muted" style="font-weight:400">${signed(delta, 1)}</span>` : ""}<input id="tm-${k}" name="m-${k}" type="number" inputmode="decimal" step="any" min="1" max="400" value="${m[k] ? lenUser(m[k]).toFixed(1) : ""}"></label>`; }).join("")}
  <div class="full"><button class="btn primary">Save</button></div></form>
  <section class="card stack"><h2>Period</h2><label style="display:flex;align-items:center;gap:8px"><input id="tperiod" data-pro-change="period" type="checkbox" style="width:auto" ${x.period ? "checked" : ""}>Period on this day</label><p class="muted" style="margin:0">${esc(cycleInfo())}</p></section></div>
  ${bodyFatCard(x)}
  <section class="card stack"><div class="mealhead"><h2>Progress photos</h2><label class="btn small filebtn" for="progressPhoto">Add photo</label><input id="progressPhoto" type="file" accept="image/*" hidden></div><p class="muted" style="margin:0;font-size:13px">Photos stay on this device and are not included in backup files.</p><div class="photogrid" id="photoGrid"><p class="muted" style="margin:0">Loading photos.</p></div></section>`;
}
function openPhotos() { return new Promise((res, rej) => { const r = indexedDB.open("tare-photos", 1); r.onupgradeneeded = () => r.result.createObjectStore("photos", { keyPath: "id" }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function photoTx(mode, fn) { const db = await openPhotos(); return new Promise((res, rej) => { const tx = db.transaction("photos", mode), req = fn(tx.objectStore("photos")); tx.oncomplete = () => { db.close(); res(req?.result); }; tx.onerror = () => { db.close(); rej(tx.error); }; tx.onabort = () => { db.close(); rej(tx.error); }; }); }
async function showPhotos() {
  const grid = $("#photoGrid"); if (!grid) return;
  try {
    const items = (await photoTx("readonly", s => s.getAll()) || []).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
    if (!$("#photoGrid")) return;
    photoUrls.forEach(u => URL.revokeObjectURL(u)); photoUrls = [];
    if (!items.length) { grid.innerHTML = `<p class="muted" style="margin:0">Add your first photo to compare progress over time.</p>`; return; }
    grid.innerHTML = items.map(p => { const url = URL.createObjectURL(p.blob); photoUrls.push(url); return `<figure><img src="${url}" alt="Progress photo from ${esc(short(p.date))}"><figcaption><span>${esc(short(p.date))}</span>${confirmPhoto === p.id ? `<button class="link danger" data-pro="delphotoyes" data-id="${esc(p.id)}">Delete</button>` : `<button type="button" class="iconbtn quiet" data-pro="delphoto" data-id="${esc(p.id)}" aria-label="Remove photo">${ICONS.close}</button>`}</figcaption></figure>`; }).join("");
  } catch (e) { grid.innerHTML = `<p class="err">Photos are not available in this browser mode.</p>`; }
}
async function addPhoto(file) {
  if (S.demo) { const g = $("#photoGrid"); if (g) g.innerHTML = `<p class="err">Set up your plan before adding a photo.</p>`; return; }
  try {
    const c = await shrinkImage(file, 1400), blob = await new Promise(r => c.toBlob(r, "image/jpeg", .82));
    await photoTx("readwrite", s => s.put({ id: uid(), date: cursor, blob }));
    showPhotos();
  } catch (e) { const g = $("#photoGrid"); if (g) g.innerHTML = `<p class="err">That photo could not be saved. Your phone may be low on storage.</p>`; }
}

/* Insights */
function streak(test) { let d = today(), n = 0; if (!test(d)) d = add(d, -1); while (test(d)) { n++; d = add(d, -1); } return n; }
const logged = d => countsDay(peek(d)), weighed = d => peek(d).w > 0;
function rangeDays(n) { const keys = Object.keys(S.days).filter(d => d <= today() && logged(d)).sort(); if (n === "all") return keys; const start = add(today(), -(n - 1)); return keys.filter(d => d >= start); }
function averages(days) { if (!days.length) return null; const t = days.reduce((a, d) => { const x = totals(d); return { kcal: a.kcal + x.kcal, p: a.p + x.p, c: a.c + x.c, f: a.f + x.f }; }, { kcal: 0, p: 0, c: 0, f: 0 }), n = days.length; return { kcal: t.kcal / n, p: t.p / n, c: t.c / n, f: t.f / n, n }; }
function contributors(days, key) {
  const m = new Map();
  for (const d of days) for (const e of S.days[d].foods) { const v = ["kcal", "p", "c", "f"].includes(key) ? e[key] : num(e.n?.[key]); if (v > 0) m.set(e.name, (m.get(e.name) || 0) + v); }
  const total = [...m.values()].reduce((a, b) => a + b, 0);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 7).map(([name, v]) => ({ name, v, pct: total ? v / total * 100 : 0 }));
}
function insightsView() {
  const days = rangeDays(insightRange), ave = [["7 days", averages(rangeDays(7))], ["30 days", averages(rangeDays(30))], ["All time", averages(rangeDays("all"))]], foods = days.flatMap(d => S.days[d].foods), mealK = MEALS.map(m => foods.filter(e => e.meal === m).reduce((a, e) => a + e.kcal, 0)), allK = mealK.reduce((a, b) => a + b, 0) || 1;
  const heatStart = add(today(), -parse(today()).getDay() - 28), last35 = Array.from({ length: 35 }, (_, i) => add(heatStart, i)), logs28 = Array.from({ length: 28 }, (_, i) => add(today(), -i)), logPct = Math.round(logs28.filter(logged).length / 28 * 100), weighPct = Math.round(logs28.filter(weighed).length / 28 * 100);
  const keys = [["kcal", "Calories", "kcal"], ["p", "Protein", "g"], ["c", "Carbs", "g"], ["f", "Fat", "g"], ...MICROS.map(m => [m.k, m.label, m.u])], cur = keys.find(k => k[0] === contributor) || keys[0], top = contributors(days, cur[0]), eta = goalEta();
  const micro = MICROS.map(m => { const vals = foods.filter(e => e.n?.[m.k] != null), sum = vals.reduce((a, e) => a + e.n[m.k], 0); return { ...m, avg: days.length ? sum / days.length : 0, count: vals.length }; });
  return `<h1 class="sr-only">Insights</h1><div class="seg" style="justify-self:start" role="group" aria-label="Insight range">${[[7, "7 days"], [30, "30 days"], [90, "90 days"], ["all", "All"]].map(r => `<button data-pro="irange" data-r="${r[0]}" aria-pressed="${insightRange === r[0]}">${r[1]}</button>`).join("")}</div>
  <section class="card stats"><div class="stat"><span>Logging streak</span><b>${streak(logged)}</b><span>days</span></div><div class="stat"><span>Weigh-in streak</span><b>${streak(weighed)}</b><span>days</span></div><div class="stat"><span>Food logged</span><b>${logPct}%</b><span>last 28 days</span></div><div class="stat"><span>Weighed in</span><b>${weighPct}%</b><span>last 28 days</span></div></section>
  ${eta ? `<section class="card"><h2>Goal</h2><p class="muted" style="margin:6px 0 0">${esc(eta)}</p></section>` : ""}
  ${habitsCard(days)}
  <div class="grid2"><section class="card stack"><h2>Consistency</h2><div class="heat heathead" aria-hidden="true">${DAY_NAMES.map(n => `<b>${n[0]}</b>`).join("")}</div><div class="heat" role="img" aria-label="Logging and weigh-in consistency for the last five weeks">${last35.map(d => `<i title="${esc(short(d))}" class="${d > today() ? "future" : logged(d) && weighed(d) ? "both" : logged(d) ? "log" : weighed(d) ? "wgh" : ""}${d === today() ? " today" : ""}"></i>`).join("")}</div><div class="legend"><span><i class="key both"></i>Food and weight</span><span><i class="key log"></i>Food</span><span><i class="key wgh"></i>Weight</span></div></section>
  <section class="card stack"><h2>Nutrition averages</h2><div style="overflow-x:auto"><table class="tbl"><thead><tr><th><span class="sr-only">Period</span></th><th>kcal</th><th>P</th><th>C</th><th>F</th></tr></thead><tbody>${ave.map(([l, a]) => `<tr><th>${l}</th>${a ? `<td>${fmt(a.kcal)}</td><td>${Math.round(a.p)}</td><td>${Math.round(a.c)}</td><td>${Math.round(a.f)}</td>` : `<td colspan="4" class="muted">No logged days</td>`}</tr>`).join("")}</tbody></table></div></section>
  ${timingCard(foods, mealK, allK)}
  <section class="card stack"><div class="mealhead cardhead"><h2>Top contributors</h2><select id="contrib" aria-label="Nutrient" style="width:auto;max-width:100%">${keys.map(k => opt(k[0], k[1], contributor)).join("")}</select></div>${top.length ? top.map(t => `<div><div class="mealhead"><span style="min-width:0;overflow-wrap:anywhere">${esc(t.name)}</span><span class="mono">${Math.round(t.pct)}%</span></div><div class="bar"><i style="width:${t.pct}%;background:var(--protein)"></i></div></div>`).join("") : `<p class="muted" style="margin:0">No logged foods have this nutrient yet.</p>`}</section></div>
  ${periodCard()}
  ${richCard()}
  <section class="card stack"><h2>Micronutrients</h2><p class="muted" style="margin:0;font-size:13px">Daily average from foods with this data, compared with your nutrient goals. USDA foods, scanned products, and labels include it. Quick adds and some saved foods do not, so true intake may be higher.</p><div style="overflow-x:auto"><table class="tbl tight"><thead><tr><th>Nutrient</th><th>Daily avg</th><th>Goal</th><th>Foods</th></tr></thead><tbody>${micro.map(m => `<tr><th>${m.label}</th><td>${m.count ? `${m.avg >= 10 ? Math.round(m.avg) : m.avg.toFixed(1)} ${m.u}` : "–"}</td><td>${(() => { const g = goalState(m.avg, nutrientGoal(m.k)); return m.count && g.ref ? Math.round(g.pct) + "%" : "–"; })()}</td><td>${m.count}</td></tr>`).join("")}</tbody></table></div></section>`;
}

/* Habits: how often logged days land on target */
function habitsCard(days) {
  const past = days.filter(d => d < today() && !peek(d).skip).map(d => ({ d, t: totals(d), g: dayPlan(d) })).filter(x => x.g.kcal > 0);
  if (!past.length) return "";
  const n = past.length, pct = k => Math.round(k / n * 100);
  const onCal = past.filter(x => Math.abs(x.t.kcal - x.g.kcal) <= x.g.kcal * .1).length, withP = past.filter(x => x.g.p > 0), hitP = withP.filter(x => x.t.p >= x.g.p * .9).length;
  const gap = past.reduce((a, x) => a + x.t.kcal - x.g.kcal, 0) / n, under = past.filter(x => x.t.kcal < x.g.kcal * .9).length, over = past.filter(x => x.t.kcal > x.g.kcal * 1.1).length;
  return `<section class="card stack"><h2>Target habits</h2><div class="habits"><div class="stat"><span>Calories on target</span><b>${pct(onCal)}%</b><span>within 10% · ${onCal} of ${n} days</span></div><div class="stat"><span>Protein target met</span><b>${withP.length ? Math.round(hitP / withP.length * 100) + "%" : "–"}</b><span>at least 90% of target</span></div><div class="stat"><span>Average vs target</span><b>${signed(gap, 0)}</b><span>kcal a day</span></div></div><p class="muted" style="margin:0;font-size:13px">${under} ${under === 1 ? "day" : "days"} under and ${over} over by more than 10%. Today and days left out of the estimate are not counted. ${coachingOff() || S.profile.mode === "manual" ? "" : "Missing targets does not change how the coach sets new ones; it uses what you actually ate."}</p></section>`;
}

/* Weekly and monthly averages */
let periodBy = "week";
function periodRows() {
  const T = trendMap(), out = [], now = today();
  for (let i = 0; i < (periodBy === "week" ? 8 : 6); i++) {
    let start, end, label;
    if (periodBy === "week") { start = add(add(now, -parse(now).getDay()), -7 * i); end = add(start, 6); label = short(start); }
    else { const d = parse(now); const first = new Date(d.getFullYear(), d.getMonth() - i, 1), last = new Date(first.getFullYear(), first.getMonth() + 1, 0); start = iso(first); end = iso(last); label = first.toLocaleDateString(undefined, { month: "short", year: "2-digit" }); }
    const ds = []; for (let d = start; d <= end && d <= now; d = add(d, 1)) ds.push(d);
    const logged = ds.filter(d => countsDay(peek(d))), a = averages(logged), tk = ds.filter(d => T[d] != null);
    const change = tk.length > 1 ? T[tk[tk.length - 1]] - T[tk[0]] : null;
    if (!logged.length && change == null) continue;
    out.push({ label, a, n: logged.length, change });
  }
  return out;
}
function periodCard() {
  const rows = periodRows();
  return `<section class="card stack"><div class="mealhead cardhead"><h2>${periodBy === "week" ? "Weekly" : "Monthly"} averages</h2><div class="seg" role="group" aria-label="Group by">${[["week", "Weeks"], ["month", "Months"]].map(([k, l]) => `<button type="button" data-pro="periodby" data-b="${k}" aria-pressed="${periodBy === k}">${l}</button>`).join("")}</div></div>${rows.length ? `<div style="overflow-x:auto"><table class="tbl tight"><thead><tr><th>${periodBy === "week" ? "Week of" : "Month"}</th><th>kcal</th><th>P</th><th>C</th><th>F</th><th>Trend</th></tr></thead><tbody>${rows.map(r => `<tr><th>${esc(r.label)}<small>${r.n} ${r.n === 1 ? "day" : "days"}</small></th>${r.a ? `<td>${fmt(r.a.kcal)}</td><td>${Math.round(r.a.p)}</td><td>${Math.round(r.a.c)}</td><td>${Math.round(r.a.f)}</td>` : `<td colspan="4" class="muted">No food</td>`}<td>${r.change == null ? "–" : signed(toUser(r.change), 1)}</td></tr>`).join("")}</tbody></table></div><p class="muted" style="margin:0;font-size:12px">Averages use logged days only. Trend is the change in trend weight across the ${periodBy}, in ${unit()}.</p>` : `<p class="muted" style="margin:0">Log food or weight to see averages.</p>`}</section>`;
}

/* Nutrient timing by meal or by time of day */
let timingBy = "meal";
const TIME_SLOTS = [["Before 9 am", 0, 9], ["9 am to noon", 9, 12], ["Noon to 3 pm", 12, 15], ["3 to 6 pm", 15, 18], ["6 to 9 pm", 18, 21], ["After 9 pm", 21, 24]];
function timingCard(foods, mealK, allK) {
  const byTimeOnly = mealsOff(), mode = byTimeOnly ? "time" : timingBy, timed = foods.filter(e => e.t), timedK = timed.reduce((a, e) => a + e.kcal, 0) || 1;
  const rows = mode === "meal" ? MEALS.map((m, i) => [m, mealK[i] / allK * 100]) : TIME_SLOTS.map(([l, a, b]) => [l, timed.filter(e => { const h = +e.t.slice(0, 2); return h >= a && h < b; }).reduce((x, e) => x + e.kcal, 0) / timedK * 100]);
  const note = mode === "time" ? (timed.length ? `Based on ${timed.length} foods with a logged time. Foods added to past days have no time.` : "Foods logged from now on record their time.") : "";
  return `<section class="card stack"><div class="mealhead cardhead"><h2>Nutrient timing</h2>${byTimeOnly ? "" : `<div class="seg" role="group" aria-label="Group timing by">${[["meal", "Meals"], ["time", "Time of day"]].map(([k, l]) => `<button type="button" data-pro="timingby" data-b="${k}" aria-pressed="${mode === k}">${l}</button>`).join("")}</div>`}</div>${rows.map(([l, pct]) => `<div><div class="mealhead"><span>${l}</span><span class="mono">${Math.round(pct)}%</span></div><div class="bar"><i style="width:${pct}%;background:var(--accent)"></i></div></div>`).join("")}${note ? `<p class="muted" style="margin:0;font-size:12px">${note}</p>` : ""}</section>`;
}

/* Events */
document.addEventListener("click", ev => {
  const b = ev.target.closest("[data-pro]"); if (!b) return;
  const a = b.dataset.pro;
  if (a === "periodby") { periodBy = b.dataset.b; render(); }
  if (a === "timingby") { timingBy = b.dataset.b; render(); }
  if (a === "irange") { insightRange = b.dataset.r === "all" ? "all" : +b.dataset.r; render(); }
  if (a === "goday" && b.dataset.d <= lastDay()) { cursor = b.dataset.d; render(); }
  if (a === "gotoday") { cursor = today(); render(); }
  if (a === "microtoggle") { microsExpanded = !microsExpanded; render(); }
  if (a === "microsrc") { microSrc = microSrc === b.dataset.k ? null : b.dataset.k; render(); $(`[data-pro=microsrc][data-k="${b.dataset.k}"]`)?.focus({ preventScroll: true }); }
  if (a === "goals") openGoals();
  if (a === "goalmaintain") { const p = S.profile, was = p.goal; p.goal = 0; noteGoalChange(was, 0, false); p.plan = targets(); touch(); render(); setSave("Switched to dynamic maintenance"); }
  if (a === "goalstay") { S.profile.goalPromptOff = S.profile.goalKg; touch(); render(); }
  if (a === "goalscoach") { const p = S.profile; p.mode = p.lastCoachMode || "coached"; p.plan = targets(); touch(); $("#dlg").close(); render(); }
  if (a === "goalsclear") { S.profile.useTargets = false; S.profile.plan = trackingPlan(); touch(); $("#dlg").close(); render(); }
  if (a === "editentry") openEdit(b.dataset.id);
  if (a === "editdel" && editing) {
    if (!editing.confirmDelete) { editing.confirmDelete = true; b.textContent = "Confirm delete"; return; }
    const { date, id } = editing; editing = null; $("#dlg").close(); removeEntry(date, id);
  }
  if (a === "undo") undoRemove();
  if (a === "plateadd") quickPlate(b);
  if (a === "platedel" && M?.plate) { const i = M.plate.findIndex(x => x.id === b.dataset.id); if (i >= 0) M.plate.splice(i, 1); M.fit = ""; if (!M.plate.length) M.plateOpen = false; refreshPlate(); }
  if (a === "platetoggle" && M) { M.plateOpen = !M.plateOpen; refreshPlate(); }
  if (a === "platelog") logPlate();
  if (a === "platefit" && M?.plate) fitPlate();
  if (a === "plateunfit" && M?.plate) unfitPlate();
  if (a === "platelock" && M?.plate) { const x = M.plate.find(x => x.id === b.dataset.id); if (x) { x.lock = !x.lock; refreshPlate(); $(`[data-pro=platelock][data-id="${x.id}"]`)?.focus(); } }
  if (a === "repdel") { S.profile.repeats = repeats().filter(x => x.id !== b.dataset.id); touch(); render(); setSave("Repeat removed. Foods already logged stay."); }
  if (a === "favtoggle") toggleFavorite(b);
  if (a === "frac") setFraction(b);
  if (a === "ngoals") openNutrientGoals();
  if (a === "sharefood") shareFood();
  if (a === "sharedsave" && sharedFood) { const f = sharedFood; S.custom = [f, ...S.custom.filter(c => c.name !== f.name)].slice(0, 300); sharedFood = null; touch(); $("#dlg").close(); render(); setSave(`Saved ${f.name} to My foods`); }
  if (a === "cardmove") moveCard(b.dataset.k, +b.dataset.d);
  if (a === "noteopen") { noteOpen = cursor; render(); $("#dayNote")?.focus(); }
  if (a === "ngoalreset") { delete S.profile.ngoals; touch(); openNutrientGoals(); setSave("Nutrient goals reset to defaults"); }
  if (a === "resmore" && M) { (M.open || (M.open = new Set())).add(b.dataset.s); refreshResults(); }
  if (a === "explode") explodeRecipe();
  if (a === "splitrecipe") splitLoggedRecipe();
  if (a === "pdel" && M?.parse) { M.parse.items.splice(+b.dataset.i, 1); refreshParsed(); }
  if (a === "padd" && M?.parse) addParsed();
  if (a === "copyentry") { const e = peek(cursor).foods.find(x => x.id === b.dataset.id); if (e) { clip = { type: "food", items: [copyItem(e)] }; setSave("Food copied"); render(); } }
  if (a === "copymeal") { clip = { type: "meal", items: peek(cursor).foods.filter(e => e.meal === b.dataset.meal).map(copyItem) }; setSave("Meal copied"); render(); }
  if (a === "copyday") { clip = { type: "day", items: peek(cursor).foods.map(copyItem) }; setSave("Day copied"); render(); }
  if (a === "pastemeal" && clip) { const x = day(cursor); clip.items.forEach(e => { const { t, ...rest } = e; x.foods.push({ ...rest, id: uid(), ...entryTime(cursor), meal: b.dataset.meal }); }); touch(cursor); render(); }
  if (a === "pasteflat" && clip) { const x = day(cursor); clip.items.forEach(e => { const { t, ...rest } = e; x.foods.push({ ...rest, id: uid(), ...(clip.type === "day" ? (t ? { t } : {}) : entryTime(cursor)) }); }); touch(cursor); render(); }
  if (a === "pasteday" && clip) { const x = day(cursor), auto = x.foods.filter(e => e.rep); clip.items.forEach(e => { if (!auto.some(f => sameFood(e, f))) x.foods.push({ ...e, id: uid() }); }); touch(cursor); render(); }
  if (a === "ringadd") { const f = M.recipeFound[+b.dataset.i]; M.recipe.items.push({ food: f, qty: 1 }); M.recipe.q = ""; renderDlg(); $("#rq")?.focus(); }
  if (a === "ringdel") { M.recipe.items.splice(+b.dataset.i, 1); renderDlg(); }
  if (a === "rsave") saveRecipe(!!b.dataset.add);
  if (a === "faststart") startFast(b.dataset.from === "meal");
  if (a === "faststop") endFast();
  if (a === "fastdel") { const f = S.profile.fasting; if (f?.log) { f.log = f.log.filter(x => String(x.s) !== b.dataset.s); touch(); render(); } }
  if (a === "csvfoods") exportFoodsCsv();
  if (a === "csvdays") exportDaysCsv();
  if (a === "csvfasts") exportFastsCsv();
  if (a === "richbasis") { richBasis = b.dataset.b; refreshRich(); }
  if (a === "richadd") addRichFood(+b.dataset.i);
  if (a === "delphoto") { confirmPhoto = b.dataset.id; showPhotos(); }
  if (a === "delphotoyes") { const id = b.dataset.id; confirmPhoto = ""; photoTx("readwrite", s => s.delete(id)).then(showPhotos).catch(showPhotos); }
  if (a === "editcustom") openCustomEditor(savedFood(M?.sel?.name), "edit");
  if (a === "dupecustom") openCustomEditor(savedFood(M?.sel?.name), "dupe");
  if (a === "delcustom") deleteSavedFood(b);
  if (a === "copycustom") openCustomEditor(M?.sel, "copy");
  if (a === "mealtorecipe") mealToRecipe(b.dataset.meal);
  if (a === "toggleconsumed" && S.profile) { if (S.profile.showConsumed) delete S.profile.showConsumed; else S.profile.showConsumed = true; touch(); render(); }
  if (a === "pastedates") openPasteDates(b.dataset.meal);
  if (a === "pdpreset") selectPasteDates(b.dataset.preset);
  if (a === "checkinapply") { S.profile.plan = targets(); touch(); $("#dlg").close(); render(); setSave("Weekly check-in targets applied"); }
  if (a === "checkinskip") { S.profile.plan = { ...S.profile.plan, setOn: today() }; touch(); $("#dlg").close(); render(); setSave("Kept current targets for this week"); }
  if (a === "herotab") { heroTab = b.dataset.t; render(); }
  if (a === "wateradd") addWater(+b.dataset.ml);
  if (a === "waterclear") { delete day(cursor).water; touch(cursor); render(); }
});
document.addEventListener("input", ev => {
  const t = ev.target;
  if (t.id === "kg") t.dataset.edited = "1";
  if (t.dataset.split) splitTotal();
  if (t.id === "dayNote") { const v = t.value.trim(), x = day(cursor); if (v) x.note = t.value.slice(0, 1000); else delete x.note; touch(cursor); }
  if (t.id === "rateAmt" || t.id === "kg") syncRateRow();
  if (t.id === "servAmt") applyServingAmount();
  if (t.dataset.servMacro && servState) readServingBase();
  if (t.id === "sqty" && $("#seat")) $("#seat").value = "";
  if (t.id === "sqty" || t.closest?.("[data-form=scan]")) { $("#qtyerr")?.remove(); $("#sqty")?.removeAttribute("aria-invalid"); }
  if ($("#seatInfo")) syncEat();
  if ($("#editTotal")) updateEditTotal();
  if ($("#formMicro")) refreshFormMicros();
  if ($("#gKcal")) updateGoalTotal();
  if (t.id === "ptext" && M?.parse) { M.parse.text = t.value; clearTimeout(parseTimer); parseTimer = setTimeout(() => { if (M?.parse && $("#ptext")) { reparse(); refreshParsed(); } }, 350); }
  if (t.dataset.pamt != null && M?.parse) {
    const it = M.parse.items[+t.dataset.pamt]; if (it) { it.amt = Math.max(0, num(t.value)); const el = $("#pk" + t.dataset.pamt); if (el) el.textContent = `${fmt(parsedTotals(it).kcal)} kcal`; const s = parsedSummary(), tot = $("#pTotal"); if (tot) tot.textContent = `${s.n} ${s.n === 1 ? "food" : "foods"} · ${s.text}`; const btn = $("[data-pro=padd]"); if (btn) { btn.disabled = !s.n; btn.textContent = M.parse.target === "recipe" ? `Add ${s.n} to recipe` : `Add ${s.n} ${s.n === 1 ? "food" : "foods"}`; } const err = $("#pErr"); if (err) err.hidden = true; }
  }
  if (!M?.recipe) return;
  if (t.id === "rname") M.recipe.name = t.value;
  if (t.id === "rsteps") M.recipe.steps = t.value.slice(0, STEPS_MAX);
  if (t.id === "rcooked") { M.recipe.cooked = Math.max(0, num(t.value)); const el = $("#rTotal"); if (el) el.textContent = recipeTotalText(M.recipe); }
  if (t.id === "rserv" || t.dataset.ring != null) {
    if (t.id === "rserv") M.recipe.servings = t.value; else M.recipe.items[+t.dataset.ring].qty = Math.max(0, num(t.value));
    const el = $("#rTotal"); if (el) el.textContent = recipeTotalText(M.recipe);
  }
  if (t.id === "rq") { M.recipe.q = t.value; const box = $("#rRes"); if (box) box.innerHTML = recipeResults(M.recipe); }
});
document.addEventListener("toggle", ev => { if (ev.target.id === "rimport" && M?.parse) M.parse.open = ev.target.open; }, true);
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.dataset?.plateamt) { ev.preventDefault(); ev.target.blur(); } });
// Enter in the amount adds the chosen food, as the Add button does.
document.addEventListener("keydown", ev => {
  if (ev.target.id !== "qty" || ev.key !== "Enter" || ev.isComposing || !M?.sel) return;
  ev.preventDefault();
  $("#dlg [data-act=addsel]")?.click();
});
document.addEventListener("keydown", ev => {
  if (ev.target.id !== "q" || ev.key !== "Enter" || ev.isComposing) return;
  ev.preventDefault();
  const first = $("#res [data-act=pick]");
  if (first && M?.q.trim()) first.click(); else ev.target.blur();
});
document.addEventListener("change", ev => {
  const t = ev.target;
  if (t.dataset.plateamt && M?.plate) typePlateAmount(t);
  if (t.id === "fitTo" && M) { M.fitTo = t.value; M.fit = ""; refreshPlate(); }
  if (t.id === "useSplit") { const row = $("#splitRow"); row.hidden = !t.checked; row.querySelectorAll("input").forEach(i => { i.disabled = !t.checked; }); }
  if (t.id === "qtyUnit") { changeQtyUnit(t); updateQty(); const fr = $("#dock .fracs"); if (fr) fr.hidden = t.value !== "serv"; }
  if (t.id === "servUnit") { changeServingUnit(t); refreshFormMicros(); updateEatInfo(); }
  if (t.id === "sbasis") { syncEat(); refreshFormMicros(); }
  if (t.id === "logStyle") { const v = t.value; S.profile.hideMeals = v !== "meals"; if (v === "hours") S.profile.timeline = true; else delete S.profile.timeline; touch(); }
  if (t.id === "themeMode") { if (t.value === "dark") delete S.profile.theme; else S.profile.theme = t.value; touch(); applyTheme(); }
  if (t.id === "amtUnit") { if (t.value === "g") delete S.profile.amtUnit; else S.profile.amtUnit = t.value; touch(); }
  if (t.id === "netCarbs") { if (t.checked) S.profile.netCarbs = true; else delete S.profile.netCarbs; touch(); }
  if (t.id === "showWater") { if (t.checked) delete S.profile.hideWater; else S.profile.hideWater = true; const row = $("#waterGoalRow"); if (row) row.hidden = !t.checked; touch(); }
  if (t.id === "waterGoal") { const metric = unit() === "kg", v = num(t.value), ml = Math.round(clamp(metric ? v : v * 29.5735, 500, 10000)); if (v > 0) { S.profile.waterGoal = ml; touch(); } t.value = metric ? waterGoalMl() : Math.round(waterGoalMl() / 29.5735); }
  if (t.id === "coachSwitch") syncCoachFields();
  if (t.id === "goal") { syncRateRow(); if (!$("#rateRow").hidden && !$("#rateAmt").value) $("#rateAmt").focus(); }
  if (t.id === "useTargets") { const row = $("#trackTargetRow"); row.hidden = !t.checked; row.querySelectorAll("input").forEach(i => { i.disabled = !t.checked; }); const roll = $("#trackRollRow"); if (roll) roll.hidden = !t.checked; }
  if (t.id === "training" && TRAINING[t.value]) { const sel = document.getElementById("protein"); if (sel) sel.value = String(TRAINING[t.value][1]); }
  if (t.id === "labelLang") { if (t.value === "eng") delete S.profile.labelLang; else S.profile.labelLang = t.value; touch(); }
  if (t.id === "trendMode") { if (t.value === "standard") delete S.profile.trend; else S.profile.trend = t.value; touch(); render(); setSave(t.value === "standard" ? "Standard weight trend" : "Responsive weight trend. Past trend values can change as you add weigh-ins."); }
  if (t.id === "pfloor") { const row = $("#floorRow"), custom = t.value === "custom"; if (row) row.hidden = !custom; if ($("#pfloorkcal")) $("#pfloorkcal").disabled = !custom; }
  if (t.id === "pmode") { const row = $("#manualRow"), manual = t.value === "manual", collab = t.value === "collab"; $("#nudgeRow").hidden = !collab; if ($("#pnudge")) $("#pnudge").disabled = !collab; row.hidden = !manual; row.querySelectorAll("input").forEach(i => { i.disabled = !manual; }); }
  if (t.id === "contrib") { contributor = t.value; render(); }
  if (t.id === "richKey") { richKey = t.value; refreshRich(); }
  if (t.id === "showFasting") { S.profile.hideFasting = !t.checked; if (t.checked) delete S.profile.hideFasting; touch(); }
  if (t.id === "fastGoal") { fastingData().goal = oneOf(Number(t.value), FAST_GOALS, 16); touch(); refreshFastCard(); }
  if (t.id === "fastStartAt") setFastStart(t.value);
  if (t.dataset.proChange === "period") { const x = day(cursor); if (t.checked) x.period = true; else delete x.period; touch(cursor); render(); }
  if (t.id === "labelPhoto" && t.files[0]) readLabel(t.files[0]);
  if (t.id === "recipePhoto" && t.files[0]) { readRecipePhoto(t.files[0]); t.value = ""; }
  if (t.dataset.palt != null && M?.parse) { const it = M.parse.items[+t.dataset.palt]; if (it) { it.ai = +t.value; setParsedAmount(it); refreshParsed(); } }
  if (t.id === "progressPhoto" && t.files[0]) { addPhoto(t.files[0]); t.value = ""; }
});
document.addEventListener("submit", ev => {
  const f = ev.target, t = f.dataset.form, d = new FormData(f);
  if (t === "ngoals") { saveNutrientGoals(f); return; }
  if (t === "mealsplit") { saveSplit(d); return; }
  if (t === "pastedates") { applyPasteDates(f); return; }
  if (t === "waterform") { const v = num(d.get("wamt")), ml = unit() === "kg" ? v : v * 29.5735; if (ml > 0) addWater(ml); return; }
  if (t === "daystats") { const x = day(cursor), st = num(d.get("steps")), bf = num(d.get("bf")); if (st > 0) x.steps = Math.round(clamp(st, 0, 200000)); else delete x.steps; if (bf >= 2 && bf <= 75) x.bf = +bf.toFixed(1); else delete x.bf; touch(cursor); render(); setSave("Saved steps and body fat"); }
  if (t === "vbf") { const x = day(cursor), v = num(d.get("vbf")); if (v > 0) x.vbf = v; else delete x.vbf; touch(cursor); render(); setSave(v > 0 ? "Visual body fat saved" : "Visual body fat cleared"); }
  if (t === "coach") {
    const p = S.profile, week = DAY_NAMES.map((_, i) => d.get("wk" + i)), err = $("#coachErr");
    if (week.filter(x => x === "fast").length > 2) { err.textContent = "Choose no more than 2 fasting days per week."; err.hidden = false; return; }
    const mode = d.get("mode"), goalW = num(d.get("goalWeight"));
    if (mode === "manual") { const manual = { kcal: Math.round(num(d.get("mk"))), p: Math.round(num(d.get("mp"))), c: Math.round(num(d.get("mc"))), f: Math.round(num(d.get("mf"))) }; if (manual.kcal < 800) { err.textContent = "Enter at least 800 calories for a manual target."; err.hidden = false; return; } p.manual = manual; if (p.mode && p.mode !== "manual") p.lastCoachMode = p.mode; }
    if (!readRollover(p, d, err)) return;
    p.mode = mode; p.diet = d.get("diet"); if (mode === "collab") p.nudge = clamp(num(d.get("nudge")), -300, 300); p.week = week;
    const ci = d.get("checkInDay"); if (ci !== "" && ci != null && Number.isInteger(Number(ci)) && Number(ci) >= 0 && Number(ci) <= 6) p.checkInDay = Number(ci); else delete p.checkInDay;
    if (d.get("predictive")) p.predictive = true; else delete p.predictive;
    if (d.get("stepMod")) p.stepMod = true; else delete p.stepMod;
    const goalKg = goalW > 0 ? +fromUser(goalW).toFixed(3) : 0, sameGoal = p.goalKg && goalW > 0 && goalW.toFixed(1) === toUser(p.goalKg).toFixed(1);
    if (!sameGoal) { if (goalKg !== (p.goalKg || 0)) { p.goalSetKg = +latestTrend().toFixed(3); delete p.goalPromptOff; } if (goalKg) p.goalKg = goalKg; else delete p.goalKg; }
    p.plan = targets(); touch(); render();
  }
  if (t === "editentry" && editing) saveEdit(d);
  if (t === "goals") saveGoals(d);
  if (t === "tracktargets") {
    const p = S.profile, use = !!d.get("use"), err = $("#trackErr");
    if (use) {
      const manual = { kcal: Math.round(num(d.get("kcal"))), p: Math.round(num(d.get("p"))), c: Math.round(num(d.get("c"))), f: Math.round(num(d.get("f"))) };
      if (!(manual.kcal > 0)) { err.textContent = "Enter a calorie target, or turn daily targets off."; err.hidden = false; return; }
      p.manual = manual;
    }
    if (use) readRollover(p, d, err);
    p.useTargets = use; p.plan = trackingPlan(); touch(); render();
  }
  if (t === "track") {
    const x = day(cursor), m = {};
    for (const [k] of MEASURES) { const v = num(d.get("m-" + k)); if (v > 0) m[k] = +lenStore(v).toFixed(2); }
    if (Object.keys(m).length) x.m = m; else delete x.m;
    touch(cursor); render();
  }
});

/* Entry times */
const pad2 = n => String(n).padStart(2, "0");
// Only foods logged for today get the current time. Back-filled days have no real time to record.
const entryTime = date => M?.at && $("#dlg")?.open ? { t: M.at } : date === today() ? { t: clockNow() } : {};
function clockNow() { const d = new Date(); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function clockLabel(t) { const [h, m] = t.split(":").map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); }
const entryMs = (date, t) => { const [h, m] = t.split(":").map(Number), d = parse(date); d.setHours(h, m, 0, 0); return d.getTime(); };

/* Fasting timer */
const FAST_GOALS = [12, 13, 14, 16, 18, 20, 24, 36];
const HOUR = 36e5;
function cleanFasting(raw) {
  if (!raw || typeof raw !== "object") return undefined;
  const now = Date.now(), okTime = v => Number.isFinite(Number(v)) && Number(v) > 946684800000 && Number(v) <= now + 6e4;
  const out = { goal: oneOf(Number(raw.goal), FAST_GOALS, 16) };
  if (okTime(raw.start)) out.start = Number(raw.start);
  if (Array.isArray(raw.log)) out.log = raw.log.filter(f => f && okTime(f.s) && okTime(f.e) && Number(f.e) > Number(f.s) && Number(f.e) - Number(f.s) < 14 * 24 * HOUR).slice(-300).map(f => ({ s: Number(f.s), e: Number(f.e) }));
  return out;
}
const fastingOn = () => !!S.profile && S.profile.hideFasting !== true;
function fastingData() { const p = S.profile; return p.fasting || (p.fasting = { goal: 16, log: [] }); }
function duration(ms) { const mins = Math.max(0, Math.floor(ms / 6e4)), h = Math.floor(mins / 60), m = mins % 60; return h ? `${h}h ${pad2(m)}m` : `${m}m`; }
function whenLabel(ms) { const d = new Date(ms), key = iso(d), time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }); return key === today() ? time : `${long(key)} ${time}`; }
function localInput(ms) { const d = new Date(ms); return `${iso(d)}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
// The most recent timed food that is not in the future marks the end of the last meal.
function lastMealMs() {
  const now = Date.now(); let best = 0;
  for (const d of [today(), add(today(), -1), add(today(), -2)]) for (const e of peek(d).foods) if (e.t) { const ms = entryMs(d, e.t); if (ms <= now && ms > best) best = ms; }
  return best || null;
}
function fastCard() {
  const f = S.profile.fasting || { goal: 16, log: [] }, now = Date.now(), goal = f.goal || 16, recent = (f.log || []).slice().sort((a, b) => b.e - a.e).slice(0, 3);
  const goalSelect = short => `<select id="fastGoal" aria-label="Fasting goal">${FAST_GOALS.map(h => opt(h, short ? `${h} hours` : `${h} hour goal`, goal)).join("")}</select>`;
  const history = recent.length ? `<div class="fastlog">${recent.map(x => `<div><span>${esc(duration(x.e - x.s))}</span><span class="muted">ended ${esc(whenLabel(x.e))}</span><button class="iconbtn quiet" data-pro="fastdel" data-s="${x.s}" aria-label="Remove this fast">${ICONS.close}</button></div>`).join("")}</div>` : "";
  if (f.start) {
    const ran = now - f.start, pct = clamp(ran / (goal * HOUR) * 100, 0, 100), done = ran >= goal * HOUR;
    return `<section class="card fastcard" id="fastCard"><div class="mealtitle"><div><h2>Fasting</h2><p>${done ? "Goal reached" : `${esc(duration(goal * HOUR - ran))} to go`}</p></div><button class="btn small primary" data-pro="faststop">End fast</button></div>
    <div class="fasttime"><b>${esc(duration(ran))}</b><span class="fastof"><span class="muted">of</span>${goalSelect(true)}</span></div><div class="bar"><i style="width:${pct}%;background:var(${done ? "--carbs" : "--ink"})"></i></div>
    <div class="fastrow"><label class="faststart">Started<input id="fastStartAt" type="datetime-local" max="${localInput(now)}" value="${localInput(f.start)}"></label></div>${history}</section>`;
  }
  const last = lastMealMs();
  return `<section class="card fastcard" id="fastCard"><div class="mealtitle"><div><h2>Fasting</h2><p>${!last ? "Not fasting" : now - last < 6e4 ? "Last food just now" : `Last food ${esc(duration(now - last))} ago`}</p></div><button class="btn small" data-pro="faststart">Start now</button></div>
  <div class="fastrow">${last && now - last >= 10 * 6e4 ? `<button class="btn small" data-pro="faststart" data-from="meal">Start from last food</button>` : ""}${goalSelect(false)}</div>${history}</section>`;
}
function refreshFastCard() {
  const el = $("#fastCard"); if (!el) return;
  if (!$("#fastStartAt:focus") && !$("#fastGoal:focus")) { el.outerHTML = fastCard(); return; }
  // A field in the card is still focused (iOS keeps focus after its picker closes): update the times and
  // progress around it in place, so a new start time or goal shows at once without closing the picker.
  const t = document.createElement("template"); t.innerHTML = fastCard(); const next = t.content.firstElementChild;
  for (const sel of [".mealtitle p", ".fasttime b", ".bar", ".fastlog"]) { const a = el.querySelector(sel), b = next.querySelector(sel); if (a && b) a.replaceWith(b); }
}
function startFast(fromMeal) { const f = fastingData(); f.start = fromMeal && lastMealMs() || Date.now(); touch(); render(); }
function endFast() {
  const f = fastingData(); if (!f.start) return;
  const e = Date.now(), ran = e - f.start, kept = ran >= 6e4;
  if (kept) (f.log || (f.log = [])).push({ s: f.start, e });
  f.log = (f.log || []).sort((a, b) => a.s - b.s).slice(-300); delete f.start; touch(); render();
  setSave(kept ? `Fast saved: ${duration(ran)}` : "Fast was under a minute, so it was not saved");
}
function setFastStart(value) {
  const ms = new Date(value).getTime(), f = fastingData();
  if (!Number.isFinite(ms) || ms > Date.now() || Date.now() - ms > 7 * 24 * HOUR) { setSave("Choose a start time within the last 7 days."); refreshFastCard(); return; }
  f.start = ms; touch(); refreshFastCard();
}
setInterval(() => { if (!document.hidden && view === "log") refreshFastCard(); }, 20000);
document.addEventListener("visibilitychange", () => { if (!document.hidden && view === "log") refreshFastCard(); });

/* Spreadsheet export */
// Text that starts like a formula is prefixed so spreadsheet apps show it instead of running it.
function csvCell(v) {
  if (v == null || v === "") return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(+v.toFixed(2)) : "";
  let s = String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
async function saveCsv(name, rows) {
  const text = "﻿" + rows.map(r => r.map(csvCell).join(",")).join("\r\n") + "\r\n", file = new File([text], name, { type: "text/csv" });
  try { if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: name }); return; } } catch (e) { if (e?.name === "AbortError") return; }
  const url = URL.createObjectURL(file), a = document.createElement("a"); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
const loggedDays = () => Object.keys(S.days).filter(d => { const x = peek(d); return x.foods.length || x.w || x.steps || x.water || x.bf || x.vbf || x.note || x.period || (x.m && Object.keys(x.m).length); }).sort();
function exportFoodsCsv() {
  const rows = [["Date", "Time", "Meal", "Food", "Serving", "Servings", "Calories", "Protein (g)", "Carbs (g)", "Fat (g)", ...MICROS.map(m => `${m.label} (${m.u})`)]];
  for (const d of loggedDays()) {
    const foods = peek(d).foods.slice().sort((a, b) => (a.t || "99") .localeCompare(b.t || "99"));
    for (const e of foods) rows.push([d, e.t || "", mealsOff() ? "" : e.meal, e.name, e.serv, e.qty, e.kcal, e.p, e.c, e.f, ...MICROS.map(m => e.n?.[m.k] ?? "")]);
  }
  saveCsv(`tare-food-log-${today()}.csv`, rows);
}
function exportDaysCsv() {
  const T = trendMap(), u = unit(), wu = u === "kg" ? "ml" : "oz", rows = [["Date", `Weight (${u})`, `Trend weight (${u})`, "Calories", "Protein (g)", "Carbs (g)", "Fat (g)", "Calorie target", "Protein target (g)", "Carb target (g)", "Fat target (g)", "Foods logged", "Left out of estimate", ...MEASURES.map(([, l]) => `${l} (${lenUnit()})`), "Period", "Steps", `Water (${wu})`, "Body fat (scale %)", "Body fat (visual %)", "Note"]];
  for (const d of loggedDays()) {
    const x = peek(d), t = totals(d), g = dayPlan(d);
    rows.push([d, x.w ? toUser(x.w) : "", T[d] ? toUser(T[d]) : "", x.foods.length ? t.kcal : "", x.foods.length ? t.p : "", x.foods.length ? t.c : "", x.foods.length ? t.f : "", g.kcal || "", g.kcal ? g.p : "", g.kcal ? g.c : "", g.kcal ? g.f : "", x.foods.length, x.skip ? "yes" : "", ...MEASURES.map(([k]) => x.m?.[k] ? lenUser(x.m[k]) : ""), x.period ? "yes" : "", x.steps || "", x.water ? (u === "kg" ? x.water : +(x.water / 29.5735).toFixed(1)) : "", x.bf || "", x.vbf || "", x.note || ""]);
  }
  saveCsv(`tare-daily-totals-${today()}.csv`, rows);
}
function exportFastsCsv() {
  const stamp = ms => { const d = new Date(ms); return `${iso(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
  const rows = [["Start", "End", "Hours"], ...(S.profile.fasting?.log || []).map(f => [stamp(f.s), stamp(f.e), (f.e - f.s) / HOUR])];
  saveCsv(`tare-fasts-${today()}.csv`, rows);
}

/* Foods high in a nutrient, from the on-device USDA foods */
const RICH = [["p", "Protein", "g", 50], ...MICROS.filter(m => m.goal && m.k !== "water").map(m => [m.k, m.label, m.u, m.dv || m.goal[0]])];
let richKey = "fiber", richBasis = "kcal", richList = [];
// Seasonings, powders, and baby foods top these lists without being things people eat by the portion.
// Ingredients, by-products, fortified drinks, and brand-name products are left out so the list shows everyday whole foods.
const RICH_SKIP = /^(spices|seasoning|leavening|baking|babyfood|infant formula|gelatin|yeast|vital wheat|desserts, rennin|gums|formulated bar|beverages)|\b(powder|dehydrated|freeze-dried|dried|dry|crude|isolate|concentrate|flour|defatted|meal|meat extender|by-products|mature seeds, raw|with (added |high )?vitamin|spleen|lungs?|tablets|supplement|extract|peel|substitute|instant|fortified|breakfast type|pokeberry|sisymbrium|seaweed|mustard spinach|chrysanthemum|cloud ears)\b/;
const branded = name => /\b[A-Z][A-Z'&-]{3,}\b/.test(name);
function richValue(row, key) { return row[key === "p" ? 2 : MICRO_BY_KEY[key].col]; }
function richFoods() {
  if (!foodDb) return [];
  const found = [], dv = (RICH.find(n => n[0] === richKey) || RICH[0])[3];
  for (const entry of foodDb) {
    const r = entry.row, v = richValue(r, richKey);
    if (!(v > 0) || entry.survey || RICH_SKIP.test(entry.lower) || branded(r[0])) continue;
    if (richBasis === "kcal" && !(r[1] >= 20)) continue;
    // A normal portion has to give a real share of the day, which drops herbs, sauces, and garnishes.
    if (v * (r[6] > 0 ? r[6] : 100) / 100 < dv * .1) continue;
    found.push({ entry, score: richBasis === "kcal" ? v / r[1] * 100 : v });
  }
  found.sort((a, b) => b.score - a.score);
  // Keep one version of each food so the list is not ten cuts of the same fish.
  const seen = new Set(), groups = new Map(), out = [];
  for (const x of found) {
    const parts = x.entry.lower.split(",").map(t => t.trim()), key = parts.slice(0, 2).join(","), group = parts[0];
    if (seen.has(key) || (groups.get(group) || 0) >= 2) continue;
    seen.add(key); groups.set(group, (groups.get(group) || 0) + 1); out.push(x);
    if (out.length >= 15) break;
  }
  return out;
}
function richRows() {
  const meta = RICH.find(n => n[0] === richKey) || RICH[0], [, label, u, dv] = meta;
  if (!foodDb) { loadFoodDb().then(() => { if (view === "insights") refreshRich(); }).catch(() => {}); return `<p class="muted" style="margin:0">${esc(foodDbMessage())}</p>`; }
  richList = richFoods();
  if (!richList.length) return `<p class="muted" style="margin:0">No foods found.</p>`;
  const amount = v => `${v >= 100 ? fmt(v) : v >= 10 ? Math.round(v) : +v.toFixed(1)} ${u}`;
  return richList.map((x, i) => {
    const r = x.entry.row, v = richValue(r, richKey), g = r[6] > 0 ? r[6] : 100, perPortion = v * g / 100, portion = r[6] > 0 ? `${r[5]} (${+g.toFixed(0)} g)` : "100 g";
    const basis = richBasis === "kcal" ? `${amount(x.score)} per 100 kcal` : `${amount(v)} per 100 g`;
    return `<button type="button" class="result richrow" data-pro="richadd" data-i="${i}"><span class="fooditem">${foodIcon(r[0])}<span><b>${esc(r[0])}</b><small>${esc(basis)} · ${esc(amount(perPortion))} in ${esc(portion)}, ${Math.round(perPortion / dv * 100)}% DV</small></span></span><span class="addhint" aria-hidden="true">${ICONS.plus}</span></button>`;
  }).join("") + `<p class="muted" style="margin:8px 0 0;font-size:12px">${label} values come from the USDA foods saved on this phone. Tap a food to log it.</p>`;
}
function richCard() {
  return `<section class="card stack"><div class="mealhead"><h2>Foods high in</h2><select id="richKey" aria-label="Nutrient" style="width:auto;max-width:55%">${RICH.map(n => opt(n[0], n[1], richKey)).join("")}</select></div>
  <div class="seg" style="justify-self:start" role="group" aria-label="Compare by">${[["kcal", "Per calorie"], ["g", "Per 100 g"]].map(([k, l]) => `<button type="button" data-pro="richbasis" data-b="${k}" aria-pressed="${richBasis === k}">${l}</button>`).join("")}</div>
  <div class="results" id="richList">${richRows()}</div></section>`;
}
function refreshRich() {
  const list = $("#richList"); if (!list) return;
  list.innerHTML = richRows();
  document.querySelectorAll("[data-pro=richbasis]").forEach(b => b.setAttribute("aria-pressed", b.dataset.b === richBasis));
}
function addRichFood(i) {
  const x = richList[i]; if (!x) return;
  openAdd(mealForNow(), "search");
  M.q = x.entry.row[0]; M.sel = dbFood(x.entry); renderDlg();
  const q = $("#qty"); if (q) { q.focus(); q.select(); }
}

/* Food icons */
const FOOD_ICONS = {
  plantmilk: '<path d="M8 3h8v3l2 3v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9l2-3z"/><path d="M6 9h12"/><path d="M12 13c-1.5 1-1.5 3 0 4 1.5-1 1.5-3 0-4z"/>',
  alcohol: '<path d="M8 3h8l-.5 5a3.5 3.5 0 0 1-7 0z"/><path d="M12 12v8M8.5 20h7"/>',
  coffee: '<path d="M5 9h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z"/><path d="M17 10.5h1a2.5 2.5 0 0 1 0 5h-1.3"/><path d="M9 3.5v2.5M13 3.5v2.5"/>',
  icecream: '<path d="M8 11l4 10 4-10"/><path d="M7 11a5 5 0 0 1 10 0z"/>',
  dairy: '<path d="M8 3h8v3l2 3v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9l2-3z"/><path d="M6 9h12M8 6h8"/>',
  bar: '<rect x="3" y="8" width="18" height="8" rx="2"/><path d="M7.5 8v8M16.5 8v8"/>',
  pizza: '<path d="M12 21 3.5 6.5c5.5-2.7 11.5-2.7 17 0z"/><path d="M5 9c4.5-2 9.5-2 14 0"/><circle cx="12" cy="12.5" r="1"/><circle cx="9.5" cy="10.5" r=".8"/><circle cx="14.5" cy="10.5" r=".8"/>',
  burger: '<path d="M4 11a8 6 0 0 1 16 0z"/><path d="M3.5 14.5h17"/><path d="M5 17.5h14a1.5 1.5 0 0 1-1.5 2.5h-11A1.5 1.5 0 0 1 5 17.5z"/>',
  soup: '<path d="M3 11h18a9 8 0 0 1-18 0z"/><path d="M9 3.5c-1 1.5 1 2.5 0 4.5M14 3.5c-1 1.5 1 2.5 0 4.5"/>',
  bread: '<path d="M6 11a3.5 3.5 0 0 1 0-7h12a3.5 3.5 0 0 1 0 7v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z"/>',
  sweets: '<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r=".9"/><circle cx="14.5" cy="9" r=".9"/><circle cx="14" cy="14.5" r=".9"/><circle cx="9.5" cy="15" r=".9"/>',
  egg: '<path d="M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3z"/>',
  cheese: '<path d="M3 18v-6.5L15 6l6 5.5V18z"/><path d="M3 11.5h18"/><circle cx="8" cy="15" r="1"/><circle cx="15" cy="14.5" r="1.3"/>',
  nut: '<path d="M12 3c4 3 6 7 5 11s-4 6-5 7c-1-1-4-3-5-7s1-8 5-11z"/><path d="M12 8v9"/>',
  fat: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  sauce: '<path d="M10 2.5h4V6l3 4v10a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V10l3-4z"/><path d="M7 13h10"/>',
  drink: '<path d="M6 7h12l-1.5 13.5h-9z"/><path d="M13 7l2-4h3"/>',
  fish: '<path d="M5 12c3-4 6-5 9-5s5.5 2 7 5c-1.5 3-4 5-7 5s-6-1-9-5z"/><path d="M5 12 2 8.5v7z"/><circle cx="16.5" cy="11" r=".8"/>',
  poultry: '<ellipse cx="14.5" cy="9.5" rx="5.5" ry="4.8" transform="rotate(-45 14.5 9.5)"/><path d="M10.6 13.4 6.5 17.5"/><circle cx="5" cy="17.2" r="1.6"/><circle cx="6.8" cy="19" r="1.6"/>',
  meat: '<path d="M4.5 13C4 8 8 4 13 4s8 3 7.5 7.5S16 20 11 20c-3.5 0-6-3-6.5-7z"/><circle cx="13.5" cy="10" r="2.2"/>',
  greenveg: '<path d="M5 19C5 10.5 10 5 20 4c0 10-5.5 15-15 15z"/><path d="M5 19l8-8"/>',
  legume: '<path d="M4 19C6 10 12 5 20 5c-1 8.5-6.5 14-16 14z"/><circle cx="9" cy="14.5" r="1.4"/><circle cx="12.5" cy="11.3" r="1.4"/><circle cx="16" cy="8.4" r="1.2"/>',
  grain: '<path d="M12 21V7"/><path d="M12 7c-1.8-.9-2.6-2.6-2.6-4.6 1.8.3 2.6 2.1 2.6 4.6zM12 7c1.8-.9 2.6-2.6 2.6-4.6-1.8.3-2.6 2.1-2.6 4.6z"/><path d="M12 12c-2.4 0-3.9-1.3-4.4-3.4 2.3 0 3.9 1.3 4.4 3.4zM12 12c2.4 0 3.9-1.3 4.4-3.4-2.3 0-3.9 1.3-4.4 3.4zM12 16.5c-2.4 0-3.9-1.3-4.4-3.4 2.3 0 3.9 1.3 4.4 3.4zM12 16.5c2.4 0 3.9-1.3 4.4-3.4-2.3 0-3.9 1.3-4.4 3.4z"/>',
  fruit: '<path d="M12 7.5c-1.5-1-4-1.5-5.5 0C4 10 5 15.5 7.5 18.5c1.5 2 3 2 4.5 1 1.5 1 3 1 4.5-1C19 15.5 20 10 17.5 7.5c-1.5-1.5-4-1-5.5 0z"/><path d="M12 7.5c0-2 1-3.5 2.5-4.5"/>',
  veg: '<path d="M14.5 9.5 4.6 19.4c-.5.5.1 1 .6.6l9.8-9.9"/><path d="M14.5 9.5c1.6-1.6 3.6-1.4 4.6-.4s1.2 3-.4 4.6l-3.5 3.5"/><path d="M15.5 8.5 17 4M15.5 8.5 20 7"/>',
  plate: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>'
};
// Categories are listed in priority order. The keyword that appears first in the name wins, so "Oats, whey and banana" shows grain.
const FOOD_KINDS = [
  ["plantmilk", /\b(almond|soy|oat|rice|coconut|cashew|pea) (milk|beverage)/],
  ["alcohol", /\b(beer|wine|vodka|whiske?y|rum|gin|tequila|liqueur|alcoholic|cocktail|margarita|sake|brandy|cider)\b/],
  ["coffee", /\b(coffee|espresso|latte|cappuccino|americano|mocha|tea|chai)\b/],
  ["icecream", /ice cream|frozen yogurt|frozen novelt|gelato|sorbet|sherbet|popsicle/],
  ["dairy", /\b(whey|casein|protein (powder|shake)|shake)\b/],
  ["bar", /\bbars?\b/],
  ["pizza", /pizza/],
  ["burger", /cheeseburger|hamburger|burger|sandwich|burrito|taco|hot dog|fast foods?|nuggets|french fries|fries\b|mcdonald|burger king|kfc|wendy|subway|restaurant|wrap\b|quesadilla|nachos/],
  ["soup", /\b(soup|stew|chowder|broth|chili|ramen|pho)\b/],
  ["bread", /english muffin|bagel|bread|toast|\bbuns?\b|\brolls?\b|tortilla|pita|croissant|biscuit|crackers?|naan|waffle|pancake|french toast/],
  ["sweets", /chocolate|cand(y|ies)|cookie|cake|brownie|donut|doughnut|\bpie\b|pastry|muffin|\bsugars?\b|honey|syrup|\bjam\b|jelly|dessert|pudding|gumm|marshmallow|frosting|sweet roll|danish|candied/],
  ["egg", /\beggs?\b|omelet|frittata/],
  ["cheese", /cheese|parmesan|mozzarella|cheddar|feta|ricotta|brie|gouda/],
  ["nut", /peanut|almond|walnut|cashew|pecan|pistachio|hazelnut|macadamia|\bnuts?\b|seeds?\b|chia|flax|tahini|trail mix/],
  ["fat", /olive oil|\boils?\b|mayonnaise|margarine|\blard\b|shortening|dressing|\bghee\b|\bbutter\b/],
  ["dairy", /\bmilk|yogh?urt|kefir|\bcream\b|creamer|skyr/],
  ["sauce", /ketchup|mustard(?! greens)|sauce|salsa|gravy|relish|vinegar|condiment|dip\b/],
  ["drink", /\w+ juice|juice|\bsoda\b|\bcola\b|lemonade|smoothie|\bwater\b|drink|carbonated|kombucha/],
  ["fish", /fish|salmon|tuna|\bcod\b|tilapia|trout|shrimp|prawn|crab|lobster|sardine|anchov|mackerel|halibut|scallop|\bclams?\b|oyster|mussel|crustacean|mollus|seafood|sushi|pollock|catfish|bass\b/],
  ["poultry", /chicken|turkey|\bduck|goose|poultry|quail|ostrich|\bemu\b|pheasant/],
  ["meat", /beef|steak|pork|\bham\b|bacon|lamb|veal|sausage|salami|pepperoni|jerky|venison|bison|game meat|\bmeat|brisket|\bribs?\b|frankfurter|bologna|\bdeli\b|chorizo|prosciutto/],
  ["greenveg", /mustard greens|collards?|green beans|snap beans|string beans|lettuce|spinach|kale|\bsalad|greens|chard|arugula|cabbage|broccoli|brussels|celery|asparagus|herbs?\b|basil|parsley|cilantro|spices?\b/],
  ["legume", /\bbeans?\b|lentil|chickpea|hummus|\btofu\b|tempeh|edamame|\bpeas?\b|soybean|\bsoy\b|falafel/],
  ["grain", /\boats?\b|oatmeal|\brice\b|pasta|noodle|spaghetti|macaroni|quinoa|cereal|granola|flakes|barley|wheat|flour|couscous|bulgur|grits|popcorn|millet|buckwheat|pretzel|\bbran\b|muesli/],
  ["fruit", /apple|banana|orange|berr(y|ies)|grape|melon|pineapple|mango|peach|pear|plum|cherr|kiwi|lemon|lime|apricot|\bfigs?\b|\bdates?\b|raisin|avocado|papaya|pomegranate|tangerine|nectarine|coconut|fruit|clementine|guava|lychee|persimmon|acerola/],
  ["veg", /carrot|pepper|tomato|cucumber|onion|mushroom|\bcorn\b|potato|squash|zucchini|cauliflower|eggplant|beet|radish|garlic|vegetable|okra|artichoke|leek|pumpkin|\byams?\b|turnip|parsnip|olive|pickle|sprouts/]
];
const foodKindCache = new Map();
function foodKind(name) {
  const lower = String(name || "").toLowerCase();
  if (foodKindCache.has(lower)) return foodKindCache.get(lower);
  let best = "plate", at = Infinity;
  for (const [kind, re] of FOOD_KINDS) { const i = lower.search(re); if (i >= 0 && i < at) { best = kind; at = i; } }
  if (foodKindCache.size > 4000) foodKindCache.clear();
  foodKindCache.set(lower, best);
  return best;
}
const foodIcon = name => `<span class="foodicon" aria-hidden="true"><svg viewBox="0 0 24 24">${FOOD_ICONS[foodKind(name)]}</svg></span>`;

/* Describe a meal. A parser on this phone turns "2 eggs, toast with butter" into foods to review.
   It also reads pasted or photographed recipe ingredient lists. Nothing is sent anywhere. */
const WORD_NUMS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, dozen: 12 };
const FRACTIONS = { "½": .5, "¼": .25, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": .125, "⅜": .375, "⅝": .625, "⅞": .875 };
const WEIGHT_G = { mg: .001, g: 1, kg: 1000, oz: 28.3495, lb: 453.592 };
const VOLUME_ML = { ml: 1, l: 1000, cup: 240, tbsp: 15, tsp: 5, floz: 29.5735, glass: 240, mug: 300, pint: 473.176, quart: 946.353, gallon: 3785.41, shot: 44.36, splash: 30, dollop: 30, drizzle: 5, dash: .6, pinch: .3 };
const UNIT_RE = [
  ["floz", /^(fl\.?\s*oz|fluid ounces?)\b\.?/], ["kg", /^(kgs?|kilos?|kilograms?)\b\.?/], ["mg", /^(mgs?|milligrams?)\b\.?/], ["g", /^(g|gr|grams?|grammes?)\b\.?/],
  ["oz", /^(oz|ounces?)\b\.?/], ["lb", /^(lbs?|pounds?)\b\.?/], ["ml", /^(ml|milliliters?|millilitres?)\b\.?/], ["l", /^(l|liters?|litres?)\b\.?/],
  ["cup", /^(cups?|c)\b\.?/], ["tbsp", /^(tbsps?|tbs|tbl|tablespoons?)\b\.?/], ["tsp", /^(tsps?|teaspoons?)\b\.?/], ["glass", /^(glass|glasses)\b/], ["mug", /^mugs?\b/], ["pint", /^(pints?|pts?)\b\.?/], ["quart", /^(quarts?|qts?)\b\.?/], ["gallon", /^(gallons?|gals?)\b\.?/], ["shot", /^shots?\b/], ["splash", /^splash(es)?\b/], ["dollop", /^dollops?\b/], ["drizzle", /^drizzles?\b/], ["dash", /^dash(es)?\b/], ["pinch", /^pinch(es)?\b/],
  ["kcal", /^(kcals?|cals?|calories|calorie)\b\.?/],
  ["count", /^(slices?|pieces?|pcs|scoops?|servings?|cans?|bars?|bottles?|bowls?|plates?|handfuls?|cloves?|sticks?|packets?|packs?|containers?|cartons?|pats?|links?|patty|patties|fillets?|wedges?|strips?|jars?|bags?|box|boxes|packages?|pkgs?|tins?|blocks?)\b/]
];
// Grams in one piece of small foods people count out, from USDA piece weights. The words must be the whole food, so "almond butter" is left alone.
const PIECE_LOOKS = "raw|fresh|ripe|dried|roasted|salted|unsalted|toasted|whole|plain|red|green|black|white|frozen|seedless|cooked|grilled|boiled|steamed|small|medium|large|baby";
const PIECES = [["almonds?", 1.2], ["cashews?", 1.6], ["peanuts?", 1], ["hazelnuts?", 1.4], ["macadamias?(?: nuts?)?", 2.6], ["pistachios?", .7], ["walnuts?(?: halves| half)?", 2], ["pecans?(?: halves| half)?", 1.5],
  ["grapes?", 5], ["strawberr(?:y|ies)", 12], ["blueberr(?:y|ies)", 1.4], ["raspberr(?:y|ies)", 1.9], ["blackberr(?:y|ies)", 5], ["cherr(?:y|ies)", 8.2], ["(?:cherry|grape) tomato(?:es)?", 17], ["olives?", 4], ["dates?", 7.1], ["medjool dates?", 24], ["prunes?", 9.5], ["raisins?", .5],
  ["baby carrots?|carrot sticks?", 10], ["celery sticks?", 4], ["mushrooms?", 18], ["asparagus(?: cooked boiled)?(?: spears?)?", 16], ["brussels? sprouts?", 19], ["(?:garlic|garlic cloves?|cloves? garlic)", 3],
  ["(?:potato )?(?:chips?|crisps?)", 2], ["tortilla chips?", 2.8], ["(?:french )?fries|french fry", 5], ["crackers?|saltines?|saltine crackers?", 3], ["pretzels?", 1.5], ["marshmallows?", 7.2], ["shrimps?|prawns?", 12], ["fried onion rings?", 16], ["(?:sweet )?potato tots?", 7.9], ["sweet potato fries", 5], ["candy gummy", 2.3], ["mars m&m's milk chocolate candies", .9], ["corn yellow kernels on cob cooked", 100], ["mozzarella part skim", 28], ["(?:california|sushi|tuna|salmon|avocado|cucumber|philadelphia|spicy tuna)(?: sushi)? roll", 180]
].map(([w, g]) => [new RegExp(`^(?:(?:${PIECE_LOOKS}) )*(?:${w})$`), g]);
function pieceGrams(text, q) {
  const t = String(text).trim();
  if (q.cw === "piece" && /\broll$/.test(t)) return 0;
  if (q.cw === "stick") return /^(?:(?:un)?salted )?butter$/.test(t) ? 113.4 : /^carrots?$/.test(t) ? 10 : /^celery$/.test(t) ? 4 : 0;
  if (q.n == null || q.g || q.ml || q.kcal || (q.cw && !["piece", "clove", "pc"].includes(q.cw))) return 0;
  return PIECES.find(([re]) => re.test(t))?.[1] || 0;
}
const PREP_WORDS = /\b(chopped|diced|minced|sliced|thinly|finely|roughly|coarsely|beaten|whisked|sifted|drained|rinsed|toasted lightly|divided|softened|melted|cubed|shredded|peeled|seeded|trimmed|packed|heaping|level|room temperature|at room temperature|to taste|optional|for garnish|for serving|plus more|or more|as needed|about|around|approximately|roughly|some|like)\b/g;
const COUNTLESS = new Set(["cup", "tbsp", "tsp", "ml", "l", "mg", "g", "kg", "oz", "lb", "floz", "glass"]);
// "a cup and a half" and "two and a half" as plain numbers. A half that starts another food ("an egg and a half avocado") is left alone.
const HALF_MORE = new RegExp(`\\b(${Object.keys(WORD_NUMS).filter(w => w !== "dozen").join("|")}|\\d+)\\s+(?:([a-z]+)\\s+)?and\\s+a\\s+half\\b`, "gi");
function joinHalves(all, n, unitWord) {
  const v = (WORD_NUMS[n.toLowerCase()] ?? +n) + .5;
  if (!unitWord) return /^an?$/i.test(n) ? all : String(v);
  const u = takeUnit(unitWord.toLowerCase());
  return u && !u.rest ? `${v} ${unitWord}` : all;
}
function normalizeFractions(s) {
  // Commas inside numbers are thousands ("1,200") or decimals ("1,5"), not separators between foods.
  return String(s).replace(/(^|[^\d.,])(\d{1,3}(?:,\d{3})+)(?![\d,])/g, (_, a, n) => a + n.replace(/,/g, ""))
    .replace(/(^|[^\d.,])(\d+),(\d{1,2})(?![\d,])/g, "$1$2.$3")
    .replace(/(\d+)?\s*([½¼¾⅓⅔⅛⅜⅝⅞])/g, (_, d, f) => String((d ? +d : 0) + FRACTIONS[f]))
    .replace(/\b(\d+)\s+and\s+(\d+)\/(\d+)\b/g, (_, w, a, b) => String(+w + a / b))
    .replace(HALF_MORE, joinHalves)
    .replace(/(\d)-(?=(?:oz|ounces?|lbs?|pounds?|g|grams?|ml)\b)/gi, "$1 ");
}
// Reads a leading amount such as "2", "1 1/2", "0.5", "2-3", "a", "half a", or "a couple of".
function takeQuantity(s) {
  let m;
  if ((m = s.match(/^half\s+(?:a\s+)?dozen\s+(?:of\s+)?/))) return { n: 6, rest: s.slice(m[0].length) };
  if ((m = s.match(/^([a-z]+|\d+(?:\.\d+)?)\s+dozen\s+(?:of\s+)?/)) && (WORD_NUMS[m[1]] ?? +m[1]) > 0) return { n: (WORD_NUMS[m[1]] ?? +m[1]) * 12, rest: s.slice(m[0].length) };
  if ((m = s.match(/^(\d+(?:[.,]\d+)?)\s*(?:-|to)\s*(\d+(?:[.,]\d+)?)(?![\d%])/))) return { n: (+m[1].replace(",", ".") + +m[2].replace(",", ".")) / 2, rest: s.slice(m[0].length) };
  if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)(?![\d%])/)) && +m[3]) return { n: +m[1] + m[2] / m[3], rest: s.slice(m[0].length) };
  if ((m = s.match(/^(\d+)\/(\d+)(?![\d%])/)) && +m[2]) return { n: m[1] / m[2], rest: s.slice(m[0].length) };
  if ((m = s.match(/^(\d+(?:[.,]\d+)?)(?![\d.,]|\s*%)(?:\s*x\b)?/))) return { n: +m[1].replace(",", "."), rest: s.slice(m[0].length) };
  if ((m = s.match(/^(a\s+half|half(\s+an?)?)\s+(of\s+)?/))) return { n: .5, rest: s.slice(m[0].length) };
  if ((m = s.match(/^(a\s+)?couple(\s+of)?\s+/))) return { n: 2, rest: s.slice(m[0].length) };
  if ((m = s.match(/^(a\s+)?few\s+/))) return { n: 3, rest: s.slice(m[0].length) };
  if ((m = s.match(/^([a-z]+)\s+/)) && WORD_NUMS[m[1]] != null) return { n: WORD_NUMS[m[1]], rest: s.slice(m[0].length) };
  return null;
}
function takeUnit(s) {
  const t = s.replace(/^\s+/, "");
  for (const [u, re] of UNIT_RE) { const m = t.match(re); if (m) return { u, word: stemWord(m[0].trim().replace(/\.$/, "")), rest: t.slice(m[0].length) }; }
  return null;
}
// Turns an amount and unit into grams, milliliters, or a count.
function quantityFrom(n, unitHit) {
  if (!unitHit) return { n };
  if (unitHit.u === "kcal") return { n, kcal: n };
  if (WEIGHT_G[unitHit.u]) return { n, g: n * WEIGHT_G[unitHit.u] };
  if (VOLUME_ML[unitHit.u]) return { n, ml: n * VOLUME_ML[unitHit.u], vol: unitHit.u };
  return { n, cw: unitHit.word, box: unitHit.word };
}
function readAmount(text) {
  let s = normalizeFractions(text).trim(), q = {};
  const lead = takeQuantity(s);
  if (lead) {
    s = lead.rest.trim();
    // "1 (15 oz) can beans" gives the size of each can.
    const inner = s.match(/^\((\d+(?:[.,]\d+)?)\s*([a-z. ]+?)\)\s*/) || s.match(/^(\d+(?:\.\d+)?)\s*(oz|ounces?|lbs?|g|grams?|ml)\.?\s+(?=(?:cans?|jars?|bags?|box|boxes|packages?|pkgs?|tins?|blocks?|bottles?|cartons?|containers?|packets?|packs?)\b)/);
    const innerUnit = inner && takeUnit(inner[2]);
    if (innerUnit && innerUnit.u !== "count") { q = quantityFrom(lead.n * +inner[1].replace(",", "."), innerUnit); s = s.slice(inner[0].length); const c = takeUnit(s); if (c?.u === "count") { s = c.rest; q.box = c.word; } }
    else { const u = takeUnit(s); q = quantityFrom(lead.n, u); if (u) s = u.rest;
      // "1 lb 4 oz" is one amount.
      const more = u && WEIGHT_G[u.u] ? takeQuantity(s.trim()) : null, u2 = more && takeUnit(more.rest);
      if (u2 && WEIGHT_G[u2.u] < WEIGHT_G[u.u]) { q.g += more.n * WEIGHT_G[u2.u]; s = u2.rest; }
    }
  } else {
    const unitFirst = takeUnit(s);
    if (unitFirst && unitFirst.u !== "count" && /^\s+of\b/.test(unitFirst.rest)) { q = quantityFrom(1, unitFirst); s = unitFirst.rest; }
    const tail = s.match(/\s(\d+(?:[.,]\d+)?)\s*([a-z. ]{1,12})$/) || s.match(/\s*\bx\s*(\d+)$/) || s.match(/\s(\d+)\s*x$/);
    if (tail) { const u = tail[2] ? takeUnit(tail[2]) : null; if (!tail[2] || (u && u.rest.trim() === "")) { q = quantityFrom(+tail[1].replace(",", "."), u); s = s.slice(0, tail.index); } }
  }
  // "chicken (6 oz)" and "1 chicken breast (170 g)" give the total in parentheses.
  const size = !q.g && !q.ml && !q.kcal && (q.n == null || q.n === 1) ? s.match(/\((\d+(?:\.\d+)?)\s*([a-z. ]+?)\)\s*$/) : null, su = size && takeUnit(size[2]);
  if (su && !su.rest.trim() && (WEIGHT_G[su.u] || VOLUME_ML[su.u])) q = quantityFrom(+size[1], su);
  s = s.replace(/^\s*of\s+(the\s+)?/, "").replace(/\([^)]*\)/g, " ");
  return { q, food: s };
}
// Everyday words mapped to how food databases name them.
const WORD_SWAPS = [[/(?<!french )\btoast\b/g, "toasted bread"], [/\boj\b/g, "orange juice"], [/\bpb\b/g, "peanut butter"], [/\bevoo\b/g, "olive oil"], [/\bcoke\b/g, "cola"], [/\b(french )?fries\b/g, "french fries"], [/^\s*asparagus( spears?)?\s*$/, "asparagus cooked boiled"], [/\bsweet potato french fries\b/g, "sweet potato fries"], [/^\s*(green |black )?olives?\s*$/, "ripe olives"], [/\bspuds?\b/g, "potato"], [/\b(red|white) wine\b(?! vinegar)/g, "table wine $1"], [/^\s*wine\s*$/, "table wine red"],
  [/\bomelettes?\b/g, "omelet"], [/\bcorn on the cob\b|\bears? of corn\b/g, "corn yellow kernels on cob cooked"], [/\bm\s*&\s*m'?s?\b/g, "mars m&m's milk chocolate candies"], [/\boreos?\b/g, "cookie chocolate sandwich"], [/^\s*(chicken (fettuccine )?alfredo)\s*$/, "pasta cream sauce poultry"], [/^\s*(green |garden |mixed )?salad\s*$/, "mixed salad greens"], [/\b(steamed|mixed) (vegetables|veggies)\b/g, "vegetables mixed frozen cooked"], [/^\s*(tap |ice |iced )?water\s*$/, "water tap drinking"],
  [/\b(sparkling water|seltzer( water)?|club soda)\b/g, "water carbonated"], [/^\s*nutella\s*$/, "chocolate hazelnut spread"], [/\bpop ?tarts?\b/g, "toaster pastries fruit frosted"], [/\b(instant ramen|cup (of )?noodles?|cup ramen)\b/g, "soup ramen noodle"],
  [/^\s*chips\s*$/, "potato chips"], [/^\s*protein powder\s*$/, "whey protein"], [/^\s*pitas?( bread)?\s*$/, "bread pita"], [/\bstring cheese\b/g, "mozzarella part skim"], [/\bmilkshakes?\b/g, "milk shake"], [/^\s*stir fry\s*$/, "stir fry vegetables"], [/\bhalfandhalf\b/g, "half and half cream"], [/\bhotdogs?\b/g, "hot dog"],
  [/^\s*couscous\s*$/, "couscous cooked"], [/\btater tots?\b/g, "potato tots"], [/\bkit ?kats?\b/g, "kit kat wafer bar"], [/\bgumm(y|ies)( bears?| worms?)?\b/g, "candy gummy"], [/\b(white claws?|hard seltzers?)\b/g, "hard seltzer"], [/^\s*apple juice\s*$/, "apple juice 100%"],
  [/^\s*blueberry muffins?\s*$/, "muffins blueberry commercially prepared"], [/^\s*sour cream\s*$/, "sour cream regular"], [/^\s*(cafe )?mocha\s*$/, "coffee cafe mocha"], [/^\s*(cherry|grape) tomato(es)?\s*$/, "tomatoes grape raw"], [/^\s*onion rings?\s*$/, "fried onion rings"], [/^\s*rice\s*$/, "white rice"], [/^\s*ground beef\s*$/, "ground beef 80% cooked"], [/^\s*turkey breast\s*$/, "turkey breast meat only cooked roasted"],
  [/\b(spaghetti|pasta) bolognese\b/g, "pasta with tomato based sauce and meat"], [/^\s*(chipotle|burrito) bowls?\s*$/, "burrito bowl"]];
// Grams per milliliter for foods whose entry has no cup or spoon measure. Used only as a flagged guess.
const DENSITY = [[/\b(rolled oats|oats|oatmeal|granola|muesli)\b.*\b(dry|rolled|old fashioned|steel cut|quick)\b|^oats\b/, .34], [/\b(cereal|flakes|puffed|crisps?)\b/, .15], [/\bflour\b/, .52], [/\bcocoa\b/, .35], [/\b(protein|whey|casein)\b.*\bpowder|\bwhey\b/, .4], [/\bsugars?, brown\b|\bbrown sugar/, .92], [/\bsugar\b/, .83], [/\b(honey|syrup|molasses)\b/, 1.4], [/\b(peanut|almond|cashew|nut|seed) butter|\btahini\b/, 1.07], [/\b(oil|ghee)\b/, .91], [/\bbutter\b/, .95], [/\b(rice|quinoa|couscous|lentils?|beans?|chickpeas?)\b.*\b(raw|dry|uncooked)\b/, .78], [/\b(rice|quinoa|couscous|beans?|lentils?|chickpeas?)\b/, .7], [/\b(pasta|noodles?|macaroni|spaghetti)\b/, .58], [/\b(almonds?|walnuts?|cashews?|peanuts?|pecans?|nuts?|pistachios?)\b/, .58], [/\bcheese\b.*\b(shredded|grated)\b|\bparmesan\b/, .47], [/\b(spinach|lettuce|greens|kale|arugula)\b/, .13], [/\b(berr(y|ies)|grapes?|cherr(y|ies))\b/, .62], [/\b(milk|juice|water|broth|stock|yogurt|kefir|cream|soup|coffee|tea|beverage|drink|soda|cola|beer|wine)\b/, 1.02]];
// Drinks and other liquids weigh about 1 g per ml, so a volume converts reliably for them.
const LIQUID = DENSITY[DENSITY.length - 1][0], liquidDensity = name => LIQUID.test(String(name).toLowerCase()) && !/\b(sour|whipped|powder|dry|dehydrated)\b/i.test(name);
const densityGuess = name => { const l = String(name).toLowerCase(); for (const [re, d] of DENSITY) if (re.test(l)) return d; return .6; };
function cleanFoodWords(s, recipe) {
  let t = fold(s).replace(recipe ? /,/g : /$^/, " ").replace(PREP_WORDS, " ");
  for (const [re, to] of WORD_SWAPS) t = t.replace(re, to);
  t = t.replace(/\s+or\s+.*$/, "").replace(/[^a-z0-9%&'\- ]/g, " ").replace(/\s+/g, " ").trim();
  t = t.replace(/^(and|with|of|the|my|some)\s+/, "").replace(/\s+(and|with|of)$/, "").trim();
  return t;
}
// Phrases like "mac and cheese" stay whole when a food with that name exists.
// Splits "toast and 2 eggs" into foods while keeping dishes like "mac and cheese" whole.
const JOIN = /(\s+(?:and|with|w\/|plus|&)\s+)/, HAS_AMOUNT = /^(\d|[¼½¾⅓⅔⅛]|(a|an|one|two|three|four|five|six|seven|eight|nine|ten|half|some|few|couple)\b)/i;
function splitJoined(piece) {
  // A part that starts with its own amount ("2 eggs", "a glass of milk") always begins a separate food.
  // Only those joins are cut here; the rest of each group is judged on its own below.
  const bits = piece.split(JOIN), groups = [bits[0]];
  for (let i = 1; i < bits.length; i += 2) { if (HAS_AMOUNT.test(bits[i + 1].trim())) groups.push(bits[i + 1]); else groups[groups.length - 1] += bits[i] + bits[i + 1]; }
  return groups.flatMap(splitDish);
}
function splitDish(piece) {
  const parts = piece.split(/\s+(?:and|with|w\/|plus|&)\s+/);
  if (parts.length < 2) return [piece];
  const whole = cleanFoodWords(readAmount(piece).food), top = whole ? rankFoods(whole)[0] : null;
  // In "pancakes with syrup" the dish comes first, so a syrup or a candy is not the whole of it.
  const lead = top && searchTokens(top.name)[0], first = searchTokens(cleanFoodWords(readAmount(parts[0]).food)).map(stemWord);
  const dish = !/\swith\s/.test(piece) || first.some(w => stemWord(lead || "").startsWith(w) || w.startsWith(stemWord(lead || "-")));
  if (top && dish && /\b(and|with|&)\b/i.test(top.name)) return [piece];
  return parts;
}
function splitFoodText(text, recipe) {
  // Photo text often reads "lb" as "1b" or "Ib" and "oz" as "0z".
  const fixed = String(text || "").replace(/\r/g, "").replace(/(\d[\d./]*\)?\s*)[1Il|]bs?\b/g, "$1lb").replace(/(\d[\d./]*\)?\s*)0z\b/gi, "$1oz");
  const lines = normalizeFractions(MEAL_WORDS.reduce((t, [re, to]) => t.replace(re, to), expandShorthand(fixed))).split(/\n|;/).map(l => l.replace(/^\s*([-*•·▢□]|\d+[.)]\s)\s*/, "").trim()).filter(Boolean);
  // A recipe's first line is usually its title.
  if (recipe && lines.length >= 3 && titleFromText(lines[0])) lines.shift();
  const pieces = [];
  let inSteps = false;
  for (const line of lines) {
    if (recipe) {
      const words = line.split(/\s+/).length, lower = line.toLowerCase(), head = lower.replace(/[:.]$/, "").trim();
      // Lines under a Directions heading are steps, not ingredients, until another list starts.
      if (/^(directions|instructions|method|preparation|steps|how to make( it)?|notes?|nutrition( facts| information)?)$/.test(head)) { inSteps = true; continue; }
      if (/^ingredients$/.test(head)) { inSteps = false; continue; }
      if (inSteps) continue;
      if (/:$/.test(line) || /^(ingredients|directions|instructions|method|preparation|steps?|notes?)\b/.test(lower) || /\b(serves|servings|yield|makes)\b/.test(lower)) continue;
      if (words > 12 || (!takeQuantity(normalizeFractions(lower)) && words > 5)) continue;
      if (/\bto taste\b/.test(lower)) continue;
      const trimmed = lower.replace(PREP_WORDS, " ").replace(/\b(and|or|then)\s*(?=,|$)/g, "").replace(/,\s*(and|or)\b/g, ",").replace(/[,\s]+$/, "").replace(/^(\d)\s*([a-z])/, "$1 $2");
      pieces.push(...splitJoined(trimmed));
    } else {
      const clean = line.toLowerCase().replace(/^(i\s+)?(had|ate|eaten|drank|have|having|eat|drink)\s+/, "").replace(/\s+for\s+(breakfast|lunch|dinner|a snack|snack)\b/, "");
      for (const part of clean.split(/,|\s+then\s+/)) if (part.trim()) pieces.push(...splitJoined(part.trim()));
    }
  }
  return pieces.slice(0, 40);
}
function servingsFromText(text) { const m = String(text || "").match(/\b(?:serves|servings?|yields?|makes)\s*:?\s*(?:about\s+)?(\d+)/i); return m ? +m[1] : 0; }
function titleFromText(text) { const first = String(text || "").split("\n").map(l => l.trim()).find(Boolean) || ""; return !/\d/.test(first) && first.split(/\s+/).length <= 6 && first.length <= 60 ? first.replace(/[:.]$/, "") : ""; }

// The size of one serving of a food, as a count of something, grams, or milliliters.
function servingShape(text, grams) {
  const t = normalizeFractions(String(text || "").toLowerCase()), lead = takeQuantity(t), rest = lead ? lead.rest : t, u = takeUnit(rest), count = lead ? lead.n : 1, out = { count, word: "" };
  if (u && VOLUME_ML[u.u]) out.ml = count * VOLUME_ML[u.u];
  else if (u && WEIGHT_G[u.u]) out.g = count * WEIGHT_G[u.u];
  else out.word = stemWord((u ? u.word : (rest.trim().split(/[\s(,]+/)[0] || "")));
  const w = parseServing(t);
  if (grams > 0) out.g = grams; else if (w && out.g == null && out.ml == null) { if (w.unit === "ml") out.ml = w.amt; else out.g = w.amt * (w.unit === "oz" ? SERVING_UNITS.oz : 1); }
  if (out.word && COUNTLESS.has(out.word)) out.word = "";
  return out;
}
// Returns grams for USDA foods or servings for other foods, and whether the conversion is reliable.
function convertAmount(f, q) {
  const n = q.n ?? 1, given = q.n != null;
  if (q.kcal) return f.kcal > 0 ? { amt: f.db ? q.kcal / f.kcal * 100 : q.kcal / f.kcal, sure: true } : { amt: 0, sure: false };
  if (f.db) {
    const p = f.portion && f.portionGrams ? servingShape(f.portion, f.portionGrams) : null;
    if (q.g) return { amt: q.g, sure: true };
    // A whipped portion (a cup of whipped cream weighs half as much) does not apply to a poured amount.
    if (q.ml) return p?.ml && !/\bwhipped\b/i.test(f.portion) ? { amt: q.ml * p.g / p.ml, sure: true } : { amt: q.ml * densityGuess(f.name), sure: liquidDensity(f.name) };
    if (!given && f.typical) return { amt: f.typical, sure: true };
    if (q.each) return { amt: n * q.each, sure: true };
    // No amount typed means the listed serving as a whole ("2 slices", "5 tomatoes"), but never a whole roast or turkey breast.
    if (p && !given && !q.cw) return { amt: p.g > 700 ? 100 : p.g, sure: true };
    // "6 onion rings" is not six restaurant orders.
    if (p && given && !q.cw && (p.g > 700 || n > 1 && /\b(order|bag|pouch)\b/i.test(f.portion))) return { amt: n * p.g, sure: false };
    // "1 cup" or "1 serving" says nothing about the weight of one piece, so a bare count is only a guess.
    if (p && given && !q.cw && (p.ml || !p.word || /^(serving|standard|nlea|cup|package|container)$/.test(p.word))) return { amt: n / (p.count || 1) * p.g, sure: false };
    if (p) return { amt: n / (p.count || 1) * p.g, sure: !q.cw || !given || stemWord(q.cw) === p.word };
    return { amt: n * 100, sure: !given };
  }
  const s = servingShape(f.serv), w = servingWeight(f);
  if (w?.unit === "ml" && !s.ml) { s.ml = w.amt; delete s.g; }
  if (q.each && w?.unit === "g") return { amt: n * q.each / w.amt, sure: true };
  if (q.g) return s.g ? { amt: q.g / s.g, sure: true } : s.ml ? { amt: q.g / (s.ml * densityGuess(f.name)), sure: false } : { amt: 1, sure: false };
  if (q.ml) return s.ml ? { amt: q.ml / s.ml, sure: true } : s.g ? { amt: q.ml * densityGuess(f.name) / s.g, sure: false } : { amt: 1, sure: false };
  if (s.word) return { amt: given || q.cw ? n / (s.count || 1) : 1, sure: true };
  // "2 beers" and "a latte" mean whole drinks when the serving is a full drink.
  if (!q.cw && w?.unit === "ml" && w.amt >= 200) return { amt: n, sure: true };
  return { amt: n, sure: !given };
}
// People say "cooked rice" while food names start with the noun ("Rice, cooked"), so both word orders are tried.
function rankPhrase(query) {
  const words = query.split(" "), best = new Map(), orders = [query];
  if (words.length > 1) orders.push([words[words.length - 1], ...words.slice(0, -1)].join(" "));
  for (const text of orders) for (const x of rankFoodsScored(text)) { const k = foodKey(x.food), had = best.get(k); if (text !== query) x.score -= 6; if (!had || x.score > had.score) best.set(k, x); }
  return [...best.values()].sort((a, b) => b.score - a.score);
}
const CANNED_DRINK = /\b(coke|cola|soda|pop|beer|sprite|pepsi|water|iced tea|lemonade|cider|seltzer)\b/;
// Words that say how a food was made or sized rather than what it is.
const HOW_WORDS = /^(a|an|and|or|of|the|with|on|in|no|grilled|roasted|baked|steamed|cooked|boiled|homemade|fresh|hot|iced|plain|small|medium|large|big|extra|whole|my|some|half|side|leftover|frozen|drinking)$/;
// The words asked for that the chosen food's name does not contain, allowing for a small typo.
function missedWords(it) {
  const f = it.alts[it.ai]; if (!f) return [];
  const name = fold(f.name), tokens = searchTokens(name), stems = tokens.map(stemWord);
  return searchTokens(it.asked || it.query).filter(w => !HOW_WORDS.test(w) && !/^\d/.test(w) && !stems.includes(stemWord(w)) && !name.includes(w) && !(w.length >= 4 && tokens.some(t => t[0] === w[0] && editDistance(w, t, 1) <= 1)));
}
function matchPiece(piece, recipe) {
  const { q, food } = readAmount(piece);
  let query = cleanFoodWords(food, recipe), ranked = query ? rankPhrase(query) : [];
  const near = NEAR_DISHES.find(([re]) => re.test(query)), asked = query;
  if (near) { query = near[1]; ranked = rankPhrase(query); }
  // A can or bottle of a drink is a standard size.
  if (/^(can|bottle)$/.test(q.cw || "") && !q.ml && CANNED_DRINK.test(query)) q.ml = q.n * (q.cw === "can" || /\b(beer|cider)\b/.test(query) ? 355 : 500);
  const each = pieceGrams(query, q);
  if (each) q.each = each;
  if (q.vol === "glass" && /\bwine\b/.test(query)) q.ml = q.n * 147;
  // "2 small potatoes" is about potatoes, not foods with "small" in the name.
  const plain = query.replace(/\b(small|medium|large|big|extra)\b/g, " ").replace(/\s+/g, " ").trim();
  if (plain && plain !== query && !/\b(small|medium|large|big|extra)\b/i.test(ranked[0]?.food.name || "")) { query = plain; ranked = rankPhrase(query); }
  // Drop words from the front ("grilled chicken breast" → "chicken breast") until something matches.
  const full = query.split(" ");
  for (let words = full; !ranked.length && words.length > 1;) { words = words.slice(1); query = words.join(" "); ranked = rankPhrase(query); }
  for (let words = full; !ranked.length && words.length > 1;) { words = words.slice(0, -1); query = words.join(" "); ranked = rankPhrase(query); }
  // "2 cans of kidney beans" means the canned kind.
  if (/^(can|tin)$/.test(q.box || "") && ranked.length && !/\bcanned\b/i.test(ranked[0].food.name)) {
    const canned = ranked.findIndex(x => /\bcanned\b/i.test(x.food.name) && x.score >= ranked[0].score - 40);
    if (canned > 0) { const [hit] = ranked.splice(canned, 1); ranked.unshift({ ...hit, score: ranked[0].score }); }
  }
  ranked = ranked.slice(0, 6);
  const alts = ranked.map(x => x.food), item = { text: piece.trim(), query, asked, q, alts, ai: 0, amt: 0, sure: true };
  if (alts.length) {
    // A close match whose serving converts cleanly beats the top match whose serving does not.
    const reach = q.ml || q.g ? 40 : 15, head = x => stemWord(searchTokens(x.food.name)[0] || "");
    const firstSure = ranked.findIndex(x => x.score >= ranked[0].score - (q.ml && head(x) === head(ranked[0]) ? 150 : reach) && convertAmount(x.food, q).sure);
    item.ai = firstSure > 0 ? firstSure : 0;
    // A food you have logged before beats a database food with a similar name, as long as it can convert the amount.
    const pickedSure = convertAmount(alts[item.ai], q).sure;
    const typed = new Set(searchQuery(query).stems), known = alts.findIndex(f => foodHistory().has(f.name) && searchTokens(String(f.name).toLowerCase()).every(w => typed.has(stemWord(w))) && (!pickedSure || convertAmount(f, q).sure));
    if (known >= 0) item.ai = known;
    setParsedAmount(item);
  }
  return item;
}
function setParsedAmount(it) {
  const f = it.alts[it.ai], q = it.q, given = q.n != null || q.g || q.ml || q.kcal;
  // With no amount typed, use the amount usually eaten, so "banana" logs the 2 bananas you have every morning.
  const usual = given ? null : usualAmount(f), c = usual ? { amt: usual, sure: true } : convertAmount(f, q);
  it.amt = +c.amt.toFixed(c.amt >= 10 ? 0 : 2); it.sure = c.sure;
}
function parsedTotals(it) { const f = it.alts[it.ai], k = f.db ? it.amt / 100 : it.amt; return { kcal: f.kcal * k, p: f.p * k, c: f.c * k, f: f.f * k }; }
function reparse() {
  const P = M.parse, recipe = P.target === "recipe";
  P.items = splitFoodText(P.text, recipe).map(x => matchPiece(x, recipe));
}
function parseRowHTML(it, i) {
  if (!it.alts.length) return `<div class="pitem"><div class="prow"><span class="pmiss">No match for “${esc(it.query || it.text)}”</span><button type="button" class="iconbtn quiet" data-pro="pdel" data-i="${i}" aria-label="Remove ${esc(it.text)}">${ICONS.close}</button></div></div>`;
  const f = it.alts[it.ai], k = parsedTotals(it);
  return `<div class="pitem"><span class="ptext">${esc(it.text)}</span><div class="prow">${foodIcon(f.name)}<select data-palt="${i}" aria-label="Food for ${esc(it.text)}">${it.alts.map((a, j) => `<option value="${j}" ${j === it.ai ? "selected" : ""}>${esc(a.name)}${a.db ? "" : ` · ${esc(a.serv)}`}</option>`).join("")}</select></div>
  <div class="prow"><input data-pamt="${i}" type="number" inputmode="decimal" min="0" step="any" value="${it.amt}" aria-label="Amount of ${esc(f.name)}"><span class="punit">${f.db ? "g" : `× ${esc(f.serv)}`}</span><span class="pkcal" id="pk${i}">${fmt(k.kcal)} kcal</span><button type="button" class="iconbtn quiet" data-pro="pdel" data-i="${i}" aria-label="Remove ${esc(f.name)}">${ICONS.close}</button></div>${missedWords(it).length ? `<span class="pwarn">Tare has no exact match for “${esc(it.asked)}”. This is the closest it found, so check the food.</span>` : ""}${it.sure ? "" : `<span class="pwarn">Check this amount. Tare guessed the serving size.</span>`}</div>`;
}
function parsedSummary() {
  const items = M.parse.items.filter(it => it.alts.length && it.amt > 0), t = items.reduce((a, it) => { const k = parsedTotals(it); return { kcal: a.kcal + k.kcal, p: a.p + k.p, c: a.c + k.c, f: a.f + k.f }; }, { kcal: 0, p: 0, c: 0, f: 0 });
  return { n: items.length, text: `${fmt(t.kcal)} kcal · ${Math.round(t.p)}P ${Math.round(t.c)}C ${Math.round(t.f)}F` };
}
function parsedListHTML() {
  const P = M.parse; if (!P.items.length) return P.text.trim() ? `<p class="muted" style="margin:0">No foods found yet.</p>` : "";
  const s = parsedSummary(), recipe = P.target === "recipe";
  return `<div class="plist">${P.items.map(parseRowHTML).join("")}</div><p class="mono muted" id="pTotal" style="margin:0">${s.n} ${s.n === 1 ? "food" : "foods"} · ${s.text}</p><p class="err" id="pErr" role="alert" hidden></p><div><button type="button" class="btn primary" data-pro="padd" ${s.n ? "" : "disabled"}>${recipe ? `Add ${s.n} to recipe` : `Add ${s.n} ${s.n === 1 ? "food" : "foods"}`}</button></div>`;
}
function refreshParsed() { const box = $("#plist"); if (box) box.innerHTML = parsedListHTML(); }
// Describe and recipe import each keep their own text while the add sheet is open.
function parseState(target) { const all = M.parses || (M.parses = {}); M.parse = all[target] || (all[target] = { target, text: "", items: [], msg: "" }); return M.parse; }
function describeBody() {
  const P = parseState("log");
  return `<p class="muted" style="margin:0">Type what you ate, or use your keyboard's microphone to say it. Separate foods with commas or “and”. Amounts can be calories, like “300 calories of rice”.</p><textarea id="ptext" rows="3" placeholder="2 eggs, 300 calories of rice, black coffee" aria-label="Describe what you ate" autocapitalize="none" spellcheck="false" enterkeyhint="done">${esc(P.text)}</textarea><div id="plist" class="stack" style="gap:10px">${parsedListHTML()}</div><p class="muted" style="margin:0;font-size:12px">Matching runs on this phone using Tare's foods and your saved foods. Review each match before adding.</p>`;
}
function recipeImportHTML() {
  const P = parseState("recipe");
  return `<details class="micropanel rimport" id="rimport" ${P.open ? "open" : ""}><summary>Import ingredients <span>paste or photo</span></summary><div class="stack" style="gap:10px;padding-bottom:12px"><p class="muted" style="margin:0;font-size:13px">Paste an ingredient list from a recipe site, or photograph a cookbook page. One ingredient per line works best.</p><textarea id="ptext" rows="4" placeholder="2 cups cooked rice&#10;1 lb ground turkey&#10;1 (15 oz) can black beans, drained" aria-label="Ingredient list" autocapitalize="none" spellcheck="false">${esc(P.text)}</textarea><div><label class="btn small filebtn" for="recipePhoto">Read a recipe photo</label><input id="recipePhoto" type="file" accept="image/*" hidden></div>${P.msg ? `<p class="muted" role="status" id="pstatus" style="margin:0">${esc(P.msg)}</p>` : `<p role="status" id="pstatus" hidden></p>`}<div id="plist" class="stack" style="gap:10px">${parsedListHTML()}</div></div></details>`;
}
let parseTimer = null;
const STEPS_MAX = 4000;
// The directions from pasted or photographed recipe text: the lines under a Directions, Instructions, Method, or Steps
// heading, up to the next heading such as Notes or Nutrition.
function directionsFromText(text) {
  const lines = String(text || "").replace(/\r/g, "").split("\n"), out = [];
  let on = false;
  for (const raw of lines) {
    const line = raw.trim(), head = line.toLowerCase().replace(/[:.]$/, "");
    if (/^(directions|instructions|method|preparation|steps|how to make( it)?)$/.test(head)) { on = true; continue; }
    if (on && /^(notes?|nutrition( facts| information)?|ingredients|equipment|tips?)$/.test(head)) break;
    if (on && line) out.push(line);
  }
  return out.join("\n").slice(0, STEPS_MAX);
}
function addParsed() {
  const P = M.parse, items = P.items.filter(it => it.alts.length && it.amt > 0);
  if (!items.length) return;
  if (P.target === "recipe") {
    if (!String(M.recipe.steps || "").trim()) { const steps = directionsFromText(P.text); if (steps) M.recipe.steps = steps; }
    for (const it of items) { const f = it.alts[it.ai]; M.recipe.items.push({ food: f, qty: f.db ? +(it.amt / 100).toFixed(3) : it.amt }); }
    M.parse = M.parses.recipe = { target: "recipe", text: "", items: [], msg: "", open: false }; renderDlg(); return;
  }
  const big = items.find(it => parsedTotals(it).kcal > ENTRY_KCAL_MAX);
  if (big) { const err = $("#pErr"); if (err) { err.textContent = "One of these amounts looks too large. Check it and try again."; err.hidden = false; } return; }
  for (const it of items) { const f = it.alts[it.ai]; if (f.db) addEntry({ name: f.name, serv: `${it.amt} g`, kcal: f.kcal * it.amt / 100, p: f.p * it.amt / 100, c: f.c * it.amt / 100, f: f.f * it.amt / 100, ...(f.n ? { n: scaleN(f.n, it.amt / 100) } : {}) }, 1); else addEntry(f, it.amt); }
  $("#dlg").close(); render(); setSave(`Added ${items.length} ${items.length === 1 ? "food" : "foods"}`);
}
async function readRecipePhoto(file) {
  const P = parseState("recipe"), status = () => $("#pstatus");
  P.open = true; P.msg = "Preparing the text reader. The first use downloads about 15 MB."; renderDlg();
  try {
    const text = await ocrText(file, pct => { const el = status(); if (el) el.textContent = `Reading the photo: ${Math.round(pct * 100)}%`; });
    if (!M?.recipe) return;
    P.text = text.trim(); P.msg = ""; reparse();
    const serves = servingsFromText(text), title = titleFromText(text);
    if (serves) M.recipe.servings = serves;
    if (title && !M.recipe.name) M.recipe.name = title.slice(0, 70);
    P.msg = P.items.length ? `Found ${P.items.length} ingredients. Check each one, then add them.` : "No ingredients were found. Try a straighter, closer photo of the ingredient list.";
    renderDlg();
  } catch (e) { if (M) { P.msg = "The text reader could not run. Connect to the internet once, then try again."; renderDlg(); } }
}

/* Recipes keep their ingredients, so a serving can be logged as separate foods and adjusted once */
function slimFood(f) { return { name: f.name, serv: f.serv, kcal: f.kcal, p: f.p, c: f.c, f: f.f, ...(f.n ? { n: f.n } : {}), ...(f.db ? { db: true } : {}) }; }
function ingredientFoods(recipe, servings) {
  const k = servings / Math.max(.1, num(recipe.servings, 1));
  return (recipe.items || []).map(it => {
    const q = it.qty * k, f = it.food;
    if (f.db) { const g = +(q * 100).toFixed(1); return { food: { name: f.name, serv: `${g} g`, kcal: f.kcal * q, p: f.p * q, c: f.c * q, f: f.f * q, ...(f.n ? { n: scaleN(f.n, q) } : {}) }, qty: 1 }; }
    return { food: f, qty: +q.toFixed(3) };
  }).filter(x => x.qty > 0);
}
function explodeRecipe() {
  const r = M.sel?.items?.length ? M.sel : savedRecipe(M.sel?.name), servings = r ? recipeServings(r, M.sel.serv, selServings()) : 0; if (!r?.items?.length || !(servings > 0)) return;
  const parts = ingredientFoods(r, servings);
  parts.forEach(x => addEntry(x.food, x.qty));
  $("#dlg").close(); render(); setSave(`Logged ${parts.length} ingredients from ${r.name}`);
}
const savedRecipe = name => S.custom.find(c => c.recipe && c.items?.length && c.name === name);
// Servings of a recipe in a logged amount, which may be a weight ("300 g") instead of servings. 0 if unknown.
function recipeServings(r, serv, qty) {
  if (serv === r.serv || /^1 serving\b/.test(serv)) return qty;
  const had = parseServing(serv), one = parseServing(r.serv);
  return had && one && had.unit === one.unit ? qty * had.amt / one.amt : 0;
}
function splitLoggedRecipe() {
  if (!editing) return;
  const x = peek(editing.date), e = x.foods.find(f => f.id === editing.id), r = e && savedRecipe(e.name); if (!r) return;
  const at = x.foods.indexOf(e), parts = ingredientFoods(r, recipeServings(r, e.serv, e.qty > 0 ? e.qty : 1) || e.qty || 1).map(p => ({ id: uid(), ...(e.t ? { t: e.t } : {}), name: String(p.food.name).slice(0, 100), serv: String(p.food.serv || "1 serving").slice(0, 50), qty: p.qty, meal: e.meal, kcal: Math.round(p.food.kcal * p.qty), p: +(p.food.p * p.qty).toFixed(1), c: +(p.food.c * p.qty).toFixed(1), f: +(p.food.f * p.qty).toFixed(1), ...(p.food.n ? { n: scaleN(p.food.n, p.qty) } : {}) }));
  x.foods.splice(at, 1, ...parts);
  const date = editing.date; editing = null; touch(date); $("#dlg").close(); render(); setSave(`Split ${r.name} into ${parts.length} foods`);
}

/* Log by calories or macros: enter how much of a nutrient you want and Tare works out the amount */
const BY_NUTRIENT = [["kcal", "calories"], ["p", "g protein"], ["c", "g carbs"], ["f", "g fat"]];
const nutrientOptions = (f, per) => BY_NUTRIENT.filter(([k]) => num(f[k]) * per > 0).map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
// The unit an amount opens in: "g" (the default), "oz", or "serv".
const amtUnit = () => ["oz", "serv"].includes(S.profile?.amtUnit) ? S.profile.amtUnit : "g";
// Typical weights in grams for everyday foods whose serving is a count or a cup, from USDA portions.
// Burgers, burritos, and sandwiches vary too much to give one.
const COMMON_WEIGHTS = {
  "Bacon, cooked|2 slices": 16, "Egg, large|1 egg": 50, "Parmesan, grated|1 tbsp": 5, "Butter|1 tbsp": 14.2, "Olive oil|1 tbsp": 13.5, "Avocado|1/2 fruit": 75,
  "Mayonnaise|1 tbsp": 13.8, "Peanut butter|2 tbsp": 32, "White rice, cooked|1 cup": 158, "Brown rice, cooked|1 cup": 195, "Pasta, cooked|1 cup": 140, "Quinoa, cooked|1 cup": 185,
  "Granola|1/2 cup": 50, "Corn flakes|1 cup": 28, "White bread|1 slice": 28, "Whole wheat bread|1 slice": 32, "Bagel, plain|1 bagel": 105, "English muffin|1 muffin": 57,
  "Flour tortilla, 8 in|1 tortilla": 49, "Corn tortilla|1 tortilla": 24, "Pancake, 6 in|1 pancake": 77, "Potato, baked|1 medium": 173, "Sweet potato, baked|1 medium": 114, "French fries|medium order": 117,
  "Black beans, cooked|1/2 cup": 86, "Chickpeas, cooked|1/2 cup": 82, "Lentils, cooked|1/2 cup": 99, "Hummus|2 tbsp": 30, "Banana|1 medium": 118, "Apple|1 medium": 182, "Orange|1 medium": 131,
  "Strawberries|1 cup": 152, "Blueberries|1 cup": 148, "Grapes|1 cup": 151, "Pineapple|1 cup": 165, "Watermelon|1 cup": 152, "Broccoli, cooked|1 cup": 156, "Spinach, raw|2 cups": 60,
  "Green beans, cooked|1 cup": 125, "Carrots|1 medium": 61, "Bell pepper|1 medium": 119, "Tomato|1 medium": 123, "Cucumber|1 cup": 104, "Onion|1/2 cup": 80, "Mushrooms, cooked|1/2 cup": 78,
  "Mixed salad greens|2 cups": 85, "Corn|1/2 cup": 75, "Ketchup|1 tbsp": 17, "Ranch dressing|2 tbsp": 30, "Honey|1 tbsp": 21, "Sugar|1 tsp": 4.2, "Maple syrup|1 tbsp": 20, "Jam|1 tbsp": 20,
  "Ice cream, vanilla|1/2 cup": 66, "Chocolate chip cookie|1 medium": 30, "Popcorn, air-popped|3 cups": 24, "Pizza, cheese|1 slice": 107, "Pizza, pepperoni|1 slice": 111, "Coffee, black|1 cup": 237
};
const bareWeight = serv => /^\s*[\d.,]+\s*(kg|grams?|g|ml|l|oz)\s*$/i.test(serv || "");
// Drinks list ounces by volume. Foods packed in or made with a liquid are still weighed.
const DRINK = /\b(milk|juice|coffee|tea|latte|cappuccino|espresso|mocha|soda|cola|beer|lager|ale|wine|cider|lemonade|smoothie|shake|kombucha|water|drink|beverages?|vodka|whiske?y|rum|gin|broth|kefir)\b/i;
const NOT_DRINK = /\b(in|with) (water|juice|broth)\b|\bmilk chocolate\b|\b(powder|dry|dried|sandwich|cheese|yogurt|ice cream|cookies?|cake|bread|cereal|cand(y|ies)|pudding|pie|bar|butter|jelly)\b/i;
const isDrink = name => DRINK.test(name) && !NOT_DRINK.test(name);
// The weight of one serving when its text gives one, such as "1 scoop (30 g)" or "240 ml". Drinks in ounces are fluid ounces.
function servingWeight(f) {
  if (!f || f.db) return null;
  const w = parseServing(f.serv);
  if (!w) { const g = COMMON_WEIGHTS[`${f.name}|${f.serv}`]; return g ? { amt: g, unit: f.name === "Coffee, black" ? "ml" : "g" } : null; }
  if (w.unit === "ml") return { amt: w.amt, unit: "ml" };
  if (w.unit === "oz") return isDrink(f.name) && !dbEntry(f) ? { amt: w.amt * 29.5735, unit: "ml" } : { amt: w.amt * SERVING_UNITS.oz, unit: "g" };
  return { amt: w.amt, unit: "g" };
}
function dbPortion(f) {
  const e = f && !f.db ? dbEntry(f) : null;
  if (e && e.row[5] && e.row[6] > 0) return { portion: e.row[5], portionGrams: e.row[6] };
  // A food last logged by weight ("150 g") still offers its usual serving ("1 medium").
  const own = f && !f.db ? savedFood(f.name) || FOODS.find(x => x.name === f.name) : null, w = own && own.serv !== f.serv && !bareWeight(own.serv) ? servingWeight(own) : null;
  return w?.unit === "g" ? { portion: own.serv.replace(/\s*\([^)]*\)\s*$/, ""), portionGrams: w.amt } : null;
}
const weightText = (v, u) => `${v >= 10 ? fmt(v) : +v.toFixed(1)} ${u}`;
function servAmountInfo(f, q) {
  const u = $("#qtyUnit")?.value || "serv", sw = servingWeight(f), parts = [];
  if (u !== "serv" && u !== "w" && sw) parts.push(`<b class="weighout">${weightText(q * sw.amt, sw.unit)}</b>`);
  if (u !== "serv" && u !== "portion" && !((u === "w" || u === "oz") && bareWeight(f.serv))) parts.push(`${+q.toFixed(2)} × ${esc(f.serv)}`);
  parts.push(`${fmt(f.kcal * q)} kcal · ${Math.round(f.p * q)}P ${Math.round(f.c * q)}C ${Math.round(f.f * q)}F`);
  return parts.join(" · ");
}
function servChooserHTML(f) {
  const sw = servingWeight(f), db = sw?.unit === "g" ? dbPortion(f) : null, pref = amtUnit();
  const u = pref === "g" && sw ? "w" : pref === "oz" && sw?.unit === "g" ? "oz" : pref === "serv" && db && (bareWeight(f.serv) || /^[\d.]+ × /.test(f.serv)) ? "portion" : "serv";
  const keep = u === "serv" && !f.lastQty && $("#qtyUnit")?.value === "serv", q = f.lastQty ? +f.lastQty.toFixed(3) : keep ? Math.max(0, num($("#qty")?.value, 1)) || 1 : 1;
  const shown = String(u === "serv" ? q : unitRound(u, q * perServing(f, u)));
  return `<div class="dbamount"><label>Amount<input id="qty" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="${shown}" data-u="${u}" data-v="${shown}" data-q="${q}" aria-label="Amount"></label><label>Unit<select id="qtyUnit" aria-label="Unit" data-prev="${u}"><option value="serv" ${u === "serv" ? "selected" : ""}>× ${esc(f.serv)}</option>${sw ? opt("w", sw.unit === "ml" ? "ml" : "grams", u) : ""}${sw?.unit === "g" ? opt("oz", "ounces", u) : ""}${db ? `<option value="portion" ${u === "portion" ? "selected" : ""}>${esc(db.portion)} (${db.portionGrams} g)</option>` : ""}${nutrientOptions(f, 1)}</select></label></div>${fracButtons("qty", u !== "serv")}<div class="chooser dbchoice"><span><b>${esc(f.name)}</b><br><span class="muted mono" id="qtyInfo"></span></span>${chooserActions(f)}</div><div id="impact"></div>${(f.items?.length || (savedRecipe(f.name) && recipeServings(savedRecipe(f.name), f.serv, 1))) ? `<div><button type="button" class="link" data-pro="explode">Log as separate ingredients</button></div>` : ""}${foodManageLinks(f)}${savedFood(f.name)?.steps ? `<details class="micropanel"><summary>Directions</summary><p class="steps">${esc(savedFood(f.name).steps)}</p></details>` : ""}<div id="microInfo"></div>`;
}
// Servings of a regular food, or grams of a USDA food, from the amount and unit chosen.
// Buttons that set the fraction part of an amount, since phone number pads have no slash key.
function fracButtons(id, hidden) {
  return `<div class="fracs full" ${hidden ? "hidden" : ""} role="group" aria-label="Fraction of a serving">${["¼", "⅓", "½", "⅔", "¾"].map(x => `<button type="button" class="fracbtn" data-pro="frac" data-for="${id}" data-f="${x}" aria-label="Plus ${{ "¼": "one quarter", "⅓": "one third", "½": "one half", "⅔": "two thirds", "¾": "three quarters" }[x]}">${x}</button>`).join("")}</div>`;
}
function setFraction(b) {
  const el = document.getElementById(b.dataset.for); if (!el) return;
  const whole = Math.floor(num(el.value) + 1e-9);
  el.value = `${whole > 0 ? whole + " " : ""}${b.dataset.f}`;
  el.dispatchEvent(new Event("input", { bubbles: true }));
}
// How much of a unit one serving holds, or 0 when the food has no such unit.
function perServing(f, u) {
  if (u === "serv") return 1;
  const sw = servingWeight(f);
  if (u === "w") return sw ? sw.amt : 0;
  if (u === "oz") return sw?.unit === "g" ? sw.amt / SERVING_UNITS.oz : 0;
  if (u === "portion") { const db = dbPortion(f); return sw?.unit === "g" && db ? sw.amt / db.portionGrams : 0; }
  return num(f[u]);
}
const unitRound = (u, v) => u === "kcal" || (u === "w" && v >= 10) ? Math.round(v) : +v.toFixed(u === "serv" || u === "portion" ? 2 : 1);
// The exact servings behind an amount left as it opened, so a rounded weight still logs the remembered serving.
function untouchedServings(u = $("#qtyUnit")?.value) {
  const d = $("#qty")?.dataset;
  return d?.q && d.u === u && $("#qty").value === d.v ? num(d.q) : null;
}
function selServings() {
  const exact = untouchedServings(); if (exact != null) return exact;
  const u = $("#qtyUnit")?.value || "serv", per = perServing(M.sel, u);
  return per > 0 ? num($("#qty")?.value) / per : 0;
}
function unitAmount(f, unitName, grams) {
  if (unitName === "g") return grams;
  if (unitName === "oz") return grams / SERVING_UNITS.oz;
  if (unitName === "portion") return f.portionGrams ? grams / f.portionGrams : 0;
  return num(f[unitName]) * grams / 100;
}
function changeQtyUnit(sel) {
  const f = M.sel, before = sel.dataset.prev || (f.db ? "g" : "serv"), qty = $("#qty"), a = num(qty.value);
  if (f.db) {
    const prev = sel.value; sel.value = before; const grams = dbGrams(); sel.value = prev;
    const v = unitAmount(f, sel.value, grams > 0 ? grams : 100);
    qty.value = sel.value === "kcal" ? Math.round(v) : +v.toFixed(sel.value === "portion" ? 2 : 1);
  } else {
    const per = perServing(f, before), exact = untouchedServings(before), servings = exact ?? (per > 0 ? a / per || 1 : 1);
    qty.value = unitRound(sel.value, servings * perServing(f, sel.value));
    if (exact != null) { qty.dataset.u = sel.value; qty.dataset.v = qty.value; }
  }
  sel.dataset.prev = sel.value;
}

// Add with an amount that can't be logged says why instead of doing nothing.
// One entry over 20,000 kcal is almost always a typo (an extra zero, "1e9").
const ENTRY_KCAL_MAX = 20000;
function amountOK(r, boxId = "#qty") {
  const box = $(boxId), msg = !r ? "Enter an amount above 0." : r.f.kcal * r.q > ENTRY_KCAL_MAX ? "That amount looks too large. Check it and try again." : "";
  $("#qtyerr")?.remove();
  if (!msg) { box?.removeAttribute("aria-invalid"); return true; }
  const p = document.createElement("p"); p.id = "qtyerr"; p.className = "qtyerr"; p.setAttribute("role", "alert"); p.textContent = msg;
  (boxId === "#qty" ? $("#impact") || $("#chooser .chooseracts") : box?.closest("form")?.querySelector("button[type=submit], .btn.primary"))?.before(p);
  if (box) { box.setAttribute("aria-invalid", "true"); box.focus(); box.select?.(); }
  return false;
}

/* Custom food and recipe management, copy to custom, and save meal as recipe */
function foodManageLinks(f) {
  if (!f) return "";
  const saved = savedFood(f.name);
  if (saved) {
    return `<div class="chooserlinks"><button type="button" class="link" data-pro="editcustom">Edit</button><button type="button" class="link" data-pro="dupecustom">Duplicate</button><button type="button" class="link" data-pro="sharefood">Share</button><button type="button" class="link danger" data-pro="delcustom">Delete</button></div>`;
  }
  return `<div class="chooserlinks"><button type="button" class="link" data-pro="copycustom">Copy to custom</button></div>`;
}
function openCustomEditor(food, mode) {
  if (!food || !M) return;
  if (food.recipe && (mode === "edit" || mode === "dupe")) {
    const sw = parseServing(food.serv), cooked = sw && sw.unit === "g" ? Math.round(sw.amt * (food.servings || 1)) : "";
    M.recipe = {
      name: mode === "dupe" ? `${food.name} (copy)`.slice(0, 70) : food.name,
      servings: food.servings || 1,
      cooked,
      steps: food.steps || "",
      q: "",
      items: (food.items || []).map(i => ({ food: { ...i.food }, qty: i.qty })),
      ...(mode === "edit" ? { editingName: food.name } : {})
    };
    M.tab = "recipe";
    renderDlg();
    $("#rname")?.focus();
    return;
  }
  const src = mode === "copy" ? (resolveSel()?.f || food) : food;
  M.editCustom = mode === "edit" ? food.name : null;
  M.prefill = {
    name: mode === "dupe" ? `${src.name} (copy)`.slice(0, 80) : src.name,
    serv: src.serv || "1 serving",
    kcal: Math.round(num(src.kcal)),
    p: +num(src.p).toFixed(1),
    c: +num(src.c).toFixed(1),
    f: +num(src.f).toFixed(1),
    ...(src.n ? { n: { ...src.n } } : {}),
    ...(mode === "edit" && src.barcode ? { barcode: src.barcode } : {})
  };
  M.tab = "custom";
  renderDlg();
}
function deleteSavedFood(btn) {
  const f = savedFood(M?.sel?.name); if (!f) return;
  if (btn.dataset.confirm !== "1") { btn.dataset.confirm = "1"; btn.textContent = "Confirm delete"; return; }
  S.custom = S.custom.filter(c => c !== f);
  M.sel = null; M.hist = null;
  touch();
  const ch = $("#chooser"); if (ch) ch.innerHTML = "";
  refreshResults();
  setSave(`Deleted ${f.name} from My foods`);
}
function mealToRecipe(meal) {
  const es = peek(cursor).foods.filter(e => e.meal === meal);
  if (!es.length) return;
  openAdd(meal, "recipe");
  M.recipe = {
    name: "",
    servings: 1,
    cooked: "",
    steps: "",
    q: "",
    items: es.map(e => {
      const q = e.qty > 0 ? e.qty : 1;
      return { food: { name: e.name, serv: e.serv || "1 serving", kcal: e.kcal / q, p: e.p / q, c: e.c / q, f: e.f / q, ...(e.n ? { n: scaleN(e.n, 1 / q) } : {}) }, qty: q };
    })
  };
  renderDlg();
  $("#rname")?.focus();
}

/* Paste copied food, meal, or day to multiple dates at once */
function openPasteDates(defaultMeal) {
  if (!clip?.items?.length) return;
  M = null;
  const start = cursor >= today() ? cursor : today(), dates = Array.from({ length: 14 }, (_, i) => add(start, i)).filter(d => d <= lastDay());
  const meal = defaultMeal || clip.items[0]?.meal || mealForNow(), what = clip.type === "day" ? `day (${clip.items.length} foods)` : clip.items.length === 1 ? clip.items[0].name : `${clip.items.length} foods`;
  $("#dlg").setAttribute("aria-label", "Paste to dates");
  $("#dlg").innerHTML = `<div class="dlgwrap"><div class="dlghead"><div class="mealhead"><div class="titlebox"><h2>Paste to dates</h2><span class="dlgdate">${esc(what)}</span></div></div>${closeButton()}</div><div class="dlgbody"><form class="stack" data-form="pastedates">
  ${clip.type !== "day" && !mealsOff() ? `<label>Meal<select name="meal">${MEALS.map(m => opt(m, m, meal)).join("")}</select></label>` : ""}
  <div class="btnrow"><button type="button" class="btn small" data-pro="pdpreset" data-preset="next7">Next 7 days</button><button type="button" class="btn small" data-pro="pdpreset" data-preset="weekdays">Weekdays</button><button type="button" class="btn small" data-pro="pdpreset" data-preset="clear">Clear</button></div>
  <div class="datepicks">${dates.map(d => { const dt = parse(d); return `<label class="datepick"><input type="checkbox" name="d" value="${d}"><span><b>${DAY_NAMES[dt.getDay()]}</b><small>${esc(short(d))}</small></span></label>`; }).join("")}</div>
  <p class="err" id="pdErr" hidden></p>
  <div><button class="btn primary">Paste to selected days</button></div></form></div></div>`;
  if (!$("#dlg").open) $("#dlg").showModal();
}
function selectPasteDates(preset) {
  const boxes = [...document.querySelectorAll('[data-form="pastedates"] input[name="d"]')];
  let picked = 0;
  boxes.forEach(box => {
    if (preset === "clear") box.checked = false;
    else if (preset === "next7") box.checked = box.value !== cursor && picked++ < 7;
    else if (preset === "weekdays") { const dow = parse(box.value).getDay(); box.checked = box.value !== cursor && dow >= 1 && dow <= 5; }
  });
}
function applyPasteDates(form) {
  if (!clip?.items?.length) return;
  const fd = new FormData(form), dates = fd.getAll("d").filter(d => isDateKey(d) && d <= lastDay()), err = $("#pdErr");
  if (!dates.length) { if (err) { err.textContent = "Choose at least one day."; err.hidden = false; } return; }
  const meal = fd.get("meal");
  for (const d of dates) {
    const x = day(d), auto = x.foods.filter(e => e.rep);
    for (const e of clip.items) {
      if (clip.type === "day" && auto.some(f => sameFood(e, f))) continue;
      const nCopy = e.n ? { n: { ...e.n } } : {};
      if (clip.type === "day") x.foods.push({ ...e, ...nCopy, id: uid() });
      else { const { t, ...rest } = e; x.foods.push({ ...rest, ...nCopy, id: uid(), ...(d === today() ? { t: clockNow() } : {}), ...(MEALS.includes(meal) ? { meal } : {}) }); }
    }
  }
  touchAll();
  $("#dlg").close();
  render();
  setSave(`Pasted to ${dates.length} ${dates.length === 1 ? "day" : "days"}`);
}

/* Customizable weekly check-in day and check-in review dialog */
function checkinReady() {
  const p = S.profile; if (!p?.plan?.setOn) return false;
  const setOn = p.plan.setOn, now = today(), gap = between(setOn, now);
  if (p.checkInDay == null) return gap >= 7;
  if (gap < 1) return false;
  if (gap >= 7) return true;
  // Check if the chosen weekday has occurred in (setOn, now].
  for (let i = 1; i <= gap; i++) if (parse(add(setOn, i)).getDay() === p.checkInDay) return true;
  return false;
}
function openCheckin() {
  if (!S.profile?.plan) return;
  M = null;
  const old = S.profile.plan, next = targets(), e = estimate(), w = e.rate * 7;
  const conf = e.conf >= .7 ? "High confidence" : e.conf >= .3 ? "Building confidence" : "Starting estimate";
  const row = (label, a, b, u) => `<div class="ckrow"><span>${label}</span><span class="muted mono">${fmt(a)}${u}</span><b class="mono">${fmt(b)}${u}</b><em class="mono">${b === a ? "–" : signed(b - a, 0)}</em></div>`;
  $("#dlg").setAttribute("aria-label", "Weekly check-in");
  $("#dlg").innerHTML = `<div class="dlgwrap"><div class="dlghead"><div class="mealhead"><div class="titlebox"><h2>Weekly check-in</h2><span class="dlgdate">Expenditure ${fmt(e.tdee)} kcal · ${conf}</span></div></div>${closeButton()}</div><div class="dlgbody stack">
  <p class="muted" style="margin:0;font-size:13px">${e.conf ? `Weekly weight trend: ${signed(toUser(w), 2)} ${unit()}/wk across ${e.n} logged days.` : "Still gathering data. Tare is using your starting estimate until you have 7 logged days and 4 weigh-ins."} Applying updates your daily targets; keeping current targets postpones check-in until next week.</p>
  <div class="cktable"><div class="ckrow ckhead"><span></span><span>Current</span><span>New</span><span>Change</span></div>${row("Calories", old.kcal, next.kcal, "")}${row("Protein", old.p, next.p, " g")}${row("Carbs", old.c, next.c, " g")}${row("Fat", old.f, next.f, " g")}</div>
  ${next.floored ? `<p class="warn" style="margin:0">Held at your calorie floor (${fmt(calorieFloor())} kcal).</p>` : ""}
  <div class="btnrow"><button type="button" class="btn primary" data-pro="checkinapply">Apply new targets</button><button type="button" class="btn" data-pro="checkinskip">Keep current targets</button></div></div></div>`;
  if (!$("#dlg").open) $("#dlg").showModal();
}

/* Light / Dark / System appearance */
function applyTheme() {
  const pref = S.profile?.theme || "dark";
  const light = pref === "light" || (pref === "auto" && typeof matchMedia === "function" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.dataset.theme = light ? "light" : "dark";
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", light ? "#f3f5f7" : "#111315");
}
if (typeof matchMedia === "function") {
  try { matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => { if (S.profile?.theme === "auto") applyTheme(); }); } catch (e) {}
}

/* Custom food micronutrient entry */
const CUSTOM_MICROS = ["fiber", "sugar", "addsugar", "satfat", "sodium", "chol", "potassium", "calcium", "iron", "vitd"];
function customMicroFields() {
  const pre = M?.prefill?.n || {}, count = CUSTOM_MICROS.filter(k => pre[k] != null).length;
  const fields = CUSTOM_MICROS.map(k => {
    const m = MICRO_BY_KEY[k], v = pre[k] != null ? +Number(pre[k]).toFixed(2) : "";
    return `<label class="half">${esc(m.label)} (${esc(m.u)})<input name="n-${k}" data-serv-macro="1" type="number" min="0" max="100000" step="any" inputmode="decimal" value="${v}"></label>`;
  }).join("");
  return `<details class="micropanel full" id="customMicros"><summary>Micronutrients <span>${count ? `${count} filled` : "optional"}</span></summary><div class="form" style="padding-bottom:12px">${fields}</div></details>`;
}
function readCustomMicros(d, baseN) {
  const out = baseN ? { ...scaledMicros(baseN) } : {};
  for (const k of CUSTOM_MICROS) {
    const raw = d.get("n-" + k);
    if (raw == null) continue;
    if (String(raw).trim() === "") delete out[k];
    else { const v = num(raw); if (v >= 0) out[k] = +clamp(v, 0, 100000).toFixed(2); }
  }
  return Object.keys(out).length ? out : undefined;
}

/* Standalone water tracking */
const waterOn = () => !!S.profile && S.profile.hideWater !== true;
const waterGoalMl = () => Number(S.profile?.waterGoal) >= 500 ? Number(S.profile.waterGoal) : 2500;
function waterCard(x) {
  const ml = num(x.water), goal = waterGoalMl(), metric = unit() === "kg", pct = clamp(ml / goal * 100, 0, 100);
  const shown = metric ? `${fmt(ml)} / ${fmt(goal)} ml` : `${Math.round(ml / 29.5735)} / ${Math.round(goal / 29.5735)} oz`;
  const btns = metric ? [[250, "+250 ml"], [500, "+500 ml"]] : [[237, "+8 oz"], [473, "+16 oz"]];
  return `<section class="card watercard"><div class="mealtitle"><div><h2>Water</h2><p>${esc(shown)}</p></div>${ml > 0 ? `<button type="button" class="link" data-pro="waterclear">Clear</button>` : ""}</div>
  <div class="bar"><i style="width:${pct}%;background:var(--accent)"></i></div>
  <div class="waterrow"><div class="btnrow">${btns.map(([v, l]) => `<button type="button" class="btn small" data-pro="wateradd" data-ml="${v}">${l}</button>`).join("")}</div>
  <form class="waterform" data-form="waterform"><input name="wamt" type="number" inputmode="decimal" min="1" max="${metric ? 5000 : 170}" step="any" placeholder="${metric ? "ml" : "oz"}" aria-label="Add water in ${metric ? "ml" : "oz"}"><button class="btn small">Add</button></form></div></section>`;
}
function addWater(ml) {
  const x = day(cursor);
  x.water = Math.round(clamp(num(x.water) + ml, 0, 20000));
  touch(cursor);
  render();
}

/* Weekly nutrition and 28-day energy balance hero views */
function weekHeroHTML(week) {
  const days = week.map(d => ({ d, t: totals(d), g: dayPlan(d), logged: countsDay(peek(d)) }));
  const logged = days.filter(x => x.logged), useNet = !!S.profile?.netCarbs;
  const eatenKcal = days.reduce((a, x) => a + x.t.kcal, 0), goalKcal = days.reduce((a, x) => a + x.g.kcal, 0);
  const mx = Math.max(1, ...days.map(x => Math.max(x.t.kcal, x.g.kcal)));
  const avg = k => logged.length ? logged.reduce((a, x) => a + x.t[k], 0) / logged.length : 0;
  const avgFiber = logged.length ? logged.reduce((a, x) => a + peek(x.d).foods.reduce((s, e) => s + num(e.n?.fiber), 0), 0) / logged.length : 0;
  const avgGoal = k => days.reduce((a, x) => a + x.g[k], 0) / 7;
  const bars = days.map(x => {
    const h = x.t.kcal ? Math.max(6, Math.round(x.t.kcal / mx * 100)) : 0, gh = x.g.kcal ? Math.round(x.g.kcal / mx * 100) : 0;
    const over = x.g.kcal && x.t.kcal > x.g.kcal * 1.05;
    return `<div class="wkbar ${x.d === cursor ? "cur" : ""}"><div class="wkcol">${gh ? `<span class="wkgoal" style="bottom:${gh}%"></span>` : ""}${h ? `<i style="height:${h}%;background:var(${over ? "--bad" : "--ink"})"></i>` : ""}</div><span>${DAY_NAMES[parse(x.d).getDay()].slice(0, 1)}</span></div>`;
  }).join("");
  return `<div class="herosum"><div class="calstats"><div><b>${fmt(logged.length ? avg("kcal") : 0)}</b><span>Avg kcal (${logged.length}d)</span></div><div><b>${goalKcal ? fmt(goalKcal / 7) : "–"}</b><span>Avg target</span></div></div>
  <div class="wkbars" aria-label="Weekly daily calories">${bars}</div>
  ${goalKcal ? `<p class="rollnote">Week total: ${fmt(eatenKcal)} of ${fmt(goalKcal)} kcal (${signed(eatenKcal - goalKcal, 0)})</p>` : ""}
  <div class="macros">${macroColumn("Avg P", avg("p"), Math.round(avgGoal("p")), "--protein", true)}${macroColumn(useNet ? "Avg Net C" : "Avg C", useNet ? Math.max(0, avg("c") - avgFiber) : avg("c"), Math.round(avgGoal("c")), "--carbs", true)}${macroColumn("Avg F", avg("f"), Math.round(avgGoal("f")), "--fat", true)}</div></div>`;
}
function balanceHeroHTML() {
  const e = estimate();
  if (!e.n) return `<p class="muted" style="margin:6px 0 0;text-align:center">Log food to see your 28-day energy balance.</p>`;
  const diff = e.avg - e.tdee, wkProj = diff * 7 / KCAL_PER_KG;
  const label = Math.abs(diff) < 50 ? "near maintenance" : diff < 0 ? "kcal/day deficit" : "kcal/day surplus";
  return `<div class="herosum"><div class="balhead"><b>${signed(diff, 0)}</b><span>${label}</span></div>
  <div class="calstats"><div><b>${fmt(e.avg)}</b><span>Avg intake (${e.n}d)</span></div><div><b>${fmt(e.tdee)}</b><span>Expenditure</span></div></div>
  <p class="rollnote">Expected change: ${signed(toUser(wkProj), 2)} ${unit()}/wk${e.conf ? ` · Trend: ${signed(toUser(e.rate * 7), 2)} ${unit()}/wk` : ""}</p></div>`;
}

/* Tare open in two tabs or windows: take the other one's saves, so neither writes over the other's log */
function reloadSaved() {
  let x = null;
  try { x = JSON.parse(localStorage.getItem("tare")); } catch (e) { return; }
  if (M) M.hist = null;
  // Deleted in the other tab, or nothing saved yet: only a tab showing a real log has to change.
  if (!x?.profile) { if (!S.demo) { clearSessionData(); seedDemo(); setSave("Example data"); render(); } return; }
  S = { demo: false, profile: cleanProfile(x.profile), days: x.days || {}, custom: cleanCustom(x.custom) };
  syncPlanHistory(); setup = false; setSave("Saved on this device");
  if (applyRepeats()) touch(today());
  // Redrawing would wipe a half-typed form. The screen catches up when the form is saved.
  const redraw = () => { if (![...document.querySelectorAll("#main input:not([type=checkbox]):not([type=file]), #main textarea")].some(i => i.value !== i.defaultValue)) render(); };
  const field = document.activeElement;
  if (field?.matches?.("#main input, #main textarea, #main select")) field.addEventListener("blur", () => setTimeout(redraw, 300), { once: true });
  else redraw();
}
addEventListener("storage", ev => { if (ev.storageArea === localStorage && (ev.key === "tare" || ev.key === null)) reloadSaved(); });
// A page restored from the back/forward cache missed any saves made meanwhile.
addEventListener("pageshow", ev => { if (ev.persisted) reloadSaved(); });

/* Meal targets: each meal gets a share of the day's own target, so high and low days scale too */
const SPLIT_DEFAULT = { Breakfast: 25, Lunch: 30, Dinner: 35, Snacks: 10 };
function cleanSplit(x) {
  if (!x || typeof x !== "object") return null;
  const o = {}; for (const m of MEALS) o[m] = Math.round(clamp(num(x[m]), 0, 100));
  return MEALS.reduce((a, m) => a + o[m], 0) === 100 ? o : null;
}
const mealSplit = () => mealsOff() ? null : S.profile?.mealSplit || null;
function mealGoal(meal, g) {
  const pct = mealSplit()?.[meal]; if (!pct || !(g.kcal > 0)) return null;
  const k = pct / 100; return { kcal: Math.round(g.kcal * k), p: Math.round(g.p * k), c: Math.round(g.c * k), f: Math.round(g.f * k) };
}
function mealGoalText(goal, es) {
  const sum = k => es.reduce((a, e) => a + e[k], 0), left = goal.kcal - Math.round(sum("kcal"));
  return `${fmt(sum("kcal"))} of ${fmt(goal.kcal)} kcal${es.length ? ` · ${left >= 0 ? `${fmt(left)} left` : `${fmt(-left)} over`}` : ""}<br>${Math.round(sum("p"))}/${goal.p}P ${Math.round(sum("c"))}/${goal.c}C ${Math.round(sum("f"))}/${goal.f}F`;
}
function mealTargetsCard() {
  const on = !!S.profile.mealSplit, x = S.profile.mealSplit || SPLIT_DEFAULT, kcal = dayPlan(today()).kcal;
  if (!kcal) return "";
  return `<form class="card form" data-form="mealsplit"><h2 class="full">Meal targets</h2><label class="full" style="display:flex;align-items:center;gap:10px;color:var(--ink)"><input id="useSplit" name="use" type="checkbox" style="width:auto" ${on ? "checked" : ""}>Give each meal a share of the day's target</label>
  <div class="full form" id="splitRow" ${on ? "" : "hidden"}>${MEALS.map(m => `<label class="half">${m} (%)<input name="${m}" data-split="${m}" type="number" inputmode="numeric" min="0" max="100" step="1" value="${x[m]}" ${on ? "" : "disabled"}><small class="muted" id="split${m}">${fmt(kcal * x[m] / 100)} kcal today</small></label>`).join("")}<p class="muted full" id="splitSum" style="margin:0">Total ${MEALS.reduce((a, m) => a + x[m], 0)}%</p></div>
  ${mealsOff() ? `<p class="muted full" style="margin:0;font-size:13px">Your food log is one list, so meal targets show once you switch it back to By meal under Log layout.</p>` : ""}
  <p class="err full" id="splitErr" hidden></p><div class="full"><button class="btn primary">Save meal targets</button></div></form>`;
}
function splitTotal() {
  const kcal = dayPlan(today()).kcal; let sum = 0;
  document.querySelectorAll("[data-split]").forEach(i => { const v = num(i.value); sum += v; $("#split" + i.dataset.split).textContent = `${fmt(kcal * v / 100)} kcal today`; });
  const el = $("#splitSum"); if (el) el.textContent = `Total ${+sum.toFixed(1)}%${sum === 100 ? "" : sum < 100 ? `, ${+(100 - sum).toFixed(1)}% to assign` : `, ${+(sum - 100).toFixed(1)}% too much`}`;
  if ($("#splitErr")) $("#splitErr").hidden = true;
}
function saveSplit(d) {
  if (!d.get("use")) { delete S.profile.mealSplit; touch(); render(); setSave("Meal targets off"); return; }
  const split = cleanSplit(Object.fromEntries(MEALS.map(m => [m, d.get(m)])));
  if (!split) { const err = $("#splitErr"); err.textContent = "Use whole percentages that add up to 100%."; err.hidden = false; return; }
  S.profile.mealSplit = split; touch(); render(); setSave("Meal targets saved");
}

/* Fit to macros: work out how much of each food on the plate best reaches what is left */
// Weighed foods change by 5 g (10 ml for drinks). Everything else changes by half a serving.
function plateUnit(f) {
  const w = servingWeight(f);
  return w && (bareWeight(f.serv) || /^[\d.]+ × /.test(f.serv)) ? { unit: w.unit, per: w.amt, step: w.unit === "ml" ? 10 : 5 } : { unit: "×", per: 1, step: .5 };
}
const plateAmount = x => { const v = x.q * plateUnit(x.f).per; return +v.toFixed(v >= 10 ? 1 : 2); };
function setPlateAmount(x, amt) {
  const u = plateUnit(x.f), q = amt / u.per;
  if (u.unit === "×") { x.q = +q.toFixed(3); return; }
  const f = x.f;
  x.f = { ...f, serv: `${+amt.toFixed(1)} ${u.unit}`, kcal: f.kcal * q, p: f.p * q, c: f.c * q, f: f.f * q, ...(f.n ? { n: scaleN(f.n, q) } : {}) }; x.q = 1;
}
function typePlateAmount(input) {
  const x = M.plate.find(x => x.id === input.dataset.plateamt), v = num(input.value); if (!x) return;
  const u = plateUnit(x.f);
  if (!(v > 0) || x.f.kcal * v / u.per > ENTRY_KCAL_MAX) { setSave(v > 0 ? "That amount looks too large." : "Enter an amount above 0."); input.value = plateAmount(x); return; }
  if (v === plateAmount(x)) return;
  // An amount typed by hand is one to keep.
  setPlateAmount(x, v); delete x.base; x.lock = true; M.fit = "";
  // Redrawing at once would cancel the tap that ended the typing, such as Log or Fit.
  setTimeout(() => { if (M?.plate) refreshPlate(); }, 150);
}
function fitChoices() {
  return [...(mealGoal(M.meal, dayPlan(cursor)) ? [["meal", `${M.meal} left`]] : []), ["1", "All left"], ["2", "Half left"], ["3", "⅓ left"]];
}
function fitChoice() {
  const ks = fitChoices().map(x => x[0]);
  return ks.includes(M.fitTo) ? M.fitTo : ks.includes("meal") ? "meal" : { Breakfast: "3", Lunch: "2" }[mealsOff() ? mealForNow() : M.meal] || "1";
}
function fitTarget() {
  const g = dayPlan(cursor), how = fitChoice(), keys = ["kcal", "p", "c", "f"], o = {};
  if (how === "meal") { const goal = mealGoal(M.meal, g), es = peek(cursor).foods.filter(e => e.meal === M.meal); for (const k of keys) o[k] = goal[k] - es.reduce((a, e) => a + e[k], 0); }
  else { const t = totals(cursor); for (const k of keys) o[k] = (g[k] - t[k]) / +how; }
  return o;
}
// Each food is a row of what one unit adds. Squared misses are weighed in calories, protein and total calories count double,
// and a small pull toward the starting amounts settles ties between similar foods.
function solvePlate(foods, target) {
  const K = Math.max(target.kcal, 1), W = [["kcal", 1 / K, 2], ["p", 4 / K, 2], ["c", 4 / K, 1], ["f", 9 / K, 1]];
  const rows = foods.map(x => W.map(([k, s, w]) => x[k] * s * Math.sqrt(w))), goal = W.map(([k, s, w]) => Math.max(0, target[k]) * s * Math.sqrt(w)), pull = .002;
  const cost = a => goal.reduce((sum, g, j) => sum + (rows.reduce((t, r, i) => t + r[j] * a[i], 0) - g) ** 2, 0) + foods.reduce((t, x, i) => t + pull * ((a[i] - x.start) / x.start) ** 2, 0);
  let a = foods.map(x => x.start);
  for (let pass = 0; pass < 400; pass++) {
    let moved = 0;
    foods.forEach((x, i) => {
      const miss = goal.map((g, j) => g - rows.reduce((t, r, n) => n === i ? t : t + r[j] * a[n], 0)), reg = pull / x.start ** 2;
      const v = clamp((rows[i].reduce((t, r, j) => t + r * miss[j], 0) + reg * x.start) / (rows[i].reduce((t, r) => t + r * r, 0) + reg), x.lo, x.hi);
      moved = Math.max(moved, Math.abs(v - a[i]) / x.start); a[i] = v;
    });
    if (moved < 1e-5) break;
  }
  a = a.map((v, i) => clamp(Math.round(v / foods[i].step) * foods[i].step, foods[i].lo, foods[i].hi));
  // Rounding each food alone can add up to a miss, so single and paired steps are tried until none helps.
  let best = cost(a);
  for (let n = 0; n < 60; n++) {
    let next = null;
    const attempt = b => { if (b.every((v, i) => v >= foods[i].lo - 1e-9 && v <= foods[i].hi + 1e-9)) { const c = cost(b); if (c < best - 1e-10) { best = c; next = b; } } };
    for (let i = 0; i < a.length; i++) for (const d of [-1, 1]) {
      const b = a.slice(); b[i] += d * foods[i].step; attempt(b);
      for (let j = i + 1; j < a.length; j++) for (const e of [-1, 1]) { const c = b.slice(); c[j] += e * foods[j].step; attempt(c); }
    }
    if (!next) break; a = next;
  }
  return a;
}
function fitPlate() {
  const goal = fitTarget(), locked = M.plate.filter(x => x.lock || !(x.f.kcal > 0)), free = M.plate.filter(x => !locked.includes(x)), kept = plateTotals(locked), want = {};
  for (const k of ["kcal", "p", "c", "f"]) want[k] = goal[k] - kept[k];
  const where = fitChoice() === "meal" ? M.meal : "today";
  M.plateOpen = true;
  if (!free.length) { M.fit = "Every amount is locked. Unlock a food to fit it."; refreshPlate(); return; }
  if (goal.kcal < 25) { M.fit = `Nothing is left for ${where}, so the amounts stay as they are.`; refreshPlate(); return; }
  if (want.kcal < 25) { M.fit = "The locked foods already use up what is left."; refreshPlate(); return; }
  // Always starts from the amounts first put on the plate, so fitting twice gives the same answer.
  for (const x of free) { if (!x.base) x.base = { f: x.f, q: x.q }; x.f = x.base.f; x.q = x.base.q; }
  const foods = free.map(x => {
    const u = plateUnit(x.f), start = x.q * u.per, one = k => x.f[k] / u.per, lo = Math.max(u.step, Math.floor(start * .25 / u.step) * u.step);
    return { start, step: u.step, lo, hi: Math.max(lo, Math.ceil(start * 3 / u.step) * u.step), kcal: one("kcal"), p: one("p"), c: one("c"), f: one("f") };
  });
  solvePlate(foods, want).forEach((v, i) => setPlateAmount(free[i], v));
  const t = plateTotals(), off = [["p", "protein", 4], ["c", "carbs", 4], ["f", "fat", 9]].map(([k, l, e]) => ({ l, d: Math.round(t[k] - Math.max(0, goal[k])), e })).filter(x => Math.abs(x.d) >= 5 && Math.abs(x.d) * x.e > goal.kcal * .05).sort((a, b) => Math.abs(b.d * b.e) - Math.abs(a.d * a.e));
  const k = Math.round(t.kcal - goal.kcal), kc = Math.abs(k) <= Math.max(15, goal.kcal * .03) ? `Reaches ${fmt(goal.kcal)} kcal` : `${fmt(Math.abs(k))} kcal ${k < 0 ? "short of" : "over"} ${fmt(goal.kcal)}`;
  M.fit = off.length ? `${kc}, with ${off.slice(0, 2).map(x => `${x.l} ${Math.abs(x.d)} g ${x.d < 0 ? "short" : "over"}`).join(" and ")}. These foods get no closer.` : `${kc} and matches your macros.`;
  refreshPlate();
}
function unfitPlate() {
  for (const x of M.plate) if (x.base) { x.f = x.base.f; x.q = x.base.q; delete x.base; }
  M.fit = ""; refreshPlate();
}

/* Repeating foods: logged once on each chosen day, when Tare is opened that day */
const REPEAT_MAX = 40;
const repeats = () => S.profile?.repeats || [];
function cleanRepeats(list) {
  if (!Array.isArray(list)) return [];
  const seen = new Set();
  return list.filter(x => x && typeof x === "object" && typeof x.id === "string" && x.id && !seen.has(x.id) && seen.add(x.id) && String(x.food?.name || "").trim() && Array.isArray(x.days)).slice(0, REPEAT_MAX).map(x => {
    const { id, rep, ...food } = cleanEntry(x.food);
    return { id: x.id.slice(0, 30), food, days: [...new Set(x.days.map(Number).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort(), from: isDateKey(x.from) ? x.from : today() };
  }).filter(x => x.days.length);
}
// A day holding only repeats that come to less than half the day's target was not really logged,
// so it stays out of averages, streaks, and the expenditure estimate.
function countsDay(x) {
  const foods = x?.foods || [];
  return foods.some(e => !e.rep) || foods.length > 0 && foods.reduce((a, e) => a + num(e.kcal), 0) >= (S.profile?.plan?.kcal || 1600) / 2;
}
function applyRepeats() {
  if (!repeats().length || S.demo) return false;
  const d = today(), dow = parse(d).getDay(); let changed = false;
  for (const r of repeats()) {
    if (!r.days.includes(dow) || d < r.from || peek(d).rep?.includes(r.id)) continue;
    const x = day(d); (x.rep || (x.rep = [])).push(r.id); changed = true;
    // Already planned or logged by hand for this meal.
    if (!x.foods.some(e => sameFood(e, r.food))) x.foods.push({ ...r.food, ...(r.food.n ? { n: { ...r.food.n } } : {}), id: uid(), rep: r.id });
  }
  return changed;
}
const repeatOf = e => repeats().find(r => r.id === e.rep) || repeats().find(r => sameFood(r.food, e));
const repeatDays = days => days.length === 7 ? "Every day" : days.join() === "1,2,3,4,5" ? "Weekdays" : days.join() === "0,6" ? "Weekends" : days.map(d => DAY_NAMES[d]).join(", ");
function repeatField(e) {
  const r = repeatOf(e), on = r?.days || [];
  return `<fieldset class="full repfield"><legend>Repeat on</legend><div class="repdays">${DAY_NAMES.map((n, i) => `<label><input type="checkbox" name="rep" value="${i}" ${on.includes(i) ? "checked" : ""}><span>${n}</span></label>`).join("")}</div><p class="muted" style="margin:0;font-size:12px">Tare logs this food for you when you open it on those days. A day with only repeats does not count as logged unless they reach half your target.</p>${r ? `<label class="repnext"><input type="checkbox" name="repnext">Use this amount and meal for future repeats too</label>` : ""}</fieldset>`;
}
function saveRepeat(d, before, next, date) {
  const days = d.getAll("rep").map(Number).filter(x => x >= 0 && x <= 6).sort(), r = repeatOf(before), p = S.profile;
  if (!r && !days.length) return "";
  if (r && !days.length) { p.repeats = repeats().filter(x => x !== r); return "Repeat removed"; }
  const { id, rep, ...food } = next;
  if (r) {
    const changed = r.days.join() !== days.join(), update = !!d.get("repnext");
    if (update) r.food = food;
    if (!changed && !update) return "";
    r.days = days; applyRepeats();
    return "Repeat updated";
  }
  if (repeats().length >= REPEAT_MAX) return `You can keep up to ${REPEAT_MAX} repeating foods`;
  p.repeats = [...repeats(), { id: uid(), food, days, from: date > today() ? date : today() }];
  applyRepeats();
  return `Repeats: ${repeatDays(days).toLowerCase() === "every day" ? "every day" : repeatDays(days)}`;
}
function repeatsCard() {
  if (S.demo) return "";
  return `<section class="card stack"><h2>Repeating foods</h2>${repeats().length ? `<div>${repeats().map(r => `<div class="reprow"><span class="fooditem">${foodIcon(r.food.name)}<span><b>${esc(r.food.name)}</b><small>${esc(repeatDays(r.days))} · ${mealsOff() ? "" : esc(r.food.meal) + " · "}${r.food.qty !== 1 ? esc(r.food.qty) + " × " : ""}${esc(r.food.serv)} · ${fmt(r.food.kcal)} kcal</small></span></span><button type="button" class="iconbtn quiet" data-pro="repdel" data-id="${esc(r.id)}" aria-label="Stop repeating ${esc(r.food.name)}">${ICONS.close}</button></div>`).join("")}</div>` : ""}<p class="muted" style="margin:0;font-size:13px">To have Tare log a food for you on set days, tap it on Log and choose its days under Repeat on.</p></section>`;
}
