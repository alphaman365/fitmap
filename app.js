'use strict';

/* ============================================================
   বিজ্ঞাপনের সেটিং — নতুন কোড পেলে শুধু এখানে বদলাতে হবে
   পাতার একদম ওপরে আর একদম নিচে — দুই জায়গায় বসে
   ============================================================ */
const ADS = {
  // ৭২৮×৯০: বড় স্ক্রিনে (কম্পিউটার/ট্যাবলেট)
  wide: { key: '128d2735609e6f64caaab5e680a7ad41', src: 'https://brijmohan.org/22/128d2735609e6f64caaab5e680a7ad41', width: 728, height: 90 },
  // ৩২০×৫০: ফোনে
  mobile: { key: 'e8a650d936146010664de2a7da693306', src: 'https://brijmohan.org/22/e8a650d936146010664de2a7da693306', width: 320, height: 50 },
};

// প্রিভিউ ছবি বদলালে ?v= নম্বর বাড়াবেন (index.html-এর og:url-এও)
const SITE = 'https://alphaman365.github.io/fitmap/?v=1';
const SITE_SHORT = 'alphaman365.github.io/fitmap';

/* ============================================================
   হিসাবের অংশ
   ============================================================ */
const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const bn = (s) => String(s).replace(/\d/g, (d) => BN_DIGITS[d]);
const bnNum = (n) => bn(Math.round(n).toLocaleString('en-IN'));
const bnFix = (n, d = 1) => bn(Number(n).toFixed(d));

// দুই ধরনের মান: এশিয়ানদের জন্য WHO-র পরামর্শ (বাংলাদেশের জন্য উপযুক্ত) আর আন্তর্জাতিক WHO
const STANDARDS = {
  asian: {
    label: 'এশিয়ান মান',
    normalMax: 22.9,
    bands: [
      { max: 18.5, key: 'under', name: 'কম ওজন', color: '#3b82f6' },
      { max: 23, key: 'normal', name: 'স্বাভাবিক', color: '#22c55e' },
      { max: 25, key: 'over', name: 'অতিরিক্ত ওজন', color: '#eab308' },
      { max: 30, key: 'obese1', name: 'স্থূলতা (১ম ধাপ)', color: '#f97316' },
      { max: Infinity, key: 'obese2', name: 'স্থূলতা (২য় ধাপ)', color: '#ef4444' },
    ],
  },
  who: {
    label: 'আন্তর্জাতিক মান',
    normalMax: 24.9,
    bands: [
      { max: 18.5, key: 'under', name: 'কম ওজন', color: '#3b82f6' },
      { max: 25, key: 'normal', name: 'স্বাভাবিক', color: '#22c55e' },
      { max: 30, key: 'over', name: 'অতিরিক্ত ওজন', color: '#eab308' },
      { max: 35, key: 'obese1', name: 'স্থূলতা (১ম ধাপ)', color: '#f97316' },
      { max: Infinity, key: 'obese2', name: 'স্থূলতা (২য় ধাপ বা বেশি)', color: '#ef4444' },
    ],
  },
};

const ACTIVITY = [
  { f: 1.2, name: 'বসে কাজ', note: 'ব্যায়াম প্রায় নেই' },
  { f: 1.375, name: 'হালকা', note: 'সপ্তাহে ১–৩ দিন ব্যায়াম' },
  { f: 1.55, name: 'মাঝারি', note: 'সপ্তাহে ৩–৫ দিন ব্যায়াম' },
  { f: 1.725, name: 'বেশি', note: 'সপ্তাহে ৬–৭ দিন ব্যায়াম' },
  { f: 1.9, name: 'খুব বেশি', note: 'ভারী শারীরিক কাজ বা দিনে দুবার ব্যায়াম' },
];

const toCm = (ft, inch) => (ft * 12 + inch) * 2.54;
const lbToKg = (lb) => lb * 0.45359237;

function bmiOf(kg, cm) { const m = cm / 100; return kg / (m * m); }

function category(bmi, std) {
  return STANDARDS[std].bands.find((b) => bmi < b.max);
}

// Mifflin-St Jeor (বেশিরভাগ বিশেষজ্ঞের পছন্দ)
function bmrMifflin(kg, cm, age, sex) {
  return 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
}
// Harris-Benedict (সংশোধিত, ১৯৮৪)
function bmrHarris(kg, cm, age, sex) {
  return sex === 'male'
    ? 88.362 + 13.397 * kg + 4.799 * cm - 5.677 * age
    : 447.593 + 9.247 * kg + 3.098 * cm - 4.330 * age;
}

// BMI থেকে শরীরের চর্বির আনুমানিক শতাংশ (Deurenberg, ১৯৯১) — শুধু প্রাপ্তবয়স্কদের জন্য
function bodyFat(bmi, age, sex) {
  return 1.2 * bmi + 0.23 * age - 10.8 * (sex === 'male' ? 1 : 0) - 5.4;
}

function calculate(input) {
  const { kg, cm, age, sex, activity, std, waistCm } = input;
  if (!(cm >= 100 && cm <= 250)) return { error: 'উচ্চতা ঠিকমতো দিন (৩ ফুট ৩ ইঞ্চি থেকে ৮ ফুটের মধ্যে)।' };
  if (!(kg >= 20 && kg <= 300)) return { error: 'ওজন ঠিকমতো দিন (২০ থেকে ৩০০ কেজির মধ্যে)।' };
  if (!(age >= 10 && age <= 100)) return { error: 'বয়স ১০ থেকে ১০০ বছরের মধ্যে দিন।' };

  const bmi = bmiOf(kg, cm);
  const adult = age >= 18;
  const s = STANDARDS[std];
  const cat = adult ? category(bmi, std) : null;
  const m2 = (cm / 100) ** 2;
  const healthy = { min: 18.5 * m2, max: s.normalMax * m2 };
  const toHealthy = kg < healthy.min ? healthy.min - kg : kg > healthy.max ? -(kg - healthy.max) : 0;

  const bmr = bmrMifflin(kg, cm, age, sex);
  const bmrHB = bmrHarris(kg, cm, age, sex);
  const act = ACTIVITY[activity];
  const tdee = bmr * act.f;

  // ক্যালরির লক্ষ্য — কখনোই BMR-এর নিচে নয়; কম ওজন হলে কমানোর লক্ষ্য দেখানো হয় না
  const goals = [{ key: 'keep', name: 'ওজন ধরে রাখতে', kcal: tdee, note: '' }];
  if (adult && bmi >= 18.5) {
    goals.push({ key: 'lose-slow', name: 'ধীরে কমাতে', kcal: tdee - 250, note: 'সপ্তাহে প্রায় ¼ কেজি' });
    goals.push({ key: 'lose', name: 'ওজন কমাতে', kcal: tdee - 500, note: 'সপ্তাহে প্রায় ½ কেজি' });
  }
  goals.push({ key: 'gain', name: 'ওজন বাড়াতে', kcal: tdee + 300, note: 'সপ্তাহে প্রায় ¼ কেজি' });
  for (const g of goals) {
    if (g.kcal < bmr) { g.kcal = bmr; g.floored = true; }
  }

  const whtr = waistCm ? waistCm / cm : null;

  return {
    bmi, adult, cat, std, healthy, toHealthy,
    bmr, bmrHB, tdee, act, goals,
    fat: adult ? bodyFat(bmi, age, sex) : null,
    waterL: kg * 0.035,
    whtr,
    whtrOk: whtr !== null ? whtr < 0.5 : null,
  };
}

if (typeof module !== 'undefined') {
  module.exports = { calculate, bmiOf, bmrMifflin, bmrHarris, category, toCm, lbToKg, bodyFat, STANDARDS, bnFix };
}

/* ============================================================
   স্ক্রিন আর বাটনের কাজ
   ============================================================ */
if (typeof document !== 'undefined') {
  const $ = (id) => document.getElementById(id);
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* না হলেও চলবে */ } },
  };

  // ---------- টগল বাটন (লিঙ্গ, একক, মান) ----------
  const state = { sex: 'male', hUnit: 'ft', wUnit: 'kg', std: 'asian', activity: 1 };
  function bindToggle(groupId, key, onChange) {
    const g = $(groupId);
    g.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-v]');
      if (!b) return;
      state[key] = b.dataset.v;
      syncToggle(groupId, key);
      if (onChange) onChange();
    });
  }
  function syncToggle(groupId, key) {
    for (const b of $(groupId).querySelectorAll('button[data-v]')) {
      b.setAttribute('aria-pressed', String(b.dataset.v === state[key]));
    }
  }
  function syncUnits() {
    $('hFt').hidden = state.hUnit !== 'ft';
    $('hCm').hidden = state.hUnit !== 'cm';
    $('wLabel').textContent = state.wUnit === 'kg' ? 'কেজি' : 'পাউন্ড';
    $('waistLabel').textContent = state.hUnit === 'ft' ? 'ইঞ্চি' : 'সেমি';
  }

  // অ্যাক্টিভিটি
  const actWrap = $('activity');
  actWrap.innerHTML = ACTIVITY.map((a, i) =>
    `<button type="button" data-i="${i}"><b>${a.name}</b><span>${a.note}</span></button>`).join('');
  function syncActivity() {
    for (const b of actWrap.querySelectorAll('button')) b.setAttribute('aria-pressed', String(+b.dataset.i === +state.activity));
  }
  actWrap.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    state.activity = +b.dataset.i;
    syncActivity();
  });

  bindToggle('sexToggle', 'sex');
  bindToggle('hUnitToggle', 'hUnit', syncUnits);
  bindToggle('wUnitToggle', 'wUnit', syncUnits);
  bindToggle('stdToggle', 'std', () => { if (last) render(false); });

  // আগের তথ্য ফিরিয়ে আনা
  const saved = store.get('fitmap');
  if (saved) {
    Object.assign(state, saved.state || {});
    for (const id of ['name', 'age', 'ft', 'inch', 'cm', 'weight', 'waist']) {
      if (saved.v && saved.v[id] != null) $(id).value = saved.v[id];
    }
  }
  syncToggle('sexToggle', 'sex'); syncToggle('hUnitToggle', 'hUnit'); syncToggle('wUnitToggle', 'wUnit'); syncToggle('stdToggle', 'std');
  syncActivity(); syncUnits();

  const num = (id) => {
    const v = parseFloat(String($(id).value).replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d)));
    return Number.isFinite(v) ? v : NaN;
  };

  function readInput() {
    const cm = state.hUnit === 'ft' ? toCm(num('ft') || 0, num('inch') || 0) : num('cm');
    const w = num('weight');
    const kg = state.wUnit === 'kg' ? w : lbToKg(w);
    const waistRaw = num('waist');
    const waistCm = Number.isFinite(waistRaw) && waistRaw > 0 ? (state.hUnit === 'ft' ? waistRaw * 2.54 : waistRaw) : null;
    return { kg, cm, age: num('age'), sex: state.sex, activity: state.activity, std: state.std, waistCm };
  }

  let last = null;

  function gauge(bmi, std) {
    const lo = 14, hi = 40;
    const bands = STANDARDS[std].bands;
    let prev = lo;
    const segs = bands.map((b) => {
      const end = Math.min(b.max, hi);
      const w = ((end - prev) / (hi - lo)) * 100;
      const html = `<div class="seg" style="width:${w}%;background:${b.color}"></div>`;
      prev = end;
      return html;
    }).join('');
    const pos = Math.max(0, Math.min(100, ((bmi - lo) / (hi - lo)) * 100));
    const ticks = [18.5, bands[1].max, bands[2].max, bands[3].max].map((t) =>
      `<span style="left:${((t - lo) / (hi - lo)) * 100}%">${bnFix(t, t % 1 ? 1 : 0)}</span>`).join('');
    return `<div class="gauge"><div class="bar">${segs}</div><div class="pin" style="left:${pos}%"><i></i></div><div class="ticks">${ticks}</div></div>`;
  }

  function render(scroll = true) {
    const input = readInput();
    const r = calculate(input);
    const err = $('error');
    if (r.error) { err.textContent = r.error; $('result').hidden = true; return; }
    err.textContent = '';
    last = { input, r, name: $('name').value.trim() };
    store.set('fitmap', {
      state,
      v: Object.fromEntries(['name', 'age', 'ft', 'inch', 'cm', 'weight', 'waist'].map((id) => [id, $(id).value])),
    });

    // BMI
    $('bmiVal').textContent = bnFix(r.bmi, 1);
    if (r.cat) {
      $('bmiCat').textContent = r.cat.name;
      $('bmiCat').style.background = r.cat.color;
      $('bmiCat').hidden = false;
      $('gauge').innerHTML = gauge(r.bmi, r.std);
      $('stdNote').textContent = `${STANDARDS[r.std].label} অনুযায়ী`;
      const hr = r.healthy;
      let msg = `আপনার উচ্চতায় স্বাস্থ্যকর ওজন <b>${bnFix(hr.min, 1)} – ${bnFix(hr.max, 1)} কেজি</b>।`;
      if (r.toHealthy > 0) msg += ` সেখানে পৌঁছাতে আরও প্রায় <b>${bnFix(r.toHealthy, 1)} কেজি</b> বাড়াতে হবে।`;
      else if (r.toHealthy < 0) msg += ` সেখানে পৌঁছাতে প্রায় <b>${bnFix(-r.toHealthy, 1)} কেজি</b> কমাতে হবে।`;
      else msg += ' আপনি এই সীমার মধ্যেই আছেন 👏';
      $('healthyNote').innerHTML = msg;
    } else {
      $('bmiCat').hidden = true;
      $('gauge').innerHTML = '';
      $('stdNote').textContent = '';
      $('healthyNote').innerHTML = '১৮ বছরের কম বয়সে বড়দের BMI মাপকাঠি খাটে না — বয়স আর লিঙ্গ অনুযায়ী আলাদা চার্ট লাগে। শিশু-কিশোরের ক্ষেত্রে ডাক্তারের পরামর্শ নিন।';
    }

    // BMR ও ক্যালরি
    $('bmrVal').textContent = bnNum(r.bmr);
    $('bmrHB').textContent = bnNum(r.bmrHB);
    $('tdeeVal').textContent = bnNum(r.tdee);
    $('tdeeNote').textContent = `${r.act.name} জীবনযাপন (${r.act.note})`;
    $('goals').innerHTML = r.goals.map((g) => `
      <div class="goal g-${g.key}">
        <div><b>${g.name}</b>${g.note ? `<span>${g.note}</span>` : ''}${g.floored ? '<span class="warn">BMR-এর নিচে নামানো হয়নি</span>' : ''}</div>
        <div class="kcal">${bnNum(g.kcal)}<small> ক্যালরি/দিন</small></div>
      </div>`).join('');

    // আরও
    const extras = [
      ['💧', 'দৈনিক পানি (প্রায়)', `${bnFix(r.waterL, 1)} লিটার`],
      ['🔥', 'BMR (Mifflin)', `${bnNum(r.bmr)} ক্যালরি`],
    ];
    if (r.fat !== null) extras.push(['🧈', 'শরীরের চর্বি (আনুমানিক)', `${bnFix(Math.max(r.fat, 2), 1)}%`]);
    if (r.whtr !== null) extras.push(['📏', 'কোমর ÷ উচ্চতা', `${bnFix(r.whtr, 2)} ${r.whtrOk ? '✅' : '⚠️'}`]);
    $('extras').innerHTML = extras.map(([i, l, v]) => `<div class="stat"><div class="ic">${i}</div><div class="v">${v}</div><div class="l">${l}</div></div>`).join('');
    $('whtrNote').hidden = r.whtr === null;
    if (r.whtr !== null) {
      $('whtrNote').textContent = r.whtrOk
        ? 'কোমর উচ্চতার অর্ধেকের কম — পেটের চর্বি নিয়ে ঝুঁকি কম।'
        : 'কোমর উচ্চতার অর্ধেক বা বেশি — পেটের চর্বি স্বাস্থ্যঝুঁকি বাড়াতে পারে, ডাক্তারের সাথে কথা বলুন।';
    }

    $('result').hidden = false;
    if (scroll) $('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  $('form').addEventListener('submit', (e) => { e.preventDefault(); render(); });

  /* ---------- শেয়ার কার্ড ---------- */
  const FONT = '"Hind Siliguri", "Noto Sans Bengali", "Nirmala UI", sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  async function drawCard() {
    try { await Promise.all([document.fonts.load(`700 80px ${FONT}`), document.fonts.load(`400 40px ${FONT}`)]); } catch (e) { /* নিজের ফন্টেই চলবে */ }
    const { r, name } = last;
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0891b2'); g.addColorStop(0.5, '#16a34a'); g.addColorStop(1, '#ca8a04');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 0.13; ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(980, 110, 250, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(90, 1250, 230, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';

    ctx.font = `100px ${FONT}`; ctx.fillText('💪', W / 2, 180);
    ctx.font = `700 58px ${FONT}`;
    ctx.fillText(name ? `${name}-এর ফিটনেস রিপোর্ট` : 'আমার ফিটনেস রিপোর্ট', W / 2, 290, W - 120);

    ctx.font = `500 44px ${FONT}`; ctx.fillText('BMI', W / 2, 390);
    ctx.font = `700 190px ${FONT}`; ctx.fillText(bnFix(r.bmi, 1), W / 2, 560);
    if (r.cat) {
      ctx.font = `700 50px ${FONT}`;
      const label = `${r.cat.name}`;
      const tw = ctx.measureText(label).width + 70;
      ctx.fillStyle = '#ffffff'; roundRect(ctx, W / 2 - tw / 2, 600, tw, 80, 40); ctx.fill();
      ctx.fillStyle = r.cat.color; ctx.fillText(label, W / 2, 657);
    }

    const boxes = [
      ['🔥', 'BMR', `${bnNum(r.bmr)} ক্যালরি`],
      ['🍽️', 'দৈনিক প্রয়োজন', `${bnNum(r.tdee)} ক্যালরি`],
    ];
    const bw = 430, bh = 220, gap = 40, x0 = (W - bw * 2 - gap) / 2, y = 740;
    boxes.forEach(([icon, label, value], i) => {
      const x = x0 + i * (bw + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, x, y, bw, bh, 30); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = `54px ${FONT}`; ctx.fillText(icon, x + bw / 2, y + 68);
      let size = 58; ctx.font = `700 ${size}px ${FONT}`;
      while (ctx.measureText(value).width > bw - 40 && size > 30) { size -= 4; ctx.font = `700 ${size}px ${FONT}`; }
      ctx.fillText(value, x + bw / 2, y + 140);
      ctx.font = `400 36px ${FONT}`; ctx.fillText(label, x + bw / 2, y + 192);
    });

    ctx.font = `500 46px ${FONT}`; ctx.fillText('আপনার BMI কত? দেখে নিন 👇', W / 2, 1120);
    ctx.font = `700 44px ${FONT}`; ctx.fillText(SITE_SHORT, W / 2, 1190);
    return c;
  }

  const shareText = () => {
    const r = last.r;
    return r.cat
      ? `আমার BMI ${bnFix(r.bmi, 1)} — ${r.cat.name}! দৈনিক দরকার প্রায় ${bnNum(r.tdee)} ক্যালরি 💪 আপনার BMI কত? দেখে নিন 👇`
      : `আমার দৈনিক দরকার প্রায় ${bnNum(r.tdee)} ক্যালরি 💪 আপনারটা দেখে নিন 👇`;
  };

  $('shareBtn').addEventListener('click', async () => {
    if (!last) return;
    const btn = $('shareBtn'), label = btn.textContent;
    btn.disabled = true; btn.textContent = 'কার্ড তৈরি হচ্ছে…';
    try {
      const canvas = await drawCard();
      const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
      const url = URL.createObjectURL(blob);
      const text = shareText();
      $('cardImg').src = url;
      $('downloadBtn').href = url;
      $('fbShare').href = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(SITE);
      $('waShare').href = 'https://wa.me/?text=' + encodeURIComponent(`${text}\n${SITE}`);
      const file = new File([blob], 'amar-fitmap.png', { type: 'image/png' });
      const withImage = !!(navigator.canShare && navigator.canShare({ files: [file] }));
      $('nativeShare').hidden = !navigator.share;
      $('nativeShare').textContent = withImage ? '📤 অন্য অ্যাপে শেয়ার (ছবিসহ)' : '📤 অন্য অ্যাপে শেয়ার';
      $('nativeShare').onclick = () => navigator.share(withImage ? { files: [file], text: `${text}\n${SITE}` } : { text, url: SITE }).catch(() => {});
      $('modal').hidden = false;
    } finally {
      btn.disabled = false; btn.textContent = label;
    }
  });
  $('closeModal').addEventListener('click', () => { $('modal').hidden = true; });
  $('modal').addEventListener('click', (e) => { if (e.target.id === 'modal') $('modal').hidden = true; });

  /* ---------- ইনস্টল ---------- */
  let installEvt = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
  $('installBtn').addEventListener('click', async () => {
    if (!installEvt) return;
    installEvt.prompt();
    await installEvt.userChoice.catch(() => {});
    installEvt = null; $('installBtn').hidden = true;
  });
  window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  /* ---------- বিজ্ঞাপন ---------- */
  function placeBanner(slot, ad) {
    if (!slot || !ad || slot.dataset.filled) return;
    if (slot.clientWidth < ad.width) return; // জায়গা না থাকলে বসাবে না
    const f = document.createElement('iframe');
    f.width = ad.width; f.height = ad.height;
    f.setAttribute('scrolling', 'no');
    f.setAttribute('title', 'বিজ্ঞাপন');
    f.style.border = '0';
    f.srcdoc = `<!DOCTYPE html><html><body style="margin:0"><script>atOptions={'key':'${ad.key}','format':'iframe','height':${ad.height},'width':${ad.width},'params':{}};<\/script><script data-cfasync="false" src="${ad.src}"><\/script></body></html>`;
    slot.appendChild(f);
    slot.dataset.filled = '1';
    slot.classList.add('filled');
  }
  function loadAds() {
    const ad = window.innerWidth >= 760 ? ADS.wide : ADS.mobile;
    placeBanner($('ad-top'), ad);
    placeBanner($('ad-bottom'), ad);
  }
  if (document.readyState === 'complete') loadAds(); else window.addEventListener('load', loadAds);

  if (saved && saved.v && saved.v.weight) render(false);
}
