'use strict';
/* =========================================================
   FM Direktör — Football Manager yardımcı uygulaması
   ========================================================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;

/* ---------------- Özellikler ---------------- */
const ATTRS = {
  'Teknik': [['cor', 'Korner'], ['cro', 'Orta'], ['dri', 'Top Sürme'], ['fin', 'Bitiricilik'], ['fir', 'İlk Dokunuş'], ['fre', 'Serbest Vuruş'], ['hea', 'Kafa Vuruşu'], ['lon', 'Uzaktan Şut'], ['lth', 'Uzun Taç'], ['mar', 'Markaj'], ['pas', 'Pas'], ['pen', 'Penaltı'], ['tck', 'Top Kapma'], ['tec', 'Teknik']],
  'Zihinsel': [['agg', 'Agresiflik'], ['ant', 'Önsezi'], ['bra', 'Cesaret'], ['cmp', 'Soğukkanlılık'], ['cnt', 'Konsantrasyon'], ['dec', 'Karar Verme'], ['det', 'Kararlılık'], ['fla', 'Yaratıcılık'], ['ldr', 'Liderlik'], ['otb', 'Topsuz Alan'], ['psn', 'Pozisyon Alma'], ['tea', 'Takım Oyunu'], ['vis', 'Vizyon'], ['wor', 'Çalışkanlık']],
  'Fiziksel': [['acc', 'Hızlanma'], ['agi', 'Çeviklik'], ['bal', 'Denge'], ['jum', 'Zıplama'], ['ntf', 'Doğal Kondisyon'], ['pac', 'Hız'], ['sta', 'Dayanıklılık'], ['str', 'Güç']],
  'Kalecilik': [['aer', 'Hava Hakimiyeti'], ['cmd', 'Alan Hakimiyeti'], ['com', 'İletişim'], ['ecc', 'Eksantriklik'], ['han', 'Top Tutma'], ['kic', 'Degaj'], ['ovo', 'Birebir'], ['ref', 'Refleks'], ['tro', 'Kaleden Çıkma'], ['pun', 'Yumruklama'], ['thr', 'Elle Oyun Açma']]
};
const ATTR_LABEL = {}; Object.values(ATTRS).flat().forEach(([k, l]) => ATTR_LABEL[k] = l);
const GK_KEYS = ATTRS['Kalecilik'].map(a => a[0]);
const OUTFIELD_KEYS = [...ATTRS['Teknik'], ...ATTRS['Zihinsel'], ...ATTRS['Fiziksel']].map(a => a[0]);

/* ---------------- Mevkiler ---------------- */
const SLOTS = {
  GK: ['KL', 'Kaleci'], DL: ['SLB', 'Sol Bek'], DC: ['STP', 'Stoper'], DR: ['SĞB', 'Sağ Bek'],
  WBL: ['SLKB', 'Sol Kanat Bek'], WBR: ['SĞKB', 'Sağ Kanat Bek'], DM: ['ÖL', 'Ön Libero'],
  ML: ['SLO', 'Sol Orta Saha'], MC: ['MO', 'Merkez Orta Saha'], MR: ['SĞO', 'Sağ Orta Saha'],
  AML: ['SLA', 'Sol Açık'], AMC: ['OOS', 'Ofansif Orta Saha'], AMR: ['SĞA', 'Sağ Açık'], ST: ['FV', 'Forvet']
};
const SLOT_ORDER = Object.keys(SLOTS);
const MIRROR = { DL: 'DR', DR: 'DL', WBL: 'WBR', WBR: 'WBL', ML: 'MR', MR: 'ML', AML: 'AMR', AMR: 'AML' };
const RELATED = { DL: ['WBL'], DR: ['WBR'], WBL: ['DL', 'ML'], WBR: ['DR', 'MR'], DC: ['DM'], DM: ['MC', 'DC'], MC: ['DM', 'AMC'], ML: ['AML', 'WBL'], MR: ['AMR', 'WBR'], AML: ['ML', 'ST'], AMR: ['MR', 'ST'], AMC: ['MC', 'ST'], ST: ['AMC'] };

/* ---------------- Roller (anahtar özellikler önem sırasına göre) ---------------- */
const FB = [{ n: 'Bek', k: ['mar', 'tck', 'psn', 'ant', 'cnt', 'acc', 'sta', 'wor', 'tea'] }, { n: 'Hücum Beki', k: ['cro', 'acc', 'sta', 'dri', 'wor', 'otb', 'pas', 'tec', 'tck'] }, { n: 'Ters Bek', k: ['pas', 'fir', 'cmp', 'dec', 'tck', 'psn', 'tec', 'tea'] }];
const WB = [{ n: 'Kanat Bek', k: ['cro', 'acc', 'sta', 'wor', 'dri', 'pac', 'tec', 'otb', 'tck'] }, { n: 'Komple Kanat Bek', k: ['cro', 'dri', 'tec', 'sta', 'fla', 'otb', 'acc', 'vis'] }, { n: 'Ters Kanat Bek', k: ['pas', 'fir', 'tec', 'dec', 'sta', 'cmp', 'tck'] }];
const WM = [{ n: 'Kanat Oyuncusu', k: ['cro', 'dri', 'acc', 'pac', 'tec', 'sta', 'otb', 'agi'] }, { n: 'Geniş Oyun Kurucu', k: ['pas', 'vis', 'fir', 'tec', 'dec', 'cmp', 'tea'] }, { n: 'Savunmacı Kanat', k: ['wor', 'sta', 'tck', 'tea', 'psn', 'cro', 'ant'] }];
const WA = [{ n: 'İç Forvet', k: ['fin', 'dri', 'acc', 'otb', 'cmp', 'fir', 'tec', 'agi'] }, { n: 'Ters Kanat', k: ['dri', 'pas', 'tec', 'vis', 'acc', 'fir', 'agi', 'fla'] }, { n: 'Açık Kanat', k: ['cro', 'dri', 'acc', 'pac', 'tec', 'agi', 'otb'] }];
const ROLES = {
  GK: [{ n: 'Kaleci', k: ['ref', 'han', 'ovo', 'aer', 'cmd', 'psn', 'cnt', 'com', 'kic'] }, { n: 'Libero Kaleci', k: ['ref', 'ovo', 'tro', 'han', 'pas', 'fir', 'cmp', 'acc', 'kic'] }],
  DC: [{ n: 'Stoper', k: ['mar', 'tck', 'hea', 'psn', 'jum', 'str', 'cnt', 'ant', 'bra'] }, { n: 'Oyun Kurucu Stoper', k: ['pas', 'mar', 'tck', 'cmp', 'psn', 'hea', 'vis', 'fir', 'dec'] }, { n: 'Sert Stoper', k: ['hea', 'tck', 'mar', 'str', 'jum', 'bra', 'psn'] }],
  DL: FB, DR: FB, WBL: WB, WBR: WB,
  DM: [{ n: 'Ön Libero', k: ['tck', 'psn', 'ant', 'cnt', 'mar', 'tea', 'dec', 'str'] }, { n: 'Derin Oyun Kurucu', k: ['pas', 'vis', 'fir', 'cmp', 'dec', 'tec', 'tea', 'psn'] }, { n: 'Top Kesici', k: ['tck', 'agg', 'wor', 'sta', 'ant', 'bra', 'tea', 'str'] }, { n: 'Çapa', k: ['psn', 'mar', 'tck', 'cnt', 'dec', 'ant', 'str'] }],
  MC: [{ n: 'Merkez Orta Saha', k: ['pas', 'fir', 'dec', 'tea', 'tck', 'sta', 'wor', 'vis'] }, { n: 'Box to Box', k: ['sta', 'wor', 'pas', 'tck', 'otb', 'fir', 'lon', 'acc'] }, { n: 'Oyun Kurucu', k: ['pas', 'vis', 'fir', 'tec', 'cmp', 'dec', 'tea'] }, { n: 'Mezzala', k: ['dri', 'pas', 'tec', 'otb', 'vis', 'acc', 'fir', 'dec'] }],
  ML: WM, MR: WM, AML: WA, AMR: WA,
  AMC: [{ n: 'On Numara', k: ['pas', 'vis', 'fir', 'tec', 'fla', 'cmp', 'dec', 'dri'] }, { n: 'Gölge Forvet', k: ['otb', 'fin', 'ant', 'cmp', 'acc', 'fir', 'dri', 'wor'] }, { n: 'Ofansif Orta Saha', k: ['lon', 'pas', 'fir', 'otb', 'dec', 'fla', 'tec'] }],
  ST: [{ n: 'Golcü', k: ['fin', 'otb', 'cmp', 'ant', 'acc', 'fir', 'dri', 'pac'] }, { n: 'Hedef Forvet', k: ['hea', 'str', 'jum', 'bra', 'fir', 'tea', 'fin', 'bal'] }, { n: 'Komple Forvet', k: ['fin', 'fir', 'dri', 'pas', 'tec', 'hea', 'str', 'cmp', 'otb'] }, { n: 'Sahte 9', k: ['pas', 'vis', 'fir', 'tec', 'dri', 'dec', 'fla', 'cmp'] }, { n: 'Baskıcı Forvet', k: ['wor', 'sta', 'agg', 'ant', 'tea', 'acc', 'fin', 'bra'] }]
};

/* ---------------- Dizilişler (x: soldan sağa, y: kendi kalemizden rakip kaleye) ---------------- */
const BACK4 = [['GK', 50, 6], ['DL', 12, 26], ['DC', 37, 22], ['DC', 63, 22], ['DR', 88, 26]];
const BACK3 = [['GK', 50, 6], ['DC', 26, 22], ['DC', 50, 20], ['DC', 74, 22]];
const FORMATIONS = {
  '4-3-3': [...BACK4, ['DM', 50, 40], ['MC', 30, 55], ['MC', 70, 55], ['AML', 14, 76], ['ST', 50, 86], ['AMR', 86, 76]],
  '4-2-3-1': [...BACK4, ['DM', 36, 41], ['DM', 64, 41], ['AML', 14, 69], ['AMC', 50, 66], ['AMR', 86, 69], ['ST', 50, 87]],
  '4-4-2': [...BACK4, ['ML', 12, 53], ['MC', 37, 50], ['MC', 63, 50], ['MR', 88, 53], ['ST', 37, 83], ['ST', 63, 83]],
  '4-4-2 Elmas': [...BACK4, ['DM', 50, 39], ['MC', 26, 54], ['MC', 74, 54], ['AMC', 50, 67], ['ST', 37, 85], ['ST', 63, 85]],
  '4-1-4-1': [...BACK4, ['DM', 50, 38], ['ML', 12, 57], ['MC', 37, 56], ['MC', 63, 56], ['MR', 88, 57], ['ST', 50, 85]],
  '3-5-2': [...BACK3, ['WBL', 10, 46], ['DM', 50, 40], ['MC', 31, 56], ['MC', 69, 56], ['WBR', 90, 46], ['ST', 37, 83], ['ST', 63, 83]],
  '3-4-3': [...BACK3, ['ML', 10, 52], ['MC', 37, 50], ['MC', 63, 50], ['MR', 90, 52], ['AML', 18, 77], ['ST', 50, 86], ['AMR', 82, 77]],
  '5-3-2': [['GK', 50, 6], ['WBL', 10, 33], ['DC', 30, 22], ['DC', 50, 20], ['DC', 70, 22], ['WBR', 90, 33], ['MC', 27, 53], ['MC', 50, 48], ['MC', 73, 53], ['ST', 37, 83], ['ST', 63, 83]],
  '5-2-1-2': [['GK', 50, 6], ['WBL', 10, 35], ['DC', 30, 22], ['DC', 50, 20], ['DC', 70, 22], ['WBR', 90, 35], ['MC', 35, 50], ['MC', 65, 50], ['AMC', 50, 66], ['ST', 37, 84], ['ST', 63, 84]]
};

const INSTR = [
  { k: 'mentality', l: 'Mentalite', o: ['Çok Defansif', 'Defansif', 'Temkinli', 'Dengeli', 'Pozitif', 'Hücum', 'Çok Hücum'], d: 3 },
  { k: 'width', l: 'Hücum Genişliği', o: ['Çok Dar', 'Dar', 'Normal', 'Geniş', 'Çok Geniş'], d: 2 },
  { k: 'passing', l: 'Pas Uzunluğu', o: ['Çok Kısa', 'Kısa', 'Karışık', 'Direkt', 'Çok Direkt'], d: 2 },
  { k: 'tempo', l: 'Tempo', o: ['Çok Yavaş', 'Yavaş', 'Normal', 'Yüksek', 'Çok Yüksek'], d: 2 },
  { k: 'line', l: 'Savunma Hattı', o: ['Çok Derin', 'Derin', 'Normal', 'Yüksek', 'Çok Yüksek'], d: 2 },
  { k: 'press', l: 'Pres Yoğunluğu', o: ['Çok Az', 'Az', 'Normal', 'Yoğun', 'Çok Yoğun'], d: 2 },
  { k: 'transition', l: 'Top Kaybedince', o: ['Geri Çekil', 'Dengeli', 'Hemen Pres (Gegenpress)'], d: 1 },
  { k: 'counter', l: 'Top Kazanınca', o: ['Oyunu Kur', 'Dengeli', 'Hızlı Kontra'], d: 1 },
  { k: 'offside', l: 'Ofsayt Taktiği', o: ['Kapalı', 'Açık'], d: 0 }
];

/* ---------------- Durum ve kayıt ---------------- */
const bridge = window.AndroidBridge;
let state;
const ui = { view: 'office', squadQ: '', squadPos: '', squadSort: 'rating', scoutQ: '', scoutPos: '', scoutSort: 'rating', scoutMaxAge: '', scoutMaxVal: '', compare: [], importTarget: 'squad', modalOpen: false };

function defaultState() {
  return { v: 1, manager: { name: '', club: '', season: '2026/27', goals: '' }, squad: [], scout: [], tactics: [newTactic('Ana Taktik', '4-2-3-1')], activeTactic: null, advice: { budget: '', maxAge: '' } };
}
function newTactic(name, formation) {
  const ins = {}; INSTR.forEach(i => ins[i.k] = i.d);
  return { id: uid(), name, formation, slots: FORMATIONS[formation].map(([s, x, y]) => ({ slot: s, x, y, role: ROLES[s][0].n, pid: null })), ins, notes: '' };
}
function load() {
  let raw = '';
  try { raw = bridge ? bridge.load() : localStorage.getItem('fmdirektor'); } catch (e) { }
  try { state = raw ? JSON.parse(raw) : null; } catch (e) { state = null; }
  if (!state || !state.tactics) state = defaultState();
  state.advice = state.advice || { budget: '', maxAge: '' };
  if (!state.tactics.length) state.tactics.push(newTactic('Ana Taktik', '4-2-3-1'));
  if (!state.tactics.find(t => t.id === state.activeTactic)) state.activeTactic = state.tactics[0].id;
}
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const json = JSON.stringify(state, (k, v) => k === '_r' ? undefined : v);
    try { bridge ? bridge.save(json) : localStorage.setItem('fmdirektor', json); } catch (e) { toast('Kaydedilemedi!'); }
  }, 250);
}
const tactic = () => state.tactics.find(t => t.id === state.activeTactic) || state.tactics[0];
const allPlayers = () => [...state.squad, ...state.scout];
const findP = id => allPlayers().find(p => p.id === id);

/* ---------------- Puanlama motoru ---------------- */
function hasAttrs(p) { return p.attrs && Object.keys(p.attrs).length >= 8; }
function fallbackScore(p) { if (+p.ovr) return +p.ovr; if (+p.ca) return clamp(p.ca / 2, 1, 100); return 50; }
function familiarity(p, slot) {
  if (!p.pos || !p.pos.length) return 1;
  if (p.pos.includes(slot)) return 1;
  if (slot === 'GK' || p.pos.every(s => s === 'GK')) return 0.3;
  if (MIRROR[slot] && p.pos.includes(MIRROR[slot])) return 0.93;
  if ((RELATED[slot] || []).some(s => p.pos.includes(s))) return 0.88;
  return 0.72;
}
function roleDef(slot, roleName) { return ROLES[slot].find(r => r.n === roleName) || ROLES[slot][0]; }
function rawRole(p, slot, roleName) {
  if (!hasAttrs(p)) return fallbackScore(p);
  const role = roleDef(slot, roleName);
  let s = 0, w = 0;
  role.k.forEach((k, i) => { const v = p.attrs[k]; if (v != null && !isNaN(v)) { const wt = i < 3 ? 3 : i < 6 ? 2 : 1; s += v * wt; w += wt; } });
  return w ? (s / w) * 5 : fallbackScore(p);
}
function roleScore(p, slot, roleName) { return Math.round(rawRole(p, slot, roleName) * familiarity(p, slot)); }
function bestRole(p) {
  const slots = p.pos && p.pos.length ? p.pos : SLOT_ORDER;
  let best = { score: 0, slot: slots[0] || 'MC', role: '' };
  slots.forEach(s => ROLES[s] && ROLES[s].forEach(r => { const sc = roleScore(p, s, r.n); if (sc > best.score) best = { score: sc, slot: s, role: r.n }; }));
  return best;
}
function allRoles(p) {
  const out = [];
  SLOT_ORDER.forEach(s => ROLES[s].forEach(r => { if (s === 'DR' || s === 'WBR' || s === 'MR' || s === 'AMR') return; out.push({ slot: s, role: r.n, score: roleScore(p, s, r.n) }); }));
  // sağ kanat versiyonlarını da kontrol et, daha yüksekse onu göster
  out.forEach(o => { const m = MIRROR[o.slot]; if (m) { const sc = roleScore(p, m, o.role); if (sc > o.score) { o.score = sc; o.slot = m; } } });
  return out.sort((a, b) => b.score - a.score);
}
const rating = p => (p._r != null ? p._r : (p._r = bestRole(p).score));
function invalidate() { allPlayers().forEach(p => { delete p._r; }); }

function bestXI(players, slots, flex) {
  const pairs = [];
  slots.forEach((s, i) => players.forEach(p => {
    if (!flex) { pairs.push({ i, p, sc: roleScore(p, s.slot, s.role), role: s.role }); return; }
    let b = null; ROLES[s.slot].forEach(r => { const sc = roleScore(p, s.slot, r.n); if (!b || sc > b.sc) b = { i, p, sc, role: r.n }; }); pairs.push(b);
  }));
  pairs.sort((a, b) => b.sc - a.sc);
  const res = new Array(slots.length).fill(null), used = new Set();
  for (const x of pairs) { if (res[x.i] || used.has(x.p.id)) continue; res[x.i] = x; used.add(x.p.id); }
  return res;
}
function rateClass(v) { return v >= 82 ? 'r5' : v >= 72 ? 'r4' : v >= 62 ? 'r3' : v >= 50 ? 'r2' : 'r1'; }
function attrClass(v) { return v >= 16 ? 'v4' : v >= 11 ? 'v3' : v >= 6 ? 'v2' : 'v1'; }

const CATS = [
  ['Hız', ['acc', 'pac', 'agi']], ['Fizik', ['str', 'sta', 'ntf', 'jum', 'bal']], ['Pas & Teknik', ['pas', 'fir', 'tec', 'vis', 'cmp']],
  ['Savunma', ['mar', 'tck', 'psn', 'hea']], ['Oyun Zekası', ['dec', 'ant', 'cnt', 'tea', 'otb']], ['Hücum', ['fin', 'dri', 'otb', 'lon', 'cro']]
];
function catScore(players, keys) {
  const vals = [];
  players.forEach(p => { if (!hasAttrs(p) || (p.pos && p.pos.length && p.pos.every(s => s === 'GK'))) return; keys.forEach(k => { if (p.attrs[k] != null) vals.push(p.attrs[k]); }); });
  return vals.length ? avg(vals) : null;
}
function groupAvg(players, keys) { return catScore(players, keys); }

/* ---------------- Para / sayı ayrıştırma ---------------- */
function parseMoney(s) {
  if (s == null) return null; if (typeof s === 'number') return s;
  const str = String(s); const re = /(\d[\d.,]*)\s*([KkMmBb]|bin|mn|milyon)?/g; let m, vals = [];
  while ((m = re.exec(str))) {
    let n = m[1];
    if (/^\d{1,3}([.,]\d{3})+$/.test(n)) n = n.replace(/[.,]/g, ''); else n = n.replace(',', '.');
    let v = parseFloat(n); if (isNaN(v)) continue;
    const suf = (m[2] || '').toLowerCase();
    if (suf === 'k' || suf === 'bin') v *= 1e3; else if (suf === 'm' || suf === 'mn' || suf === 'milyon') v *= 1e6; else if (suf === 'b') v *= 1e9;
    vals.push(v);
  }
  return vals.length ? avg(vals.slice(0, 2)) : null;
}
function fmtMoney(v) { if (v == null || isNaN(v)) return '—'; if (v >= 1e6) return '€' + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M'; if (v >= 1e3) return '€' + Math.round(v / 1e3) + 'K'; return '€' + Math.round(v); }
function contractYear(p) { const m = String(p.contract || '').match(/(\d{4})/); return m ? +m[1] : null; }
function seasonYear() { const m = String(state.manager.season || '').match(/(\d{4})/); return m ? +m[1] : 2026; }
function surname(n) { const parts = String(n || '').trim().split(/\s+/); return parts.length > 1 ? parts[parts.length - 1] : parts[0] || ''; }

/* ---------------- FM dosya içe aktarma ---------------- */
const HEADER_MAP = {
  cor: 'cor', corners: 'cor', cro: 'cro', crossing: 'cro', dri: 'dri', dribbling: 'dri', fin: 'fin', finishing: 'fin', fir: 'fir', 'first touch': 'fir',
  fre: 'fre', 'free kick taking': 'fre', 'free kicks': 'fre', hea: 'hea', heading: 'hea', lon: 'lon', 'long shots': 'lon', 'l th': 'lth', lth: 'lth', 'long throws': 'lth',
  mar: 'mar', marking: 'mar', pas: 'pas', passing: 'pas', pen: 'pen', 'penalty taking': 'pen', tck: 'tck', tackling: 'tck', tec: 'tec', technique: 'tec',
  agg: 'agg', aggression: 'agg', ant: 'ant', anticipation: 'ant', bra: 'bra', bravery: 'bra', cmp: 'cmp', composure: 'cmp', cnt: 'cnt', concentration: 'cnt',
  dec: 'dec', decisions: 'dec', det: 'det', determination: 'det', fla: 'fla', flair: 'fla', ldr: 'ldr', leadership: 'ldr', otb: 'otb', 'off the ball': 'otb',
  pos: 'psn', positioning: 'psn', tea: 'tea', teamwork: 'tea', vis: 'vis', vision: 'vis', wor: 'wor', 'work rate': 'wor',
  acc: 'acc', acceleration: 'acc', agi: 'agi', agility: 'agi', bal: 'bal', balance: 'bal', jum: 'jum', 'jumping reach': 'jum', 'natural fitness': 'ntf',
  pac: 'pac', pace: 'pac', sta: 'sta', stamina: 'sta', str: 'str', strength: 'str',
  aer: 'aer', 'aerial reach': 'aer', 'aerial ability': 'aer', cmd: 'cmd', 'command of area': 'cmd', com: 'com', communication: 'com', ecc: 'ecc', eccentricity: 'ecc',
  han: 'han', handling: 'han', kic: 'kic', kicking: 'kic', '1v1': 'ovo', 'one on ones': 'ovo', ref: 'ref', reflexes: 'ref', tro: 'tro', 'rushing out': 'tro', 'rushing out (tendency)': 'tro',
  pun: 'pun', punching: 'pun', 'punching (tendency)': 'pun', thr: 'thr', throwing: 'thr'
};
const META_MAP = {
  name: 'name', player: 'name', isim: 'name', 'i̇sim': 'name', ad: 'name', oyuncu: 'name', 'ad soyad': 'name',
  position: 'position', mevki: 'position', pozisyon: 'position', 'best pos': 'position', 'best position': 'position',
  age: 'age', 'yaş': 'age', yas: 'age', club: 'club', 'kulüp': 'club', team: 'club', nationality: 'nat', uyruk: 'nat',
  'transfer value': 'value', value: 'value', 'est. value': 'value', 'değer': 'value', 'transfer değeri': 'value', 'asking price': 'value',
  wage: 'wage', 'maaş': 'wage', expires: 'contract', 'contract expires': 'contract', 'sözleşme bitişi': 'contract', 'bitiş': 'contract', 'sözleşme': 'contract',
  ca: 'ca', 'current ability': 'ca', pa: 'pa', 'potential ability': 'pa', 'preferred foot': 'foot', foot: 'foot', ayak: 'foot', personality: 'personality', 'kişilik': 'personality'
};
function normH(h) { return String(h || '').replace(/\s+/g, ' ').trim().toLowerCase(); }

function parsePositions(str) {
  const out = new Set();
  const s = String(str || '').toUpperCase().replace(/\s+/g, ' ');
  // "D (RLC), DM, M/AM (R)" gibi FM formatı. (Parantez içindeki virgüller için önce parantezleri koru)
  const parts = s.match(/[A-Z\/]+(\s*\([A-Z]+\))?/g) || [];
  parts.forEach(part => {
    const m = part.match(/^([A-Z\/]+)\s*(?:\(([A-Z]+)\))?/); if (!m) return;
    const sides = m[2] || '';
    m[1].split('/').forEach(b => {
      const side = (list, def) => { if (!sides) { def.forEach(x => out.add(x)); return; } sides.split('').forEach(c => { if (list[c]) out.add(list[c]); }); };
      if (b === 'GK' || b === 'KL' || b === 'K') out.add('GK');
      else if (b === 'D') side({ R: 'DR', L: 'DL', C: 'DC' }, ['DC']);
      else if (b === 'WB') side({ R: 'WBR', L: 'WBL' }, ['WBR', 'WBL']);
      else if (b === 'DM') out.add('DM');
      else if (b === 'M') side({ R: 'MR', L: 'ML', C: 'MC' }, ['MC']);
      else if (b === 'AM') side({ R: 'AMR', L: 'AML', C: 'AMC' }, ['AMC']);
      else if (b === 'ST' || b === 'S' || b === 'F' || b === 'FC') out.add('ST');
      else if (SLOTS[b]) out.add(b);
    });
  });
  return SLOT_ORDER.filter(x => out.has(x));
}
function parseAttrVal(v) {
  const s = String(v || '').trim(); if (!s || s === '-') return null;
  const nums = s.match(/\d+/g); if (!nums) return null;
  const n = avg(nums.slice(0, 2).map(Number));
  return n >= 1 && n <= 20 ? Math.round(n * 10) / 10 : null;
}
function tableFromText(text) {
  // HTML ise DOMParser kullan
  if (/<table/i.test(text)) {
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const tables = [...doc.querySelectorAll('table')];
    let best = null;
    tables.forEach(t => { const n = t.querySelectorAll('tr').length; if (!best || n > best.querySelectorAll('tr').length) best = t; });
    if (!best) return null;
    return [...best.querySelectorAll('tr')].map(tr => [...tr.querySelectorAll('th,td')].map(c => c.textContent.replace(/\s+/g, ' ').trim()));
  }
  // FM "metin dosyası" (| ile ayrılmış) veya CSV / TSV
  const lines = text.split(/\r?\n/).filter(l => l.trim() && !/^[\s|\-=+]+$/.test(l));
  if (!lines.length) return null;
  const sep = lines[0].includes('|') ? '|' : lines[0].includes('\t') ? '\t' : lines[0].split(';').length > lines[0].split(',').length ? ';' : ',';
  return lines.map(l => { let c = l.split(sep).map(x => x.trim()); if (sep === '|') { if (c[0] === '') c.shift(); if (c[c.length - 1] === '') c.pop(); } return c; });
}
function parseFMFile(text) {
  const rows = tableFromText(text);
  if (!rows || rows.length < 2) return { error: 'Dosyada tablo bulunamadı.' };
  // Başlık satırını bul (Name/İsim içeren ilk satır)
  let hi = rows.findIndex(r => r.some(c => META_MAP[normH(c)] === 'name'));
  if (hi < 0) hi = 0;
  const headers = rows[hi].map(normH);
  const colMap = headers.map(h => {
    if (h === 'nat') return 'NAT?';
    if (META_MAP[h]) return 'm:' + META_MAP[h];
    if (HEADER_MAP[h]) return 'a:' + HEADER_MAP[h];
    return null;
  });
  const nameCol = colMap.indexOf('m:name');
  if (nameCol < 0) return { error: 'İsim (Name) sütunu bulunamadı. FM\'de görünümde "Name" sütununun olduğundan emin ol.' };
  const recognizedAttrs = new Set();
  const players = [];
  rows.slice(hi + 1).forEach(r => {
    const name = (r[nameCol] || '').trim();
    if (!name || normH(name) === headers[nameCol]) return;
    const p = { id: uid(), name: name.replace(/\s*-\s*(Pick Player|Seç).*$/i, ''), attrs: {}, pos: [], notes: '' };
    colMap.forEach((c, i) => {
      if (!c) return; const v = r[i]; if (v == null || v === '') return;
      if (c === 'NAT?') { const n = parseAttrVal(v); if (n != null && /^\s*[\d\- ]+\s*$/.test(v)) { p.attrs.ntf = n; recognizedAttrs.add('ntf'); } else p.nat = v; return; }
      if (c.startsWith('a:')) { const n = parseAttrVal(v); if (n != null) { p.attrs[c.slice(2)] = n; recognizedAttrs.add(c.slice(2)); } return; }
      const k = c.slice(2);
      if (k === 'position') { p.posText = v; p.pos = parsePositions(v); }
      else if (k === 'age') { const n = parseInt(v); if (!isNaN(n)) p.age = n; }
      else if (k === 'ca' || k === 'pa') { const n = parseInt(v); if (!isNaN(n)) p[k] = n; }
      else if (k === 'value') { p.valueText = v; p.value = parseMoney(v); }
      else if (k !== 'name') p[k] = v;
    });
    players.push(p);
  });
  if (!players.length) return { error: 'Oyuncu satırı bulunamadı.' };
  return { players, recognized: recognizedAttrs.size, columns: headers.length };
}

async function readFileText(file) {
  const buf = await file.arrayBuffer();
  let bytes = new Uint8Array(buf);
  // UTF-16 (FM bazen böyle kaydedebilir)
  if (bytes[0] === 0xFF && bytes[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf);
  if (bytes[0] === 0xFE && bytes[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) { try { return new TextDecoder('windows-1254').decode(buf); } catch (e2) { return new TextDecoder('latin1').decode(buf); } }
}

/* ---------------- Örnek veri (hayali oyuncular) ---------------- */
function demoData() {
  let seed = 7; const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const F = ['Emre', 'Kerem', 'Arda', 'Burak', 'Mert', 'Yusuf', 'Can', 'Oğuz', 'Deniz', 'Barış', 'Luca', 'Mateo', 'Jonas', 'Leo', 'Rafael', 'Noah', 'Theo', 'Ivan', 'Sami', 'Adem', 'Efe', 'Tuna', 'Marco', 'Diego', 'Ali', 'Kaan', 'Hugo', 'Felix'];
  const L = ['Yıldız', 'Kaya', 'Demir', 'Aksoy', 'Şahin', 'Koç', 'Arslan', 'Ferreira', 'Novak', 'Jansen', 'Rossi', 'Dubois', 'Okafor', 'Silva', 'Petrov', 'Lind', 'Moreau', 'Baraka', 'Torres', 'Kılıç', 'Aydın', 'Varga', 'Costa', 'Engel', 'Toprak', 'Özer'];
  const used = new Set();
  const name = () => { let n; do { n = F[ri(0, F.length - 1)] + ' ' + L[ri(0, L.length - 1)]; } while (used.has(n)); used.add(n); return n; };
  const make = (pos, q, ageMin, ageMax, extraPos) => {
    const attrs = {}; const gk = pos === 'GK';
    OUTFIELD_KEYS.forEach(k => attrs[k] = clamp(q + ri(-4, 3) - (gk && ATTRS['Teknik'].some(a => a[0] === k) ? 6 : 0), 1, 20));
    GK_KEYS.forEach(k => attrs[k] = gk ? clamp(q + ri(-2, 3), 1, 20) : ri(1, 4));
    const role = ROLES[pos][ri(0, ROLES[pos].length - 1)];
    role.k.forEach((k, i) => attrs[k] = clamp(attrs[k] + (i < 4 ? ri(2, 5) : ri(0, 3)), 1, 20));
    const age = ri(ageMin, ageMax);
    const ovr = Math.round(avg(role.k.map(k => attrs[k])) * 5);
    const value = Math.round(Math.pow(ovr / 10, 4) * 300 * (age < 24 ? 1.6 : age > 30 ? 0.5 : 1) / 1e4) * 1e4;
    const p = { id: uid(), name: name(), age, pos: [pos, ...(extraPos || [])], attrs, nat: ['TUR', 'BRA', 'POR', 'NED', 'ITA', 'FRA', 'NGA', 'SRB', 'ESP'][ri(0, 8)], value, valueText: fmtMoney(value), contract: '30.6.' + (seasonYear() + ri(1, 4)), notes: '' };
    if (age <= 21) p.pa = ri(130, 175);
    return p;
  };
  const sq = [['GK', 14], ['GK', 11], ['GK', 9], ['DC', 14], ['DC', 13], ['DC', 12], ['DC', 10], ['DL', 13], ['DL', 10], ['DR', 13], ['DR', 11], ['DM', 14], ['DM', 11], ['MC', 15], ['MC', 13], ['MC', 12], ['MC', 10], ['AML', 14, ['ML']], ['AML', 11], ['AMR', 13, ['MR']], ['AMR', 10], ['AMC', 14], ['AMC', 11], ['ST', 15], ['ST', 12], ['ST', 10]];
  const squad = sq.map(([p, q, x]) => make(p, q, 18, 33, x));
  squad[2].contract = '30.6.' + seasonYear(); squad[6].age = 33; squad[16].contract = '30.6.' + seasonYear();
  const sc = [['DL', 15, 21, 27], ['DR', 14, 19, 24], ['ST', 16, 24, 29], ['AMR', 15, 19, 23], ['DC', 15, 22, 28], ['DM', 14, 20, 26], ['GK', 15, 25, 30], ['MC', 13, 17, 19], ['AML', 15, 21, 26], ['ST', 12, 17, 19], ['DC', 13, 18, 20], ['WBL', 14, 22, 27], ['AMC', 16, 25, 30], ['DL', 12, 17, 19]];
  const scout = sc.map(([p, q, a, b]) => { const pl = make(p, q, a, b); pl.club = ['Kuzey SK', 'Liman FK', 'Atlas United', 'Real Costa', 'Bergen IF', 'Olimpia'][ri(0, 5)]; return pl; });
  return { squad, scout };
}

/* ---------------- Genel UI yardımcıları ---------------- */
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.add('hidden'), 2200); }
function openModal(html) { $('#modal-card').innerHTML = html; $('#modal').classList.remove('hidden'); ui.modalOpen = true; $('#modal-card').scrollTop = 0; }
function closeModal() { $('#modal').classList.add('hidden'); ui.modalOpen = false; }
window.onAndroidBack = () => { if (ui.modalOpen) { closeModal(); return true; } if (ui.view !== 'office') { go('office'); return true; } return false; };

function go(view) { ui.view = view; render(); $('#main').scrollTop = 0; }
function render() {
  invalidate();
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === ui.view));
  $('#brand-club').textContent = state.manager.club || 'Teknik Direktör Masası';
  $('#main').innerHTML = (VIEWS[ui.view] || VIEWS.office)();
  if (ui.view === 'tactics') bindPitch();
}
function badge(v) { return `<div class="badge ${rateClass(v)}">${v}</div>`; }
function posChips(p) { return (p.pos || []).map(s => `<span class="chip">${SLOTS[s][0]}</span>`).join('') || `<span class="chip">${esc(p.posText || '?')}</span>`; }
function selectHTML(attr, options, val) { return `<select ${attr}>${options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`; }

/* ---------------- Analiz / Rapor ---------------- */
function tacticLineup(t) {
  // Atanmış oyuncular; boşları en iyi 11 ile tamamla (sadece analiz için)
  const squad = state.squad;
  const assigned = t.slots.map(s => s.pid && squad.find(p => p.id === s.pid) ? squad.find(p => p.id === s.pid) : null);
  if (assigned.every(x => x)) return assigned;
  const usedIds = new Set(assigned.filter(Boolean).map(p => p.id));
  const rest = squad.filter(p => !usedIds.has(p.id));
  const freeSlots = t.slots.map((s, i) => assigned[i] ? null : { ...s, i }).filter(Boolean);
  const pick = bestXI(rest, freeSlots);
  freeSlots.forEach((s, j) => { if (pick[j]) assigned[s.i] = pick[j].p; });
  return assigned;
}
function teamStrength(t) {
  const line = tacticLineup(t);
  const sc = line.map((p, i) => p ? roleScore(p, t.slots[i].slot, t.slots[i].role) : 0);
  return sc.length ? Math.round(avg(sc)) : 0;
}
function positionDepth(t) {
  // Taktikteki her mevki için: ilk 11 oyuncusu, puanı ve yedek derinliği
  const line = tacticLineup(t);
  const starters = new Set(line.filter(Boolean).map(p => p.id));
  return t.slots.map((s, i) => {
    const p = line[i]; const sc = p ? roleScore(p, s.slot, s.role) : 0;
    const backups = state.squad.filter(q => !starters.has(q.id)).map(q => ({ p: q, sc: roleScore(q, s.slot, s.role) })).sort((a, b) => b.sc - a.sc);
    const good = backups.filter(b => b.sc >= sc - 8).length;
    return { i, slot: s.slot, role: s.role, p, sc, backup: backups[0], depth: good };
  });
}
function formationRanking() {
  return Object.keys(FORMATIONS).map(f => {
    const slots = FORMATIONS[f].map(([s]) => ({ slot: s, role: ROLES[s][0].n }));
    const xi = bestXI(state.squad, slots, true);
    return { f, score: Math.round(avg(xi.map(x => x ? x.sc : 0))) };
  }).sort((a, b) => b.score - a.score);
}
function styleAdvice(players) {
  const cats = CATS.map(([n, k]) => ({ n, v: catScore(players, k) })).filter(c => c.v != null);
  if (!cats.length) return { cats, text: [] };
  const sorted = [...cats].sort((a, b) => b.v - a.v);
  const top = sorted.slice(0, 2).map(c => c.n), low = sorted[sorted.length - 1].n;
  const tips = {
    'Hız': 'Hızlı kontra ataklar, savunma arkasına atılan toplar ve yüksek tempo kadronun karakterine uyar.',
    'Fizik': 'Yoğun pres ve fiziksel mücadele; duran toplarda da avantajlısın.',
    'Pas & Teknik': 'Topa sahip olan, kısa paslı ve sabırlı bir oyun (daha düşük tempo, kısa pas) kadronun en iyi yanını çıkarır.',
    'Savunma': 'Kompakt, derin blok ve kontra atak; az gol yiyerek maç kazanma planı güçlü durur.',
    'Oyun Zekası': 'Esnek, organize bir yapı; Dengeli/Pozitif mentalite ve alan savunması uygun.',
    'Hücum': 'Hücum mentalitesi, geniş oyun ve rakip ceza sahasına çok oyuncu göndermek kadroya yakışır.'
  };
  const text = [`Kadronun en güçlü yanları: <b>${top.join(' ve ')}</b>. ${tips[top[0]]}`, `En zayıf alan: <b>${low}</b>. Taktik planını buna göre koru ya da transferde öncelik ver.`];
  return { cats, text };
}
function assistantReport() {
  const items = []; const sq = state.squad; const t = tactic();
  if (!sq.length) return [{ c: 'info', t: 'Henüz kadro yok. "Veri" bölümünden FM kadronu aktar ya da örnek veriyle dene.' }];
  const withAttrs = sq.filter(hasAttrs).length;
  if (withAttrs < sq.length / 2) items.push({ c: 'info', t: 'Oyuncuların çoğunda özellik değerleri yok; puanlar genel reytinge göre hesaplanıyor. Daha isabetli analiz için FM\'den özellik sütunlarıyla aktar.' });
  const depth = positionDepth(t).filter(d => d.slot !== 'GK' || true);
  const weak = [...depth].sort((a, b) => a.sc - b.sc).slice(0, 2);
  weak.forEach(w => items.push({ c: 'warn', t: `<b>${SLOTS[w.slot][1]}</b> (${w.role}) en zayıf halkamız: ${w.p ? esc(w.p.name) + ' — ' + w.sc + ' puan' : 'oyuncu yok'}. Transferde öncelik verilebilir.` }));
  const thin = depth.filter(d => d.depth === 0 && d.p);
  if (thin.length) items.push({ c: 'warn', t: `Yedek derinliği yetersiz: ${[...new Set(thin.map(d => SLOTS[d.slot][1]))].join(', ')}. Bir sakatlıkta seviye ciddi düşer.` });
  const strong = [...depth].sort((a, b) => b.sc - a.sc)[0];
  if (strong && strong.p) items.push({ c: 'good', t: `Takımın yıldızı <b>${esc(strong.p.name)}</b> — ${strong.role} rolünde ${strong.sc} puan. Oyun planını ona göre kur.` });
  const sy = seasonYear();
  const exp = sq.filter(p => { const y = contractYear(p); return y && y <= sy + 1; }).sort((a, b) => rating(b) - rating(a));
  if (exp.length) items.push({ c: 'warn', t: `Sözleşmesi bu sezon/önümüzdeki yaz biten: ${exp.slice(0, 5).map(p => esc(p.name) + ' (' + rating(p) + ')').join(', ')}${exp.length > 5 ? ' ve ' + (exp.length - 5) + ' oyuncu daha' : ''}. Kritik olanlarla erken uzat.` });
  const ages = sq.filter(p => p.age).map(p => p.age);
  if (ages.length) {
    const a = avg(ages); const old = sq.filter(p => p.age >= 31).length;
    if (a >= 28) items.push({ c: 'warn', t: `Kadro yaş ortalaması yüksek (${a.toFixed(1)}). ${old} oyuncu 31 yaş ve üzeri — gençleşme planı düşün.` });
    else if (a <= 23.5) items.push({ c: 'info', t: `Çok genç bir kadro (ort. ${a.toFixed(1)}). Tecrübeli 1–2 lider oyuncu takımı dengeleyebilir.` });
    else items.push({ c: 'good', t: `Yaş dengesi iyi (ort. ${a.toFixed(1)}).` });
  }
  const young = sq.filter(p => p.age && p.age <= 21).sort((a, b) => (b.pa || rating(b)) - (a.pa || rating(a)))[0];
  if (young) items.push({ c: 'idea', t: `Gençlerden <b>${esc(young.name)}</b> (${young.age}) öne çıkıyor. Kupa maçları ve rotasyonda süre vermek gelişimini hızlandırır.` });
  const fr = formationRanking()[0];
  if (fr && fr.f !== t.formation) items.push({ c: 'idea', t: `Kadroya kâğıt üzerinde en uygun diziliş <b>${fr.f}</b> (ort. ${fr.score}). Şu anki taktiğin ${t.formation} (ort. ${teamStrength(t)}).` });
  return items;
}
function tacticEvaluation(t) {
  const items = []; const line = tacticLineup(t);
  if (!state.squad.length) return [{ c: 'info', t: 'Analiz için önce kadroyu ekle.' }];
  const by = pred => line.filter((p, i) => p && pred(t.slots[i].slot));
  const defs = by(s => /^(DC|DL|DR|WBL|WBR)$/.test(s)), cbs = by(s => s === 'DC');
  const out = by(s => s !== 'GK'), wides = by(s => /^(DL|DR|WBL|WBR|ML|MR|AML|AMR)$/.test(s));
  const front = by(s => /^(AML|AMR|AMC|ST)$/.test(s)), sts = by(s => s === 'ST');
  if (catScore(out, ['pas']) == null) return [{ c: 'info', t: 'Taktik analizi için oyuncu özellikleri gerekli. FM\'den özellik sütunlarıyla aktarırsan uyarılar burada belirir.' }];
  const I = t.ins;
  const sp = groupAvg(cbs.length ? cbs : defs, ['acc', 'pac']);
  if (I.line >= 3) { if (sp < 12) items.push({ c: 'warn', t: `Yüksek savunma hattı riskli: stoperlerin hız ortalaması ${sp.toFixed(1)}. Hattı bir kademe geri çek ya da hızlı stoper bul.` }); else if (sp >= 14) items.push({ c: 'good', t: `Stoperler hızlı (${sp.toFixed(1)}), yüksek hat uygulanabilir.` }); }
  else if (I.line <= 1 && sp >= 14) items.push({ c: 'idea', t: `Stoperlerin hızlı (${sp.toFixed(1)}); hattı biraz yükseltip oyunu rakip yarıda oynatabilirsin.` });
  const en = groupAvg(out, ['sta', 'wor']);
  if (I.press >= 3 || I.transition === 2) { if (en < 12) items.push({ c: 'warn', t: `Yoğun pres/gegenpress için dayanıklılık ve çalışkanlık düşük (${en.toFixed(1)}). İkinci yarıda takım düşebilir; rotasyon yap ya da presi azalt.` }); else if (en >= 14) items.push({ c: 'good', t: `Takımın motoru güçlü (${en.toFixed(1)}), yoğun pres için ideal.` }); }
  else if (en >= 14.5) items.push({ c: 'idea', t: `Dayanıklılık/çalışkanlık yüksek (${en.toFixed(1)}). Presi artırmak rakibi bunaltabilir.` });
  const cr = groupAvg(wides, ['cro']);
  if (I.width >= 3 && wides.length) { if (cr < 11) items.push({ c: 'warn', t: `Geniş oynuyorsun ama kanatların orta kalitesi düşük (${cr.toFixed(1)}). Ters ayaklı kanat/iç forvet ile içeri kat etmeyi dene.` }); else if (cr >= 14) items.push({ c: 'good', t: `Kanatlardan iyi orta geliyor (${cr.toFixed(1)}); geniş oyun mantıklı.` }); }
  const tech = groupAvg(out, ['pas', 'fir', 'tec', 'cmp']);
  if (I.passing <= 1) { if (tech < 12) items.push({ c: 'warn', t: `Kısa paslı oyun için teknik seviye düşük (${tech.toFixed(1)}). Top kayıpları artabilir; "Karışık" pas dene.` }); else if (tech >= 14) items.push({ c: 'good', t: `Teknik kalite yüksek (${tech.toFixed(1)}); topa sahip olma oyunu oturur.` }); }
  else if (tech >= 14.5 && I.passing >= 3) items.push({ c: 'idea', t: `Teknik kadron var (${tech.toFixed(1)}) ama direkt oynuyorsun. Kısa pasla daha fazla kontrol sağlayabilirsin.` });
  if (I.passing >= 3 && sts.length) { const air = groupAvg(sts, ['hea', 'str', 'jum']); if (air < 12) items.push({ c: 'warn', t: `Direkt oyunda uzun toplar için forvet hava topunda zayıf (${air.toFixed(1)}). Hedef forvet ya da kısa pas daha verimli olur.` }); }
  const fp = groupAvg(front, ['acc', 'pac']);
  if (I.counter === 2 && front.length) { if (fp < 12) items.push({ c: 'warn', t: `Hızlı kontra için ön hat yavaş (${fp.toFixed(1)}).` }); else if (fp >= 14) items.push({ c: 'good', t: `Ön hat çok hızlı (${fp.toFixed(1)}); kontra ataklar ölümcül olabilir.` }); }
  else if (fp >= 15 && I.counter === 0) items.push({ c: 'idea', t: `Hücumcuların hızlı (${fp.toFixed(1)}). "Top Kazanınca: Hızlı Kontra" seçeneğini dene.` });
  if (I.mentality >= 5 && !t.slots.some(s => s.slot === 'DM')) items.push({ c: 'warn', t: 'Hücum mentalitesi + ön libero yok: top kayıplarında kontra yeme riski yüksek.' });
  if (I.offside === 1 && groupAvg(defs, ['cnt', 'tea', 'dec']) < 12) items.push({ c: 'warn', t: 'Ofsayt taktiği için defansın konsantrasyon/takım oyunu yetersiz.' });
  t.slots.forEach((s, i) => { const p = line[i]; if (p && s.pid === p.id && familiarity(p, s.slot) < 0.9) items.push({ c: 'warn', t: `${esc(p.name)} doğal mevkisinde değil (${SLOTS[s.slot][1]}).` }); });
  const empty = t.slots.filter(s => !s.pid).length;
  if (empty) items.push({ c: 'info', t: `${empty} mevki boş; analiz bu mevkiler için kadrodaki en uygun oyuncuyu varsaydı. "En İyi 11" ile otomatik dizebilirsin.` });
  if (!items.length) items.push({ c: 'good', t: 'Taktik ayarları kadronla uyumlu görünüyor. Bol şans hocam!' });
  return items;
}
function reportList(items) { return `<ul class="report">${items.map(i => `<li class="${i.c}">${i.t}</li>`).join('')}</ul>`; }

/* ---------------- Görünümler ---------------- */
const VIEWS = {};

VIEWS.office = () => {
  const m = state.manager, sq = state.squad, t = tactic();
  const hello = m.name ? `Hoş geldin hocam, ${esc(m.name)}` : 'Hoş geldin hocam';
  if (!sq.length) return `
    <h1>${hello}</h1><p class="sub">${esc(m.club || 'Kulübünü Veri bölümünden yazabilirsin')} · ${esc(m.season)}</p>
    <div class="card empty"><b>Masan hazır, kadro bekleniyor</b>
      FM 27'deki kadronu buraya aktar; taktik kur, oyuncu araştır, yardımcı antrenörden rapor al.<br><br>
      <div class="row" style="justify-content:center">
        <button class="btn primary" data-act="import" data-target="squad">📥 FM'den kadro aktar</button>
        <button class="btn" data-act="demo">🎲 Örnek veriyle dene</button>
        <button class="btn" data-act="edit-player" data-list="squad">➕ Elle oyuncu ekle</button>
      </div></div>`;
  const ages = sq.filter(p => p.age).map(p => p.age);
  const style = styleAdvice([...sq].sort((a, b) => rating(b) - rating(a)).slice(0, 18));
  const fr = formationRanking().slice(0, 3);
  return `
    <h1>${hello}</h1><p class="sub">${esc(m.club || 'Kulüp adı girilmedi')} · ${esc(m.season)} sezonu</p>
    <div class="grid g4" style="margin-bottom:16px">
      <div class="stat"><small>Kadro</small><b>${sq.length}</b></div>
      <div class="stat"><small>Yaş ortalaması</small><b>${ages.length ? avg(ages).toFixed(1) : '—'}</b></div>
      <div class="stat"><small>Takım gücü (${esc(t.formation)})</small><b>${teamStrength(t)}</b></div>
      <div class="stat"><small>Scout listesi</small><b>${state.scout.length}</b></div>
    </div>
    <div class="grid g2">
      <div class="card"><h2>🧑‍💼 Yardımcı Antrenör Raporu</h2>${reportList(assistantReport())}</div>
      <div>
        <div class="card"><h2>📊 Kadro Profili</h2>
          ${style.cats.length ? style.cats.map(c => `<div class="barrow"><span>${c.n}</span><div class="bar"><i style="width:${(c.v / 20 * 100).toFixed(0)}%"></i></div><b>${c.v.toFixed(1)}</b></div>`).join('') + `<p class="hint" style="margin-top:12px">${style.text.join('<br>')}</p>` : '<p class="hint">Profil için oyuncu özellikleri gerekli.</p>'}
        </div>
        <div class="card"><h2>🧩 Kadroya En Uygun Dizilişler</h2>
          ${fr.map((x, i) => `<div class="row" style="padding:6px 0"><b style="width:26px">${i + 1}.</b><span style="flex:1">${x.f}</span>${badge(x.score)}<button class="btn sm" data-act="use-formation" data-f="${esc(x.f)}">Kullan</button></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="card"><h2>🎯 Sezon Hedefleri ve Notlar</h2>
      <textarea data-bind="manager.goals" placeholder="Örn: Ligi ilk 4'te bitir, kupada yarı final, 2 genci A takıma kazandır...">${esc(m.goals)}</textarea></div>`;
};

VIEWS.tactics = () => {
  const t = tactic();
  const line = tacticLineup(t);
  const tokens = t.slots.map((s, i) => {
    const p = s.pid ? findP(s.pid) : null;
    const sc = p ? roleScore(p, s.slot, s.role) : null;
    const ghost = !p && line[i];
    return `<div class="tok ${p ? '' : 'empty'}" data-i="${i}" style="left:${s.x}%;bottom:${s.y}%">
      <div class="shirt" style="${p ? 'border-color:' + scoreColor(sc) : ''}">${SLOTS[s.slot][0]}</div>
      ${sc != null ? `<div class="sc">${sc}</div>` : ''}
      <div class="tn">${p ? esc(surname(p.name)) : ghost ? '<span style="opacity:.6">' + esc(surname(ghost.name)) + '?</span>' : 'Boş'}</div>
      <div class="tr">${esc(s.role)}</div></div>`;
  }).join('');
  const usedIds = new Set(t.slots.map(s => s.pid).filter(Boolean));
  const bench = state.squad.filter(p => !usedIds.has(p.id)).sort((a, b) => rating(b) - rating(a));
  return `
    <div class="row" style="margin-bottom:14px">
      <h1 style="margin:0">Taktik Tahtası</h1><span class="spacer"></span>
      ${selectHTML('data-change="pick-tactic"', state.tactics.map(x => [x.id, x.name]), t.id)}
      <button class="btn sm" data-act="new-tactic">➕ Yeni</button>
      <button class="btn sm" data-act="copy-tactic">⧉ Kopyala</button>
      <button class="btn sm danger" data-act="del-tactic">🗑</button>
    </div>
    <div class="tac-wrap">
      <div>
        <div class="row" style="margin-bottom:10px">
          <input type="text" data-bind="tactic.name" value="${esc(t.name)}" style="flex:1" placeholder="Taktik adı">
          ${selectHTML('data-change="formation"', [...(FORMATIONS[t.formation] ? [] : [['Özel', 'Özel diziliş']]), ...Object.keys(FORMATIONS).map(f => [f, f])], t.formation)}
        </div>
        <div class="pitch" id="pitch">
          <div class="ln half"></div><div class="ln circ"></div><div class="ln box1"></div><div class="ln box2"></div><div class="ln six1"></div><div class="ln six2"></div>
          ${tokens}
        </div>
        <div class="row" style="margin-top:10px">
          <button class="btn gold" data-act="auto-xi">⚡ En İyi 11'i Diz</button>
          <button class="btn" data-act="clear-xi">Temizle</button>
          <span class="spacer"></span><b>Güç: ${teamStrength(t)}</b>
        </div>
        <p class="hint">Oyuncuya dokun: rol ve oyuncu seç. Sürükle: pozisyonunu değiştir (yeni bölgeye göre mevki otomatik güncellenir).</p>
      </div>
      <div>
        <div class="card"><h2>🧠 Takım Talimatları</h2>
          <div class="instr">${INSTR.map(i => `<label class="f">${i.l}${selectHTML(`data-change="instr" data-k="${i.k}"`, i.o.map((o, j) => [j, o]), t.ins[i.k])}</label>`).join('')}</div>
        </div>
        <div class="card"><h2>📝 Yardımcı Antrenör: Taktik Analizi</h2>${reportList(tacticEvaluation(t))}</div>
        <div class="card"><h2>🪑 Yedek Kulübesi</h2>
          ${bench.length ? `<div class="list">${bench.slice(0, 14).map(p => `<div class="pl" data-act="player" data-id="${p.id}">${badge(rating(p))}<div class="nm"><b>${esc(p.name)}</b><small>${posChips(p)}</small></div><div class="meta">${p.age || ''}</div></div>`).join('')}</div>` : '<p class="hint">Kulübede oyuncu yok.</p>'}
        </div>
        <div class="card"><h2>🗒️ Maç Planı Notları</h2><textarea data-bind="tactic.notes" placeholder="Rakibe özel notlar, duran top planı, oyuncu talimatları...">${esc(t.notes)}</textarea></div>
      </div>
    </div>`;
};
function scoreColor(v) { return v >= 82 ? '#f5c542' : v >= 72 ? '#3ddc84' : v >= 62 ? '#a5e06a' : v >= 50 ? '#ffa94d' : '#ff6b5e'; }

function playerListHTML(list, kind) {
  const q = (ui[kind + 'Q'] || '').toLocaleLowerCase('tr');
  const pos = ui[kind + 'Pos'], sort = ui[kind + 'Sort'];
  let arr = list.filter(p => (!q || (p.name + ' ' + (p.club || '') + ' ' + (p.nat || '')).toLocaleLowerCase('tr').includes(q)) && (!pos || (p.pos || []).includes(pos)));
  if (kind === 'scout') {
    if (ui.scoutMaxAge) arr = arr.filter(p => !p.age || p.age <= +ui.scoutMaxAge);
    if (ui.scoutMaxVal) arr = arr.filter(p => p.value == null || p.value <= +ui.scoutMaxVal * 1e6);
  }
  const sorters = { rating: (a, b) => rating(b) - rating(a), age: (a, b) => (a.age || 99) - (b.age || 99), name: (a, b) => a.name.localeCompare(b.name, 'tr'), value: (a, b) => (b.value || 0) - (a.value || 0), pos: (a, b) => SLOT_ORDER.indexOf((a.pos || [])[0]) - SLOT_ORDER.indexOf((b.pos || [])[0]) || rating(b) - rating(a), pa: (a, b) => (b.pa || 0) - (a.pa || 0) };
  arr.sort(sorters[sort] || sorters.rating);
  if (!arr.length) return `<div class="empty"><b>Oyuncu yok</b>${list.length ? 'Filtrelere uyan oyuncu bulunamadı.' : 'FM\'den aktar ya da elle ekle.'}</div>`;
  return `<div class="list">${arr.map(p => {
    const br = bestRole(p); const sel = ui.compare.includes(p.id);
    const cy = contractYear(p); const exp = cy && cy <= seasonYear() + 1;
    return `<div class="pl ${sel ? 'sel' : ''}" data-act="player" data-id="${p.id}">
      <div class="chk ${sel ? 'on' : ''}" data-act="cmp-toggle" data-id="${p.id}">${sel ? '✓' : ''}</div>
      ${badge(br.score)}
      <div class="nm"><b>${esc(p.name)}</b><small>${posChips(p)} ${esc(br.role)}${p.club && kind === 'scout' ? ' · ' + esc(p.club) : ''}</small></div>
      <div class="meta">${p.age ? p.age + ' yaş' : ''}${p.pa ? ' · PA ' + p.pa : ''}<br>${p.value != null ? fmtMoney(p.value) : esc(p.valueText || '')}${exp ? ' · <span style="color:var(--orange)">Sözl. ' + cy + '</span>' : ''}</div>
    </div>`;
  }).join('')}</div>`;
}
function listToolbar(kind) {
  const posOpts = [['', 'Tüm mevkiler'], ...SLOT_ORDER.map(s => [s, SLOTS[s][1]])];
  const sortOpts = [['rating', 'Puana göre'], ['pos', 'Mevkiye göre'], ['age', 'Yaşa göre'], ['value', 'Değere göre'], ['pa', 'Potansiyele göre'], ['name', 'İsme göre']];
  return `<div class="card"><div class="row">
    <input type="search" placeholder="🔍 Oyuncu, kulüp, uyruk ara" value="${esc(ui[kind + 'Q'])}" data-ui="${kind}Q" style="flex:1;min-width:180px">
    ${selectHTML(`data-uisel="${kind}Pos"`, posOpts, ui[kind + 'Pos'])}
    ${selectHTML(`data-uisel="${kind}Sort"`, sortOpts, ui[kind + 'Sort'])}
    ${kind === 'scout' ? `<input type="number" placeholder="Maks. yaş" value="${esc(ui.scoutMaxAge)}" data-ui="scoutMaxAge" style="width:105px"><input type="number" placeholder="Maks. € (M)" value="${esc(ui.scoutMaxVal)}" data-ui="scoutMaxVal" style="width:120px">` : ''}
  </div></div>`;
}
VIEWS.squad = () => `
  <div class="row" style="margin-bottom:14px"><h1 style="margin:0">Kadro <span class="hint">(${state.squad.length})</span></h1><span class="spacer"></span>
    ${ui.compare.length === 2 ? '<button class="btn gold" data-act="compare">⚖️ Karşılaştır</button>' : ui.compare.length ? '<span class="hint">Karşılaştırmak için 1 oyuncu daha seç</span>' : ''}
    <button class="btn" data-act="import" data-target="squad">📥 FM'den Aktar</button>
    <button class="btn primary" data-act="edit-player" data-list="squad">➕ Oyuncu</button></div>
  ${listToolbar('squad')}<div id="list-squad">${playerListHTML(state.squad, 'squad')}</div>`;
VIEWS.scout = () => `
  <div class="row" style="margin-bottom:6px"><h1 style="margin:0">Scout & Oyuncu Araştırma <span class="hint">(${state.scout.length})</span></h1><span class="spacer"></span>
    ${ui.compare.length === 2 ? '<button class="btn gold" data-act="compare">⚖️ Karşılaştır</button>' : ''}
    <button class="btn" data-act="import" data-target="scout">📥 FM'den Aktar</button>
    <button class="btn primary" data-act="edit-player" data-list="scout">➕ Oyuncu</button></div>
  <p class="sub">FM'de scout raporlarını, transfer aramalarını ya da takip listeni aktar; burada filtrele, karşılaştır, kadronla kıyasla.</p>
  ${listToolbar('scout')}<div id="list-scout">${playerListHTML(state.scout, 'scout')}</div>`;

VIEWS.advice = () => {
  const t = tactic(); const sq = state.squad;
  if (!sq.length) return `<h1>Öneriler</h1><div class="card empty"><b>Önce kadro gerekli</b>Kadron olmadan öneri motoru zayıf noktaları hesaplayamaz.<br><br><button class="btn primary" data-act="go" data-view="data">Veri bölümüne git</button></div>`;
  const budget = parseFloat(state.advice.budget), maxAge = parseInt(state.advice.maxAge);
  const depth = positionDepth(t);
  const seen = new Set(); const weakest = [...depth].sort((a, b) => a.sc - b.sc).filter(d => { const k = d.slot + d.role; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 4);
  const pool = state.scout.filter(p => (isNaN(budget) || p.value == null || p.value <= budget * 1e6) && (isNaN(maxAge) || !p.age || p.age <= maxAge));
  const recBlocks = weakest.map(w => {
    const recs = pool.map(p => ({ p, sc: roleScore(p, w.slot, w.role) })).filter(r => r.sc > w.sc).sort((a, b) => b.sc - a.sc).slice(0, 4);
    return `<div class="card"><div class="row"><h2 style="margin:0;flex:1">${SLOTS[w.slot][1]} · ${esc(w.role)}</h2><span class="hint">Şu an: ${w.p ? esc(w.p.name) : '—'}</span>${badge(w.sc)}</div>
      ${recs.length ? `<div class="list" style="margin-top:12px">${recs.map(r => `<div class="pl" data-act="player" data-id="${r.p.id}">${badge(r.sc)}<div class="nm"><b>${esc(r.p.name)}</b><small>${posChips(r.p)} ${r.p.club ? esc(r.p.club) : ''}</small></div><div class="meta"><span style="color:var(--accent)">+${r.sc - w.sc} gelişim</span><br>${r.p.age ? r.p.age + ' yaş · ' : ''}${fmtMoney(r.p.value)}</div></div>`).join('')}</div>`
        : `<p class="hint" style="margin-top:10px">${state.scout.length ? 'Scout listende bu mevkiyi geliştirecek (filtrelere uyan) oyuncu yok.' : 'Scout listen boş. FM\'de bu mevki için transfer araması yapıp sonuçları Scout bölümüne aktar.'}</p>`}</div>`;
  }).join('');
  const young = [...pool, ...sq].filter(p => p.age && p.age <= 21).sort((a, b) => (b.pa || 0) - (a.pa || 0) || rating(b) - rating(a)).slice(0, 6);
  const starters = new Set(tacticLineup(t).filter(Boolean).map(p => p.id));
  const sellable = sq.filter(p => !starters.has(p.id)).map(p => {
    const better = depth.filter(d => (p.pos || []).includes(d.slot) && d.backup && d.backup.p.id !== p.id);
    return { p, r: rating(p) };
  }).filter(x => (x.p.age >= 30 && x.r < teamStrength(t) - 5) || x.r < teamStrength(t) - 15).sort((a, b) => a.r - b.r).slice(0, 6);
  const roleTips = [];
  t.slots.forEach(s => { const p = s.pid && findP(s.pid); if (!p || !hasAttrs(p)) return; const cur = roleScore(p, s.slot, s.role); const alt = ROLES[s.slot].map(r => ({ r: r.n, sc: roleScore(p, s.slot, r.n) })).sort((a, b) => b.sc - a.sc)[0]; if (alt.r !== s.role && alt.sc - cur >= 3) roleTips.push(`<b>${esc(p.name)}</b> şu an <i>${esc(s.role)}</i> (${cur}); <i>${esc(alt.r)}</i> rolünde ${alt.sc} puan alıyor.`); });
  return `
    <h1>Öneriler</h1><p class="sub">Aktif taktik: <b>${esc(t.name)}</b> (${esc(t.formation)}). Öneriler bu taktikteki rollere göre hesaplanır.</p>
    <div class="card"><div class="row">
      <label class="f">Transfer bütçesi (milyon €)<input type="number" data-bind="advice.budget" value="${esc(state.advice.budget)}" placeholder="Sınırsız"></label>
      <label class="f">Maksimum yaş<input type="number" data-bind="advice.maxAge" value="${esc(state.advice.maxAge)}" placeholder="Hepsi"></label>
      <button class="btn" data-act="go" data-view="advice" style="align-self:flex-end">Yenile</button></div></div>
    ${roleTips.length ? `<div class="card"><h2>🔄 Rol Önerileri</h2>${reportList(roleTips.map(t => ({ c: 'idea', t })))}</div>` : ''}
    <h2 style="margin-top:6px">🛒 Transfer Önerileri — Zayıf Mevkiler</h2>${recBlocks}
    <div class="grid g2">
      <div class="card"><h2>🌱 Geleceğin Yıldızları (≤21)</h2>${young.length ? `<div class="list">${young.map(p => `<div class="pl" data-act="player" data-id="${p.id}">${badge(rating(p))}<div class="nm"><b>${esc(p.name)}</b><small>${posChips(p)} ${state.squad.includes(p) ? 'Kadroda' : 'Scout'}</small></div><div class="meta">${p.age} yaş${p.pa ? '<br>PA ' + p.pa : ''}</div></div>`).join('')}</div>` : '<p class="hint">21 yaş altı oyuncu yok.</p>'}</div>
      <div class="card"><h2>📤 Satış / Kiralık Adayları</h2>${sellable.length ? `<div class="list">${sellable.map(x => `<div class="pl" data-act="player" data-id="${x.p.id}">${badge(x.r)}<div class="nm"><b>${esc(x.p.name)}</b><small>${posChips(x.p)}</small></div><div class="meta">${x.p.age || ''} yaş<br>${fmtMoney(x.p.value)}</div></div>`).join('')}</div>` : '<p class="hint">Belirgin satış adayı yok.</p>'}</div>
    </div>`;
};

VIEWS.data = () => {
  const m = state.manager;
  return `
  <h1>Veri & Ayarlar</h1><p class="sub">Menajer profili, FM'den içe aktarma ve yedekleme.</p>
  <div class="card"><h2>👔 Menajer Profili</h2><div class="form-grid">
    <label class="f">Adın<input type="text" data-bind="manager.name" value="${esc(m.name)}" placeholder="Hocam"></label>
    <label class="f">Kulüp<input type="text" data-bind="manager.club" value="${esc(m.club)}" placeholder="Takımın"></label>
    <label class="f">Sezon<input type="text" data-bind="manager.season" value="${esc(m.season)}"></label></div></div>
  <div class="card"><h2>📥 FM 27'den Oyuncu Aktar</h2>
    <ol class="steps">
      <li>FM'de <b>Kadro</b> ekranını (ya da Scout / Transfer arama sonuçlarını) aç.</li>
      <li>Görünüme özellik sütunlarını ekle: <code>Views → Import View</code> veya sütun başlığına sağ tık → <code>Customize View</code>. En azından <b>Name, Position, Age</b> ve tüm özellikler (Cor, Cro, Dri, Fin...). İstersen Transfer Value, Wage, Expires, CA/PA da ekle.</li>
      <li>Tüm oyuncuları seç (<code>Ctrl+A</code>), sonra <code>Ctrl+P</code> → <b>Web Page</b> seçip kaydet.</li>
      <li>Oluşan <code>.html</code> dosyasını tablete at (USB, Google Drive, Telegram vb.) ve aşağıdan seç.</li>
    </ol>
    <p class="hint">İpucu: Oyun dili Türkçe ise sütun adları tanınmayabilir. Aktarım için kısa süreliğine oyunu İngilizce'ye almak en garantisi. Metin dosyası (.txt) ve CSV de desteklenir.</p>
    <div class="row" style="margin-top:10px">
      <div class="seg"><button class="${ui.importTarget === 'squad' ? 'on' : ''}" data-act="imp-target" data-t="squad">Kadroya</button><button class="${ui.importTarget === 'scout' ? 'on' : ''}" data-act="imp-target" data-t="scout">Scout listesine</button></div>
      <button class="btn primary" data-act="import" data-target="${ui.importTarget}">📂 Dosya seç</button></div></div>
  <div class="card"><h2>💾 Yedekleme</h2>
    <p class="hint">Tüm verin (kadro, scout, taktikler) bu tablette saklanır. Uygulamayı silmeden önce yedek al.</p>
    <div class="row"><button class="btn" data-act="backup">⬇️ Yedeği dışa aktar</button><button class="btn" data-act="restore">⬆️ Yedekten geri yükle</button></div></div>
  <div class="card"><h2>🧪 Diğer</h2><div class="row">
    <button class="btn" data-act="demo">🎲 Örnek veri yükle</button>
    <button class="btn danger" data-act="clear-list" data-list="squad">Kadroyu temizle</button>
    <button class="btn danger" data-act="clear-list" data-list="scout">Scout listesini temizle</button>
    <button class="btn danger" data-act="reset">Her şeyi sıfırla</button></div>
    <p class="hint" style="margin-top:12px">FM Direktör v1.0 · Football Manager ile resmi bir bağlantısı yoktur; oyundan dışa aktardığın verilerle çalışır.</p></div>`;
};

/* ---------------- Oyuncu modal ---------------- */
function playerModal(id) {
  const p = findP(id); if (!p) return;
  const inSquad = state.squad.includes(p);
  const roles = allRoles(p).slice(0, 5);
  const br = roles[0];
  let strengths = '', weaknesses = '';
  if (hasAttrs(p)) {
    const isGK = (p.pos || []).includes('GK');
    const keys = isGK ? [...GK_KEYS, 'cmp', 'cnt', 'dec', 'psn', 'agi', 'pas'] : OUTFIELD_KEYS;
    const vals = keys.filter(k => p.attrs[k] != null).map(k => [k, p.attrs[k]]);
    strengths = vals.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `<span class="chip">${ATTR_LABEL[k]} ${v}</span>`).join('');
    const rk = roleDef(br.slot, br.role).k;
    weaknesses = rk.filter(k => p.attrs[k] != null).map(k => [k, p.attrs[k]]).sort((a, b) => a[1] - b[1]).slice(0, 3).map(([k, v]) => `<span class="chip">${ATTR_LABEL[k]} ${v}</span>`).join('');
  }
  // Kadrodaki aynı mevki oyuncularıyla kıyas
  let squadCmp = '';
  if (!inSquad && state.squad.length) {
    const t = tactic(); const d = positionDepth(t).filter(x => (p.pos || []).includes(x.slot) || (p.pos || []).includes(MIRROR[x.slot]));
    if (d.length) squadCmp = `<h3>Kadronla kıyas (aktif taktik)</h3>${reportList(d.map(x => { const sc = roleScore(p, x.slot, x.role); const diff = sc - x.sc; return { c: diff > 0 ? 'good' : 'info', t: `${SLOTS[x.slot][1]} / ${esc(x.role)}: ${sc} puan — mevcut ${x.p ? esc(x.p.name) : '—'} ${x.sc}. ${diff > 0 ? '<b>+' + diff + ' gelişim</b>' : 'Takviye olmaz (' + diff + ')'}` }; }))}`;
  }
  const attrHTML = hasAttrs(p) ? Object.entries(ATTRS).map(([g, list]) => {
    const shown = list.filter(([k]) => p.attrs[k] != null);
    if (!shown.length) return '';
    if (g === 'Kalecilik' && !(p.pos || []).includes('GK') && avg(shown.map(([k]) => p.attrs[k])) < 6) return '';
    return `<div><h3>${g}</h3>${shown.map(([k, l]) => `<div class="at"><span>${l}</span><b class="${attrClass(p.attrs[k])}">${p.attrs[k]}</b></div>`).join('')}</div>`;
  }).join('') : '';
  openModal(`
    <div class="mhead">${badge(br.score)}<div><h2>${esc(p.name)}</h2><div class="hint">${p.age ? p.age + ' yaş' : ''}${p.nat ? ' · ' + esc(p.nat) : ''}${p.club ? ' · ' + esc(p.club) : ''}${p.foot ? ' · ' + esc(p.foot) : ''}</div><div>${posChips(p)}</div></div><button class="x" data-act="close">×</button></div>
    <div class="grid g4" style="margin-bottom:6px">
      <div class="stat"><small>Değer</small><b style="font-size:19px">${p.value != null ? fmtMoney(p.value) : esc(p.valueText || '—')}</b></div>
      <div class="stat"><small>Maaş</small><b style="font-size:19px">${esc(p.wage || '—')}</b></div>
      <div class="stat"><small>Sözleşme</small><b style="font-size:19px">${esc(p.contract || '—')}</b></div>
      <div class="stat"><small>CA / PA</small><b style="font-size:19px">${p.ca || '—'} / ${p.pa || '—'}</b></div>
    </div>
    <h3>En uygun roller</h3>
    ${roles.map(r => `<div class="barrow"><span style="width:190px">${SLOTS[r.slot][0]} · ${esc(r.role)}</span><div class="bar"><i style="width:${r.score}%;background:${scoreColor(r.score)}"></i></div><b>${r.score}</b></div>`).join('')}
    ${strengths ? `<h3>Güçlü yönler</h3>${strengths}<h3>Gelişim alanları (${esc(br.role)} için)</h3>${weaknesses}` : '<p class="hint">Özellik girilmemiş; puan genel reytinge göre.</p>'}
    ${squadCmp}
    ${attrHTML ? `<div class="attr-cols">${attrHTML}</div>` : ''}
    <h3>Notlar</h3><textarea data-pnote="${p.id}" placeholder="Scout notu, oyun içi gözlem...">${esc(p.notes)}</textarea>
    <div class="row" style="margin-top:14px">
      <button class="btn" data-act="edit-player" data-id="${p.id}">✏️ Düzenle</button>
      <button class="btn" data-act="move-player" data-id="${p.id}">${inSquad ? '🔎 Scout listesine taşı' : '✍️ Transfer et (kadroya al)'}</button>
      <span class="spacer"></span><button class="btn danger" data-act="del-player" data-id="${p.id}">Sil</button></div>`);
}

function editPlayerModal(id, list) {
  const p = id ? findP(id) : { name: '', age: '', pos: [], attrs: {}, notes: '' };
  const pos = new Set(p.pos || []);
  openModal(`
    <div class="mhead"><h2>${id ? 'Oyuncuyu Düzenle' : 'Yeni Oyuncu'}</h2><button class="x" data-act="close">×</button></div>
    <form id="pform" data-id="${id || ''}" data-list="${list || ''}">
      <div class="form-grid">
        <label class="f">İsim<input type="text" name="name" value="${esc(p.name)}" required></label>
        <label class="f">Yaş<input type="number" name="age" value="${esc(p.age)}"></label>
        <label class="f">Kulüp<input type="text" name="club" value="${esc(p.club)}"></label>
        <label class="f">Uyruk<input type="text" name="nat" value="${esc(p.nat)}"></label>
        <label class="f">Değer (örn. 12M, 800K)<input type="text" name="valueText" value="${esc(p.valueText || (p.value != null ? fmtMoney(p.value) : ''))}"></label>
        <label class="f">Maaş<input type="text" name="wage" value="${esc(p.wage)}"></label>
        <label class="f">Sözleşme bitişi<input type="text" name="contract" value="${esc(p.contract)}" placeholder="30.6.2028"></label>
        <label class="f">Genel puan (1-100, özellik yoksa)<input type="number" name="ovr" value="${esc(p.ovr)}"></label>
        <label class="f">CA<input type="number" name="ca" value="${esc(p.ca)}"></label>
        <label class="f">PA<input type="number" name="pa" value="${esc(p.pa)}"></label>
      </div>
      <h3>Mevkiler</h3><div>${SLOT_ORDER.map(s => `<span class="chip pick ${pos.has(s) ? 'on' : ''}" data-act="pos-toggle" data-s="${s}">${SLOTS[s][0]} <small>${SLOTS[s][1]}</small></span>`).join('')}</div>
      <details ${hasAttrs(p) ? 'open' : ''}><summary>Özellikler (1-20) — isteğe bağlı, girersen analiz çok daha isabetli olur</summary>
        ${Object.entries(ATTRS).map(([g, l]) => `<h3>${g}</h3><div class="attr-in">${l.map(([k, n]) => `<label>${n}<input type="number" min="1" max="20" name="a_${k}" value="${p.attrs && p.attrs[k] != null ? p.attrs[k] : ''}"></label>`).join('')}</div>`).join('')}
      </details>
      <div class="row" style="margin-top:14px"><span class="spacer"></span><button type="button" class="btn" data-act="close">Vazgeç</button><button type="submit" class="btn primary">Kaydet</button></div>
    </form>`);
}
function savePlayerForm(form) {
  const fd = new FormData(form); const id = form.dataset.id;
  const name = String(fd.get('name') || '').trim(); if (!name) { toast('İsim gerekli'); return; }
  const p = id ? findP(id) : { id: uid(), notes: '' };
  p.name = name;
  ['club', 'nat', 'wage', 'contract'].forEach(k => p[k] = String(fd.get(k) || '').trim());
  ['age', 'ovr', 'ca', 'pa'].forEach(k => { const v = parseInt(fd.get(k)); p[k] = isNaN(v) ? undefined : v; });
  p.valueText = String(fd.get('valueText') || '').trim(); p.value = parseMoney(p.valueText);
  p.pos = SLOT_ORDER.filter(s => form.querySelector(`[data-s="${s}"]`).classList.contains('on'));
  const attrs = {}; Object.values(ATTRS).flat().forEach(([k]) => { const v = parseFloat(fd.get('a_' + k)); if (!isNaN(v)) attrs[k] = clamp(v, 1, 20); });
  p.attrs = attrs;
  if (!id) state[form.dataset.list || 'squad'].push(p);
  save(); closeModal(); render(); toast('Kaydedildi');
}

function compareModal() {
  const [a, b] = ui.compare.map(findP); if (!a || !b) return;
  const cats = CATS.map(([n, k]) => [n, catScore([a], k) || 0, catScore([b], k) || 0]);
  const R = 110, cx = 150, cy = 140;
  const pt = (i, v) => { const ang = -Math.PI / 2 + i * 2 * Math.PI / cats.length; const r = R * v / 20; return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)]; };
  const poly = idx => cats.map((c, i) => pt(i, c[idx]).join(',')).join(' ');
  const grid = [5, 10, 15, 20].map(v => `<polygon points="${cats.map((c, i) => pt(i, v).join(',')).join(' ')}" fill="none" stroke="#ffffff1a"/>`).join('');
  const labels = cats.map((c, i) => { const [x, y] = pt(i, 24.5); return `<text x="${x}" y="${y}" fill="#8ea596" font-size="11" text-anchor="middle" dominant-baseline="middle">${c[0]}</text>`; }).join('');
  const svg = `<svg viewBox="0 0 300 285" style="width:100%;max-width:360px;display:block;margin:auto">${grid}${labels}<polygon points="${poly(1)}" fill="#3ddc8440" stroke="#3ddc84" stroke-width="2"/><polygon points="${poly(2)}" fill="#f5c54240" stroke="#f5c542" stroke-width="2"/></svg>`;
  const keys = OUTFIELD_KEYS.filter(k => a.attrs?.[k] != null || b.attrs?.[k] != null);
  const ra = bestRole(a), rb = bestRole(b);
  openModal(`
    <div class="mhead"><h2>Karşılaştırma</h2><button class="x" data-act="close">×</button></div>
    <div class="row" style="justify-content:center;gap:24px;margin-bottom:8px">
      <div style="text-align:center"><b style="color:var(--accent)">● ${esc(a.name)}</b><div class="hint">${a.age || ''} yaş · ${esc(ra.role)} ${ra.score}</div></div>
      <div style="text-align:center"><b style="color:var(--accent2)">● ${esc(b.name)}</b><div class="hint">${b.age || ''} yaş · ${esc(rb.role)} ${rb.score}</div></div></div>
    ${svg}
    <div class="cmp" style="margin-top:14px"><div class="hint">Özellik</div><div class="hint" style="color:var(--accent)">${esc(surname(a.name))}</div><div class="hint" style="color:var(--accent2)">${esc(surname(b.name))}</div>
    ${[['Değer', a.value, b.value, fmtMoney], ['Yaş', a.age, b.age, x => x ?? '—']].map(([n, x, y, f]) => `<div>${n}</div><div>${f(x)}</div><div>${f(y)}</div>`).join('')}
    ${keys.map(k => { const x = a.attrs?.[k], y = b.attrs?.[k]; return `<div>${ATTR_LABEL[k]}</div><div class="${x > y ? 'w' : ''}">${x ?? '—'}</div><div class="${y > x ? 'w' : ''}">${y ?? '—'}</div>`; }).join('')}</div>`);
}

function slotModal(i) {
  const t = tactic(); const s = t.slots[i];
  const cands = state.squad.map(p => ({ p, sc: roleScore(p, s.slot, s.role) })).sort((a, b) => b.sc - a.sc);
  const usedBy = {}; t.slots.forEach((x, j) => { if (x.pid && j !== i) usedBy[x.pid] = x.slot; });
  openModal(`
    <div class="mhead"><h2>${SLOTS[s.slot][1]}</h2><button class="x" data-act="close">×</button></div>
    <h3>Rol</h3><div>${ROLES[s.slot].map(r => `<span class="chip pick ${r.n === s.role ? 'on' : ''}" data-act="set-role" data-i="${i}" data-r="${esc(r.n)}">${esc(r.n)}</span>`).join('')}</div>
    <p class="hint">Anahtar özellikler: ${roleDef(s.slot, s.role).k.slice(0, 6).map(k => ATTR_LABEL[k]).join(', ')}</p>
    <h3>Oyuncu seç</h3>
    <div class="list">
      ${s.pid ? `<div class="pl" data-act="set-slot-player" data-i="${i}" data-id=""><div class="badge r1">✕</div><div class="nm"><b>Mevkiyi boşalt</b></div></div>` : ''}
      ${cands.map(c => `<div class="pl ${c.p.id === s.pid ? 'sel' : ''}" data-act="set-slot-player" data-i="${i}" data-id="${c.p.id}">${badge(c.sc)}<div class="nm"><b>${esc(c.p.name)}</b><small>${posChips(c.p)}${usedBy[c.p.id] ? ' · şu an ' + SLOTS[usedBy[c.p.id]][0] : ''}</small></div><div class="meta">${c.p.age || ''}</div></div>`).join('') || '<p class="hint">Kadroda oyuncu yok.</p>'}
    </div>`);
}

/* ---------------- Saha sürükle-bırak ---------------- */
function slotFromXY(x, y, cur) {
  if (cur === 'GK') return 'GK';
  if (y < 34) return x < 24 ? 'DL' : x > 76 ? 'DR' : 'DC';
  if (y < 46) return x < 22 ? 'WBL' : x > 78 ? 'WBR' : 'DM';
  if (y < 62) return x < 22 ? 'ML' : x > 78 ? 'MR' : 'MC';
  if (y < 79) return x < 26 ? 'AML' : x > 74 ? 'AMR' : 'AMC';
  return 'ST';
}
function bindPitch() {
  const pitch = $('#pitch'); if (!pitch) return;
  pitch.querySelectorAll('.tok').forEach(tok => {
    tok.addEventListener('pointerdown', e => {
      const i = +tok.dataset.i; const t = tactic(); const s = t.slots[i];
      const rect = pitch.getBoundingClientRect();
      let moved = false; const sx = e.clientX, sy = e.clientY;
      tok.setPointerCapture(e.pointerId);
      const move = ev => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 8) return;
        if (s.slot === 'GK') return;
        moved = true; tok.classList.add('drag');
        const x = clamp((ev.clientX - rect.left) / rect.width * 100, 4, 96);
        const y = clamp((rect.bottom - ev.clientY) / rect.height * 100, 14, 94);
        tok.style.left = x + '%'; tok.style.bottom = y + '%'; tok._x = x; tok._y = y;
        const ns = slotFromXY(x, y, s.slot); tok.querySelector('.shirt').textContent = SLOTS[ns][0];
      };
      const up = () => {
        tok.removeEventListener('pointermove', move); tok.removeEventListener('pointerup', up); tok.removeEventListener('pointercancel', up);
        if (!moved) { slotModal(i); return; }
        const ns = slotFromXY(tok._x, tok._y, s.slot);
        if (ns !== s.slot) { s.slot = ns; if (!ROLES[ns].some(r => r.n === s.role)) s.role = ROLES[ns][0].n; t.formation = 'Özel'; }
        s.x = Math.round(tok._x); s.y = Math.round(tok._y);
        save(); render();
      };
      tok.addEventListener('pointermove', move); tok.addEventListener('pointerup', up); tok.addEventListener('pointercancel', up);
    });
  });
}

/* ---------------- Aksiyonlar ---------------- */
let pendingFileMode = null;
function pickFile(mode) { pendingFileMode = mode; const fi = $('#file-input'); fi.value = ''; fi.click(); }

const ACTIONS = {
  go: d => go(d.view),
  close: () => closeModal(),
  demo: () => {
    if ((state.squad.length || state.scout.length) && !confirm('Mevcut kadro ve scout listesi örnek veriyle değiştirilecek. Devam?')) return;
    const d = demoData(); state.squad = d.squad; state.scout = d.scout;
    if (!state.manager.club) state.manager.club = 'Örnek Spor Kulübü';
    tactic().slots.forEach(s => s.pid = null); save(); render(); toast('Örnek veri yüklendi (hayali oyuncular)');
  },
  import: d => { ui.importTarget = d.target || ui.importTarget; pickFile('fm'); },
  'imp-target': d => { ui.importTarget = d.t; render(); },
  backup: () => {
    const json = JSON.stringify(state, (k, v) => k === '_r' ? undefined : v, 2);
    const name = 'fm-direktor-yedek-' + new Date().toISOString().slice(0, 10) + '.json';
    if (bridge && bridge.saveFile) bridge.saveFile(name, json);
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' })); a.download = name; a.click(); }
  },
  restore: () => pickFile('backup'),
  'clear-list': d => { if (confirm((d.list === 'squad' ? 'Kadro' : 'Scout listesi') + ' tamamen silinsin mi?')) { state[d.list] = []; state.tactics.forEach(t => t.slots.forEach(s => { if (!findP(s.pid)) s.pid = null; })); save(); render(); } },
  reset: () => { if (confirm('Tüm veriler (kadro, scout, taktikler, profil) silinecek. Emin misin?')) { state = defaultState(); state.activeTactic = state.tactics[0].id; save(); go('office'); } },
  player: (d, el, e) => { if (e.target.closest('[data-act="cmp-toggle"]')) return; playerModal(d.id); },
  'cmp-toggle': (d, el, e) => {
    e.stopPropagation();
    const i = ui.compare.indexOf(d.id); if (i >= 0) ui.compare.splice(i, 1); else { ui.compare.push(d.id); if (ui.compare.length > 2) ui.compare.shift(); }
    render();
  },
  compare: () => compareModal(),
  'edit-player': d => editPlayerModal(d.id, d.list),
  'pos-toggle': (d, el) => el.classList.toggle('on'),
  'move-player': d => {
    const p = findP(d.id); const from = state.squad.includes(p) ? 'squad' : 'scout'; const to = from === 'squad' ? 'scout' : 'squad';
    state[from] = state[from].filter(x => x !== p); state[to].push(p);
    if (to === 'scout') state.tactics.forEach(t => t.slots.forEach(s => { if (s.pid === p.id) s.pid = null; }));
    save(); closeModal(); render(); toast(to === 'squad' ? 'Hayırlı olsun! ' + p.name + ' kadroya katıldı' : 'Scout listesine taşındı');
  },
  'del-player': d => {
    const p = findP(d.id); if (!p || !confirm(p.name + ' silinsin mi?')) return;
    state.squad = state.squad.filter(x => x.id !== d.id); state.scout = state.scout.filter(x => x.id !== d.id);
    state.tactics.forEach(t => t.slots.forEach(s => { if (s.pid === d.id) s.pid = null; }));
    ui.compare = ui.compare.filter(x => x !== d.id); save(); closeModal(); render();
  },
  'new-tactic': () => { const t = newTactic('Taktik ' + (state.tactics.length + 1), '4-3-3'); state.tactics.push(t); state.activeTactic = t.id; save(); render(); },
  'copy-tactic': () => { const t = JSON.parse(JSON.stringify(tactic())); t.id = uid(); t.name += ' (kopya)'; state.tactics.push(t); state.activeTactic = t.id; save(); render(); },
  'del-tactic': () => { if (state.tactics.length < 2) { toast('En az bir taktik kalmalı'); return; } if (!confirm('"' + tactic().name + '" silinsin mi?')) return; state.tactics = state.tactics.filter(t => t.id !== state.activeTactic); state.activeTactic = state.tactics[0].id; save(); render(); },
  'auto-xi': () => {
    const t = tactic(); if (!state.squad.length) { toast('Önce kadro ekle'); return; }
    const xi = bestXI(state.squad, t.slots, true); t.slots.forEach((s, i) => { s.pid = xi[i] ? xi[i].p.id : null; if (xi[i]) s.role = xi[i].role; });
    save(); render(); toast('En iyi 11 dizildi');
  },
  'clear-xi': () => { tactic().slots.forEach(s => s.pid = null); save(); render(); },
  'use-formation': d => { applyFormation(tactic(), d.f); save(); go('tactics'); },
  'set-role': d => { const s = tactic().slots[+d.i]; s.role = d.r; save(); render(); slotModal(+d.i); },
  'set-slot-player': d => {
    const t = tactic(); const i = +d.i;
    if (d.id) { const prev = t.slots.findIndex((x, j) => x.pid === d.id && j !== i); if (prev >= 0) t.slots[prev].pid = t.slots[i].pid; }
    t.slots[i].pid = d.id || null; save(); closeModal(); render();
  }
};
function applyFormation(t, f) {
  const keep = t.slots.map(s => s.pid);
  t.formation = f;
  t.slots = FORMATIONS[f].map(([s, x, y], i) => ({ slot: s, x, y, role: ROLES[s][0].n, pid: null }));
  // Oyuncuları yeni dizilişe en uygun şekilde yerleştir
  const players = keep.filter(Boolean).map(findP).filter(Boolean);
  if (players.length) { const xi = bestXI(players, t.slots); t.slots.forEach((s, i) => s.pid = xi[i] ? xi[i].p.id : null); }
}

/* ---------------- Olay dinleyiciler ---------------- */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const fn = ACTIONS[el.dataset.act]; if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('submit', e => { if (e.target.id === 'pform') { e.preventDefault(); savePlayerForm(e.target); } });

function setPath(path, val) {
  const [root, key] = path.split('.');
  const obj = root === 'tactic' ? tactic() : state[root]; obj[key] = val; save();
}
let listTimer;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.bind) setPath(el.dataset.bind, el.value);
  if (el.dataset.pnote) { const p = findP(el.dataset.pnote); if (p) { p.notes = el.value; save(); } }
  if (el.dataset.ui) {
    ui[el.dataset.ui] = el.value; const kind = el.dataset.ui.startsWith('scout') ? 'scout' : 'squad';
    clearTimeout(listTimer); listTimer = setTimeout(() => { invalidate(); const box = $('#list-' + kind); if (box) box.innerHTML = playerListHTML(state[kind], kind); }, 150);
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.uisel) { ui[el.dataset.uisel] = el.value; render(); return; }
  const c = el.dataset.change; if (!c) return;
  if (c === 'pick-tactic') state.activeTactic = el.value;
  else if (c === 'formation' && FORMATIONS[el.value]) applyFormation(tactic(), el.value);
  else if (c === 'instr') tactic().ins[el.dataset.k] = +el.value;
  save(); render();
});
document.addEventListener('focusout', e => { if (e.target.dataset && (e.target.dataset.bind === 'manager.club' || e.target.dataset.bind === 'tactic.name')) { $('#brand-club').textContent = state.manager.club || 'Teknik Direktör Masası'; } });

$('#file-input').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file) return;
  let text; try { text = await readFileText(file); } catch (err) { toast('Dosya okunamadı'); return; }
  if (pendingFileMode === 'backup' || /\.json$/i.test(file.name)) {
    try {
      const d = JSON.parse(text); if (!d.tactics || !d.squad) throw 0;
      if (!confirm('Yedek geri yüklenecek, mevcut veriler değiştirilecek. Devam?')) return;
      state = d; load2(); save(); go('office'); toast('Yedek geri yüklendi');
    } catch (err) { toast('Geçerli bir FM Direktör yedeği değil'); }
    return;
  }
  const res = parseFMFile(text);
  if (res.error) { openModal(`<div class="mhead"><h2>Aktarılamadı</h2><button class="x" data-act="close">×</button></div><p>${esc(res.error)}</p><p class="hint">Veri bölümündeki adımları kontrol et. Dosya FM'den "Web Page" olarak kaydedilmiş olmalı.</p>`); return; }
  importPreview(res);
});
function load2() { state.advice = state.advice || { budget: '', maxAge: '' }; if (!state.tactics.find(t => t.id === state.activeTactic)) state.activeTactic = state.tactics[0].id; }
let pendingImport = null;
function importPreview(res) {
  pendingImport = res; const target = ui.importTarget;
  const withPos = res.players.filter(p => p.pos.length).length;
  openModal(`
    <div class="mhead"><h2>📥 ${res.players.length} oyuncu bulundu</h2><button class="x" data-act="close">×</button></div>
    ${reportList([
      { c: res.recognized >= 20 ? 'good' : res.recognized >= 8 ? 'info' : 'warn', t: `${res.recognized} özellik sütunu tanındı.${res.recognized < 8 ? ' Özellik az; puanlar CA veya genel değere göre hesaplanacak.' : ''}` },
      { c: withPos === res.players.length ? 'good' : 'warn', t: `${withPos}/${res.players.length} oyuncunun mevkisi okundu.` }
    ])}
    <p class="hint">${res.players.slice(0, 8).map(p => esc(p.name)).join(', ')}${res.players.length > 8 ? '...' : ''}</p>
    <h3>Nereye?</h3>
    <div class="seg"><button class="${target === 'squad' ? 'on' : ''}" data-act="imp-pick" data-t="squad">Kadro</button><button class="${target === 'scout' ? 'on' : ''}" data-act="imp-pick" data-t="scout">Scout listesi</button></div>
    <h3>Nasıl?</h3>
    <div class="list">
      <div class="pl" data-act="imp-do" data-mode="update"><div class="nm"><b>🔄 Güncelle + yenileri ekle</b><small>Aynı isimli oyuncuların bilgilerini günceller (notlar korunur), yenileri ekler. Önerilen.</small></div></div>
      <div class="pl" data-act="imp-do" data-mode="replace"><div class="nm"><b>♻️ Listeyi tamamen değiştir</b><small>Mevcut listeyi silip bu dosyadakileri koyar.</small></div></div>
      <div class="pl" data-act="imp-do" data-mode="add"><div class="nm"><b>➕ Sadece ekle</b><small>Hepsini yeni oyuncu olarak ekler.</small></div></div>
    </div>`);
}
ACTIONS['imp-pick'] = d => { ui.importTarget = d.t; importPreview(pendingImport); };
ACTIONS['imp-do'] = d => {
  const target = ui.importTarget; const list = state[target]; const incoming = pendingImport.players;
  let added = 0, updated = 0;
  if (d.mode === 'replace') { state[target] = incoming; added = incoming.length; state.tactics.forEach(t => t.slots.forEach(s => { if (!findP(s.pid)) s.pid = null; })); }
  else incoming.forEach(p => {
    const ex = d.mode === 'update' && list.find(x => x.name.toLocaleLowerCase('tr') === p.name.toLocaleLowerCase('tr'));
    if (ex) { const keep = { id: ex.id, notes: ex.notes }; Object.keys(ex).forEach(k => delete ex[k]); Object.assign(ex, p, keep); updated++; }
    else { list.push(p); added++; }
  });
  pendingImport = null; save(); closeModal(); go(target); toast(`${added} eklendi${updated ? ', ' + updated + ' güncellendi' : ''}`);
};

/* ---------------- Başlat ---------------- */
load();
render();
