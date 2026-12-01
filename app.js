// ═══════════════════════════════════════════
//  Simulasi KPR — logika
//  Tab: KPR New (berdasarkan Penghasilan / Harga Properti) & Take Over KPR (Float)
//  Rumus angsuran & take over sama dengan kalkulator KPR utama (lihat handoff.md di repo utama).
// ═══════════════════════════════════════════
'use strict';

if (window.Chart && window['chartjs-plugin-annotation']) {
  Chart.register(window['chartjs-plugin-annotation']);
}

const $ = id => document.getElementById(id);
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ─── Matematika ───
function standardPayment(balance, monthlyRate, n) {
  if (n <= 0) return 0;
  if (Math.abs(monthlyRate) < 1e-9) return balance / n;
  const f = Math.pow(1 + monthlyRate, n);
  return (balance * monthlyRate * f) / (f - 1);
}
// Isi angsuran tiap tahap: anuitas dari sisa pokok & sisa tenor saat tahap dimulai
function fillPayments(principal, steps, round) {
  let balance = principal;
  const out = steps.map(s => ({ months: Math.max(1, Math.round(s.months)), rate: Number(s.rate) || 0, payment: 0 }));
  for (let i = 0; i < out.length; i++) {
    const remaining = out.slice(i).reduce((a, s) => a + s.months, 0);
    const r = out[i].rate / 100 / 12;
    const pmt = standardPayment(balance, r, remaining);
    out[i].payment = round === false ? pmt : Math.round(pmt);
    for (let m = 0; m < out[i].months; m++) balance -= out[i].payment - balance * r;
  }
  return out;
}
function simulateFull(principal, steps) {
  let balance = principal, month = 0;
  const rows = [], stepSummaries = [];
  steps.forEach((s, idx) => {
    const r = (s.rate || 0) / 100 / 12;
    const startBalance = balance;
    let si = 0, sp = 0;
    for (let m = 0; m < s.months; m++) {
      month++;
      const begin = balance, interest = begin * r, princ = s.payment - interest;
      balance = begin - princ; si += interest; sp += princ;
      rows.push({ month, step: idx + 1, beginBalance: begin, interest, payment: s.payment, principal: princ, endBalance: balance });
    }
    stepSummaries.push({ step: idx + 1, from: month - s.months + 1, to: month, months: s.months, rate: s.rate, payment: s.payment, startBalance, interest: si, principal: sp, endBalance: balance });
  });
  if (rows.length) rows[rows.length - 1].endBalance = 0;
  return {
    rows, stepSummaries,
    totalInterest: rows.reduce((a, r) => a + r.interest, 0),
    totalPayments: rows.reduce((a, r) => a + r.payment, 0),
    totalMonths: month,
  };
}
function amortizeSingle(principal, annualRate, months) {
  const r = (annualRate || 0) / 100 / 12;
  const pmt = standardPayment(principal, r, months);
  const saldo = [principal];
  let bal = principal;
  for (let i = 0; i < months; i++) { bal = Math.max(0, bal - (pmt - bal * r)); saldo.push(bal); }
  return { pmt, saldo, totalBunga: pmt * months - principal };
}

// ─── Format ───
function fmtMoney(v) {
  if (v == null || !isFinite(v)) return '—';
  return (v < 0 ? '-' : '') + 'Rp ' + Math.abs(Math.round(v)).toLocaleString('id-ID');
}
function fmtCompact(v) {
  if (v == null || !isFinite(v)) return '—';
  const a = Math.abs(v); let n = v, u = '';
  if (a >= 1e12) { n = v / 1e12; u = ' T'; }
  else if (a >= 1e9) { n = v / 1e9; u = ' M'; }
  else if (a >= 1e6) { n = v / 1e6; u = ' jt'; }
  else if (a >= 1e3) { n = v / 1e3; u = ' rb'; }
  return 'Rp ' + n.toLocaleString('id-ID', { maximumFractionDigits: 2 }) + u;
}
function fmtPct(v) { return v == null || !isFinite(v) ? '—' : Number(v).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%'; }
function parseNum(str) { const d = String(str).replace(/[^0-9]/g, ''); return d === '' ? 0 : Number(d); }
function parseDec(str) { const n = parseFloat(String(str).replace(',', '.').replace(/[^0-9.]/g, '')); return isFinite(n) ? n : 0; }
function formatThousands(n) { const v = Number(n); return isFinite(v) ? Math.round(v).toLocaleString('id-ID') : ''; }
function terbilang(n) {
  if (n >= 1e12) return (n / 1e12).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' triliun';
  if (n >= 1e9) return (n / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' miliar';
  if (n >= 1e6) return (n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' juta';
  if (n >= 1e3) return (n / 1e3).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' ribu';
  return n.toLocaleString('id-ID');
}
function monthsToText(m) {
  const y = Math.floor(m / 12), mo = m % 12; let s = '';
  if (y > 0) s += y + ' thn'; if (mo > 0) s += (s ? ' ' : '') + mo + ' bln';
  return s || '0 bln';
}
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
// format ribuan sambil menjaga posisi kursor
function formatField(el) {
  const before = el.value.slice(0, el.selectionStart).replace(/[^0-9]/g, '').length;
  const fmt = parseNum(el.value) || el.value.replace(/[^0-9]/g, '') !== '' ? formatThousands(parseNum(el.value)) : '';
  el.value = fmt;
  let seen = 0, np = fmt.length;
  for (let i = 0; i < fmt.length; i++) { if (/[0-9]/.test(fmt[i])) seen++; if (seen === before) { np = i + 1; break; } }
  if (before === 0) np = 0;
  try { el.setSelectionRange(np, np); } catch (e) { }
}
const ICON_INFO = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>';
const ICON_CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>';
const ICON_PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/></svg>';

let _calcTimer = null;
function scheduleCalc() {
  clearTimeout(_calcTimer);
  _calcTimer = setTimeout(() => { try { calculate(); } catch (e) { console.error(e); } }, 120);
}

// ─── Program suku bunga (Google Spreadsheet → cadangan programs.csv) ───
let PROGRAMS = {};
let _programsLoaded = false;
const TO_TIER = 'Bukan Tier 1';

function parseSegments(seg) {
  if (Array.isArray(seg)) return seg;
  return String(seg || '').split('|').map(s => s.split(':').map(Number)).filter(x => x.length === 2 && x[0] > 0 && isFinite(x[1]));
}
function addProgram(res, row) {
  const segments = parseSegments(row.segments);
  if (!row.key || !segments.length) return;
  const tier = row.tier || 'no_tier';
  (res[tier] = res[tier] || {})[row.key] = { name: row.name || row.key, min_months: Number(row.min_months) || 1, segments };
}
function parseCsvLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { out.push(cur.trim()); cur = ''; }
    else cur += c;
  }
  out.push(cur.trim());
  return out;
}
function parseProgramsCsv(text) {
  const res = {}; let header = null;
  text.replace(/^﻿/, '').split(/\r?\n/).forEach(raw => {
    const line = raw.trim();
    if (!line || line.startsWith('#')) return;
    const cols = parseCsvLine(line);
    if (!header) { header = cols.map(c => c.toLowerCase()); return; }
    const row = {}; header.forEach((h, i) => row[h] = cols[i] || '');
    addProgram(res, row);
  });
  return res;
}
async function loadPrograms() {
  const cfg = window.KPRConfig;
  const endpoint = cfg && cfg.getApiEndpoint ? cfg.getApiEndpoint() : '';
  const token = cfg && cfg.getApiToken ? cfg.getApiToken() : '';
  const forceCsv = new URLSearchParams(location.search).get('source') === 'csv';
  if (endpoint && !forceCsv) {
    try {
      const res = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ token, type: 'kpr' }) });
      if (res.ok) {
        const data = await res.json();
        if (data && data.status !== 'error' && Array.isArray(data.programs) && data.programs.length) {
          const p = {}; data.programs.forEach(r => addProgram(p, r));
          if (Object.keys(p).length) { PROGRAMS = p; return true; }
        }
      }
    } catch (e) { console.warn('API program gagal, memakai cadangan lokal:', e); }
  }
  try {
    const r = await fetch('programs.csv', { cache: 'no-cache' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    PROGRAMS = parseProgramsCsv(await r.text());
    return Object.keys(PROGRAMS).length > 0;
  } catch (e) {
    console.error(e);
    return false;
  }
}
function orderedTiers() {
  const t = Object.keys(PROGRAMS);
  return ['Bukan Tier 1', 'Tier 1'].filter(x => t.includes(x)).concat(t.filter(x => x !== 'Bukan Tier 1' && x !== 'Tier 1'));
}
function programMaxMonths(p) { return p.segments.reduce((a, s) => a + s[0], 0); }
function buildProgramSteps(p, tenor) {
  const out = []; let left = tenor;
  for (const [months, rate] of p.segments) {
    if (left <= 0) break;
    const m = Math.min(months, left);
    out.push({ months: m, rate: +Number(rate).toFixed(4), payment: 0 });
    left -= m;
  }
  return out;
}
function stepsText(steps) {
  return steps.map(s => fmtPct(s.rate) + ' (' + s.months + ' bln)').join(' → ');
}

// ─── Slider + kotak angka yang sinkron ───
function paintSlider(r) {
  const min = +r.min, max = +r.max, v = clamp(+r.value, min, max);
  r.style.setProperty('--pct', (max > min ? (v - min) / (max - min) * 100 : 100) + '%');
}
function linkSlider(textId, rangeId, opt) {
  const t = $(textId), r = $(rangeId);
  const fmt = opt.money ? formatThousands : (v => String(v));
  const lo = () => (opt.min ? opt.min() : +r.min), hi = () => (opt.max ? opt.max() : +r.max);
  r.addEventListener('input', () => { const v = +r.value; t.value = fmt(v); paintSlider(r); opt.onChange(v); });
  t.addEventListener('input', () => {
    if (opt.money) formatField(t); else t.value = t.value.replace(/[^0-9]/g, '');
    const v = parseNum(t.value); r.value = v; paintSlider(r); opt.onChange(v);
  });
  t.addEventListener('blur', () => { const v = clamp(parseNum(t.value), lo(), hi()); t.value = fmt(v); r.value = v; paintSlider(r); opt.onChange(v); });
  return { set(v) { t.value = fmt(v); r.value = v; paintSlider(r); } };
}

// ═══════════════════════════════════════════
//  KPR NEW
// ═══════════════════════════════════════════
const kn = { calc: 'income', income: 25000000, other: 0, price: 1500000000, dp: 20, years: 15, tier: '', program: '', dbr: 40 };
const knCtl = {};

function knProgram() {
  if (!kn.program) return null;
  const [tier, key] = kn.program.split('||');
  return PROGRAMS[tier] && PROGRAMS[tier][key] ? PROGRAMS[tier][key] : null;
}
function knYearRange(p) {
  const mx = programMaxMonths(p);
  const minY = Math.max(1, Math.ceil(p.min_months / 12));
  const maxY = Math.max(minY, Math.floor(mx / 12));
  return { minY, maxY, mx };
}
function knTenorMonths(p) {
  return clamp(kn.years * 12, p.min_months, programMaxMonths(p));
}
// Dropdown 1: kategori (Tier 1 / Bukan Tier 1); dropdown 2: program dalam tier tsb.
function populateKnTiers() {
  const sel = $('kn-tier'), tiers = orderedTiers();
  sel.innerHTML = '';
  tiers.forEach(t => { const o = document.createElement('option'); o.value = t; o.textContent = t; sel.appendChild(o); });
  if (!kn.tier && kn.program) kn.tier = kn.program.split('||')[0];
  if (!PROGRAMS[kn.tier]) kn.tier = tiers[0] || '';
  sel.value = kn.tier;
}
function populateKnPrograms() {
  const sel = $('kn-program'), list = PROGRAMS[kn.tier] || {};
  const prevKey = kn.program ? kn.program.split('||')[1] : '';
  sel.innerHTML = '';
  Object.keys(list).forEach(k => {
    const o = document.createElement('option');
    o.value = kn.tier + '||' + k; o.textContent = list[k].name;
    sel.appendChild(o);
  });
  // ganti tier: pertahankan program dengan kunci sama bila ada, selain itu program pertama
  kn.program = list[prevKey] ? kn.tier + '||' + prevKey : (sel.options.length ? sel.options[0].value : '');
  sel.value = kn.program;
  knSyncTenorRange();
}
// rentang slider tenor mengikuti program terpilih
function knSyncTenorRange() {
  const p = knProgram(), r = $('kn-tenor-r');
  if (!p) return;
  const { minY, maxY } = knYearRange(p);
  r.min = minY; r.max = maxY;
  r.disabled = minY === maxY;
  kn.years = clamp(kn.years, minY, maxY);
  knCtl.tenor.set(kn.years);
  $('kn-tenor-min').textContent = minY + ' thn';
  $('kn-tenor-max').textContent = maxY + ' thn';
}
function setCalc(c) {
  kn.calc = c === 'price' ? 'price' : 'income';
  ['income', 'price'].forEach(k => {
    $('tab-' + k).setAttribute('aria-checked', String(k === kn.calc));
    document.querySelectorAll('[data-calc="' + k + '"]').forEach(el => { el.hidden = k !== kn.calc; });
  });
  scheduleCalc();
}

// Pita ringkasan: angka utama di kiri, statistik pendukung di kanan
function summaryHtml(label, big, words, stats, msg) {
  return `<div class="sb-main">
      <p class="sb-label">${label}</p>
      <p class="sb-big num">${big}</p>
      ${words ? `<p class="sb-words">${words}</p>` : ''}
    </div>
    ${stats.length ? `<div class="sb-stats">${stats.map(s => `<div class="sb-stat"><p>${s[0]}</p><b class="num">${s[1]}</b><small>${s[2] || ''}</small></div>`).join('')}</div>` : ''}
    ${msg ? `<div class="sb-msg">${ICON_INFO}<span>${msg}</span></div>` : ''}`;
}
// Garis waktu angsuran: batang proporsional per tahap + kartu tiap tahap
function timelineHtml(sim) {
  const st = sim.stepSummaries, multi = st.length > 1;
  const peak = Math.max(...st.map(s => s.payment));
  const bar = st.map((s, i) => `<span class="tl-seg s${i % 4}" style="flex-grow:${s.months}"></span>`).join('');
  const items = st.map((s, i) => {
    const y1 = Math.ceil(s.from / 12), y2 = Math.ceil(s.to / 12);
    return `<div class="tl-item${multi && s.payment === peak ? ' peak' : ''}">
      <p class="tl-step"><span class="tl-key s${i % 4}"></span>Tahap ${s.step} · Tahun ${y1 === y2 ? y1 : y1 + '–' + y2}</p>
      <p class="tl-amt num">${fmtMoney(s.payment)}<small> /bln</small></p>
      <p class="tl-meta">Bunga ${fmtPct(s.rate)} · ${monthsToText(s.months)}${multi && s.payment === peak ? ' · tertinggi' : ''}</p>
    </div>`;
  }).join('');
  return `<div class="tl-head">
      <h3>${multi ? 'Perjalanan Angsuran' : 'Rincian Angsuran'}</h3>
      <p>Total bunga <b class="num">${fmtMoney(sim.totalInterest)}</b><span class="sep"></span>Total bayar <b class="num">${fmtMoney(sim.totalPayments)}</b></p>
    </div>
    <div class="tl-bar" aria-hidden="true">${bar}</div>
    <div class="tl-grid">${items}</div>`;
}

function calcKprNew() {
  const sum = $('kn-summary'), tl = $('kn-timeline');
  const show = (html, sim) => { sum.innerHTML = html; tl.innerHTML = sim ? timelineHtml(sim) : ''; tl.hidden = !sim; };
  $('kn-dbr-label').textContent = kn.dbr + '%';
  const p = knProgram();
  if (!p) {
    show(summaryHtml('Simulasi KPR', '—', _programsLoaded ? 'Program suku bunga belum tersedia. Periksa koneksi lalu muat ulang halaman.' : 'Memuat program suku bunga…', []));
    return;
  }
  const months = knTenorMonths(p);
  const baseSteps = buildProgramSteps(p, months);
  $('kn-program-hint').textContent = 'Skema: ' + stepsText(baseSteps);
  const dbr = kn.dbr / 100;

  if (kn.calc === 'income') {
    if (kn.income <= 0) { show(summaryHtml('Maksimum Plafon Kredit', '—', 'Isi penghasilan per bulan untuk melihat plafon maksimum.', [])); return; }
    const maxAng = kn.income * dbr - kn.other;
    if (maxAng <= 0) {
      show(summaryHtml('Maksimum Plafon Kredit', 'Rp 0', '', [],
        `Cicilan lain (${fmtMoney(kn.other)}) sudah melebihi batas cicilan ${kn.dbr}% dari penghasilan (${fmtMoney(kn.income * dbr)}). Kurangi cicilan lain atau naikkan penghasilan.`));
      return;
    }
    // angsuran sebanding dengan plafon → plafon maks = batas angsuran ÷ angsuran tertinggi per Rp1
    const unit = fillPayments(1e9, baseSteps, false);
    const factor = Math.max(...unit.map(s => s.payment)) / 1e9;
    const plafon = Math.floor(maxAng / factor / 100000) * 100000;
    const sim = simulateFull(plafon, fillPayments(plafon, baseSteps));
    const multi = sim.stepSummaries.length > 1;
    const first = sim.stepSummaries[0];
    show(summaryHtml('Maksimum Plafon Kredit', fmtMoney(plafon), '≈ ' + terbilang(plafon) + ' rupiah · tenor ' + monthsToText(months), [
      ['Angsuran Maksimal / Bulan', fmtMoney(maxAng), kn.dbr + '% penghasilan' + (kn.other > 0 ? ' − cicilan lain' : '')],
      ['Angsuran Awal / Bulan', fmtMoney(first.payment), multi ? 'Bunga ' + fmtPct(first.rate) : 'Tetap sepanjang tenor'],
    ], multi ? 'Plafon dihitung agar angsuran tertinggi di seluruh periode bunga tetap dalam batas kemampuan cicil.' : ''), sim);
    return;
  }

  // Berdasarkan harga properti
  const dpAmt = Math.round(kn.price * kn.dp / 100);
  $('kn-dp-amount').textContent = fmtMoney(dpAmt);
  const plafon = Math.max(0, kn.price - dpAmt);
  if (plafon <= 0) { show(summaryHtml('Plafon Kredit', '—', 'Isi harga properti dan uang muka untuk melihat plafon kredit.', [])); return; }
  const sim = simulateFull(plafon, fillPayments(plafon, baseSteps));
  const multi = sim.stepSummaries.length > 1;
  const peak = Math.max(...sim.stepSummaries.map(s => s.payment));
  const minIncome = Math.ceil(peak / dbr / 100000) * 100000;
  show(summaryHtml('Plafon Kredit', fmtMoney(plafon), 'Harga ' + fmtCompact(kn.price) + ' − uang muka ' + kn.dp + '% · tenor ' + monthsToText(months), [
    ['Angsuran Awal / Bulan', fmtMoney(sim.stepSummaries[0].payment), multi ? 'Bunga ' + fmtPct(sim.stepSummaries[0].rate) : 'Tetap sepanjang tenor'],
    ['Penghasilan Minimum', fmtMoney(minIncome), 'Agar angsuran tertinggi ≤ ' + kn.dbr + '% penghasilan'],
  ]), sim);
}

// ═══════════════════════════════════════════
//  TAKE OVER KPR (nasabah sudah floating rate)
// ═══════════════════════════════════════════
const to = {
  steps: [{ months: 36, rate: 3, payment: 0 }, { months: 84, rate: 9.5, payment: 0 }],
  program: '', feeMode: 'persen', oldPmtCustom: false,
};
let toChart = null;

function toProgram() { const l = PROGRAMS[toTier()] || {}; return to.program && l[to.program] ? l[to.program] : null; }
function toTier() { return PROGRAMS[TO_TIER] ? TO_TIER : (orderedTiers()[0] || TO_TIER); }
function toPrincipal() { return parseNum($('to-principal').value); }

function populateToPrograms() {
  const sel = $('to-program'), list = PROGRAMS[toTier()] || {};
  sel.innerHTML = '<option value="">Manual (atur tahapan sendiri)</option>';
  Object.keys(list).forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = list[k].name; sel.appendChild(o); });
  if (!toProgram()) to.program = Object.keys(list)[0] || '';
  sel.value = to.program;
}
function syncToTenorField() {
  const p = toProgram(), t = $('to-tenor'), hint = $('to-programHint');
  if (p) {
    const mx = programMaxMonths(p);
    t.readOnly = false;
    hint.textContent = 'Tenor ' + p.min_months + '–' + mx + ' bln (' + monthsToText(p.min_months) + ' – ' + monthsToText(mx) + ')';
  } else {
    t.readOnly = true;
    t.value = to.steps.reduce((a, s) => a + s.months, 0);
    hint.textContent = 'Program manual: tenor = jumlah bulan seluruh tahap.';
  }
}
function applyToProgram(tenor) {
  const p = toProgram();
  if (!p) { syncToTenorField(); return; }
  const mx = programMaxMonths(p);
  const v = clamp(Math.round(Number(tenor) || mx), p.min_months, mx);
  $('to-tenor').value = v;
  to.steps = buildProgramSteps(p, v);
  syncToTenorField();
  recalcSteps(); renderSteps(); scheduleCalc();
}
function onToProgramChange() {
  to.program = $('to-program').value;
  $('to-tenorWarn').hidden = true;
  if (toProgram()) applyToProgram(Number($('to-tenor').value) || 0);
  else { syncToTenorField(); scheduleCalc(); }
}
function onToTenorInput() {
  const p = toProgram(), w = $('to-tenorWarn'), v = parseNum($('to-tenor').value);
  if (!p || !v) { w.hidden = true; return; }
  const mx = programMaxMonths(p);
  w.hidden = !(v < p.min_months || v > mx);
  w.textContent = `Tenor ${v} bln tidak sesuai program (${p.min_months}–${mx} bln).`;
}
function onToTenorCommit() {
  const p = toProgram(); if (!p) return;
  const raw = parseNum($('to-tenor').value);
  applyToProgram(raw);
  const v = Number($('to-tenor').value), w = $('to-tenorWarn');
  if (raw && raw !== v) { w.hidden = false; w.textContent = `Tenor ${raw} bln di luar rentang program, disesuaikan menjadi ${v} bln.`; }
}
function markManual() {
  if (to.program) { to.program = ''; $('to-program').value = ''; $('to-tenorWarn').hidden = true; }
  syncToTenorField();
}
function recalcSteps() {
  const p = toPrincipal();
  if (p > 0) to.steps = fillPayments(p, to.steps);
}
function renderSteps() {
  const n = to.steps.length;
  $('to-steps').innerHTML = to.steps.map((s, i) => `
    <div class="step">
      <div class="step-head"><span>Tahap ${i + 1}</span>${n > 1 ? `<button type="button" onclick="removeStep(${i})" aria-label="Hapus tahap ${i + 1}">Hapus</button>` : ''}</div>
      <div class="step-grid">
        <div><label for="st-m${i}">Bulan</label><input id="st-m${i}" type="text" inputmode="numeric" value="${s.months}" onchange="updateStep(${i},'months',this.value)"></div>
        <div><label for="st-r${i}">Bunga %</label><input id="st-r${i}" type="text" inputmode="decimal" value="${String(s.rate).replace('.', ',')}" onchange="updateStep(${i},'rate',this.value)"></div>
        <div><label for="st-p${i}">Angsuran</label><input id="st-p${i}" type="text" inputmode="numeric" value="${formatThousands(s.payment)}" oninput="formatField(this); to.steps[${i}].payment = parseNum(this.value); scheduleCalc()"></div>
      </div>
    </div>`).join('');
}
function addStep() {
  if (to.steps.length >= 7) return;
  markManual();
  to.steps.push({ months: 12, rate: to.steps.length ? to.steps[to.steps.length - 1].rate : 0, payment: 0 });
  syncToTenorField(); recalcSteps(); renderSteps(); scheduleCalc();
}
function removeStep(i) {
  if (to.steps.length <= 1) return;
  markManual();
  to.steps.splice(i, 1);
  syncToTenorField(); recalcSteps(); renderSteps(); scheduleCalc();
}
function updateStep(i, key, val) {
  markManual();
  if (key === 'months') to.steps[i].months = Math.max(1, Math.min(600, parseNum(val) || 1));
  else to.steps[i].rate = Math.max(0, parseDec(val));
  syncToTenorField(); recalcSteps(); renderSteps(); scheduleCalc();
}

function setOldPmtCustom(v) {
  to.oldPmtCustom = !!v;
  $('to-pmtMatch').setAttribute('aria-pressed', String(!to.oldPmtCustom));
  $('to-pmtCustom').setAttribute('aria-pressed', String(to.oldPmtCustom));
  $('to-customField').hidden = !to.oldPmtCustom;
  scheduleCalc();
}
function onFeeModeChange() {
  to.feeMode = $('to-feeMode').value;
  $('to-feeSuffix').textContent = to.feeMode === 'persen' ? '%' : 'Rp';
  $('to-feeVal').value = to.feeMode === 'persen' ? '5' : '50.000.000';
  scheduleCalc();
}
function getFee(principal) {
  const raw = $('to-feeVal').value;
  return to.feeMode === 'persen' ? Math.round(principal * parseDec(raw) / 100) : parseNum(raw);
}
function updateFeeHint(principal) {
  const fee = getFee(principal);
  $('to-feeHint').textContent = to.feeMode === 'persen'
    ? '= ' + fmtMoney(fee)
    : (principal > 0 ? '= ' + fmtPct(fee / principal * 100) + ' dari plafon' : '');
}

// jadwal skema lama: bunga float tunggal sepanjang sisa tenor
function buildOldSchedule(principal) {
  const oldP = parseNum($('to-oldPlafon').value) || principal;
  const rate = parseDec($('to-oldRate').value);
  const months = Math.max(1, parseNum($('to-oldTerm').value) || 1);
  const a = amortizeSingle(oldP, rate, months);
  $('to-oldPmtCalc').textContent = fmtMoney(a.pmt) + ' /bln';
  const custom = to.oldPmtCustom ? parseNum($('to-customPmt').value) : 0;
  const pmt = custom > 0 ? custom : a.pmt;
  return {
    principal: oldP, months, firstPmt: pmt,
    payments: new Array(months).fill(pmt),
    totalBunga: custom > 0 ? Math.max(0, custom * months - oldP) : a.totalBunga,
  };
}
function computeTakeover(principal, sim) {
  const old = buildOldSchedule(principal);
  const fee = getFee(principal);
  const horizon = Math.max(old.months, sim.totalMonths);
  const cumOld = [0], cumNew = [fee];
  let runOld = 0, runNew = fee;
  for (let t = 1; t <= horizon; t++) {
    if (t <= old.months) runOld += old.payments[t - 1];
    if (t <= sim.totalMonths) runNew += sim.rows[t - 1].payment;
    cumOld.push(runOld); cumNew.push(runNew);
  }
  const crossings = [];
  for (let t = 1; t <= horizon; t++) {
    const dP = cumNew[t - 1] - cumOld[t - 1], dC = cumNew[t] - cumOld[t];
    if (Math.abs(dP) < 1e-6) crossings.push(t - 1);
    else if (dP * dC < 0) crossings.push(t - 1 + dP / (dP - dC));
  }
  crossings.sort((a, b) => a - b);
  const meets = crossings.filter((m, i) => i === 0 || Math.abs(m - crossings[i - 1]) > 1e-4);
  const oldTotal = cumOld[old.months], newTotal = cumNew[sim.totalMonths];
  return { oldPrincipal: old.principal, oldMonths: old.months, oldPmt: old.firstPmt, fee, horizon, cumOld, cumNew, meets, oldTotal, newTotal, efisiensi: oldTotal - newTotal };
}

function calcTakeOver() {
  const principal = toPrincipal();
  $('to-principalWords').textContent = principal > 0 ? '≈ ' + terbilang(principal) + ' rupiah' : '';
  updateFeeHint(principal);
  if (principal <= 0 || !to.steps.length) { $('to-cards').innerHTML = ''; $('to-banner').innerHTML = ''; return; }
  const steps = to.steps.map(s => ({ months: Math.max(1, Math.round(s.months)), rate: s.rate || 0, payment: s.payment || 0 }));
  const sim = simulateFull(principal, steps);
  const t = computeTakeover(principal, sim);
  renderToCards(sim, t);
  renderToBanner(t);
  renderToChart(t);
}
function renderToCards(sim, t) {
  const first = sim.stepSummaries[0].payment, multi = sim.stepSummaries.length > 1;
  const sel = t.oldPmt - first;          // > 0 → angsuran turun
  const same = Math.abs(sel) < 1;
  const hemat = t.efisiensi >= 0;
  const amt = (v, unit) => `<span class="amt num">${fmtMoney(v)}</span>${unit ? `<span class="unit">${unit}</span>` : ''}`;
  $('to-cards').innerHTML = `
    <div class="card hero-card">
      <div>
        <p>Angsuran Take Over${multi ? ' · Tahap 1' : ''}</p>
        <h3>${amt(first, '/bln')}</h3>
        <p>Bunga ${fmtPct(sim.stepSummaries[0].rate)} · total bunga ${fmtCompact(sim.totalInterest)}</p>
      </div>
      <div class="hero-side">
        <p>Angsuran sebelumnya</p>
        <b>${amt(t.oldPmt, '/bln')}</b>
      </div>
    </div>
    <div class="card">
      <p class="card-top">Perubahan Angsuran${same ? '' : `<span class="chip ${sel > 0 ? 'up' : 'down'}">${sel > 0 ? 'Turun' : 'Naik'}</span>`}</p>
      <h3 class="${same ? '' : (sel > 0 ? 'up' : 'down')}">${same ? '<span class="amt">Sama</span>' : amt(Math.abs(sel), '/bln')}</h3>
      <p class="num">${fmtMoney(t.oldPmt)} → ${fmtMoney(first)}</p>
    </div>
    <div class="card">
      <p class="card-top">Selisih Total Dibayar<span class="chip ${hemat ? 'up' : 'down'}">${hemat ? 'Hemat' : 'Lebih'}</span></p>
      <h3 class="${hemat ? 'up' : 'down'}">${amt(Math.abs(t.efisiensi))}</h3>
      <p>Termasuk biaya take over ${fmtCompact(t.fee)}</p>
    </div>`;
}
function renderToBanner(t) {
  let msg, cls = '', icon = ICON_CHECK;
  if (t.efisiensi > 0) msg = `<b>Take over lebih menguntungkan</b> — Anda berpotensi menghemat <b>${fmtMoney(t.efisiensi)}</b> dibanding skema sebelumnya.`;
  else if (t.efisiensi < 0) { cls = ' neutral'; icon = ICON_INFO; msg = `<b>Total pembayaran take over lebih tinggi</b> sebesar <b>${fmtMoney(Math.abs(t.efisiensi))}</b>, namun Anda menikmati bunga awal yang lebih ringan di tahun-tahun pertama.`; }
  else { cls = ' neutral'; icon = ICON_INFO; msg = 'Total pembayaran skema take over dan skema sebelumnya hampir sama.'; }
  let bep = '';
  if (t.meets.length) {
    const parts = t.meets.map(mp => {
      const bm = Math.round(mp), after = Math.min(bm + 1, t.horizon);
      const cheaper = t.cumNew[after] < t.cumOld[after];
      return `<b>bulan ke-${bm}</b> (${monthsToText(bm)}) total take over ${cheaper ? 'mulai lebih ringan' : 'kembali lebih tinggi'}`;
    });
    bep = `<span class="bep">${t.meets.length > 1 ? `Terdapat ${t.meets.length} titik impas — ` : 'Titik impas di '}${parts.join('; kemudian ')}.</span>`;
  }
  $('to-banner').innerHTML = `<div class="banner${cls}">${icon}<div>${msg}${bep}</div></div>`;
}
function downsample(arr, maxN) {
  const n = arr.length;
  if (n <= maxN) return arr.map((y, x) => ({ x, y }));
  const step = Math.ceil(n / maxN), out = [];
  for (let i = 0; i < n; i += step) out.push({ x: i, y: arr[i] });
  if (out[out.length - 1].x !== n - 1) out.push({ x: n - 1, y: arr[n - 1] });
  return out;
}
function cssVar(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
function renderToChart(t) {
  if (!window.Chart) return;
  const gold = cssVar('--gold-500'), latte = cssVar('--latte-300'), muted = cssVar('--text-muted'), sec = cssVar('--text-secondary');
  const ds = [
    { label: 'Kumulatif Take Over', data: downsample(t.cumNew, 220), borderColor: gold, backgroundColor: 'rgba(212,177,88,.14)', borderWidth: 2.5, fill: true, tension: .2, pointRadius: 0, pointHoverRadius: 4 },
    { label: 'Kumulatif Sebelumnya', data: downsample(t.cumOld, 220), borderColor: latte, borderDash: [6, 4], borderWidth: 2, fill: false, tension: .2, pointRadius: 0, pointHoverRadius: 4 },
  ];
  const annos = {};
  t.meets.forEach((mp, i) => {
    const x = Math.round(mp);
    annos['bep' + i] = { type: 'line', xMin: x, xMax: x, borderColor: 'rgba(248,205,164,.7)', borderWidth: 1.5, borderDash: [6, 4],
      label: { display: true, content: t.meets.length > 1 ? 'BEP ' + (i + 1) : 'BEP', position: i % 2 ? 'end' : 'start', backgroundColor: 'rgba(36,23,16,.9)', color: '#F8CDA4', font: { size: 10, family: 'Inter' } } };
  });
  const grid = 'rgba(234,223,213,.08)';
  const opts = {
    responsive: true, maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    animation: { duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 400 },
    plugins: {
      legend: { position: 'bottom', labels: { boxWidth: 10, padding: 14, color: sec, usePointStyle: true, font: { size: 11, family: 'Inter' } } },
      tooltip: { backgroundColor: 'rgba(36,23,16,.95)', borderColor: 'rgba(223,188,115,.35)', borderWidth: 1, titleColor: '#fff', bodyColor: sec,
        callbacks: { title: it => 'Bulan ' + it[0].parsed.x, label: it => it.dataset.label + ': ' + fmtMoney(it.parsed.y) } },
      annotation: { annotations: annos },
    },
    scales: {
      x: { type: 'linear', ticks: { color: muted, font: { size: 10 }, maxTicksLimit: 8 }, grid: { color: grid }, title: { display: true, text: 'Bulan', color: muted, font: { size: 10 } } },
      y: { beginAtZero: true, ticks: { color: muted, font: { size: 10 }, maxTicksLimit: 6, callback: v => fmtCompact(v) }, grid: { color: grid } },
    },
  };
  if (toChart) { toChart.data.datasets = ds; toChart.options = opts; toChart.update(); }
  else toChart = new Chart($('to-chart'), { type: 'line', data: { datasets: ds }, options: opts });
}

// ═══════════════════════════════════════════
//  Navigasi, simpan, inisialisasi
// ═══════════════════════════════════════════
let mode = 'kpr-new';
function route() {
  const h = location.hash.replace('#', '');
  mode = h === 'take-over' ? 'take-over' : 'kpr-new';
  document.querySelectorAll('#modeTabs a').forEach(a => {
    if (a.dataset.mode === mode) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  $('view-kpr-new').hidden = mode !== 'kpr-new';
  $('view-take-over').hidden = mode !== 'take-over';
  try { calculate(); } catch (e) { console.error(e); }
}
function calculate() {
  if (mode === 'kpr-new') calcKprNew(); else calcTakeOver();
  saveState();
}

const STORE_KEY = 'kpr-prioritas-v1';
let _ready = false;
function saveState() {
  if (!_ready) return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      v: 1, kn,
      to: {
        steps: to.steps, program: to.program, feeMode: to.feeMode, oldPmtCustom: to.oldPmtCustom,
        principal: $('to-principal').value, tenor: $('to-tenor').value, oldRate: $('to-oldRate').value, oldTerm: $('to-oldTerm').value,
        oldPlafon: $('to-oldPlafon').value, customPmt: $('to-customPmt').value, feeVal: $('to-feeVal').value,
      },
    }));
  } catch (e) { }
}
function restoreState() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { }
  if (!s || s.v !== 1) return null;
  if (s.kn) ['calc', 'income', 'other', 'price', 'dp', 'years', 'tier', 'program', 'dbr'].forEach(k => { if (s.kn[k] != null) kn[k] = s.kn[k]; });
  return s.to || null;
}

document.addEventListener('DOMContentLoaded', async () => {
  const savedTo = restoreState();

  // KPR New: slider + kotak angka
  knCtl.income = linkSlider('kn-income', 'kn-income-r', { money: true, onChange: v => { kn.income = v; scheduleCalc(); } });
  knCtl.other = linkSlider('kn-other', 'kn-other-r', { money: true, onChange: v => { kn.other = v; scheduleCalc(); } });
  knCtl.price = linkSlider('kn-price', 'kn-price-r', { money: true, onChange: v => { kn.price = v; scheduleCalc(); } });
  knCtl.dp = linkSlider('kn-dp', 'kn-dp-r', { onChange: v => { kn.dp = clamp(v, 0, 90); scheduleCalc(); } });
  knCtl.tenor = linkSlider('kn-tenor', 'kn-tenor-r', { onChange: v => { kn.years = v; scheduleCalc(); } });
  const dbrR = $('kn-dbr-r');
  dbrR.addEventListener('input', () => { kn.dbr = +dbrR.value; paintSlider(dbrR); scheduleCalc(); });
  knCtl.income.set(kn.income); knCtl.other.set(kn.other); knCtl.price.set(kn.price); knCtl.dp.set(kn.dp); knCtl.tenor.set(kn.years);
  dbrR.value = kn.dbr; paintSlider(dbrR);
  $('kn-tier').addEventListener('change', e => { kn.tier = e.target.value; populateKnPrograms(); scheduleCalc(); });
  $('kn-program').addEventListener('change', e => { kn.program = e.target.value; knSyncTenorRange(); scheduleCalc(); });
  setCalc(kn.calc);

  // Take Over: nilai awal / tersimpan
  const T = Object.assign({ principal: '800.000.000', tenor: '', oldRate: '11,5', oldTerm: '100', oldPlafon: '800.000.000', customPmt: '', feeVal: '5' }, savedTo || {});
  $('to-principal').value = T.principal; $('to-tenor').value = T.tenor; $('to-oldRate').value = T.oldRate; $('to-oldTerm').value = T.oldTerm;
  $('to-oldPlafon').value = T.oldPlafon; $('to-customPmt').value = T.customPmt; $('to-feeVal').value = T.feeVal;
  if (savedTo) {
    if (Array.isArray(savedTo.steps) && savedTo.steps.length) to.steps = savedTo.steps.map(x => ({ months: Math.max(1, Math.round(+x.months) || 1), rate: +x.rate || 0, payment: +x.payment || 0 }));
    to.program = savedTo.program || '';
    to.feeMode = savedTo.feeMode === 'nominal' ? 'nominal' : 'persen';
  }
  $('to-feeMode').value = to.feeMode; $('to-feeSuffix').textContent = to.feeMode === 'persen' ? '%' : 'Rp';
  setOldPmtCustom(!!(savedTo && savedTo.oldPmtCustom));
  ['to-principal', 'to-oldPlafon', 'to-customPmt'].forEach(id => $(id).addEventListener('input', e => {
    formatField(e.target);
    if (id === 'to-principal') { recalcSteps(); renderSteps(); }
    scheduleCalc();
  }));
  ['to-oldRate', 'to-oldTerm'].forEach(id => $(id).addEventListener('input', scheduleCalc));
  $('to-feeVal').addEventListener('input', e => { if (to.feeMode === 'nominal') formatField(e.target); scheduleCalc(); });
  $('to-feeMode').addEventListener('change', onFeeModeChange);
  $('to-program').addEventListener('change', onToProgramChange);
  $('to-tenor').addEventListener('input', onToTenorInput);
  $('to-tenor').addEventListener('change', onToTenorCommit);
  recalcSteps(); renderSteps();

  window.addEventListener('hashchange', route);
  route();

  const ok = await loadPrograms();
  _programsLoaded = true;
  if (ok) {
    populateKnTiers();
    populateKnPrograms();
    populateToPrograms();
    if (toProgram()) applyToProgram(Number($('to-tenor').value) || 0);
    else syncToTenorField();
  } else {
    $('kn-tier').innerHTML = '<option value="">—</option>';
    $('kn-program').innerHTML = '<option value="">Program belum bisa dimuat</option>';
    $('to-program').innerHTML = '<option value="">Manual (atur tahapan sendiri)</option>';
    to.program = ''; syncToTenorField();
  }
  _ready = true;
  calculate();
});
