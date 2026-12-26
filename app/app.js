'use strict';
/* Questbuch – Fächer, Tages- und Wochenplan, Fokus-Timer und Lernstunden. Alles lokal. */

const KEY = 'questbuch.v1';
const APP = 'Questbuch';
const COLORS = ['#e0703a', '#3f8fd2', '#4aa36c', '#9b6bd6', '#d64f7a', '#c9a227', '#2fa3a3', '#7a8494'];
const WD = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const WDL = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const MONS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
const PX = 54; // Pixel pro Stunde in der Tages-Zeitleiste

/* ---------------- Helpers ---------------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dk = d => { d = new Date(d); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const parseDk = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseDk(k); d.setDate(d.getDate() + n); return dk(d); };
const today = () => dk(new Date());
const wdIndex = k => (parseDk(k).getDay() + 6) % 7;
const weekStart = k => addDays(k, -wdIndex(k));
const dayRange = k => [parseDk(k).getTime(), parseDk(addDays(k, 1)).getTime()];
const weekRange = ws => [parseDk(ws).getTime(), parseDk(addDays(ws, 7)).getTime()];
const fmtLong = k => { const d = parseDk(k); return WDL[wdIndex(k)] + ', ' + d.getDate() + '. ' + MON[d.getMonth()]; };
const fmtShort = k => { const d = parseDk(k); return d.getDate() + '. ' + MONS[d.getMonth()]; };
const hm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const minOfDay = ms => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
const parseHM = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; };
const mToHM = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
function fmtRel(k) {
  if (!k) return 'Ungeplant';
  const t = today();
  if (k === t) return 'Heute';
  if (k === addDays(t, 1)) return 'Morgen';
  if (k === addDays(t, -1)) return 'Gestern';
  const diff = (parseDk(k) - parseDk(t)) / 864e5;
  if (diff > 0 && diff < 7) return WDL[wdIndex(k)];
  return fmtShort(k);
}
function fmtH(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return m + ' min';
  const h = Math.floor(m / 60), r = m % 60;
  return h + ' h' + (r ? ' ' + r + ' min' : '');
}
const num = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toString().replace('.', ',');
const fmtHd = ms => num(ms / 3600000) + ' h';
const fmtEst = min => min >= 60 ? num(min / 60) + ' h' : min + ' min';
function fmtClock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(x);
}
function isoWeek(k) {
  const d = parseDk(k); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7);
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d - w1) / 864e5 - 3 + (w1.getDay() + 6) % 7) / 7);
}
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/* ---------------- Icons ---------------- */
const svg = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC = {
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'),
  gear: svg('<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>'),
  cloud: svg('<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 8.5a4 4 0 0 1-.5 9.5H7z"/>'),
  help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01"/>'),
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  plus: svg('<path d="M12 5v14M5 12h14"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>'),
  left: svg('<path d="m15 18-6-6 6-6"/>'),
  right: svg('<path d="m9 18 6-6-6-6"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
};

/* ---------------- State ---------------- */
const defaults = () => ({ v: 1, quests: [], tasks: [], sessions: [], timetable: [], exams: [], active: null, focusTaskId: null, settings: { theme: 'system', sound: true, studyDays: 5 } });
let S;
function load() {
  try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
  catch (e) { S = defaults(); }
  S.settings = Object.assign(defaults().settings, S.settings || {});
  if (!Array.isArray(S.timetable)) S.timetable = [];
  migrate();
}
/* Einmalige Anpassungen bestehender Daten (laufen pro Installation genau einmal) */
function migrate() {
  S.migrations = S.migrations || {};
  const done = k => { S.migrations[k] = true; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } };
  if (!S.migrations.tum2627) {
    // Standard-Semester (TUM WiSe 2026/27, änderbar unter ⚙): Vorlesungszeit 12.10.2026 – 05.02.2027
    if (!S.settings.semesterStart) S.settings.semesterStart = '2026-10-12';
    if (!S.settings.semesterEnd) S.settings.semesterEnd = '2027-02-05';
    done('tum2627');
  }
  if (!S.migrations.examPeriod) {
    // Pensum läuft bis Ende des Prüfungszeitraums (nicht nur bis Vorlesungsende); Weihnachtspause zählt nicht
    if (!S.settings.examEnd && S.settings.semesterEnd === '2027-02-05') S.settings.examEnd = '2027-03-13';
    if (!S.settings.breakStart && !S.settings.breakEnd && S.settings.semesterEnd === '2027-02-05') { S.settings.breakStart = '2026-12-24'; S.settings.breakEnd = '2027-01-06'; }
    done('examPeriod');
  }
  if (!S.migrations.attendFull) {
    // Früher wurde „besucht“ auf die Zeit bis zum Klick gekürzt – auf die volle Termindauer verlängern
    S.sessions.forEach(s => {
      if (!s.ttId) return;
      const e = S.timetable.find(x => x.id === s.ttId); if (!e) return;
      const [sh, sm] = e.start.split(':').map(Number), [eh, em] = e.end.split(':').map(Number);
      const d = new Date(s.start);
      if (d.getHours() * 60 + d.getMinutes() !== sh * 60 + sm) return; // Termin wurde seitdem verlegt
      const full = s.start + ((eh * 60 + em) - (sh * 60 + sm)) * 60000;
      if (s.end < full) s.end = full;
    });
    done('attendFull');
  }
  if (!S.migrations.exams1) {
    // Prüfungstermine der Fächer werden zu Einträgen im Tab „Klausuren“
    S.exams = S.exams || [];
    S.quests.forEach(q => {
      if (q.examDate && !S.exams.some(x => x.questId === q.id && x.date === q.examDate)) S.exams.push({ id: uid(), createdAt: Date.now(), questId: q.id, kind: 'klausur', title: '', date: q.examDate, time: '', duration: 0, room: '', grade: '', note: '' });
      delete q.examDate;
    });
    done('exams1');
  }
}
load();

/* ---------------- Stundenplan ---------------- */
const TT_KINDS = { vorlesung: 'Vorlesung', tutorium: 'Tutorium', uebung: 'Übung', praktikum: 'Praktikum', seminar: 'Seminar', meeting: 'Meeting', sonstiges: 'Sonstiges' };
const TT_SHORT = { vorlesung: 'VL', tutorium: 'TUT', uebung: 'ÜB', praktikum: 'PR', seminar: 'SEM', meeting: 'MTG', sonstiges: '' };
const ttIsJob = e => typeof questById === 'function' && isJob(questById(e.questId));
const ttById = id => S.timetable.find(e => e.id === id);
const ttTitle = e => e.title || (questById(e.questId) || {}).name || TT_KINDS[e.kind] || 'Termin';
const ttSort = (a, b) => (a.weekday - b.weekday) || (parseHM(a.start) - parseHM(b.start));
const ttOn = k => S.timetable.filter(e => e.weekday === wdIndex(k) && parseHM(e.start) != null && parseHM(e.end) > parseHM(e.start)).sort(ttSort);
const ttAttended = (e, k) => S.sessions.find(s => s.ttId === e.id && dk(s.start) === k);
/* Besuchte Termine als Lernzeit buchen */
function logAttendance(e, k) {
  if (ttAttended(e, k)) return;
  const base = parseDk(k).getTime(), s = base + parseHM(e.start) * 60000, en = base + parseHM(e.end) * 60000;
  // Immer die volle Termindauer – auch wenn du die Aufzeichnung zu einer anderen Zeit geschaut hast
  S.sessions.push({ id: uid(), taskId: null, ttId: e.id, manual: true, questId: e.questId || null, label: `${TT_KINDS[e.kind] || 'Termin'}: ${ttTitle(e)}`, start: s, end: Math.max(en, s + 60000) });
}
/* Vergangene Termine der letzten 7 Tage, zu denen noch keine Antwort da ist */
function pendingAttendance() {
  const t = today(), now = minOfDay(Date.now()), skip = new Set(S.ttSkip || []), out = [];
  const from = countFrom() || '0000';
  for (let i = 6; i >= 0; i--) {
    const k = addDays(t, -i); if (k < from) continue;
    ttOn(k).forEach(e => {
      const created = e.createdAt ? dk(e.createdAt) : '0000';
      if (k < created) return;
      if ((k < t || parseHM(e.end) <= now) && !ttAttended(e, k) && !skip.has(e.id + '|' + k)) out.push([e, k]);
    });
  }
  return out;
}
function ttNextToday() {
  const k = today(), now = minOfDay(Date.now());
  return ttOn(k).find(e => parseHM(e.end) > now) || null;
}
const UI = { view: 'today', questId: null, weekOffset: 0, reviewOffset: 0, sel: null, showDone: false, modal: null, undo: null, target: 0, targetHit: false, justDone: null, drag: null, lastDay: today(), pal: null, tlScrolled: false };

let saveFailed = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; try { if (!SY.applying) scheduleSync(); } catch (e) { } }
  catch (e) { if (!saveFailed) toast('Speichern fehlgeschlagen – bitte Daten exportieren.'); saveFailed = true; }
}
function commit() { save(); render(); }
function snapshot(msg) { UI.undo = JSON.stringify(S); toast(msg, 'Rückgängig', undo); }
function undo() {
  if (!UI.undo) return;
  S = JSON.parse(UI.undo); UI.undo = null; commit(); toast('Rückgängig gemacht');
}

/* ---------------- Queries ---------------- */
const questById = id => id ? S.quests.find(q => q.id === id) : null;
const taskById = id => id ? S.tasks.find(t => t.id === id) : null;
const activeQuests = () => S.quests.filter(q => !q.archived);
const byOrder = (a, b) => (a.done - b.done) || (a.order - b.order);
const tasksOn = k => S.tasks.filter(t => t.date === k).sort(byOrder);
const openTasksOn = k => S.tasks.filter(t => t.date === k && !t.done).sort(byOrder);
function allSessions() {
  const a = S.sessions.slice();
  if (S.active) { const t = taskById(S.active.taskId); a.push({ id: 'live', taskId: S.active.taskId || null, questId: t ? t.questId : (S.active.questId || null), label: S.active.label, start: S.active.start, end: Date.now(), live: true }); }
  return a;
}
/* Fach-Typ: 'study' (Lernfach, Standard) oder 'job' (z. B. Tutor-Tätigkeit) – Job-Stunden zählen nicht als Lernzeit */
const isJob = q => !!q && q.type === 'job';
const studyQuests = () => activeQuests().filter(q => !isJob(q));
const jobQuests = () => activeQuests().filter(isJob);
const isQuestSession = s => { const q = questById(s.questId); return !!q && !isJob(q); };
const isJobSession = s => isJob(questById(s.questId));
/* Design je Fach: Muster für Blöcke und Balken (Standard: flächig, Tutor-Job: gestreift) */
const PATTERNS = { solid: 'Flächig', striped: 'Gestreift', dotted: 'Gepunktet', grid: 'Kariert', outline: 'Umriss' };
const questPattern = q => (q && PATTERNS[q.pattern]) ? q.pattern : (isJob(q) ? 'striped' : 'solid');
const patCls = q => 'pat-' + questPattern(q);
function tracked(filter, from = 0, to = Infinity) {
  let sum = 0;
  for (const s of allSessions()) if (s.start >= from && s.start < to && filter(s)) sum += s.end - s.start;
  return sum;
}
const questHours = (from, to) => tracked(isQuestSession, from, to);
const questTracked = (qid, from, to) => tracked(s => s.questId === qid, from, to);
const taskTotal = id => tracked(s => s.taskId === id);
function overdue() { const t = today(); return S.tasks.filter(x => x.date && x.date < t && !x.done).sort((a, b) => a.date < b.date ? -1 : 1); }
const sessionTitle = s => { const t = taskById(s.taskId); const q = questById(s.questId); return (t && t.title) || s.label || (q && q.name) || 'Ohne Fach'; };
const weeklyGoalTotal = () => studyQuests().reduce((s, q) => s + (+q.weeklyGoal || 0), 0);
const studyDays = () => Math.min(7, Math.max(1, +S.settings.studyDays || 5));
const dailyGoalMs = () => weeklyGoalTotal() / studyDays() * 3600000;
/* Soll-Stand bis einschließlich heute (Lerntage ab Montag gezählt) */
function expectedShare(ws) {
  const t = today();
  if (t < ws) return 0;
  if (t >= addDays(ws, 7)) return 1;
  return Math.min(1, (wdIndex(t) + 1) / studyDays());
}
const plannedMin = list => list.reduce((s, t) => s + (+t.estimate || 0), 0);

/* ---------------- Mutations ---------------- */
function nextOrder(date) { const sib = S.tasks.filter(t => t.date === date); return sib.length ? Math.max(...sib.map(t => t.order)) + 1 : 0; }
function addTask({ title, questId = null, date = null, notes = '', deadline = null, estimate = null, time = null }) {
  const t = { id: uid(), title, questId, date, deadline, estimate, time, done: false, doneAt: null, notes, order: nextOrder(date), createdAt: Date.now() };
  S.tasks.push(t); return t;
}
function setTaskQuest(t, questId) {
  if (t.questId === questId) return;
  t.questId = questId;
  S.sessions.forEach(s => { if (s.taskId === t.id) s.questId = questId; });
}
function moveTask(t, date, beforeId) {
  if (t.date !== date) t.time = date ? t.time : null;
  t.date = date;
  const list = S.tasks.filter(x => x.date === date && x.id !== t.id).sort((a, b) => a.order - b.order);
  let i = beforeId ? list.findIndex(x => x.id === beforeId) : -1;
  if (i < 0) i = list.length;
  list.splice(i, 0, t);
  list.forEach((x, n) => x.order = n);
}
/* Unerledigte Aufgaben vergangener Tage automatisch auf heute schieben (oben einsortiert, Uhrzeit entfällt) */
function rollOver() {
  if (S.settings.autoRoll === false) return 0;
  const t = today(), od = overdue();
  if (!od.length) return 0;
  const before = JSON.stringify(S);
  const first = S.tasks.filter(x => x.date === t).sort((a, b) => a.order - b.order)[0];
  od.forEach(x => { moveTask(x, t, first && first.id); x.time = null; x.rolled = (x.rolled || 0) + 1; });
  save();
  setTimeout(() => {
    UI.undo = before;
    toast(od.length === 1 ? `Unerledigt: „${od[0].title}“ auf heute verschoben` :`${od.length} unerledigte Aufgaben auf heute verschoben`, 'Rückgängig', undo);
  }, 300);
  return od.length;
}
function toggleDone(id) {
  const t = taskById(id); if (!t) return;
  t.done = !t.done; t.doneAt = t.done ? Date.now() : null;
  if (t.done) {
    if (S.active && S.active.taskId === id) stopSession();
    UI.justDone = id; tick();
    setTimeout(() => { UI.justDone = null; }, 500);
  }
  commit();
}
function deleteTask(id) {
  const t = taskById(id); if (!t) return;
  snapshot('Aufgabe gelöscht');
  if (S.active && S.active.taskId === id) stopSession();
  S.tasks = S.tasks.filter(x => x.id !== id);
  if (S.focusTaskId === id) S.focusTaskId = null;
  if (UI.sel === id) UI.sel = null;
  save(); render();
}
function startSession(id) {
  if (S.active) { if (S.active.taskId === id) return; stopSession(); }
  S.active = { taskId: id, start: Date.now() }; S.focusTaskId = id; S.focusQuestId = null; UI.targetHit = false;
}
/* Fach-Fokus: Lernzeit für ein Fach ohne eigene Aufgabe */
function startStudy(qid, label) {
  if (S.active) { if (!S.active.taskId && S.active.questId === qid) return; stopSession(); }
  const lbl = label !== undefined ? label : (S.focusQuestId === qid ? S.studyLabel || '' : '');
  S.active = { taskId: null, questId: qid, label: lbl, start: Date.now() };
  S.focusQuestId = qid; S.focusTaskId = null; S.studyLabel = lbl; UI.targetHit = false;
}
const studyRunning = qid => !!(S.active && !S.active.taskId && S.active.questId === qid);
function toggleStudy(qid) {
  qid = qid || S.focusQuestId; if (!qid) return;
  if (studyRunning(qid)) stopSession(); else startStudy(qid);
  commit();
}
function studyNow(qid) {
  const q = questById(qid); if (!q) return;
  startStudy(qid); save(); go('focus');
  toast(`Lernzeit für ${q.name} läuft`);
}
function stopSession() {
  const a = S.active; if (!a) return;
  S.active = null;
  const end = Date.now();
  if (end - a.start >= 5000) {
    const t = taskById(a.taskId);
    const s = { id: uid(), taskId: a.taskId || null, questId: t ? t.questId : (a.questId || null), label: a.label || undefined, start: a.start, end };
    S.sessions.push(s);
    // Sehr lange am Stück oder über Nacht? Wahrscheinlich vergessen zu stoppen → nachfragen
    if (end - a.start >= LONG_RUN || dk(a.start) !== dk(end)) setTimeout(() => askLongSession(s.id), 80);
  }
}
const LONG_RUN = 3 * 3600000;
const relDay = k => { const r = fmtRel(k); return /^(Heute|Morgen|Gestern)$/.test(r) ? r.toLowerCase() : 'am ' + r; };
/* Rückfrage nach einem sehr langen Timer: so lassen, kürzen oder genau korrigieren */
function askLongSession(id) {
  const s = S.sessions.find(x => x.id === id); if (!s || UI.modal) return;
  const dur = s.end - s.start, sameDay = dk(s.start) === dk(s.end);
  const when = `${relDay(dk(s.start))} von ${hm(s.start)} bis ${sameDay ? '' : relDay(dk(s.end)) + ' '}${hm(s.end)}`;
  const opts = [0.5, 1, 1.5, 2, 3].filter(h => h * 3600000 < dur);
  openModal(`<div class="modal"><h3>${fmtH(dur)} am Stück?</h3>
    <p class="hint" style="margin:-4px 0 12px">„${esc(sessionTitle(s))}“ lief ${when}. Hast du vergessen, den Timer zu stoppen?</p>
    <div class="label-sm">Auf diese Dauer kürzen (ab Start ${hm(s.start)})</div>
    <div class="chips-row">${opts.map(h => `<button class="btn" data-cut="${h}">${num(h)} h</button>`).join('')}</div>
    <div class="actions"><button class="btn ghost" data-fix>Genau korrigieren …</button><span class="grow"></span><button class="btn" data-close>Stimmt so</button></div></div>`, 'longrun', ov => {
    ov.querySelector('[data-close]').onclick = closeModal;
    ov.querySelector('[data-fix]').onclick = () => { closeModal(); openSessionModal(s); };
    $$('[data-cut]', ov).forEach(b => b.onclick = () => { s.end = s.start + +b.dataset.cut * 3600000; closeModal(); commit(); toast(`Auf ${fmtH(s.end - s.start)} gekürzt`); });
  });
}
/* Beim Start: Timer läuft seit gestern oder seit vielen Stunden → nachfragen */
function checkStaleTimer() {
  const a = S.active; if (!a || UI.modal) return;
  const dur = Date.now() - a.start;
  if (dur < LONG_RUN && dk(a.start) === today()) return;
  openModal(`<div class="modal"><h3>Timer läuft seit ${fmtH(dur)}</h3>
    <p class="hint" style="margin:-4px 0 12px">„${esc(activeTitle())}“ läuft seit ${dk(a.start) === today() ? '' : relDay(dk(a.start)) + ' '}${hm(a.start)} Uhr. Noch dran, oder vergessen zu stoppen?</p>
    <div class="actions"><button class="btn" data-keep>Läuft weiter</button><span class="grow"></span><button class="btn primary" data-stop>Stoppen und korrigieren</button></div></div>`, 'stale', ov => {
    ov.querySelector('[data-keep]').onclick = closeModal;
    ov.querySelector('[data-stop]').onclick = () => { closeModal(); stopSession(); commit(); };
  });
}
/* Titel der laufenden Zeit (Aufgabe oder Fach) */
function activeTitle() {
  if (!S.active) return '';
  const t = taskById(S.active.taskId); if (t) return t.title;
  const q = questById(S.active.questId);
  return (q ? q.name : 'Lernen') + (S.active.label ? ' · ' + S.active.label : '');
}
function toggleTimer(id) {
  id = id || S.focusTaskId;
  if (!id) { if (S.focusQuestId) toggleStudy(S.focusQuestId); else if (S.active) { stopSession(); commit(); } return; }
  if (S.active && S.active.taskId === id) stopSession(); else startSession(id);
  commit();
}
function nextFocusCandidate(exceptId) {
  return openTasksOn(today()).find(t => t.id !== exceptId) || overdue().find(t => t.id !== exceptId) || null;
}
function completeFocus() {
  const t = taskById(S.focusTaskId);
  if (!t || t.done) return;
  const spent = taskTotal(t.id);
  stopSession();
  t.done = true; t.doneAt = Date.now(); tick();
  const nx = nextFocusCandidate(t.id);
  S.focusTaskId = nx ? nx.id : null;
  commit();
  toast(`Erledigt: „${t.title}“${spent >= 60000 ? ' · ' + fmtH(spent) : ''}${nx ? ' — weiter mit „' + nx.title + '“' : ''}`);
}

/* Schnelleingabe: #fach  @heute @morgen @fr @14.11. @backlog  @14:00  !14.11. (Deadline)  ~45 / ~1,5h (Dauer) */
function parseDateWord(w) {
  w = w.toLowerCase().replace(/^(\D+)\.$/, '$1'); const t = today();
  const m = w.match(/^(\d{1,2})\.(\d{1,2})\.?(\d{2,4})?$/);
  if (m) {
    let y = m[3] ? +m[3] : parseDk(t).getFullYear(); if (y < 100) y += 2000;
    const d = new Date(y, +m[2] - 1, +m[1]);
    if (d.getMonth() !== +m[2] - 1) return undefined;
    if (!m[3] && dk(d) < t) d.setFullYear(y + 1);
    return dk(d);
  }
  if (w === 'heute') return t;
  if (w === 'morgen') return addDays(t, 1);
  if (w === 'übermorgen' || w === 'uebermorgen') return addDays(t, 2);
  if (['backlog', 'später', 'spaeter', 'irgendwann', 'ungeplant'].includes(w)) return null;
  const i = ['mo', 'di', 'mi', 'do', 'fr', 'sa', 'so'].indexOf(w.slice(0, 2));
  if (i >= 0 && WDL[i].toLowerCase().startsWith(w)) {
    for (let n = 1; n <= 7; n++) { const d = addDays(t, n); if (wdIndex(d) === i) return d; }
  }
  return undefined;
}
function parseDuration(s) {
  const m = /^(\d+(?:[.,]\d+)?)\s*(h|std|m|min)?$/i.exec(s);
  if (!m) return null;
  const v = parseFloat(m[1].replace(',', '.'));
  const unit = (m[2] || '').toLowerCase();
  const min = unit === 'h' || unit === 'std' || (!unit && v <= 8 && /[.,]/.test(m[1])) ? v * 60 : v;
  return Math.max(5, Math.round(min / 5) * 5);
}
/* Kürzel eines Fachs, z. B. ['gdb'] – für #gdb in der Schnelleingabe */
const questTags = q => (q && Array.isArray(q.tags) ? q.tags : []);
const parseTags = s => [...new Set(String(s || '').split(/[\s,;]+/).map(norm).filter(Boolean))];
const tagList = q => questTags(q).map(t => '#' + t).join(' ');
function findQuest(n) {
  n = norm(n); if (!n) return null;
  const qs = activeQuests();
  // 1. eigenes Kürzel, 2. exakter Name, 3. Namensanfang, 4. Namensteil
  return qs.find(q => questTags(q).includes(n)) || qs.find(q => norm(q.name) === n)
    || qs.find(q => norm(q.name).startsWith(n)) || qs.find(q => norm(q.name).includes(n));
}
function parseQuick(text, def = {}) {
  let questId = def.questId ?? null, date = def.date === undefined ? today() : def.date, deadline = def.deadline ?? null;
  let estimate = def.estimate ?? null, time = def.time ?? null, dateSet = false;
  text = text.replace(/(^|\s)#([\p{L}\p{N}_-]+)/gu, (m, sp, n) => { const q = findQuest(n); if (q) { questId = q.id; return sp; } return m; });
  text = text.replace(/(^|\s)@(\d{1,2}:\d{2})(?=\s|$)/gu, (m, sp, n) => { if (parseHM(n) != null) { time = mToHM(parseHM(n)); return sp; } return m; });
  text = text.replace(/(^|\s)@([\p{L}\d.]+)/gu, (m, sp, n) => { const d = parseDateWord(n); if (d !== undefined) { date = d; dateSet = true; return sp; } return m; });
  text = text.replace(/(^|\s)!([\p{L}\d.]+)/gu, (m, sp, n) => { const d = parseDateWord(n); if (d) { deadline = d; return sp; } return m; });
  text = text.replace(/(^|\s)~(\d+(?:[.,]\d+)?\s*(?:h|std|m|min)?)(?=\s|$)/giu, (m, sp, n) => { const e = parseDuration(n); if (e) { estimate = e; return sp; } return m; });
  if (deadline && !dateSet && def.date === undefined && deadline > addDays(today(), 1)) date = null;
  if (time && !date) date = today();
  return { title: text.replace(/\s+/g, ' ').trim(), questId, date, deadline, estimate, time };
}

/* Deadlines */
const daysUntil = k => Math.round((parseDk(k) - parseDk(today())) / 864e5);
function deadlineInfo(t) {
  if (!t.deadline) return null;
  const n = daysUntil(t.deadline);
  const when = n < 0 ? `${-n} ${-n === 1 ? 'Tag' : 'Tage'} überfällig` : n === 0 ? 'heute fällig' : n === 1 ? 'morgen fällig' : `in ${n} Tagen`;
  const level = t.done ? 'ok' : n < 0 ? 'late' : n <= 2 ? 'urgent' : n <= 7 ? 'soon' : 'far';
  return { n, level, text: `${WD[wdIndex(t.deadline)]} ${fmtShort(t.deadline)}`, when };
}
const dueSoon = (days = 7) => S.tasks.filter(t => !t.done && t.deadline && daysUntil(t.deadline) <= days).sort((a, b) => a.deadline < b.deadline ? -1 : a.deadline > b.deadline ? 1 : 0);

/* ---------------- Sound ---------------- */
let AC;
function tone(freqs, gap = .07, vol = .16, len = .28) {
  if (!S.settings.sound) return;
  try {
    AC = AC || new AudioContext();
    const t0 = AC.currentTime + .01;
    freqs.forEach((f, i) => {
      const o = AC.createOscillator(), g = AC.createGain(), t = t0 + i * gap;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + .012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .05);
    });
  } catch (e) { /* kein Audio */ }
}
const tick = () => tone([1046.5, 1568]);
const chime = () => tone([659.3, 784, 1046.5], .16, .14, .9);

/* ---------------- Theme ---------------- */
const mq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme() {
  const t = S.settings.theme === 'system' ? (mq.matches ? 'dark' : 'light') : S.settings.theme;
  document.documentElement.dataset.theme = t;
}
mq.addEventListener('change', applyTheme);

/* ---------------- Rendering ---------------- */
function go(view, extra = {}) {
  UI.view = view; UI.sel = null; UI.tlScrolled = false; Object.assign(UI, extra);
  closeModal(); render(); $('#main').scrollTop = 0;
}

function render() {
  applyTheme();
  renderTopbar();
  renderKeybar();
  const v = $('#view');
  v.className = 'v-' + UI.view;
  const keep = $('.tl-scroll') ? $('.tl-scroll').scrollTop : null;
  v.innerHTML = ({ today: viewToday, plan: viewPlan, timetable: viewTimetable, exams: viewExams, data: viewData, focus: viewFocus, review: viewReview, quests: viewQuests })[UI.view]();
  const sc = $('.tl-scroll');
  if (sc) {
    if (keep != null && UI.tlScrolled) sc.scrollTop = keep;
    else {
      const tops = $$('.tl-block', sc).map(b => b.offsetTop);
      const now = $('.tl-now', sc);
      if (now) tops.push(Math.max(0, now.offsetTop - 3 * PX));
      sc.scrollTop = tops.length ? Math.max(0, Math.min(...tops) - 20) : 0;
      UI.tlScrolled = true;
    }
  }
  updateLive();
}

function renderTopbar() {
  const nav = [['today', 'Heute', 'H'], ['plan', 'Woche', 'W'], ['timetable', 'Stundenplan', 'P'], ['exams', 'Klausuren', 'K'], ['focus', 'Fokus', 'F'], ['quests', 'Fächer', 'Q'], ['review', 'Rückblick', 'R']];
  const at = S.active ? { title: activeTitle() } : null;
  $('#topbar').innerHTML = `
    <div class="brand"><img src="icon.png" alt=""><span>${APP}</span></div>
    <nav>${nav.map(([v, l, k]) => `<button class="nav ${UI.view === v ? 'on' : ''}" data-act="go" data-v="${v}" title="${l} (Taste ${k})">${l}<kbd class="navk">${k}</kbd></button>`).join('')}</nav>
    <span class="grow"></span>
    ${at ? `<button class="timer-pill" data-act="go" data-v="focus" title="Zum Fokus"><span class="pulse"></span><span class="tp-title">${esc(at.title)}</span><span class="js-clock">00:00</span></button>` : ''}
    <button class="searchbtn" data-act="palette" title="Befehle (Strg+K)">${IC.search}<span>Suchen …</span><kbd>Strg K</kbd></button>
    <button class="iconbtn" data-act="log-time" title="Zeit nachtragen (Z)">${IC.clock}</button>
    <button class="syncpill" id="syncpill" data-act="sync-now" hidden></button>
    <button class="iconbtn" data-act="settings" title="Einstellungen (Taste ,)">${IC.gear}</button>
    <button class="iconbtn" data-act="help" title="Tastenkürzel (?)">${IC.help}</button>`;
  try { renderSyncPill(); } catch (e) { }
}

/* ---- Tastenkürzel-Leiste (passt sich an Ansicht und Auswahl an) ---- */
function renderKeybar() {
  const el = $('#keybar');
  if (S.settings.showKeys === false) { el.hidden = true; document.body.classList.remove('has-keybar'); return; }
  el.hidden = false; document.body.classList.add('has-keybar');
  const K = (k, l) => `<span class="kb">${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}<span>${l}</span></span>`;
  const sel = taskById(UI.sel);
  const running = !!S.active;
  let label, items;
  if (UI.modal) {
    label = 'Dialog';
    items = [K('↵', 'Speichern / Ausführen'), K('↑ ↓', 'Auswahl (Suche)'), K('Esc', 'Schließen')];
  } else if (sel && UI.view !== 'focus') {
    const selRunning = S.active && S.active.taskId === sel.id;
    label = 'Auswahl';
    items = [
      sel.done ? '' : K('S', selRunning ? 'Timer stoppen' : 'Timer starten'),
      K('Leertaste', sel.done ? 'Wieder öffnen' : 'Erledigt'),
      sel.done ? '' : K('↵', 'Fokus'),
      K('E', 'Bearbeiten'), K('T', 'Heute'), K('M', 'Morgen'), K('B', 'Ungeplant'), K('Entf', 'Löschen'), K('Esc', 'Abwählen'),
    ];
  } else if (UI.view === 'focus') {
    label = 'Fokus';
    items = S.focusTaskId
      ? [K('Leertaste', running ? 'Pause' : 'Start'), K('Strg ↵', 'Erledigt'), K('H', 'Zurück zu Heute'), K('Strg K', 'Suche')]
      : S.focusQuestId
        ? [K('Leertaste', running ? 'Pause' : 'Weiter'), K('Strg ↵', 'Lernzeit beenden'), K('L', 'Anderes Fach'), K('H', 'Zurück zu Heute')]
        : [K('L', 'Fach lernen'), K('↑ ↓', 'Aufgabe wählen'), K('↵', 'Starten'), K('N', 'Neue Aufgabe'), K('H', 'Zurück zu Heute')];
  } else if (UI.view === 'exams') {
    label = 'Klausuren';
    items = [K('N', 'Neue Klausur'), K('Klick', 'Bearbeiten / Note eintragen'), K('H W P K Q R', 'Ansichten'), K('Strg K', 'Suche'), K('?', 'Alle Kürzel')];
  } else if (UI.view === 'timetable') {
    label = 'Stundenplan';
    items = [K('N', 'Neuer Termin'), K('Doppelklick', 'Termin an dieser Stelle'), K('Klick', 'Termin bearbeiten'), K('H W P K Q R', 'Ansichten'), K('Strg K', 'Suche'), K('?', 'Alle Kürzel')];
  } else {
    label = 'Kürzel';
    items = [
      K('L', 'Fach lernen'), K('N', 'Neue Aufgabe'), K('↑ ↓', 'Aufgabe wählen'),
      running ? K('S', 'Timer stoppen') : '',
      K('Z', 'Zeit nachtragen'), K('F', 'Fokus'),
      UI.view === 'plan' || UI.view === 'review' ? K('← →', 'Woche wechseln') : '',
      K('H W P K Q R', 'Ansichten'), K('Strg K', 'Suche'), K('?', 'Alle Kürzel'),
    ];
  }
  el.innerHTML = `<span class="kb-label">${label}</span>${items.filter(Boolean).join('')}<span class="grow"></span><button class="linkbtn" data-act="hide-keys" title="Leiste ausblenden (wieder einblenden unter Einstellungen oder Strg K)">Ausblenden</button>`;
}

/* ---- Aufgaben-Karte ---- */
function dlBadge(t, long = false) {
  const d = deadlineInfo(t); if (!d) return '';
  const late = !t.done && t.date && t.date > t.deadline;
  return `<span class="dl dl-${d.level}" title="Deadline ${fmtLong(t.deadline)}">⚑ ${d.text}${t.done ? '' : ' · ' + d.when}</span>${late && !long ? '<span class="dl dl-late" title="Geplant nach der Deadline">geplant nach Abgabe!</span>' : ''}`;
}
function taskRow(t, o = {}) {
  const q = questById(t.questId);
  const running = S.active && S.active.taskId === t.id;
  const spent = taskTotal(t.id);
  const cls = ['task', t.done && 'done', UI.sel === t.id && 'sel', running && 'running', o.top && 'top', UI.justDone === t.id && 'pop'].filter(Boolean).join(' ');
  const time = [
    t.time && !o.hideTime ? `<span class="tm">${t.time}</span>` : '',
    spent >= 60000 || t.estimate ? `<span class="est" title="Getrackt / geschätzt">${spent >= 60000 ? fmtClock(spent).replace(/:\d\d$/, '') + (t.estimate ? ' / ' : ' h') : ''}${t.estimate ? fmtEst(t.estimate) : ''}</span>` : '',
  ].join('');
  return `<div class="${cls}" data-task="${t.id}" draggable="true" style="--c:${q ? q.color : 'var(--line-strong)'}">
    <div class="ttitle">${esc(t.title)}</div>
    <div class="trow">
      <button class="check" data-act="toggle" data-id="${t.id}" title="Erledigt (Leertaste)">${IC.check}</button>
      ${q && !o.hideQuest ? `<span class="chip" style="--c:${q.color}">${esc(q.name)}</span>` : ''}
      ${o.showDate ? `<span class="meta">${fmtRel(t.date)}</span>` : ''}
      ${time}
      ${t.notes ? `<span class="meta" title="Hat Notizen">✎</span>` : ''}
      ${t.rolled && !t.done ? `<span class="meta rolled" title="Schon ${t.rolled}× auf den nächsten Tag verschoben">↻ ${t.rolled}</span>` : ''}
      <span class="grow"></span>
      ${t.done ? '' : running
        ? `<button class="tbtn run" data-act="stop" data-id="${t.id}" title="Timer pausieren (S)">${IC.pause}<span class="js-clock">00:00</span></button>`
        : `<button class="tbtn" data-act="start" data-id="${t.id}" title="Timer starten (S)">${IC.play}<span>Start</span></button>`}
    </div>
    ${t.deadline ? `<div class="trow dlrow">${dlBadge(t)}</div>` : ''}
  </div>`;
}
const quickAdd = (key, date, questId = '', ph = 'Aufgabe hinzufügen …') =>
  `<input class="quickadd" data-key="${key}" data-date="${date ?? ''}" data-quest="${questId}" placeholder="${ph}" title="Kürzel: #fach @morgen @14:00 !14.11. (Deadline) ~45 (Dauer)">`;

function progressBar(value, goal, color, expected, q) {
  const pct = goal ? Math.min(100, value / goal * 100) : 0;
  return `<div class="pbar" style="--c:${color}"><div class="fill ${q ? patCls(q) : ''}" style="width:${pct}%"></div>${expected != null && goal ? `<i style="left:${Math.min(100, expected * 100)}%" title="Soll bis heute"></i>` : ''}</div>`;
}
function paceText(h, goal, expShare) {
  if (!goal) return '';
  const soll = goal * expShare, diff = h - soll;
  if (h >= goal) return '<span class="pace ok">Ziel erreicht ✓</span>';
  if (Math.abs(diff) < 0.25 * 3600000) return '<span class="pace">im Plan</span>';
  return diff > 0 ? `<span class="pace ok">${fmtHd(diff)} voraus</span>` : `<span class="pace behind">${fmtHd(-diff)} hinterher</span>`;
}

/* ---- Heute ---- */
function studyBtn(q, big = false) {
  return studyRunning(q.id)
    ? `<button class="${big ? 'btn primary' : 'tbtn run'}" data-act="study-toggle" data-id="${q.id}" title="Lernzeit pausieren (S)">${IC.pause}<span class="js-clock">00:00</span></button>`
    : isJob(q)
      ? `<button class="${big ? 'btn' : 'tbtn'}" data-act="study" data-id="${q.id}" title="Arbeitszeit für ${esc(q.name)} starten (z. B. Vorbereitung, Korrektur)">${IC.play}<span>${big ? 'Arbeitszeit starten' : 'Arbeit'}</span></button>`
      : `<button class="${big ? 'btn' : 'tbtn'}" data-act="study" data-id="${q.id}" title="Lernzeit für ${esc(q.name)} starten – ohne Aufgabe (L)">${IC.play}<span>${big ? 'Fach lernen' : 'Lernen'}</span></button>`;
}
function subjectStrip(ws) {
  const [a, b] = weekRange(ws), exp = expectedShare(ws);
  const qs = [...studyQuests(), ...jobQuests()];
  if (!qs.length) return '';
  return `<div class="strip">${qs.map(q => {
    const h = questTracked(q.id, a, b), goal = (+q.weeklyGoal || 0) * 3600000;
    return `<div class="subj ${studyRunning(q.id) ? 'running' : ''} ${isJob(q) ? 'job' : ''}" data-act="open-quest" data-id="${q.id}" style="--c:${q.color}">
      <div class="sub-top"><span class="chip" style="--c:${q.color}">${esc(q.name)}${isJob(q) ? '<i class="jobtag">Tutor-Job</i>' : ''}</span><span class="sub-h"><b>${fmtHd(h)}</b>${goal ? ' / ' + num(q.weeklyGoal) + ' h' : ''}</span></div>
      ${goal ? progressBar(h, goal, q.color, exp, q) : '<div class="pbar empty"></div>'}
      <div class="sub-pace">${goal ? paceText(h, goal, exp) : '<span class="pace">kein Wochenziel</span>'}${studyBtn(q)}</div>
    </div>`;
  }).join('')}</div>`;
}
/* Heute gelernt: kurze Übersicht, wie viel Zeit heute in welches Fach ging (inkl. laufendem Timer) */
function todaySubjectsHtml(t) {
  const [d0, d1] = dayRange(t), by = new Map();
  allSessions().filter(s => s.start >= d0 && s.start < d1).forEach(s => by.set(s.questId || '', (by.get(s.questId || '') || 0) + (s.end - s.start)));
  const rows = [...by.entries()].filter(([, ms]) => ms >= 60000).map(([id, ms]) => ({ q: questById(id), ms, live: !!(S.active && ((S.active.taskId && (taskById(S.active.taskId) || {}).questId) || S.active.questId || '') === id) }))
    .sort((a, b) => (!!isJob(a.q) - !!isJob(b.q)) || b.ms - a.ms);
  if (!rows.length) return `<div class="card todaysubj empty-ts"><div class="colhead" style="margin:0">Heute gelernt</div><div class="hint">Noch keine Zeit erfasst. Starte mit <b>L</b> eine Lernzeit für ein Fach.</div></div>`;
  const max = Math.max(...rows.map(r => r.ms));
  const study = rows.filter(r => !isJob(r.q) && r.q).reduce((a, r) => a + r.ms, 0);
  return `<div class="card todaysubj"><div class="colhead" style="margin:0 0 8px"><span>Heute gelernt</span><span class="count"><b>${fmtHd(study)}</b> Lernzeit</span></div>
    ${rows.map(r => `<div class="ts-row ${isJob(r.q) ? 'job' : ''}" ${r.q ? `data-act="open-quest" data-id="${r.q.id}"` : ''} style="--c:${r.q ? r.q.color : 'var(--faint)'}" title="${r.q ? esc(r.q.name) : 'Ohne Fach'} · ${fmtH(r.ms)}">
      <span class="ts-name">${r.live ? '<span class="pulse"></span>' : '<i></i>'}${r.q ? esc(r.q.name) : 'Ohne Fach'}${isJob(r.q) ? ' <small>Job</small>' : ''}</span>
      <span class="ts-bar"><span class="fill ${patCls(r.q)}" style="width:${Math.max(4, r.ms / max * 100)}%"></span></span>
      <b class="ts-h">${fmtH(r.ms)}</b></div>`).join('')}</div>`;
}
/* Ein-/ausgeklappte Abschnitte bei Heute (nur auf diesem Gerät gemerkt) */
function todayFolds() { if (!UI.folds) { try { UI.folds = JSON.parse(localStorage.getItem('questbuch.fold') || '{}'); } catch (e) { UI.folds = {}; } } return UI.folds; }
const todayFold = k => !!todayFolds()[k];
function viewToday() {
  const t = today(), ws = weekStart(t);
  const [d0, d1] = dayRange(t);
  const all = tasksOn(t), open = all.filter(x => !x.done), done = all.filter(x => x.done);
  const od = overdue();
  const odIds = new Set(od.map(x => x.id));
  const byDl = (a, b) => (a.deadline || '9999') < (b.deadline || '9999') ? -1 : (a.deadline || '9999') > (b.deadline || '9999') ? 1 : a.order - b.order;
  const backlog = S.tasks.filter(x => !x.date && !x.done).sort(byDl);
  const upcoming = S.tasks.filter(x => x.date && x.date > t && !x.done).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.order - b.order);
  const qh = questHours(d0, d1), dg = dailyGoalMs();
  const plannedToday = plannedMin(open);
  return `
  <div class="pagehead">
    <div><h1>${fmtLong(t)}</h1><p class="sub-title">KW ${isoWeek(t)} · ${open.length ? open.length + ' offen' : all.length ? 'Alles erledigt ✓' : 'Noch nichts geplant'}${plannedToday ? ' · ' + fmtEst(plannedToday) + ' geplant' : ''}</p>
      ${(() => { const e = ttNextToday(); if (!e) return ''; const q = questById(e.questId); const nowIn = parseHM(e.start) <= minOfDay(Date.now());
        return `<button class="nextup" data-act="tt-info" data-id="${e.id}" data-d="${t}" style="--c:${q ? q.color : 'var(--faint)'}"><span class="nu-l">${nowIn ? 'Läuft gerade' : 'Als Nächstes'}</span> <b>${e.start}</b> ${TT_KINDS[e.kind] || ''} ${esc(ttTitle(e))}${e.room ? ` · <span class="nu-room">${esc(e.room)}</span>` : ''}${e.person ? ` · ${esc(e.person)}` : ''}</button>`; })()}
      ${examCountdownHtml()}</div>
    <div class="dayhours"><div><b class="js-qh-today">${fmtHd(qh)}</b> <span>heute</span></div>
      ${dg ? `${progressBar(qh, dg, 'var(--hours)')}<small>Tagesziel ${fmtHd(dg)}</small>` : '<small>Setz Wochenziele bei deinen Fächern</small>'}</div>
  </div>
  ${activeQuests().length ? subjectStrip(ws) : `<div class="card hero-empty"><h2>Leg deine Fächer an</h2><p>Jedes Fach bekommt eine Farbe und ein Wochenziel in Stunden. So siehst du jeden Tag, ob du genug Zeit investierst.</p><button class="btn primary" data-act="new-quest">${IC.plus} Erstes Fach anlegen</button></div>`}
  <div class="today-grid">
    <section class="tcol">
      ${(() => { const p = pendingAttendance(); if (!p.length) return '';
        return `<div class="attend card"><div class="colhead" style="margin:0 0 8px"><span>Warst du da?</span>${p.length > 1 ? '<button class="linkbtn" data-act="tt-all-yes">Alle ✓</button>' : ''}</div>
          ${p.slice(0, 6).map(([e, k]) => { const q = questById(e.questId); return `<div class="att-row" style="--c:${q ? q.color : 'var(--faint)'}">
            <span class="att-when">${k === today() ? 'Heute' : fmtRel(k)} ${e.start}</span><span class="att-what"><i class="ttk">${TT_SHORT[e.kind] || ''}</i> ${esc(ttTitle(e))}${e.room ? ` <small>${esc(e.room)}</small>` : ''}</span>
            <span class="grow"></span><button class="tbtn" style="opacity:1" data-act="tt-yes" data-id="${e.id}" data-d="${k}" title="Zeit zählt fürs Fach">✓ Ja · ${fmtEst(parseHM(e.end) - parseHM(e.start))}</button><button class="tbtn" style="opacity:1" data-act="tt-no" data-id="${e.id}" data-d="${k}">Nein</button></div>`; }).join('')}
          ${p.length > 6 ? `<div class="hint">+ ${p.length - 6} weitere</div>` : ''}</div>`; })()}
      <div class="colhead"><span>Aufgaben heute</span><span class="count">${open.length}</span></div>
      ${quickAdd('today', t, '', 'Aufgabe hinzufügen …  #fach ~45 @14:00')}
      <div class="dropzone tasklist" data-drop="${t}">
        ${open.map((x, i) => taskRow(x, { top: i === 0 })).join('') || '<div class="empty">Leg die eine Aufgabe fest, die heute zählt – bevor die kleinen Dinge den Tag füllen.</div>'}
      </div>
      ${od.length ? `<div class="colhead"><span>Liegengeblieben</span><button class="linkbtn" data-act="overdue-today">Alle auf heute</button></div>
        <div class="tasklist">${od.map(x => taskRow(x, { showDate: true })).join('')}</div>` : ''}
      ${(() => { // Ungeplant: alles ohne Datum – nichts geht unter (mit Deadline zuerst)
        const fold = todayFold('backlog');
        return `<div class="colhead"><button class="linkbtn foldbtn" data-act="today-fold" data-k="backlog">${fold ? '▸' : '▾'} Ungeplant</button><span class="count" title="T = heute · M = morgen einplanen">${backlog.length}</span></div>
        ${fold ? '' : `${quickAdd('tbacklog', '', '', 'Irgendwann erledigen …  #fach !14.12.')}
        <div class="dropzone tasklist" data-drop="backlog">${backlog.map(x => taskRow(x)).join('') || '<div class="empty">Keine ungeplanten Aufgaben. Zieh eine Aufgabe hierher, um sie ohne Datum abzulegen.</div>'}</div>`}`; })()}
      ${upcoming.length ? (() => { // Anstehend: alles, was für einen späteren Tag geplant ist, nach Tag gruppiert
        const fold = todayFold('upcoming'); let last = '';
        return `<div class="colhead"><button class="linkbtn foldbtn" data-act="today-fold" data-k="upcoming">${fold ? '▸' : '▾'} Anstehend</button><span class="count">${upcoming.length}</span></div>
        ${fold ? '' : `<div class="tasklist upcoming">${upcoming.map(x => { const h = x.date !== last ? `<div class="up-day">${x.date === addDays(t, 1) ? 'Morgen' : `${WD[wdIndex(x.date)]}, ${fmtShort(x.date)}`}<span>${daysUntil(x.date)} T.</span></div>` : ''; last = x.date; return h + taskRow(x); }).join('')}</div>`}`; })() : ''}
      ${done.length ? `<div class="colhead"><button class="linkbtn" data-act="toggle-done-list">${UI.showDone ? '▾' : '▸'} Erledigt (${done.length})</button></div>
        ${UI.showDone ? `<div class="tasklist">${done.map(x => taskRow(x)).join('')}</div>` : ''}` : ''}
    </section>
    <section class="tlcol">
      ${todaySubjectsHtml(t)}
      ${(() => { const k = UI.tlDay && UI.tlDay <= t ? UI.tlDay : t; const [x0, x1] = dayRange(k);
        return `<div class="colhead tl-nav"><span>Tagesverlauf${k !== t ? ` · <b class="tl-day">${fmtRel(k) === 'Gestern' ? 'Gestern' : fmtLong(k)}</b>` : ''}</span>
          <span class="tl-navbtns"><button class="iconbtn sm" data-act="tl-day" data-d="-1" title="Vorheriger Tag – vergangene Zeiten ansehen und korrigieren">${IC.left}</button>${k !== t ? `<button class="linkbtn" data-act="tl-day" data-d="0">Heute</button><button class="iconbtn sm" data-act="tl-day" data-d="1" title="Nächster Tag">${IC.right}</button>` : ''}</span></div>
        ${k !== t ? `<div class="tl-pastinfo">${fmtHd(questHours(x0, x1))} gelernt · Klick auf einen Block, um die Zeit zu ändern oder zu löschen</div>` : ''}
        ${timelineHtml(k)}`; })()}
      <div class="tl-hint">Doppelklick: Zeit eintragen · Klick auf Block: bearbeiten</div>
    </section>
  </div>`;
}

/* ---- Zeitleiste ---- */
/* Spalten für überlappende Blöcke: items = [{id, s, e}] in Minuten → {lane, width} je id */
function laneLayout(items) {
  const lane = {}, width = {};
  let cl = [], lanes = [], cEnd = -Infinity;
  const flush = () => { cl.forEach(id => width[id] = lanes.length); cl = []; lanes = []; };
  items.slice().sort((a, b) => a.s - b.s || b.e - a.e).forEach(it => {
    if (it.s >= cEnd) flush();
    let l = lanes.findIndex(x => x <= it.s); if (l < 0) { l = lanes.length; lanes.push(0); }
    lanes[l] = it.e; lane[it.id] = l; cl.push(it.id); cEnd = Math.max(cEnd, it.e);
  });
  flush();
  return { lane, width };
}
function timelineHtml(k) {
  const [d0, d1] = dayRange(k);
  const sess = allSessions().filter(s => s.start >= d0 && s.start < d1);
  const planned = S.tasks.filter(t => t.date === k && t.time && parseHM(t.time) != null);
  const tts = ttOn(k);
  let sH = 7, eH = 23;
  tts.forEach(e => { sH = Math.min(sH, Math.floor(parseHM(e.start) / 60)); eH = Math.max(eH, Math.ceil(parseHM(e.end) / 60)); });
  sess.forEach(s => { sH = Math.min(sH, Math.floor(minOfDay(s.start) / 60)); eH = Math.max(eH, Math.ceil((minOfDay(s.start) + (s.end - s.start) / 60000) / 60)); });
  planned.forEach(t => { const m = parseHM(t.time); sH = Math.min(sH, Math.floor(m / 60)); eH = Math.max(eH, Math.ceil((m + (+t.estimate || 60)) / 60)); });
  eH = Math.min(24, eH);
  const top = m => (m - sH * 60) / 60 * PX;
  const hours = [];
  for (let h = sH; h <= eH; h++) hours.push(`<div class="tl-hour" style="top:${(h - sH) * PX}px"><span>${pad(h)}:00</span></div>`);
  const blocks = [];
  // Überschneidungen: Blöcke teilen sich den Platz nebeneinander (links getrackte Zeit, rechts Termine + Geplantes)
  const minM = px => px / PX * 60; // Mindesthöhe in Minuten, damit sich auch kurze Blöcke nicht verdecken
  const L = laneLayout(sess.map(s => { const m = minOfDay(s.start); return { id: 's' + s.id, s: m, e: Math.max(m + (s.end - s.start) / 60000, m + minM(16)) }; }));
  const R = laneLayout([
    ...tts.map(e => ({ id: 't' + e.id, s: parseHM(e.start), e: Math.max(parseHM(e.end), parseHM(e.start) + minM(20)) })),
    ...planned.map(t => { const m = parseHM(t.time); return { id: 'p' + t.id, s: m, e: m + Math.max(+t.estimate || 60, minM(20)) }; }),
  ]);
  const pos = (G, id, x0, span) => { const w = span / (G.width[id] || 1); return `left:calc(${x0 + G.lane[id] * w}% + 1px);right:auto;width:calc(${w}% - 4px);`; };
  planned.forEach(t => {
    const q = questById(t.questId), m = parseHM(t.time), dur = +t.estimate || 60;
    blocks.push(`<div class="tl-block planned ${t.done ? 'done' : ''}" data-task="${t.id}" data-act="edit-task" data-id="${t.id}" draggable="true" style="${pos(R, 'p' + t.id, 46, 54)}top:${top(m)}px;height:${Math.max(18, dur / 60 * PX - 2)}px;--c:${q ? q.color : 'var(--faint)'}" title="Geplant: ${esc(t.title)}">
      <b>${esc(t.title)}</b><span>${t.time}–${mToHM(m + dur)}${q ? ' · ' + esc(q.name) : ''}</span></div>`);
  });
  tts.forEach(e => {
    const q = questById(e.questId), m = parseHM(e.start), dur = parseHM(e.end) - m, att = ttAttended(e, k);
    blocks.push(`<div class="tl-block tt ${att ? 'attended' : ''} ${isJob(q) ? 'job' : ''} ${patCls(q)}" data-act="tt-info" data-id="${e.id}" data-d="${k}" style="${pos(R, 't' + e.id, 46, 54)}top:${top(m)}px;height:${Math.max(18, dur / 60 * PX - 2)}px;--c:${q ? q.color : 'var(--faint)'}" title="${esc(ttTitle(e))} · ${e.start}–${e.end}${e.room ? ' · ' + esc(e.room) : ''}${e.person ? ' · ' + esc(e.person) : ''}">
      <b>${att ? '✓ ' : ''}<i class="ttk">${TT_SHORT[e.kind] || ''}</i> ${esc(ttTitle(e))}</b><span>${e.start}–${e.end}${e.room ? ' · ' + esc(e.room) : ''}${e.person ? ' · ' + esc(e.person) : ''}</span></div>`);
  });
  sess.forEach(s => {
    const q = questById(s.questId), m = minOfDay(s.start), dur = (s.end - s.start) / 60000;
    const h = Math.max(14, dur / 60 * PX - 2);
    blocks.push(`<div class="tl-block sess ${s.live ? 'live' : ''} ${patCls(q)}" ${s.live ? 'data-act="go" data-v="focus"' : `data-act="edit-session" data-id="${s.id}"`} style="${pos(L, 's' + s.id, 0.5, 44)}top:${top(m)}px;height:${h}px;--c:${q ? q.color : 'var(--faint)'}" title="${esc(sessionTitle(s))} · ${hm(s.start)}–${hm(s.end)} · ${fmtH(s.end - s.start)}">
      <b>${esc(sessionTitle(s))}</b>${h > 30 ? `<span>${hm(s.start)}–${s.live ? 'jetzt' : hm(s.end)} · ${fmtH(s.end - s.start)}</span>` : ''}</div>`);
  });
  const nowM = minOfDay(Date.now());
  const now = k === today() && nowM >= sH * 60 && nowM <= eH * 60 ? `<div class="tl-now" style="top:${top(nowM)}px"><span>${hm(Date.now())}</span></div>` : '';
  return `<div class="tl-scroll card"><div class="tl dropzone" data-drop="tl:${k}" data-sh="${sH}" style="height:${(eH - sH) * PX}px">${hours.join('')}${blocks.join('')}${now}</div></div>`;
}

/* ---- Woche ---- */
function viewPlan() {
  const t = today(), ws = addDays(weekStart(t), 7 * UI.weekOffset);
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const backlog = S.tasks.filter(x => !x.date && !x.done).sort((a, b) => a.order - b.order);
  const [w0, w1] = weekRange(ws);
  const exp = expectedShare(ws);
  const weekTasks = S.tasks.filter(x => x.date && x.date >= ws && x.date < addDays(ws, 7));
  const qs = activeQuests();
  const goal = weeklyGoalTotal() * 3600000, tr = questHours(w0, w1);
  return `
  <div class="pagehead">
    <div><h1>Woche planen</h1><p class="sub-title">KW ${isoWeek(ws)} · ${fmtShort(ws)} – ${fmtShort(days[6])} ${parseDk(days[6]).getFullYear()}</p></div>
    <div class="head-actions">
      <div class="dayhours"><div><b>${fmtHd(tr)}</b> <span>${goal ? 'von ' + fmtHd(goal) : 'getrackt'}</span></div>${goal ? progressBar(tr, goal, 'var(--hours)', exp) : ''}<small>${fmtEst(plannedMin(weekTasks.filter(x => !x.done)))} noch geplant</small></div>
      <button class="iconbtn" data-act="week" data-d="-1" title="Vorherige Woche (←)">${IC.left}</button>
      <button class="btn" data-act="week" data-d="0">Heute</button>
      <button class="iconbtn" data-act="week" data-d="1" title="Nächste Woche (→)">${IC.right}</button>
    </div>
  </div>
  ${qs.length ? `<div class="plan-sum">${qs.map(q => {
    const h = questTracked(q.id, w0, w1), g = (+q.weeklyGoal || 0) * 3600000;
    const pl = plannedMin(weekTasks.filter(x => x.questId === q.id && !x.done));
    return `<div class="ps" style="--c:${q.color}"><div class="ps-top"><span class="chip" style="--c:${q.color}">${esc(q.name)}</span>${studyBtn(q)}</div>
      <span class="ps-n">${fmtHd(h)}${g ? ' / ' + num(q.weeklyGoal) + ' h' : ''}${pl ? ` · <span title="Noch geplant">+${fmtEst(pl)} geplant</span>` : ''}</span>
      ${g ? progressBar(h, g, q.color, exp, q) : ''}</div>`;
  }).join('')}</div>` : ''}
  <div class="plan-wrap"><div class="plan">
    <div class="pcol backlog dropzone" data-drop="backlog">
      <div class="phead"><span><b>Ungeplant</b></span><span class="h">${backlog.length}</span></div>
      ${quickAdd('backlog', '', '', 'Irgendwann …')}
      <div class="tasklist">${backlog.map(x => taskRow(x)).join('')}</div>
    </div>
    ${days.map(d => {
      const [a, b] = dayRange(d);
      const h = questHours(a, b);
      const list = tasksOn(d), pl = plannedMin(list.filter(x => !x.done));
      return `<div class="pcol dropzone ${d === t ? 'is-today' : ''} ${d < t ? 'past' : ''}" data-drop="${d}">
        <div class="phead"><span><b>${WD[wdIndex(d)]}</b> <span class="d">${parseDk(d).getDate()}</span></span><button class="linkbtn" data-act="open-day" data-d="${d}" title="Tagesansicht">›</button></div>
        ${ttOn(d).map(e => { const q = questById(e.questId); return `<button class="ptt ${ttAttended(e, d) ? 'attended' : ''} ${isJob(q) ? 'job' : ''} ${patCls(q)}" data-act="tt-info" data-id="${e.id}" data-d="${d}" style="--c:${q ? q.color : 'var(--faint)'}" title="${esc(ttTitle(e))}${e.room ? ' · ' + esc(e.room) : ''}${e.person ? ' · ' + esc(e.person) : ''}"><span class="ptt-t">${e.start}</span> <i class="ttk">${TT_SHORT[e.kind] || ''}</i> ${esc(ttTitle(e))}${e.room ? `<small>${esc(e.room)}</small>` : ''}</button>`; }).join('')}
        ${exams().filter(x => x.date === d).sort(examSort).map(x => { const q = questById(x.questId); return `<button class="pexam" data-act="exam-edit" data-id="${x.id}" style="--c:${q ? q.color : 'var(--faint)'}" title="${esc(examName(x))}${x.room ? ' · ' + esc(x.room) : ''}"><span class="pexam-k">${esc(EXAM_KINDS[x.kind] || 'Klausur')}</span> ${q ? esc(q.name) : esc(x.title || '')}${x.time ? `<small>${examTime(x)}${x.room ? ' · ' + esc(x.room) : ''}</small>` : x.room ? `<small>${esc(x.room)}</small>` : ''}</button>`; }).join('')}
        ${S.tasks.filter(x => x.deadline === d).map(x => { const q = questById(x.questId); return `<button class="pdl ${x.done ? 'done' : ''}" data-act="edit-task" data-id="${x.id}" style="--c:${q ? q.color : 'var(--faint)'}" title="Deadline: ${esc(x.title)}">⚑ ${esc(x.title)}</button>`; }).join('')}
        ${quickAdd('d' + d, d, '', 'Aufgabe …')}
        <div class="tasklist">${list.map(x => taskRow(x)).join('')}</div>
        <div class="pfoot">${pl ? `<span>${fmtEst(pl)} geplant</span>` : '<span></span>'}${h >= 60000 ? `<span class="hrs">${fmtHd(h)}</span>` : ''}</div>
      </div>`;
    }).join('')}
  </div></div>`;
}

/* ---------------- Klausuren ---------------- */
const EXAM_KINDS = { klausur: 'Klausur', midterm: 'Midterm', wiederholung: 'Wiederholung', muendlich: 'Mündlich', sonstiges: 'Sonstiges' };
const exams = () => (S.exams = S.exams || []);
const examById = id => exams().find(x => x.id === id);
const examSort = (a, b) => (a.date + (a.time || '')) < (b.date + (b.time || '')) ? -1 : 1;
const examsOf = qid => exams().filter(x => x.questId === qid).sort(examSort);
const isMainExam = x => x.kind === 'klausur' || x.kind === 'muendlich' || x.kind === 'wiederholung';
/* Prüfungstermin fürs Pensum: nächste anstehende Hauptklausur (Midterms zählen nicht) */
function questExamDate(q) { const t = today(); const up = examsOf(q.id).filter(x => isMainExam(x) && x.date >= t); return up.length ? up[0].date : null; }
const nextExamOf = q => { const t = today(); return examsOf(q.id).find(x => x.date >= t) || null; };
function examCountdown(x) {
  const d = daysUntil(x.date);
  if (d === 0) return 'heute'; if (d === 1) return 'morgen'; if (d === -1) return 'gestern';
  return d > 0 ? `in ${d} Tagen` : `vor ${-d} Tagen`;
}
const examName = x => { const q = questById(x.questId); return (x.title || EXAM_KINDS[x.kind] || 'Klausur') + (q ? ' ' + q.name : ''); };
const examTime = x => x.time ? x.time + (x.duration ? '–' + mToHM(parseHM(x.time) + +x.duration) : '') : '';
/* Heute: Countdown zur nächsten Klausur (inkl. Midterms) */
function examCountdownHtml() {
  const t = today(), up = exams().filter(x => x.date >= t).sort(examSort);
  if (!up.length) return '';
  const x = up[0], q = questById(x.questId), d = daysUntil(x.date);
  const big = d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d;
  const more = up.slice(1, 3).map(y => { const qq = questById(y.questId); return `${qq ? esc(qq.name.replace(/^\w+ - /, '')) : esc(y.title || 'Klausur')} ${daysUntil(y.date)} T.`; }).join(' · ');
  return `<button class="examcd ${d <= 7 ? 'soon' : ''}" data-act="exam-edit" data-id="${x.id}" style="--c:${q ? q.color : 'var(--faint)'}" title="Klicken für Details · alle Klausuren mit K">
    <span class="ecd-n">${big}</span>${typeof big === 'number' ? '<span class="ecd-u">Tage</span>' : ''}
    <span class="ecd-t"><span class="ecd-l">Nächste ${esc(EXAM_KINDS[x.kind] || 'Klausur')}</span><b>${q ? esc(q.name) : esc(x.title || 'Klausur')}</b><small>${WD[wdIndex(x.date)]} ${fmtShort(x.date)}${x.time ? ' · ' + examTime(x) : ''}${more ? ` · danach: ${more}` : ''}</small></span></button>`;
}
function examCard(x) {
  const q = questById(x.questId), d = daysUntil(x.date), dt = parseDk(x.date);
  const right = d >= 0
    ? `<b class="ex-cd">${d === 0 ? 'Heute' : d === 1 ? 'Morgen' : d}</b>${d > 1 ? '<small>Tage</small>' : ''}`
    : x.grade ? `<b class="ex-grade">${esc(x.grade)}</b><small>Note</small>` : '<small class="muted">Note eintragen</small>';
  return `<div class="card exam-card ${d < 0 ? 'past' : ''} ${d >= 0 && d <= 7 ? 'soon' : ''}" data-act="exam-edit" data-id="${x.id}" style="--c:${q ? q.color : 'var(--faint)'}" title="Klicken zum Bearbeiten">
    <div class="ex-date"><span>${WD[wdIndex(x.date)]}</span><b>${dt.getDate()}</b><span>${MONS[dt.getMonth()]} ${dt.getFullYear()}</span></div>
    <div class="ex-body">
      <div class="ex-top">${q ? `<span class="chip" style="--c:${q.color};color:var(--text)">${esc(q.name)}</span>` : '<span class="chip">Ohne Fach</span>'}<span class="ex-kind ex-k-${x.kind}">${esc(x.title || EXAM_KINDS[x.kind] || 'Klausur')}</span></div>
      <div class="ex-meta">${x.time ? `<b>${examTime(x)}</b>${x.duration ? ` <span class="muted">(${fmtEst(+x.duration)})</span>` : ''}` : '<span class="muted">Uhrzeit noch offen</span>'}${x.room ? ` · ${esc(x.room)}` : ''}</div>
      ${x.note ? `<div class="ex-note">${esc(x.note)}</div>` : ''}
    </div>
    <div class="ex-right">${right}</div>
  </div>`;
}
function viewExams() {
  const t = today(), all = exams().slice().sort(examSort);
  const up = all.filter(x => x.date >= t), past = all.filter(x => x.date < t).reverse();
  const grades = past.map(x => parseFloat(String(x.grade || '').replace(',', '.'))).filter(n => n >= 1 && n <= 5);
  const avg = grades.length ? grades.reduce((a, b) => a + b, 0) / grades.length : null;
  return `
  <div class="pagehead"><div><h1>Klausuren</h1><p class="sub-title">${up.length ? `${up.length} anstehend · nächste ${examCountdown(up[0])}: ${esc(examName(up[0]))}` : 'Keine anstehenden Klausuren'}</p></div>
    <div class="head-actions"><button class="btn" data-act="tum-import" title="„Meine Prüfungen“ aus TUMonline einfügen">Aus TUMonline einfügen</button><button class="btn primary" data-act="exam-new">${IC.plus} Neue Klausur <kbd>N</kbd></button></div></div>
  ${up.length ? `<div class="exam-list">${up.map(examCard).join('')}</div>`
    : `<div class="card hero-empty"><h2>Trag deine Klausuren ein</h2><p>Mit Datum, Uhrzeit und Raum, auch Midterms und Wiederholungen. Die Hauptklausur eines Fachs nutzt Questbuch automatisch fürs Semester-Pensum.</p><button class="btn primary" data-act="exam-new">${IC.plus} Erste Klausur eintragen</button></div>`}
  ${past.length ? `<div class="colhead" style="margin-top:24px"><span>Vergangen</span>${avg ? `<span class="count">Ø Note ${num(avg, 1)} (${grades.length})</span>` : ''}</div><div class="exam-list past">${past.map(examCard).join('')}</div>` : ''}`;
}
function openExamModal(x, def = {}) {
  const v = x || { kind: def.kind || 'klausur', questId: def.questId || null, date: '', time: '', duration: '', room: '', note: '', grade: '', title: '' };
  openModal(`<form class="modal" id="examForm">
    <h3>${x ? 'Klausur bearbeiten' : 'Neue Klausur'}</h3>
    <div class="row">
      <label>Fach<select class="field" name="quest">${questOptions(v.questId)}</select></label>
      <label>Art<select class="field" name="kind">${Object.entries(EXAM_KINDS).map(([k, l]) => `<option value="${k}" ${v.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    </div>
    <label>Bezeichnung (optional)<input class="field" name="title" autocomplete="off" value="${esc(v.title || '')}" placeholder="z. B. Midterm 1, Endterm, Probeklausur"></label>
    <div class="row">
      <label>Datum<input class="field" type="date" name="date" value="${v.date || ''}" required></label>
      <label>Uhrzeit<input class="field" type="time" name="time" value="${v.time || ''}"></label>
      <label>Dauer (min)<input class="field" type="number" min="0" step="5" name="duration" value="${v.duration || ''}" placeholder="z. B. 90"></label>
    </div>
    <div class="row">
      <label>Raum<input class="field" name="room" autocomplete="off" value="${esc(v.room || '')}" placeholder="z. B. MW 2001, Audimax"></label>
      <label>Note<input class="field" name="grade" autocomplete="off" value="${esc(v.grade || '')}" placeholder="nach der Klausur, z. B. 1,7"></label>
    </div>
    <label>Notiz / Hilfsmittel<textarea class="field" name="note" placeholder="z. B. 1 DIN-A4-Blatt erlaubt, Kapitel 1–6">${esc(v.note || '')}</textarea></label>
    <div class="hint js-exam-hint"></div>
    <div class="actions">${x ? '<button type="button" class="btn ghost danger" data-del>Löschen</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern <kbd>↵</kbd></button></div>
  </form>`, 'exam', () => {
    const f = $('#examForm');
    (x ? f.date : f.quest).focus();
    f.querySelector('[data-close]').onclick = closeModal;
    const hint = () => { const k = f.kind.value; $('.js-exam-hint', f).textContent = k === 'midterm' || k === 'sonstiges' ? 'Midterms erscheinen in Woche und Fächern, zählen aber nicht als Prüfungstermin fürs Pensum.' : 'Die nächste anstehende Klausur eines Fachs ist sein Prüfungstermin: Bis dahin rechnet das Semester-Pensum.'; };
    f.kind.onchange = hint; hint();
    const del = f.querySelector('[data-del]');
    if (del) del.onclick = () => { closeModal(); snapshot('Klausur gelöscht'); S.exams = exams().filter(e => e.id !== x.id); save(); render(); };
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!f.date.value) { f.date.focus(); return; }
      const data = { questId: f.quest.value && f.quest.value !== '__new' ? f.quest.value : null, kind: f.kind.value, title: f.title.value.trim(), date: f.date.value, time: f.time.value || '', duration: +f.duration.value || 0, room: f.room.value.trim(), grade: f.grade.value.trim(), note: f.note.value.trim() };
      if (x) Object.assign(x, data); else exams().push({ id: uid(), createdAt: Date.now(), ...data });
      closeModal(); commit(); toast(x ? 'Klausur gespeichert' : `${EXAM_KINDS[data.kind]} eingetragen · ${examCountdown(data)}`);
    });
  });
}

/* ---- Import aus TUMonline („Meine Prüfungen“ kopieren und einfügen) ---- */
const MON_IDX = { jan: 0, feb: 1, mär: 2, mar: 2, apr: 3, mai: 4, jun: 5, jul: 6, aug: 7, sep: 8, okt: 9, nov: 10, dez: 11 };
const shortRoom = l => l.replace(/\s*\([\d.A-Z]+\)\s*$/, '').replace(/\s+/g, ' ').trim();
/* Je nach Kopierweg kommen Links als Markdown „[Text](URL)“ an: nur den Text behalten */
const unlinkMd = l => l.replace(/\[((?:\\.|[^\]\\])*)\]\([^)]*\)/g, ' $1 ').replace(/\\([[\]])/g, '$1').replace(/\s+/g, ' ').trim();
/* TUMonline ändert das Layout gelegentlich: Nummer und Titel sowie Tag und Monat stehen mal in einer, mal in zwei Zeilen */
function parseTumExams(text) {
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim());
  const out = []; let cur = null;
  const flush = () => { if (cur && cur.date) out.push(cur); cur = null; };
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].replace(/^\*\s*/, ''), l = unlinkMd(raw);
    if (/^(Modulprüfung|Prüfung|Wiederholungsprüfung|Modulteilprüfung)\b/i.test(l)) { flush(); cur = { kindHint: l, rooms: [], extra: [] }; continue; }
    if (!cur) continue;
    let m;
    if (!cur.date) {
      if (!l) continue;
      if (/^\d{1,2}\.?$/.test(l)) { cur.day = parseInt(l, 10); continue; }
      if ((m = l.match(/^(?:(\d{1,2})\.?\s*)?([A-Za-zä]{3})[a-zä]*\.?\s+(\d{4})$/i)) && MON_IDX[m[2].toLowerCase()] != null && (m[1] || cur.day)) {
        cur.date = `${m[3]}-${pad(MON_IDX[m[2].toLowerCase()] + 1)}-${pad(+(m[1] || cur.day))}`; continue;
      }
      let title = l;
      if (!cur.code && (m = l.match(/^([A-Za-z]{2,4}\d{3,7})(?!\d)\s*(.*)$/))) { cur.code = m[1].toUpperCase(); title = m[2]; }
      title = title.replace(/(^|\s+)\d{4}\s*[WS]$/, '').trim(); // Semester „2026 W“ abschneiden
      if (!cur.course && title && (cur.code || raw.startsWith('['))) cur.course = title;
      continue;
    }
    if (cur.date && !cur.time && (m = l.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/))) {
      cur.time = mToHM(parseHM(m[1])); cur.duration = parseHM(m[2]) - parseHM(m[1]); cur.inRooms = true; continue;
    }
    if (cur.inRooms) {
      if (/^Prüfer|^Berechtigte|^Organisation/i.test(l)) { cur.inRooms = false; }
      else if (l && !/ort noch nicht festgelegt/i.test(l)) { cur.rooms.push(shortRoom(l)); continue; }
      else continue;
    }
    if (/^Abmeldung bis:?$/i.test(l)) { cur.abNext = true; continue; } // Datum steht in der nächsten Zeile
    if ((m = l.match(cur.abNext ? /^([\d.]+)/ : /^Abmeldung bis:?\s*([\d.]+)/i))) { cur.abmeldung = m[1]; cur.abNext = false; continue; }
    if (/^Bereits angemeldet/i.test(l)) { cur.registered = true; continue; }
    if (/Zur Prüfungsabmeldung/i.test(l)) { cur.tail = true; continue; }
    if (cur.tail && l && !/^\[|^Studium|^Studienplan/i.test(raw)) cur.extra.push(l.replace(/"/g, ''));
  }
  flush();
  return out.map(c => {
    const extra = c.extra.join(' · ');
    const kind = /midterm/i.test(extra) ? 'midterm' : /wiederhol/i.test(c.kindHint || '') ? 'wiederholung' : 'klausur';
    const ort = extra.match(/Ort:\s*(.+?)(?:\s+Bearbeitungszeit|$)/i);
    const room = ort ? ort[1].trim() : c.rooms.length === 1 ? c.rooms[0] : c.rooms.length ? 'Hörsaal laut TUMonline-Zuteilung' : '';
    const noteParts = [];
    const bz = extra.match(/Bearbeitungszeit:?\s*(\d+)\s*min/i); if (bz) noteParts.push(`Bearbeitungszeit ${bz[1]} min`);
    const rest = extra.replace(/Midterm-Prüfung/i, '').replace(/Ort:\s*.+?(?=\s+Bearbeitungszeit|$)/i, '').replace(/Bearbeitungszeit:?\s*\d+\s*min/i, '').replace(/\s*·\s*$/, '').trim();
    if (rest) noteParts.push(rest);
    if (!ort && c.rooms.length > 1) noteParts.push('Mögliche Hörsäle: ' + c.rooms.join(' · '));
    if (c.registered || c.abmeldung) noteParts.push([c.registered ? 'Angemeldet ✓' : '', c.abmeldung ? `Abmeldung bis ${c.abmeldung}` : ''].filter(Boolean).join(' · '));
    return { code: c.code || '', course: c.course || '', kind, date: c.date, time: c.time || '', duration: c.duration || 0, room, note: noteParts.join('\n'), grade: '', title: kind === 'midterm' ? 'Midterm' : '' };
  });
}
/* Passendes Fach finden: Wortüberlappung zwischen TUMonline-Titel und Fachname/Kürzel */
function matchQuestForCourse(course) {
  const qs = studyQuests().concat(jobQuests());
  const words = s => new Set(s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 3));
  const cw = words(course); let best = null, score = 0;
  qs.forEach(x => { const n = [...words(x.name)].filter(w => cw.has(w)).length; if (n > score) { score = n; best = x; } });
  return score ? best : null;
}
/* Eintragen ohne Dubletten: gleiches Fach + Datum → aktualisieren; Platzhalter-Klausur ohne Uhrzeit → ersetzen */
function upsertExam(e) {
  const list = exams();
  let x = list.find(y => y.questId === e.questId && y.date === e.date && (y.kind === e.kind || !y.time));
  if (!x && e.kind === 'klausur' && e.questId) x = list.find(y => y.questId === e.questId && y.kind === 'klausur' && !y.time && !y.room);
  if (x) {
    const own = x.note && e.note && !x.note.includes(e.note) && !e.note.includes(x.note) ? x.note : '';
    Object.keys(e).forEach(k => { if (e[k] !== '' && e[k] != null && k !== 'grade') x[k] = e[k]; });
    if (own) x.note = own + '\n' + x.note; // eigene Notiz behalten
    return 'updated';
  }
  list.push({ id: uid(), createdAt: Date.now(), ...e }); return 'added';
}
function openTumImport() {
  openModal(`<div class="modal wide" id="tumImp"><h3>Klausuren aus TUMonline übernehmen</h3>
    <p class="hint" style="margin:-4px 0 10px">In TUMonline unter <b>Prüfungen → Meine Prüfungen</b> alles markieren (Strg+A), kopieren (Strg+C) und hier einfügen.</p>
    <textarea class="field js-tum-text" rows="7" placeholder="Hier einfügen …"></textarea>
    <div class="js-tum-prev"></div>
    <div class="actions"><span class="grow"></span><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary js-tum-go" disabled>Übernehmen</button></div></div>`, 'tumimport', ov => {
    const ta = $('.js-tum-text', ov), prev = $('.js-tum-prev', ov), goBtn = $('.js-tum-go', ov);
    let rows = [];
    ov.querySelector('[data-close]').onclick = closeModal;
    const show = () => {
      rows = parseTumExams(ta.value).map(r => ({ ...r, questId: (matchQuestForCourse(r.course) || {}).id || '' }));
      goBtn.disabled = !rows.length; goBtn.textContent = rows.length ? `${rows.length} übernehmen` : 'Übernehmen';
      prev.innerHTML = !ta.value.trim() ? '' : rows.length ? `<table class="qtable tum-prev">${rows.map((r, i) => `<tr>
        <td><b>${fmtShort(r.date)}</b> ${r.time}<br><small class="muted">${esc(r.code)} ${esc(r.course)}</small></td>
        <td><select class="field sm" data-i="${i}" data-f="questId"><option value="">– kein Fach –</option>${activeQuests().map(q => `<option value="${q.id}" ${q.id === r.questId ? 'selected' : ''}>${esc(q.name)}</option>`).join('')}</select></td>
        <td><select class="field sm" data-i="${i}" data-f="kind">${Object.entries(EXAM_KINDS).map(([k, l]) => `<option value="${k}" ${k === r.kind ? 'selected' : ''}>${l}</option>`).join('')}</select></td></tr>`).join('')}</table>`
        : '<div class="empty">Keine Prüfungen erkannt. Hast du die ganze Seite „Meine Prüfungen“ kopiert?</div>';
      $$('select[data-i]', prev).forEach(s => s.onchange = () => { rows[+s.dataset.i][s.dataset.f] = s.value; });
    };
    ta.oninput = show; ta.focus();
    goBtn.onclick = () => {
      let add = 0, upd = 0;
      rows.forEach(r => { const { code, course, ...e } = r; if (!e.questId) { e.questId = null; e.title = e.title || course; } (upsertExam(e) === 'added' ? add++ : upd++); });
      closeModal(); commit(); toast(`${add} Klausuren eingetragen${upd ? `, ${upd} aktualisiert` : ''}`);
    };
  });
}

/* ---------------- Meine Daten: alles einsehen und exportieren ---------------- */
function downloadFile(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
const csvCell = x => { x = String(x ?? ''); return /[;"\n\r]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x; };
const fmtDT = ms => ms ? `${fmtDateDE(ms)} ${hm(ms)}` : '';
const qName = id => { const q = questById(id); return q ? q.name : ''; };
/* Jede Tabelle: Spaltenköpfe + Zeilen (Text) – dieselben Daten für Ansicht und CSV */
const DATA_TABLES = {
  quests: { label: 'Fächer', rows: () => [['Name', 'Art', 'Kürzel', 'Wochenziel (h)', 'ECTS', 'Farbe', 'Design', 'Archiviert', 'Stunden gesamt', 'Notiz'],
    ...S.quests.map(q => [q.name, isJob(q) ? 'Tutor-Job' : 'Lernfach', tagList(q), q.weeklyGoal || '', q.ects || '', q.color, PATTERNS[questPattern(q)], q.archived ? 'ja' : '', fmtDec(questTracked(q.id)), q.description || ''])] },
  tasks: { label: 'Aufgaben', rows: () => [['Titel', 'Fach', 'Geplant für', 'Uhrzeit', 'Deadline', 'Schätzung (min)', 'Erledigt', 'Erledigt am', 'Getrackt (h)', 'Notizen'],
    ...S.tasks.slice().sort((a, b) => (b.date || '') < (a.date || '') ? -1 : 1).map(t => [t.title, qName(t.questId), t.date ? fmtDateDE(parseDk(t.date).getTime()) : 'ungeplant', t.time || '', t.deadline ? fmtDateDE(parseDk(t.deadline).getTime()) : '', t.estimate || '', t.done ? 'ja' : '', fmtDT(t.doneAt), taskTotal(t.id) ? fmtDec(taskTotal(t.id)) : '', t.notes || ''])] },
  sessions: { label: 'Zeiten', rows: () => [['Datum', 'Von', 'Bis', 'Dauer (h:mm)', 'Stunden', 'Fach', 'Tätigkeit', 'Quelle'],
    ...S.sessions.slice().sort((a, b) => b.start - a.start).map(s => [fmtDateDE(s.start), hm(s.start), hm(s.end), fmtHMM(s.end - s.start), fmtDec(s.end - s.start), qName(s.questId), sessionTitle(s), s.ttId ? 'Stundenplan (besucht)' : s.manual ? 'nachgetragen' : 'Timer'])] },
  timetable: { label: 'Stundenplan', rows: () => [['Wochentag', 'Von', 'Bis', 'Art', 'Fach', 'Titel', 'Raum', 'Person', 'Notiz'],
    ...S.timetable.slice().sort((a, b) => a.weekday - b.weekday || (a.start < b.start ? -1 : 1)).map(e => [WDL[e.weekday], e.start, e.end, TT_KINDS[e.kind] || '', qName(e.questId), e.title || '', e.room || '', e.person || '', e.note || ''])] },
  exams: { label: 'Klausuren', rows: () => [['Datum', 'Uhrzeit', 'Dauer (min)', 'Fach', 'Art', 'Bezeichnung', 'Raum', 'Note', 'Notiz'],
    ...exams().slice().sort(examSort).map(x => [fmtDateDE(parseDk(x.date).getTime()), x.time || '', x.duration || '', qName(x.questId), EXAM_KINDS[x.kind] || '', x.title || '', x.room || '', x.grade || '', x.note || ''])] },
};
function viewData() {
  const tab = DATA_TABLES[UI.dataTab] ? UI.dataTab : 'sessions';
  const rows = DATA_TABLES[tab].rows(), head = rows[0], body = rows.slice(1);
  const LIMIT = 400, kb = Math.round(JSON.stringify(S).length / 1024);
  const last = S.settings.lastBackup, lastD = last ? Math.floor((Date.now() - last) / 864e5) : null;
  const totalH = tracked(() => true);
  return `
  <div class="pagehead"><div><h1>Meine Daten</h1><p class="sub-title">Alles, was Questbuch über dich gespeichert hat – einsehen, exportieren, sichern.</p></div>
    <div class="head-actions"><button class="btn primary" data-act="data-backup">Alles sichern (JSON)</button></div></div>
  <div class="card data-where">
    <b>Wo liegen die Daten?</b>
    <p>Questbuch speichert alles lokal auf diesem PC im Browser-Speicher des eigenen Edge-Profils (<code>%USERPROFILE%\\Questbuch\\Profil</code>). Dieser Ordner ist Edges interne Datenbank und nicht zum Lesen gedacht – deshalb gibt es diese Seite. Der Programmcode (Ordner <code>app</code>) enthält <b>keine</b> persönlichen Daten.</p>
    <p class="${lastD == null || lastD > 14 ? 'warn' : 'muted'}">Letzte Sicherung: ${last ? `${fmtDateDE(last)} (${lastD === 0 ? 'heute' : 'vor ' + lastD + ' Tagen'})` : 'noch nie'} · Datenmenge ${kb} KB · Sicherungen landen im Ordner „Downloads“ und lassen sich unter ⚙ → Importieren wiederherstellen.</p>
  </div>
  <div class="data-kpis">
    ${Object.entries(DATA_TABLES).map(([k, t]) => `<button class="card data-kpi ${k === tab ? 'on' : ''}" data-act="data-tab" data-t="${k}"><span>${t.label}</span><b>${t.rows().length - 1}</b>${k === 'sessions' ? `<small>${fmtHd(totalH)} gesamt</small>` : ''}</button>`).join('')}
  </div>
  <div class="card data-table-card">
    <div class="joblog-head"><div class="cardhead" style="margin:0">${DATA_TABLES[tab].label} · ${body.length} ${body.length === 1 ? 'Eintrag' : 'Einträge'}</div><span class="grow"></span>
      <button class="btn" data-act="data-csv" data-t="${tab}">Als Excel-Tabelle (CSV)</button></div>
    ${body.length ? `<div class="data-scroll"><table class="qtable data-table"><thead><tr>${head.map(h => `<td>${esc(h)}</td>`).join('')}</tr></thead>
      <tbody>${body.slice(0, LIMIT).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      ${body.length > LIMIT ? `<div class="hint" style="margin-top:8px">Angezeigt: die neuesten ${LIMIT}. Die CSV enthält alle ${body.length}.</div>` : ''}` : '<div class="empty">Noch keine Einträge.</div>'}
  </div>`;
}
function dataCsv(tab) {
  const rows = DATA_TABLES[tab].rows();
  downloadFile(`Questbuch-${DATA_TABLES[tab].label}-${today()}.csv`, '﻿' + rows.map(r => r.map(csvCell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
  toast('CSV gespeichert (Downloads) – öffnet sich in Excel');
}

/* ---------------- Sync über ein privates GitHub-Repo ----------------
   Die Daten liegen als eine JSON-Datei im Repo. Jedes Gerät merkt sich den zuletzt
   synchronisierten Stand („Basis“) und führt per Drei-Wege-Merge zusammen:
   nur lokal geändert → lokal, nur entfernt geändert → entfernt, beides → lokal gewinnt.
   Zugangsdaten und Basis bleiben nur auf diesem Gerät (nicht in den synchronisierten Daten). */
const SYNC_KEY = 'questbuch.sync', BASE_KEY = 'questbuch.syncbase';
const SYNC_COLLS = ['quests', 'tasks', 'sessions', 'timetable', 'exams'];
const SY = { cfg: null, state: 'off', last: 0, err: '', running: false, again: false, timer: null };
try { SY.cfg = JSON.parse(localStorage.getItem(SYNC_KEY) || 'null'); } catch (e) { SY.cfg = null; }
if (SY.cfg) SY.state = 'idle';

const jeq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x));
/* Einzelwert: hat sich lokal etwas gegenüber der Basis geändert, gewinnt lokal – sonst der entfernte Stand */
function pick3(hasBase, b, l, r) {
  if (!hasBase) return r !== undefined ? r : l;
  return jeq(l, b) ? (r !== undefined ? r : l) : l;
}
/* Ein Eintrag, auf beiden Geräten vorhanden: pro Feld gewinnt, wer es geändert hat.
   So geht z. B. „abgehakt“ von Gerät A nicht verloren, wenn Gerät B dieselbe Aufgabe
   automatisch auf heute verschoben hat. Nur wenn beide dasselbe Feld ändern, gewinnt lokal. */
function mergeRecord(B, L, R) {
  if (jeq(L, B)) return R;
  if (jeq(R, B)) return L;
  const out = {}, keys = new Set([...Object.keys(B), ...Object.keys(L), ...Object.keys(R)]);
  keys.forEach(k => {
    const v = jeq(L[k], B[k]) ? R[k] : L[k];
    if (v !== undefined) out[k] = v;
  });
  return out;
}
function mergeColl(base, local, remote) {
  const lm = new Map((local || []).map(x => [x.id, x])), rm = new Map((remote || []).map(x => [x.id, x]));
  const bm = base ? new Map(base.map(x => [x.id, x])) : null, out = [];
  const decide = id => {
    const L = lm.get(id), R = rm.get(id);
    if (!bm) return R || L;                                   // erster Abgleich: alles vereinigen
    const B = bm.get(id);
    if (L && R) return B ? mergeRecord(B, L, R) : R;          // beide da: Feld für Feld zusammenführen
    if (L) return B ? (jeq(L, B) ? null : L) : L;             // entfernt gelöscht? nur löschen, wenn lokal unverändert
    return B ? (jeq(R, B) ? null : R) : R;                    // lokal gelöscht? nur löschen, wenn entfernt unverändert
  };
  const seen = new Set();
  [...lm.keys(), ...rm.keys()].forEach(id => { if (seen.has(id)) return; seen.add(id); const v = decide(id); if (v) out.push(clone(v)); });
  return out;
}
function mergeObj(base, local, remote) {
  const out = {}, keys = new Set([...Object.keys(local || {}), ...Object.keys(remote || {})]);
  keys.forEach(k => { const v = pick3(!!base, base ? base[k] : undefined, (local || {})[k], (remote || {})[k]); if (v !== undefined) out[k] = clone(v); });
  return out;
}
function merge3(base, local, remote) {
  const out = {}, keys = new Set([...Object.keys(local), ...Object.keys(remote)]);
  keys.forEach(k => {
    if (SYNC_COLLS.includes(k)) out[k] = mergeColl(base && base[k], local[k], remote[k]);
    else if (k === 'settings') out[k] = mergeObj(base && base.settings, local.settings, remote.settings);
    else if (k === 'migrations') out[k] = Object.assign({}, remote[k], local[k]);
    else if (k === 'ttSkip') out[k] = [...new Set([...(remote[k] || []), ...(local[k] || [])])];
    else { const v = pick3(!!base, base ? base[k] : undefined, local[k], remote[k]); if (v !== undefined) out[k] = clone(v); }
  });
  return out;
}
/* GitHub-Contents-API */
const b64enc = str => { const by = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(bin); };
const b64dec = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
const ghHdr = (cfg, accept = 'application/vnd.github+json') => ({ Authorization: `Bearer ${cfg.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' });
const ghUrl = cfg => `https://api.github.com/repos/${cfg.repo}/contents/${encodeURIComponent(cfg.path || 'questbuch-daten.json')}`;
function ghError(status) {
  if (status === 401) return 'Token ungültig oder abgelaufen';
  if (status === 403) return 'Kein Zugriff (Token-Rechte prüfen: Contents → Read and write)';
  if (status === 404) return 'Repo nicht gefunden oder Token hat keinen Zugriff darauf';
  return 'GitHub-Fehler ' + status;
}
async function ghGet(cfg) {
  const r = await fetch(ghUrl(cfg), { headers: ghHdr(cfg), cache: 'no-store' });
  if (r.status === 404) return { data: null, sha: null };
  if (!r.ok) throw new Error(ghError(r.status));
  const j = await r.json();
  let txt = j.content && j.encoding === 'base64' ? b64dec(j.content) : null;
  if (txt == null) { // größer als 1 MB: Inhalt separat als Rohdaten holen
    const r2 = await fetch(ghUrl(cfg), { headers: ghHdr(cfg, 'application/vnd.github.raw'), cache: 'no-store' });
    if (!r2.ok) throw new Error(ghError(r2.status));
    txt = await r2.text();
  }
  return { data: JSON.parse(txt), sha: j.sha };
}
async function ghPut(cfg, str, sha) {
  const body = { message: `Sync von ${cfg.device || 'Gerät'}`, content: b64enc(str) };
  if (sha) body.sha = sha;
  const r = await fetch(ghUrl(cfg), { method: 'PUT', headers: { ...ghHdr(cfg), 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 409 || r.status === 422) return false; // inzwischen von einem anderen Gerät geändert → neu zusammenführen
  if (!r.ok) throw new Error(ghError(r.status));
  return true;
}
function normalizeState() {
  S = Object.assign(defaults(), S);
  S.settings = Object.assign(defaults().settings, S.settings || {});
  SYNC_COLLS.forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
}
function setSyncState(state, err = '') { SY.state = state; SY.err = err; renderSyncPill(); }
async function syncNow(manual = false) {
  const cfg = SY.cfg; if (!cfg) return;
  if (SY.running) { SY.again = true; return; }
  if (UI.modal || UI.drag) { scheduleSync(5000); return; } // nicht mitten in einer Bearbeitung austauschen
  clearTimeout(SY.timer); SY.running = true; setSyncState('syncing');
  try {
    let done = false;
    for (let attempt = 0; attempt < 4 && !done; attempt++) {
      const before = JSON.stringify(S);
      const { data: remote, sha } = await ghGet(cfg);
      if (UI.modal || UI.drag || JSON.stringify(S) !== before) { if (attempt < 3) continue; scheduleSync(5000); break; }
      let base = null; try { base = JSON.parse(localStorage.getItem(BASE_KEY) || 'null'); } catch (e) { }
      const local = JSON.parse(before);
      const merged = remote ? merge3(base, local, remote) : local;
      const mStr = JSON.stringify(merged);
      if (mStr !== before) {
        SY.applying = true; S = merged; normalizeState(); save(); SY.applying = false;
        if (!busy()) render(); else UI.needRender = true;
      }
      const out = JSON.stringify(S);
      if (!remote || out !== JSON.stringify(remote)) { if (!(await ghPut(cfg, out, sha))) continue; }
      try { localStorage.setItem(BASE_KEY, out); } catch (e) { }
      SY.last = Date.now(); done = true; setSyncState('ok');
      if (manual) toast('Synchronisiert ✓');
    }
    if (!done && SY.state === 'syncing') setSyncState('idle');
  } catch (e) {
    setSyncState(navigator.onLine === false || e instanceof TypeError ? 'offline' : 'error', e.message || String(e));
    if (manual) toast('Sync fehlgeschlagen: ' + (SY.err || 'keine Verbindung'));
    scheduleSync(60000);
  }
  SY.running = false;
  if (SY.again) { SY.again = false; scheduleSync(1500); }
}
function scheduleSync(ms = 20000) {
  if (!SY.cfg) return;
  clearTimeout(SY.timer); SY.timer = setTimeout(() => syncNow(), ms);
  if (SY.state === 'ok') { SY.state = 'pending'; renderSyncPill(); }
}
function renderSyncPill() {
  const el = $('#syncpill'); if (!el) return;
  if (!SY.cfg) { el.hidden = true; return; }
  el.hidden = false;
  const ago = SY.last ? Math.round((Date.now() - SY.last) / 60000) : null;
  const map = {
    ok: ['ok', '✓', `Synchronisiert${ago != null ? (ago < 1 ? ' gerade eben' : ` vor ${ago} min`) : ''}`],
    pending: ['pending', '•', 'Änderungen werden gleich synchronisiert'],
    syncing: ['busy', '⟳', 'Synchronisiere …'],
    idle: ['pending', '•', 'Noch nicht synchronisiert'],
    offline: ['off', '!', 'Offline – wird nachgeholt, sobald Internet da ist'],
    error: ['err', '!', 'Sync-Fehler: ' + SY.err],
  };
  const [cls, sym, tip] = map[SY.state] || map.idle;
  el.className = 'syncpill ' + cls; el.title = tip + ' · Klick: jetzt synchronisieren';
  el.innerHTML = `${IC.cloud}<span>${sym}</span>`;
}
function syncDisconnect(keepMsg) {
  SY.cfg = null; clearTimeout(SY.timer);
  try { localStorage.removeItem(SYNC_KEY); localStorage.removeItem(BASE_KEY); } catch (e) { }
  setSyncState('off'); if (keepMsg !== false) toast('Sync getrennt – die Daten im GitHub-Repo bleiben erhalten');
}
function openSyncModal() {
  const c = SY.cfg || {};
  const defDevice = /Win/i.test(navigator.platform) ? 'Windows-Laptop' : /Linux/i.test(navigator.platform) ? 'Linux-Laptop' : 'Laptop';
  openModal(`<form class="modal wide" id="syncForm"><h3>Sync zwischen deinen Geräten</h3>
    <ol class="sync-steps">
      <li>Auf GitHub ein <b>privates</b> Repository anlegen, z. B. <code>questbuch-daten</code> – <a href="https://github.com/new" target="_blank" rel="noopener">github.com/new</a>.</li>
      <li>Einen <b>Fine-grained Token</b> erstellen – <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Token anlegen</a>:
        Repository access → <i>Only select repositories</i> → nur dieses Repo · Permissions → <i>Contents: Read and write</i> · Ablauf z. B. 1 Jahr.</li>
      <li>Repo und Token hier eintragen. Auf dem zweiten Laptop dasselbe Repo eintragen (eigener oder derselbe Token).</li>
    </ol>
    <div class="row">
      <label>Repository (Besitzer/Name)<input class="field" name="repo" autocomplete="off" placeholder="dein-name/questbuch-daten" value="${esc(c.repo || '')}" required></label>
      <label>Name dieses Geräts<input class="field" name="device" autocomplete="off" value="${esc(c.device || defDevice)}"></label>
    </div>
    <label>Token<input class="field" name="token" type="password" autocomplete="off" placeholder="github_pat_…" value="${esc(c.token || '')}" required></label>
    <div class="hint">Der Token bleibt nur auf diesem Gerät gespeichert und wird nie mit synchronisiert. Danach läuft alles automatisch: beim Start, kurz nach jeder Änderung, alle paar Minuten und wenn du das Fenster wieder öffnest.</div>
    <div class="hint js-sync-msg"></div>
    <div class="actions">${SY.cfg ? '<button type="button" class="btn ghost danger" data-disc>Trennen</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Verbinden &amp; synchronisieren</button></div></form>`, 'sync', () => {
    const f = $('#syncForm'), msg = $('.js-sync-msg', f);
    f.querySelector('[data-close]').onclick = closeModal;
    const disc = f.querySelector('[data-disc]'); if (disc) disc.onclick = () => { closeModal(); syncDisconnect(); render(); };
    // Links im eigenen App-Fenster nicht verlassen
    $$('a[target=_blank]', f).forEach(a => a.onclick = ev => { ev.preventDefault(); window.open(a.href, '_blank', 'noopener'); });
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const cfg = { repo: f.repo.value.trim().replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/$/, ''), token: f.token.value.trim(), device: f.device.value.trim() || defDevice, path: 'questbuch-daten.json' };
      if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo)) { msg.textContent = 'Bitte als „besitzer/name“ angeben, z. B. dein-name/questbuch-daten.'; return; }
      msg.textContent = 'Prüfe Zugriff …';
      try {
        const r = await fetch(`https://api.github.com/repos/${cfg.repo}`, { headers: ghHdr(cfg), cache: 'no-store' });
        if (!r.ok) throw new Error(ghError(r.status));
        const info = await r.json();
        if (!info.private) { msg.innerHTML = '<b class="warn">Dieses Repository ist öffentlich.</b> Deine Daten wären für alle sichtbar – bitte unter Settings auf „Private“ stellen.'; return; }
        if (info.permissions && !info.permissions.push) { msg.textContent = 'Der Token darf nicht schreiben – bei Permissions „Contents: Read and write“ wählen.'; return; }
      } catch (e) { msg.textContent = e.message === 'Failed to fetch' ? 'Keine Verbindung zu GitHub.' : e.message; return; }
      const changedRepo = !SY.cfg || SY.cfg.repo !== cfg.repo;
      SY.cfg = cfg;
      try { localStorage.setItem(SYNC_KEY, JSON.stringify(cfg)); if (changedRepo) localStorage.removeItem(BASE_KEY); } catch (e) { }
      closeModal(); setSyncState('idle'); await syncNow(true); render();
    });
  });
}
function initSync() {
  if (!SY.cfg) return;
  renderSyncPill();
  setTimeout(() => syncNow(), 800);
  setInterval(() => { if (!SY.running) syncNow(); }, 3 * 60000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (SY.state === 'pending') syncNow(); }   // vor dem Schließen/Minimieren noch hochladen
    else if (Date.now() - SY.last > 30000) syncNow();                                         // beim Zurückkommen neue Daten holen
  });
  window.addEventListener('online', () => syncNow());
}

/* ---- Fokus ---- */
/* ---- Stundenplan ---- */
const TPX = 58; // Pixel pro Stunde im Stundenplan
function viewTimetable() {
  const t = today(), ws = weekStart(t);
  const entries = S.timetable.filter(e => parseHM(e.start) != null && parseHM(e.end) > parseHM(e.start)).sort(ttSort);
  const days = entries.some(e => e.weekday >= 5) ? 7 : 5;
  let sH = 8, eH = 18;
  entries.forEach(e => { sH = Math.min(sH, Math.floor(parseHM(e.start) / 60)); eH = Math.max(eH, Math.ceil(parseHM(e.end) / 60)); });
  const H = (eH - sH) * TPX;
  const top = m => (m - sH * 60) / 60 * TPX;
  const byKind = {};
  entries.forEach(e => { byKind[e.kind] = (byKind[e.kind] || 0) + (parseHM(e.end) - parseHM(e.start)); });
  const cols = [...Array(days)].map((_, i) => {
    const d = addDays(ws, i);
    const list = entries.filter(e => e.weekday === i);
    // Überschneidungen nebeneinander anordnen
    const lane = {}, width = {};
    let cluster = [], lanes = [], clusterEnd = -1;
    const flush = () => { cluster.forEach(id => width[id] = lanes.length); cluster = []; lanes = []; };
    list.forEach(e => {
      const s = parseHM(e.start), en = parseHM(e.end);
      if (s >= clusterEnd) flush();
      let l = lanes.findIndex(end => end <= s); if (l < 0) { l = lanes.length; lanes.push(0); }
      lanes[l] = en; lane[e.id] = l; cluster.push(e.id); clusterEnd = Math.max(clusterEnd, en);
    });
    flush();
    const blocks = list.map(e => {
      const q = questById(e.questId), m = parseHM(e.start), dur = parseHM(e.end) - m, h = dur / 60 * TPX - 3;
      const w = 100 / (width[e.id] || 1);
      return `<div class="ttb ${isJob(q) ? 'job' : ''} ${patCls(q)}" data-act="tt-edit" data-id="${e.id}" style="top:${top(m)}px;height:${h}px;left:calc(${lane[e.id] * w}% + 2px);width:calc(${w}% - 4px);--c:${q ? q.color : 'var(--faint)'}" title="Klicken zum Bearbeiten">
        <div class="ttb-k"><i class="ttk">${TT_SHORT[e.kind] || TT_KINDS[e.kind] || ''}</i><span>${e.start}–${e.end}</span>${isJob(q) ? '<i class="jobtag">Job</i>' : ''}</div>
        <b>${esc(ttTitle(e))}</b>
        ${e.room && h > 52 ? `<div class="ttb-l">📍 ${esc(e.room)}</div>` : ''}
        ${e.person && h > 70 ? `<div class="ttb-l">👤 ${esc(e.person)}</div>` : ''}
      </div>`;
    }).join('');
    const nowM = minOfDay(Date.now());
    const now = d === t && nowM >= sH * 60 && nowM <= eH * 60 ? `<div class="tl-now" style="top:${top(nowM)}px"></div>` : '';
    return `<div class="tt-colwrap ${d === t ? 'is-today' : ''}"><div class="tt-head"><b>${WDL[i]}</b></div>
      <div class="tt-col" data-wd="${i}" data-sh="${sH}" style="height:${H}px">${blocks}${now}</div></div>`;
  }).join('');
  const hours = [...Array(eH - sH + 1)].map((_, i) => `<div class="tt-hour" style="top:${i * TPX}px"><span>${pad(sH + i)}:00</span></div>`).join('');
  const total = Object.values(byKind).reduce((s, v) => s + v, 0);
  return `
  <div class="pagehead">
    <div><h1>Stundenplan</h1><p class="sub-title">${entries.length ? `${entries.length} Termine · ${fmtEst(total)} pro Woche${Object.keys(byKind).length ? ' · ' + Object.entries(byKind).map(([k, v]) => fmtEst(v) + ' ' + TT_KINDS[k]).join(' · ') : ''}` : 'Trag deine Vorlesungen und Tutorien ein – mit Raum, Zeit und wer sie hält.'}</p></div>
    <div class="head-actions"><button class="btn primary" data-act="tt-new">${IC.plus} Termin <kbd>N</kbd></button></div>
  </div>
  <div class="card tt-card">
    <div class="tt-grid" style="--days:${days}">
      <div class="tt-axis"><div class="tt-head"></div><div class="tt-hours" style="height:${H}px">${hours}</div></div>
      ${cols}
    </div>
  </div>
  <p class="hint" style="margin:8px 2px 0">Doppelklick auf eine freie Stelle legt dort einen Termin an. Termine erscheinen automatisch im Tagesverlauf und im Wochenplan – dort kannst du sie als <b>besucht</b> eintragen, dann zählt die Zeit für das Fach.</p>
  ${entries.length ? `<div class="section"><div class="colhead"><span>Alle Termine</span><span class="count">sortiert nach Wochentag</span></div>
    <div class="card"><table class="qtable tt-table">
      <tr class="th"><td>Tag</td><td>Zeit</td><td>Art</td><td>Fach / Veranstaltung</td><td>Raum</td><td>Dozent:in / Tutor:in</td></tr>
      ${entries.map(e => { const q = questById(e.questId); return `<tr data-act="tt-edit" data-id="${e.id}">
        <td>${WD[e.weekday]}</td><td class="num" style="text-align:left">${e.start}–${e.end}</td><td><i class="ttk" style="--c:${q ? q.color : 'var(--faint)'}">${TT_SHORT[e.kind] || ''}</i> ${TT_KINDS[e.kind] || ''}</td>
        <td>${q ? `<span class="chip" style="--c:${q.color};color:var(--text)">${esc(ttTitle(e))}</span>${e.title && e.title !== q.name ? ` <small class="muted">${esc(q.name)}</small>` : ''}` : esc(ttTitle(e))}</td>
        <td>${esc(e.room || '–')}</td><td>${esc(e.person || '–')}</td></tr>`; }).join('')}
    </table></div></div>` : ''}`;
}

function openTTModal(e, def = {}) {
  const x = e || { kind: def.kind || 'vorlesung', questId: def.questId || null, title: '', weekday: def.weekday ?? Math.min(4, wdIndex(today())), start: def.start || '10:00', end: def.end || '12:00', room: '', person: '', note: '' };
  openModal(`<form class="modal" id="ttForm">
    <h3>${e ? 'Termin bearbeiten' : 'Neuer Termin'}</h3>
    <div class="seg-ctl kind-ctl">${Object.entries(TT_KINDS).map(([k, l]) => `<button type="button" data-kind="${k}" class="${x.kind === k ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="row">
      <label>Fach / Zuordnung<select class="field" name="quest">${questOptions(x.questId)}</select><small class="js-jobhint" style="color:var(--accent)"></small></label>
      <label>Veranstaltung (optional)<input class="field" name="title" autocomplete="off" placeholder="z. B. Analysis für Informatik" value="${esc(x.title || '')}"></label>
    </div>
    <div class="row">
      <label>Wochentag<select class="field" name="weekday">${WDL.map((l, i) => `<option value="${i}" ${x.weekday === i ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>Von<input class="field" type="time" name="start" value="${x.start}"></label>
      <label>Bis<input class="field" type="time" name="end" value="${x.end}"></label>
    </div>
    <div class="row">
      <label>Raum<input class="field" name="room" autocomplete="off" placeholder="z. B. MI HS 1 oder 00.08.038" value="${esc(x.room || '')}"></label>
      <label><span class="js-person-label">${x.kind === 'tutorium' || x.kind === 'uebung' ? 'Tutor:in' : 'Dozent:in'}</span><input class="field" name="person" autocomplete="off" placeholder="z. B. Prof. Müller" value="${esc(x.person || '')}"></label>
    </div>
    <label style="margin-top:12px">Notiz<input class="field" name="note" autocomplete="off" placeholder="z. B. Anwesenheitspflicht, Zoom-Link …" value="${esc(x.note || '')}"></label>
    <div class="actions">${e ? '<button type="button" class="btn ghost danger" data-del>Löschen</button><button type="button" class="btn ghost" data-dup>Duplizieren</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern <kbd>↵</kbd></button></div>
  </form>`, 'tt', ov => {
    const f = $('#ttForm');
    let kind = x.kind;
    $$('[data-kind]', ov).forEach(b => b.onclick = () => {
      kind = b.dataset.kind; $$('[data-kind]', ov).forEach(y => y.classList.toggle('on', y === b));
      $('.js-person-label', ov).textContent = kind === 'tutorium' || kind === 'uebung' ? 'Tutor:in' : 'Dozent:in';
    });
    f.quest.focus();
    const jh = $('.js-jobhint', ov);
    const updJob = () => { jh.textContent = isJob(questById(f.quest.value)) ? 'Zählt als Tutor-Job, nicht als Lernzeit' : ''; };
    f.quest.onchange = updJob; updJob();
    f.querySelector('[data-close]').onclick = closeModal;
    const del = f.querySelector('[data-del]');
    if (del) del.onclick = () => { closeModal(); snapshot('Termin gelöscht'); S.timetable = S.timetable.filter(y => y.id !== e.id); save(); render(); };
    const dup = f.querySelector('[data-dup]');
    if (dup) dup.onclick = () => { const c = { ...e, id: uid() }; S.timetable.push(c); save(); closeModal(); render(); openTTModal(c); toast('Termin dupliziert – jetzt anpassen'); };
    f.addEventListener('submit', ev => {
      ev.preventDefault();
      const a = parseHM(f.start.value), b = parseHM(f.end.value);
      if (a == null || b == null || b <= a) { toast('Bitte gültige Zeiten eingeben (Bis nach Von).'); return; }
      if (!f.quest.value && !f.title.value.trim()) { toast('Wähle ein Fach oder gib einen Namen ein.'); return; }
      const data = { kind, questId: f.quest.value || null, title: f.title.value.trim(), weekday: +f.weekday.value, start: mToHM(a), end: mToHM(b), room: f.room.value.trim(), person: f.person.value.trim(), note: f.note.value.trim() };
      if (e) {
        Object.assign(e, data);
        // bereits eingetragene Besuche dieses Termins dem neuen Fach zuordnen
        S.sessions.forEach(s => { if (s.ttId === e.id) { s.questId = data.questId; s.label = `${TT_KINDS[data.kind] || 'Termin'}: ${ttTitle(e)}`; } });
      } else S.timetable.push({ id: uid(), ...data });
      closeModal(); commit();
      toast(e ? 'Termin gespeichert' : `${TT_KINDS[kind]} eingetragen · ${WDL[data.weekday]} ${data.start}`);
    });
  });
}

function openTTInfo(e, k) {
  const q = questById(e.questId), att = ttAttended(e, k);
  const startMs = parseDk(k).getTime() + parseHM(e.start) * 60000, endMs = parseDk(k).getTime() + parseHM(e.end) * 60000;
  // Heute und vergangene Tage: jederzeit eintragbar (z. B. Aufzeichnung vorab geschaut)
  const started = k <= today() || Date.now() >= startMs;
  openModal(`<div class="modal tt-info" style="--c:${q ? q.color : 'var(--faint)'}">
    <div class="eyebrow">${TT_KINDS[e.kind] || 'Termin'} · ${fmtLong(k)}</div>
    <h3 style="margin:6px 0 12px;font-size:20px">${esc(ttTitle(e))}</h3>
    <div class="info-grid">
      <span>Zeit</span><b>${e.start}–${e.end} <small class="muted">(${fmtEst(parseHM(e.end) - parseHM(e.start))})</small></b>
      ${q ? `<span>Fach</span><b><span class="chip" style="--c:${q.color};color:var(--text)">${esc(q.name)}</span></b>` : ''}
      ${e.room ? `<span>Raum</span><b>${esc(e.room)}</b>` : ''}
      ${e.person ? `<span>${e.kind === 'tutorium' || e.kind === 'uebung' ? 'Tutor:in' : 'Dozent:in'}</span><b>${esc(e.person)}</b>` : ''}
      ${e.note ? `<span>Notiz</span><b>${esc(e.note)}</b>` : ''}
    </div>
    <div class="actions">
      <button class="btn ghost" data-edit>Bearbeiten</button><span class="grow"></span>
      ${att ? `<button class="btn" data-unatt>✓ Besucht – rückgängig</button>`
        : `<button class="btn primary" data-att ${started ? '' : 'disabled title="Geht erst am Tag des Termins"'}>✓ Als ${isJob(q) ? 'gehalten' : 'besucht'} eintragen <kbd>↵</kbd></button>`}
    </div>
    ${!att && !started ? '<div class="hint">Am Tag des Termins kannst du ihn als besucht eintragen. Die Zeit zählt dann in die Lernstunden des Fachs.</div>' : ''}
  </div>`, 'ttinfo', ov => {
    ov.querySelector('[data-edit]').onclick = () => { closeModal(); openTTModal(e); };
    const a = ov.querySelector('[data-att]');
    if (a) {
      a.onclick = () => {
        logAttendance(e, k);
        closeModal(); tick(); commit(); toast(`${TT_KINDS[e.kind]} als besucht eingetragen`);
      };
      if (!a.disabled) { a.focus(); }
    }
    const u = ov.querySelector('[data-unatt]');
    if (u) u.onclick = () => { S.sessions = S.sessions.filter(s => s !== att); closeModal(); commit(); toast('Besuch entfernt'); };
  });
}

/* Fach-Fokus: großer Timer für Lernzeit ohne Aufgabe */
function viewStudy(q) {
  const running = studyRunning(q.id);
  const [d0, d1] = dayRange(today()), [w0, w1] = weekRange(weekStart(today()));
  const goal = (+q.weeklyGoal || 0) * 3600000, wk = questTracked(q.id, w0, w1);
  const label = running ? S.active.label || '' : S.studyLabel || '';
  const tasks = S.tasks.filter(x => x.questId === q.id && !x.done).sort((a, b) => ((a.deadline || '9') < (b.deadline || '9') ? -1 : 1)).slice(0, 4);
  return `<div class="focus">
    <div class="focus-crumb"><span class="pulse ${running ? '' : 'off'}"></span> Fach lernen · ${esc(q.name)}</div>
    <span class="chip pillchip" style="--c:${q.color}">${esc(q.name)}</span>
    <input class="study-label" data-study-label value="${esc(label)}" placeholder="Was lernst du gerade? (optional, z. B. Kapitel 4 Integrale)">
    <div class="focus-time js-clock">00:00</div>
    <div class="focus-state">${running ? (UI.target ? 'läuft · Ziel ' + UI.target + ' min' : 'läuft') : 'pausiert'} · heute <span class="js-subjtoday">${fmtH(questTracked(q.id, d0, d1))}</span> · Woche ${fmtHd(wk)}${goal ? ' / ' + num(q.weeklyGoal) + ' h' : ''}</div>
    <div class="focus-bar"><div class="js-ring"></div></div>
    <div class="focus-controls">
      <button class="btn ${running ? '' : 'primary'}" data-act="study-toggle" data-id="${q.id}">${running ? IC.pause + ' Pause' : IC.play + (S.active ? ' Hierher wechseln' : ' Weiter')} <kbd>Leertaste</kbd></button>
      <button class="btn ${running ? 'primary' : ''}" data-act="study-end">${IC.check.replace('stroke-width="3"', 'stroke-width="2.4" width="15" height="15"')} Beenden <kbd>Strg ↵</kbd></button>
      <button class="btn ghost" data-act="study-switch" title="Anderes Fach (L)">Fach wechseln <kbd>L</kbd></button>
    </div>
    <div class="targets">Ziel:
      ${[0, 25, 50, 90].map(m => `<button class="${UI.target === m ? 'on' : ''}" data-act="target" data-m="${m}">${m ? m + ' min' : 'offen'}</button>`).join('')}
    </div>
    ${tasks.length ? `<div class="focus-next"><div class="colhead"><span>Offene Aufgaben in ${esc(q.name)}</span><span class="count">Start = Zeit auf die Aufgabe buchen</span></div><div class="tasklist">${tasks.map(x => taskRow(x, { hideQuest: true, showDate: true })).join('')}</div></div>` : ''}
  </div>`;
}
function endStudy() {
  const q = questById(S.focusQuestId); if (!q) return;
  const a = S.active && !S.active.taskId ? Date.now() - S.active.start : 0;
  stopSession();
  S.focusQuestId = null; S.studyLabel = '';
  commit();
  const [d0, d1] = dayRange(today());
  toast(`${q.name}: ${a >= 60000 ? fmtH(a) + ' gelernt · ' : ''}heute ${fmtH(questTracked(q.id, d0, d1))}`);
}
function openStudyPicker() {
  const qs = activeQuests();
  if (!qs.length) { toast('Leg zuerst ein Fach an (Shift+Q)'); return; }
  openModal(`<div class="modal"><h3>Welches Fach lernst du?</h3>
    <div class="study-grid">${qs.map((q, i) => `<button class="study-pick" data-pick="${q.id}" style="--c:${q.color}"><span class="chip" style="--c:${q.color}">${esc(q.name)}</span>${i < 9 ? `<kbd>${i + 1}</kbd>` : ''}</button>`).join('')}</div>
    <div class="hint">Zahl drücken oder anklicken. Die Zeit zählt direkt in die Lernstunden des Fachs – ohne Aufgabe.</div></div>`, 'study', ov => {
    $$('[data-pick]', ov).forEach(b => b.onclick = () => { closeModal(); studyNow(b.dataset.pick); });
    ov.addEventListener('keydown', e => { const n = +e.key; if (n >= 1 && n <= qs.length) { e.preventDefault(); e.stopPropagation(); closeModal(); studyNow(qs[n - 1].id); } });
    ov.tabIndex = -1; ov.focus();
  });
}

function viewFocus() {
  let t = taskById(S.focusTaskId);
  if (t && t.done && !(S.active && S.active.taskId === t.id)) t = null;
  if (!t && questById(S.focusQuestId)) return viewStudy(questById(S.focusQuestId));
  if (!t) {
    S.focusTaskId = null;
    const cands = [...openTasksOn(today()), ...overdue()];
    const backlog = S.tasks.filter(x => !x.date && !x.done).sort((a, b) => a.order - b.order).slice(0, 5);
    const [w0, w1] = weekRange(weekStart(today()));
    return `<div class="focus"><div class="eyebrow">Fokus</div><h1 class="focus-title" style="margin-bottom:6px">Woran arbeitest du jetzt?</h1>
      <p class="sub-title" style="margin:0 0 22px">Lerne einfach für ein Fach – oder wähle eine konkrete Aufgabe.</p>
      ${activeQuests().length ? `<div class="pick-list"><div class="colhead"><span>Fach lernen</span><span class="count">Taste L · ohne Aufgabe</span></div>
        <div class="study-grid">${activeQuests().map((q, i) => `<button class="study-pick" data-act="study" data-id="${q.id}" style="--c:${q.color}">
          <span class="chip" style="--c:${q.color}">${esc(q.name)}</span><small>${fmtHd(questTracked(q.id, w0, w1))}${q.weeklyGoal ? ' / ' + num(q.weeklyGoal) + ' h' : ''}</small>${IC.play}</button>`).join('')}</div></div>` : ''}
      <div class="pick-list"><div class="colhead">Aufgabe</div></div>
      <div class="pick-list tasklist">${cands.map(x => taskRow(x, { showDate: x.date !== today() })).join('') || '<div class="empty" style="text-align:center">Für heute ist nichts geplant.</div>'}</div>
      ${backlog.length ? `<div class="pick-list"><div class="colhead">Ungeplant</div><div class="tasklist">${backlog.map(x => taskRow(x)).join('')}</div></div>` : ''}
      <div style="margin-top:16px"><button class="btn" data-act="new-task">${IC.plus} Neue Aufgabe <kbd>N</kbd></button></div></div>`;
  }
  const q = questById(t.questId);
  const running = S.active && S.active.taskId === t.id;
  const later = openTasksOn(today()).filter(x => x.id !== t.id).slice(0, 3);
  return `<div class="focus">
    <div class="focus-crumb"><span class="pulse ${running ? '' : 'off'}"></span> Fokus${q ? ' · ' + esc(q.name) : ''}</div>
    ${q ? `<span class="chip pillchip" style="--c:${q.color}">${esc(q.name)}</span>` : '<span class="chip pillchip" style="--c:var(--faint)">Ohne Fach</span>'}
    <h1 class="focus-title">${esc(t.title)}</h1>
    ${t.deadline ? `<div class="trow" style="justify-content:center;margin:-14px 0 10px">${dlBadge(t, true)}</div>` : ''}
    <div class="focus-time js-clock">00:00</div>
    <div class="focus-state">${running ? (UI.target ? 'läuft · Ziel ' + UI.target + ' min' : 'läuft') : 'pausiert'} · gesamt <span class="js-tasktotal">${fmtH(taskTotal(t.id))}</span>${t.estimate ? ' von ' + fmtEst(t.estimate) : ''}</div>
    <div class="focus-bar"><div class="js-ring"></div></div>
    <div class="focus-controls">
      <button class="btn ${running ? '' : 'primary'}" data-act="${running ? 'stop' : 'start'}" data-id="${t.id}">${running ? IC.pause + ' Pause' : IC.play + ' Start'} <kbd>Leertaste</kbd></button>
      <button class="btn ${running ? 'primary' : ''}" data-act="complete">${IC.check.replace('stroke-width="3"', 'stroke-width="2.4" width="15" height="15"')} Erledigt <kbd>Strg ↵</kbd></button>
      <button class="btn ghost" data-act="unfocus" title="Andere Aufgabe wählen">Wechseln</button>
    </div>
    <div class="targets">Ziel:
      ${[0, 25, 50, 90].map(m => `<button class="${UI.target === m ? 'on' : ''}" data-act="target" data-m="${m}">${m ? m + ' min' : 'offen'}</button>`).join('')}
    </div>
    <details class="focus-notes" ${t.notes ? 'open' : ''}><summary>Notizen</summary><textarea data-notes="${t.id}" placeholder="Notizen, nächste Schritte, Gedanken …">${esc(t.notes || '')}</textarea></details>
    ${later.length ? `<div class="focus-next"><div class="colhead">Danach</div><div class="tasklist">${later.map(x => taskRow(x)).join('')}</div></div>` : ''}
  </div>`;
}

/* ---- Rückblick ---- */
function barsHtml(cols, opts = {}) {
  const max = Math.max(opts.min || 3600000, ...cols.map(c => c.total));
  return `<div class="bars">${cols.map(c => `
    <div class="bar-col ${c.hl ? 'hl' : ''} ${c.dim ? 'dim' : ''} ${c.act ? 'click' : ''}" ${c.act || ''}>
      <div class="bar-val">${c.total >= 60000 ? fmtHd(c.total) : ''}</div>
      <div class="bar-stack" style="height:${Math.max(1, c.total / max * 100)}%">${c.segs.filter(s => s.v > 0).map(s => `<div class="seg fill ${s.pat || ''}" style="flex:${s.v};--c:${s.color}" title="${esc(s.title)}: ${fmtH(s.v)}"></div>`).join('')}</div>
      <div class="bar-label">${c.label}</div>
    </div>`).join('')}</div>`;
}
function viewReview() {
  const t = today(), ws = addDays(weekStart(t), 7 * UI.reviewOffset);
  const [a, b] = weekRange(ws), [pa, pb] = weekRange(addDays(ws, -7));
  const allQ = S.quests.filter(q => !q.archived || questTracked(q.id, a, b) > 0);
  const qs = allQ.filter(q => !isJob(q)), jobs = allQ.filter(isJob);
  const total = questHours(a, b), prev = questHours(pa, pb);
  const job = tracked(isJobSession, a, b);
  const jobGoal = jobs.reduce((s, q) => s + (+q.weeklyGoal || 0), 0) * 3600000;
  const other = tracked(s => !isQuestSession(s) && !isJobSession(s), a, b);
  const all = total + job + other;
  const goal = weeklyGoalTotal() * 3600000;
  const exp = expectedShare(ws);
  const daysElapsed = t < ws ? 0 : t >= addDays(ws, 7) ? 7 : wdIndex(t) + 1;
  const avg = total / Math.max(1, Math.min(daysElapsed || 7, studyDays()));
  const pct = v => all ? v / all * 100 : 0;
  const doneTasks = S.tasks.filter(x => x.doneAt && x.doneAt >= a && x.doneAt < b).sort((x, y) => y.doneAt - x.doneAt);
  const delta = total - prev;
  const days = [...Array(7)].map((_, i) => addDays(ws, i));
  const dayCols = days.map(d => {
    const [x, y] = dayRange(d);
    const segs = qs.map(q => ({ v: questTracked(q.id, x, y), color: q.color, title: q.name, pat: patCls(q) }));
    return { label: WD[wdIndex(d)], segs, total: segs.reduce((s, z) => s + z.v, 0), hl: d === t, dim: d > t };
  });
  const weeks = [...Array(8)].map((_, i) => addDays(weekStart(t), -7 * (7 - i)));
  const wkCols = weeks.map(w => {
    const [x, y] = weekRange(w);
    const segs = S.quests.filter(q => !isJob(q)).map(q => ({ v: questTracked(q.id, x, y), color: q.color, title: q.name, pat: patCls(q) }));
    const off = Math.round((parseDk(w) - parseDk(weekStart(t))) / (7 * 864e5));
    return { label: 'KW' + isoWeek(w), segs, total: segs.reduce((s, z) => s + z.v, 0), hl: w === ws, act: `data-act="review-week" data-o="${off}"` };
  });
  const maxQ = Math.max(1, ...allQ.map(q => Math.max(questTracked(q.id, a, b), (+q.weeklyGoal || 0) * 3600000)));
  return `
  <div class="pagehead">
    <div><h1>Wochenrückblick</h1><p class="sub-title">Wie viel Zeit deine Fächer diese Woche bekommen haben.</p></div>
    <div class="head-actions">
      <button class="iconbtn" data-act="review-week" data-o="${UI.reviewOffset - 1}" title="Vorherige Woche (←)">${IC.left}</button>
      <span class="weeklabel">KW ${isoWeek(ws)} · ${fmtShort(ws)} – ${fmtShort(days[6])}</span>
      <button class="iconbtn" data-act="review-week" data-o="${UI.reviewOffset + 1}" title="Nächste Woche (→)">${IC.right}</button>
      <button class="btn" data-act="review-week" data-o="0">Diese Woche</button>
    </div></div>
  <div class="stats">
    <div class="card stat"><div class="label">Lernstunden</div><div class="value hours">${fmtHd(total)}${goal ? `<small> / ${fmtHd(goal)}</small>` : ''}</div>
      <div class="sub">${goal ? Math.round(total / goal * 100) + ' % vom Ziel · ' : ''}<span class="delta ${delta > 0 ? 'up' : delta < 0 ? 'down' : ''}">${delta === 0 ? '±0' : (delta > 0 ? '+' : '−') + fmtHd(Math.abs(delta))}</span> zur Vorwoche</div></div>
    <div class="card stat"><div class="label">Ø pro Lerntag</div><div class="value">${fmtHd(avg)}</div><div class="sub">Tagesziel ${goal ? fmtHd(dailyGoalMs()) : '–'} · ${studyDays()} Lerntage/Woche</div></div>
    <div class="card stat"><div class="label">${jobs.length ? 'Tutor-Job' : 'Erledigt'}</div>${jobs.length
      ? `<div class="value">${fmtHd(job)}${jobGoal ? `<small> / ${fmtHd(jobGoal)}</small>` : ''}</div><div class="sub">${jobs.map(q => esc(q.name)).join(', ')} · zählt nicht als Lernzeit</div>`
      : `<div class="value">${doneTasks.length}</div><div class="sub">Aufgaben in dieser Woche</div>`}</div>
  </div>
  <div class="cols2">
    <div class="card"><div class="cardhead">Stunden pro Tag</div>${barsHtml(dayCols, { min: dailyGoalMs() || 3600000 })}</div>
    <div class="card"><div class="cardhead">Stunden pro Fach</div>
      <div class="qlist">${qs.map(q => {
        const h = questTracked(q.id, a, b), g = (+q.weeklyGoal || 0) * 3600000;
        return `<div class="qline" data-act="open-quest" data-id="${q.id}">
          <div class="qline-top"><span class="chip" style="--c:${q.color};color:var(--text)">${esc(q.name)}</span><span class="qline-n"><b>${fmtHd(h)}</b>${g ? ' / ' + num(q.weeklyGoal) + ' h' : ''}</span></div>
          <div class="hbar" style="--c:${q.color}"><div class="fill ${patCls(q)}" style="width:${h / maxQ * 100}%"></div>${g ? `<i style="left:${g / maxQ * 100}%" title="Wochenziel"></i>` : ''}</div>
          <div class="qline-pace">${g ? paceText(h, g, UI.reviewOffset < 0 ? 1 : exp) : ''}</div>
        </div>`;
      }).join('') || '<div class="empty">Noch keine Fächer</div>'}
      ${jobs.map(q => { const h = questTracked(q.id, a, b), g = (+q.weeklyGoal || 0) * 3600000;
        return `<div class="qline" data-act="open-quest" data-id="${q.id}">
          <div class="qline-top"><span class="chip" style="--c:${q.color};color:var(--text)">${esc(q.name)}<i class="jobtag">Tutor-Job</i></span><span class="qline-n"><b>${fmtHd(h)}</b>${g ? ' / ' + num(q.weeklyGoal) + ' h' : ''}</span></div>
          <div class="hbar" style="--c:${q.color}"><div class="fill ${patCls(q)}" style="width:${Math.min(100, h / maxQ * 100)}%"></div>${g ? `<i style="left:${Math.min(100, g / maxQ * 100)}%" title="Vertragsstunden"></i>` : ''}</div>
        </div>`; }).join('')}</div>
      <div class="cardhead" style="margin-top:6px">Lernen · Tutor-Job · Sonstiges</div>
      <div class="split split3"><div style="width:${pct(total)}%;background:var(--hours)"></div><div style="width:${pct(job)}%;background:var(--accent)"></div></div>
      <div class="split-legend"><span><i style="background:var(--hours)"></i>Lernen ${fmtHd(total)}</span><span><i style="background:var(--accent)"></i>Tutor-Job ${fmtHd(job)}</span><span><i style="background:var(--line-strong)"></i>Sonstiges ${fmtHd(other)}</span></div>
    </div>
  </div>
  <div class="cols2">
    <div class="card"><div class="cardhead">Letzte 8 Wochen</div>${barsHtml(wkCols)}</div>
    <div class="card"><div class="cardhead">Erledigt in dieser Woche</div><div class="donelist tasklist">${doneTasks.map(x => taskRow(x)).join('') || '<div class="empty">In dieser Woche noch nichts abgehakt.</div>'}</div></div>
  </div>`;
}

/* ---- Fächer ---- */
/* ---- ECTS-Pensum: 1 ECTS = 30 h (einstellbar). Präsenz (Vorlesung/Tutorium) + Selbststudium zählen. ---- */
/* Zählbeginn: Semesterbeginn – oder später, wenn du erst danach mit dem Tracken angefangen hast */
function firstTrackedDay() { let m = Infinity; S.sessions.forEach(s => { if (s.start < m) m = s.start; }); return m < Infinity ? dk(m) : null; }
function countFrom() {
  const sem = S.settings.semesterStart || null;
  const cf = S.settings.countFrom || firstTrackedDay() || sem;
  if (!sem) return cf;
  return cf && cf > sem ? cf : sem;
}
const semStartMs = () => countFrom() ? parseDk(countFrom()).getTime() : 0;
/* Lerntage zwischen a und b (beide inklusive), ohne die Lernpause (z. B. Weihnachten) */
function studyDaysBetween(a, b) {
  if (!a || !b || b < a) return 0;
  const bEx = addDays(b, 1);
  let n = Math.round((parseDk(bEx) - parseDk(a)) / 864e5);
  const bs = S.settings.breakStart, be = S.settings.breakEnd;
  if (bs && be && be >= bs) {
    const os = bs > a ? bs : a, beEx = addDays(be, 1), oe = beEx < bEx ? beEx : bEx;
    if (oe > os) n -= Math.round((parseDk(oe) - parseDk(os)) / 864e5);
  }
  return Math.max(0, n);
}
/* Ende des Pensums: Prüfungszeitraum (dort liegt die Klausurvorbereitung), sonst Vorlesungsende */
const workloadEnd = () => S.settings.examEnd || S.settings.semesterEnd || null;
/* Anteil des Zeitraums ab Zählbeginn (z. B. 0,7 wenn du erst nach 30 % angefangen hast) */
function semesterShare(end = workloadEnd()) {
  const s = S.settings.semesterStart, f = countFrom();
  if (!s || !end || !f || f <= s) return 1;
  const all = studyDaysBetween(s, end);
  return all ? Math.max(0, Math.min(1, studyDaysBetween(f, end) / all)) : 1;
}
const hoursPerEcts = () => +S.settings.hoursPerEcts || 30;
/* Vorlesungswochen ohne Lernpause */
const semesterWeeks = () => S.settings.semesterStart && S.settings.semesterEnd
  ? Math.max(1, Math.round(studyDaysBetween(S.settings.semesterStart, S.settings.semesterEnd) / 7)) : null;
/* Verbleibende Lernwochen bis zu einem Datum (ohne Pause), mindestens 1 */
const studyWeeksLeft = until => Math.max(1, studyDaysBetween(today(), until) / 7);
function ectsInfo(q) {
  if (isJob(q)) return null;
  const ects = +q.ects || 0;
  const weeks = semesterWeeks();
  // Ohne ECTS-Wert: Pensum aus deinem Wochenziel × Vorlesungswochen (deine Zeiten bleiben die Grundlage)
  const derived = !ects && +q.weeklyGoal > 0 && weeks;
  if (!ects && !derived) return null;
  // ECTS decken das ganze Semester inkl. Prüfungsvorbereitung ab, das Wochenziel nur die Vorlesungszeit
  const examD = questExamDate(q);
  const end = derived ? S.settings.semesterEnd : (examD || workloadEnd());
  const share = semesterShare(end);
  const fullTotal = ects ? ects * hoursPerEcts() * 3600000 : (+q.weeklyGoal) * weeks * 3600000;
  const total = fullTotal * share;
  const from = semStartMs();
  const done = questTracked(q.id, from);
  const presence = tracked(s => s.questId === q.id && !!s.ttId, from);
  const remaining = Math.max(0, total - done);
  const until = examD || end || null;
  const daysLeft = until ? Math.max(0, daysUntil(until)) : null;
  const weeksLeft = until ? studyWeeksLeft(until) : null;
  const perWeek = weeksLeft ? remaining / weeksLeft : null;
  const classWeekly = S.timetable.filter(e => e.questId === q.id).reduce((s, e) => s + Math.max(0, parseHM(e.end) - parseHM(e.start)), 0) * 60000;
  return { ects, derived: !!derived, weeks, share, fullTotal, total, done, presence, self: done - presence, remaining, until, daysLeft, weeksLeft, perWeek, classWeekly };
}
function ectsBlock(q, compact = false) {
  if (isJob(q)) return compact ? '' : `<div class="ects empty-ects">Tutor-Job: Diese Stunden zählen als Arbeitszeit, nicht als Lernzeit. Das Wochenziel sind deine Vertragsstunden.</div>`;
  const e = ectsInfo(q);
  if (!e) return compact ? '' : `<div class="ects empty-ects">Noch kein Semester-Pensum: Trag unter ⚙ Einstellungen Semesterbeginn und -ende ein (dann rechne ich mit deinem Wochenziel × Semesterwochen) oder hinterlege beim Fach die <button class="linkbtn" data-act="edit-quest" data-id="${q.id}">ECTS</button>.</div>`;
  const pp = Math.min(100, e.presence / e.total * 100), sp = Math.min(100 - pp, Math.max(0, e.self) / e.total * 100);
  const perW = e.perWeek != null ? e.perWeek / 3600000 : null;
  const suggest = !e.derived && perW != null && Math.abs(perW - (+q.weeklyGoal || 0)) >= 0.5;
  const basis = (e.derived ? `${num(+q.weeklyGoal)} h/Woche × ${e.weeks} Wochen = ${num(e.fullTotal / 3600000, 0)} h` : `${num(e.ects)} ECTS = ${num(e.fullTotal / 3600000, 0)} h`)
    + (e.share < 0.999 ? ` · anteilig ab ${fmtShort(countFrom())}: ${num(e.total / 3600000, 0)} h` : '');
  return `<div class="ects" style="--c:${q.color}">
    <div class="ects-top"><span>${compact ? 'Semester' : 'Semester-Pensum'} · ${basis}</span><b>${fmtHd(e.done)} <small>/ ${num(e.total / 3600000, 0)} h</small></b></div>
    <div class="ebar" title="Präsenz ${fmtHd(e.presence)} · Selbststudium ${fmtHd(Math.max(0, e.self))}"><div class="p" style="width:${pp}%"></div><div class="s" style="width:${sp}%"></div></div>
    <div class="ects-legend"><span><i class="p"></i>Präsenz ${fmtHd(e.presence)}</span><span><i class="s"></i>Selbststudium ${fmtHd(Math.max(0, e.self))}</span><span class="ects-rest">noch ${fmtHd(e.remaining)}</span></div>
    ${perW != null && !compact ? `<div class="ects-rec">Damit du bis ${questExamDate(q) ? 'zur Klausur' : e.derived || !S.settings.examEnd ? 'Vorlesungsende' : 'Ende des Prüfungszeitraums'} (${fmtShort(e.until)}, ${num(e.weeksLeft, 0)} Lernwochen${S.settings.breakStart && S.settings.breakEnd ? ' ohne Pause' : ''}) fertig wirst: <b>≈ ${num(perW)} h pro Woche</b>${e.classWeekly ? ` – davon ${fmtEst(e.classWeekly / 60000)} Vorlesung/Tutorium laut Stundenplan` : ''}.
      ${e.derived ? '' : suggest ? `<button class="btn" data-act="ects-goal" data-id="${q.id}" data-h="${Math.ceil(perW * 2) / 2}">Als Wochenziel übernehmen (${num(Math.ceil(perW * 2) / 2)} h)</button>` : '<span class="pace ok">Wochenziel passt ✓</span>'}</div>` : ''}
    ${perW == null && !compact ? `<div class="ects-rec muted">Tipp: Trag unter ⚙ Einstellungen das Semesterende ein (oder beim Fach den Prüfungstermin), dann rechnet Questbuch aus, wie viel du pro Woche lernen solltest.</div>` : ''}
  </div>`;
}
function ectsOverview() {
  const qs = activeQuests().filter(q => ectsInfo(q));
  if (!qs.length) return `<div class="card ects-hint"><b>Semester-Pensum</b><p>Trag unter ⚙ Einstellungen <b>Semesterbeginn und -ende</b> ein. Dann rechnet Questbuch aus deinen Wochenzielen das Gesamtpensum pro Fach und zeigt, wie viel davon Vorlesungen und Tutorien schon abdecken und wie viel noch offen ist. Alternativ kannst du beim Fach die ECTS hinterlegen.</p><button class="btn" data-act="settings">Semester eintragen</button></div>`;
  const infos = qs.map(q => [q, ectsInfo(q)]);
  const sum = k => infos.reduce((s, [, e]) => s + (e[k] || 0), 0);
  const total = sum('total'), done = sum('done'), pres = sum('presence');
  const perWeek = infos.every(([, e]) => e.perWeek != null) ? sum('perWeek') : null;
  return `<div class="card ects-sum">
    <div class="cardhead">Semester-Pensum${countFrom() ? ' · gezählt ab ' + fmtShort(countFrom()) : ''}${semesterWeeks() ? ' · ' + semesterWeeks() + ' Wochen' : ''} · Vorlesungen & Tutorien zählen mit</div>
    <div class="ects-kpis">
      <div><span>Gelernt</span><b>${fmtHd(done)}</b><small>davon ${fmtHd(pres)} Präsenz</small></div>
      <div><span>Pensum</span><b>${num(total / 3600000, 0)} h</b><small>${Math.round(done / total * 100)} % geschafft</small></div>
      <div><span>Noch offen</span><b>${fmtHd(Math.max(0, total - done))}</b><small>${perWeek != null ? '≈ ' + num(perWeek / 3600000) + ' h pro Woche nötig' : 'Semesterende in ⚙ eintragen'}</small></div>
      <div><span>Deine Wochenziele</span><b>${num(weeklyGoalTotal())} h</b><small>${perWeek != null ? (weeklyGoalTotal() + 0.25 >= perWeek / 3600000 ? '<span class="pace ok">reicht ✓</span>' : `<span class="pace behind">${num(perWeek / 3600000 - weeklyGoalTotal())} h/Woche Rückstand aufholen</span>`) : ''}</small></div>
    </div>
    <div class="ects-rows">${infos.map(([q]) => `<div class="ects-row" data-act="open-quest" data-id="${q.id}"><span class="chip" style="--c:${q.color};color:var(--text)">${esc(q.name)}</span>${ectsBlock(q, true)}</div>`).join('')}</div>
  </div>`;
}

function questCard(q, ws) {
  const [a, b] = weekRange(ws);
  const h = questTracked(q.id, a, b);
  const goal = (+q.weeklyGoal || 0) * 3600000;
  const open = S.tasks.filter(t => t.questId === q.id && !t.done).length;
  return `<div class="card quest-card" style="--c:${q.color}" data-act="open-quest" data-id="${q.id}">
    <h3>${esc(q.name)}${questTags(q).length ? ` <span class="qtag">${esc(tagList(q))}</span>` : ''}</h3>${q.description ? `<p>${esc(q.description)}</p>` : ''}
    <div class="qrow"><span><b>${fmtHd(h)}</b>${goal ? ' / ' + num(q.weeklyGoal) + ' h' : ''}</span><span>${open} offen</span></div>
    ${goal ? progressBar(h, goal, q.color, expectedShare(ws), q) : ''}
    <div class="sub-pace">${goal ? paceText(h, goal, expectedShare(ws)) : '<span></span>'}${studyBtn(q)}</div>
    ${(() => { const x = nextExamOf(q); return x ? `<div class="qexam ${daysUntil(x.date) <= 14 ? 'soon' : ''}" data-act="exam-edit" data-id="${x.id}">${esc(x.title || EXAM_KINDS[x.kind])} · ${fmtShort(x.date)}${x.time ? ' ' + x.time : ''} · <b>${examCountdown(x)}</b></div>` : ''; })()}
    ${ectsBlock(q, true)}
  </div>`;
}
function viewQuests() {
  const q = questById(UI.questId);
  if (q) return viewQuestDetail(q);
  const ws = weekStart(today());
  const arch = S.quests.filter(x => x.archived);
  return `
  <div class="pagehead"><div><h1>Fächer</h1><p class="sub-title">Jedes Fach mit Wochenziel und ECTS-Pensum. Wochensumme: ${num(weeklyGoalTotal())} h.</p></div>
    <div class="head-actions"><button class="btn primary" data-act="new-quest">${IC.plus} Neues Fach <kbd>N</kbd></button></div></div>
  ${activeQuests().length ? ectsOverview() : ''}
  <div class="quest-grid">${activeQuests().map(x => questCard(x, ws)).join('')}
    <button class="quest-card new" data-act="new-quest">${IC.plus.replace('<svg', '<svg width="22" height="22"')}<span>Neues Fach</span></button></div>
  ${arch.length ? `<div class="section"><div class="colhead">Archiviert</div><div class="card"><table class="qtable">${arch.map(x => `<tr><td><span class="chip" style="--c:${x.color}">${esc(x.name)}</span></td><td class="num">${fmtHd(questTracked(x.id))} gesamt</td><td class="num"><button class="linkbtn" data-act="unarchive" data-id="${x.id}">Reaktivieren</button></td></tr>`).join('')}</table></div></div>` : ''}`;
}
function viewQuestDetail(q) {
  const t = today(), ws = weekStart(t), [a, b] = weekRange(ws);
  const h = questTracked(q.id, a, b), tot = questTracked(q.id);
  const goal = (+q.weeklyGoal || 0) * 3600000;
  const sk = x => (x.deadline || '9999') + '|' + (x.date || '9999');
  const open = S.tasks.filter(x => x.questId === q.id && !x.done).sort((x, y) => sk(x) < sk(y) ? -1 : sk(x) > sk(y) ? 1 : x.order - y.order);
  const done = S.tasks.filter(x => x.questId === q.id && x.done).sort((x, y) => y.doneAt - x.doneAt);
  const weeks = [...Array(8)].map((_, i) => addDays(ws, -7 * (7 - i)));
  const cols = weeks.map(w => { const [x, y] = weekRange(w); const v = questTracked(q.id, x, y); return { label: 'KW' + isoWeek(w), segs: [{ v, color: q.color, title: q.name, pat: patCls(q) }], total: v, hl: w === ws }; });
  return `
  <div style="margin-bottom:14px"><button class="linkbtn" data-act="go" data-v="quests">← Alle Fächer</button></div>
  <div class="pagehead"><div><div class="eyebrow" style="color:${q.color}">Fach${q.archived ? ' · archiviert' : ''}</div><h1>${esc(q.name)}${questTags(q).length ? ` <span class="qtag">${esc(tagList(q))}</span>` : ''}</h1>${q.description ? `<p class="sub-title">${esc(q.description)}</p>` : ''}</div>
    <div class="head-actions">${studyBtn(q, true)}<button class="btn" data-act="edit-quest" data-id="${q.id}">${IC.edit} Bearbeiten</button></div></div>
  <div class="stats">
    <div class="card stat"><div class="label">Diese Woche</div><div class="value">${fmtHd(h)}${goal ? `<small> / ${num(q.weeklyGoal)} h</small>` : ''}</div>${goal ? progressBar(h, goal, q.color, expectedShare(ws), q) + `<div class="sub" style="margin-top:6px">${paceText(h, goal, expectedShare(ws))}</div>` : '<div class="sub">Kein Wochenziel</div>'}</div>
    <div class="card stat"><div class="label">Stunden gesamt</div><div class="value">${fmtHd(tot)}</div><div class="sub">seit ${fmtShort(dk(q.createdAt))}</div></div>
    <div class="card stat"><div class="label">Aufgaben</div><div class="value">${done.length}<small> / ${done.length + open.length}</small></div><div class="sub">${open.length} offen · ${fmtEst(plannedMin(open))} geschätzt</div></div>
  </div>
  ${isJob(q) ? jobLogHtml(q) : `<div class="card" style="margin-bottom:14px;padding:4px 16px 14px">${ectsBlock(q)}</div>`}
  ${isJob(q) ? '' : `<div class="section q-exams"><div class="colhead"><span>Klausuren</span><button class="linkbtn" data-act="exam-new" data-q="${q.id}">+ Klausur / Midterm</button></div>
    ${examsOf(q.id).length ? `<div class="exam-list">${examsOf(q.id).map(examCard).join('')}</div>` : '<div class="empty">Noch keine Klausur eingetragen.</div>'}</div>`}
  <div class="cols2">
    <div><div class="colhead">Offene Aufgaben</div>
      ${quickAdd('q' + q.id, '', q.id, 'Nächster Schritt …  @heute !14.11. ~45')}
      <div class="tasklist">${open.map(x => taskRow(x, { showDate: true, hideQuest: true })).join('') || '<div class="empty">Brich das Fach in kleine, konkrete Schritte herunter.</div>'}</div>
      ${done.length ? `<div class="colhead">Erledigt (${done.length})</div><div class="tasklist">${done.slice(0, 30).map(x => taskRow(x, { hideQuest: true })).join('')}</div>` : ''}
    </div>
    <div class="card"><div class="cardhead">Verlauf</div>${barsHtml(cols, { min: goal || 3600000 })}</div>
  </div>`;
}

/* ---- Tutor-Job: Arbeitszeiten für den Stundenzettel ---- */
const MONL = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const jobMonth = () => UI.jobMonth || today().slice(0, 7);
const fmtDateDE = ms => { const d = new Date(ms); return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear(); };
const fmtHMM = ms => { const m = Math.round(ms / 60000); return Math.floor(m / 60) + ':' + pad(m % 60); };
const fmtDec = ms => (Math.round(ms / 36e5 * 100) / 100).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function jobRows(q, ym) {
  const [y, m] = ym.split('-').map(Number);
  const from = new Date(y, m - 1, 1).getTime(), to = new Date(y, m, 1).getTime();
  return allSessions().filter(s => s.questId === q.id && s.start >= from && s.start < to).sort((a, b) => a.start - b.start)
    .map(s => ({ s, date: fmtDateDE(s.start), wd: WD[wdIndex(dk(s.start))], from: hm(s.start), to: s.live ? 'läuft' : hm(s.end) + (dk(s.end) !== dk(s.start) ? ' (+1)' : ''), dur: s.end - s.start, what: sessionTitle(s) }));
}
/* Tagesweise Blöcke: Tutorium (gehaltene Termine) und Vorbereitung (alles andere: Timer, Korrektur, Meetings) */
const jobRound = () => +S.settings.jobRound || 15;
const roundUp = (ms, step) => Math.ceil(Math.round(ms / 60000) / step) * step * 60000;
/* Kategorie eines Job-Eintrags: Tutorium (gehaltene Termine), Meeting, sonst Vorbereitung */
const JOB_CATS = { prep: 'Vorbereitung', tut: 'Tutorium', meet: 'Meeting' };
function jobCat(s) {
  const e = s.ttId && ttById(s.ttId), label = s.label || '';
  const MEET = /meeting|besprechung|sitzung/i, TUT = /tutorium|übung|uebung|\btut\b/i;
  // Termine aus dem Stundenplan: Art bzw. Titel entscheidet
  if (e) {
    if (e.kind === 'meeting' || MEET.test(ttTitle(e))) return 'meet';
    if (['tutorium', 'uebung', 'praktikum', 'seminar', 'vorlesung'].includes(e.kind) || TUT.test(ttTitle(e))) return 'tut';
  }
  // „Vorbereitung Tutorium“, „Tutorium vorbereiten“, Korrektur … ist Vorbereitung, nicht das Tutorium selbst
  if (/vorbereit|vorzubereit|korrektur|korrigier|aufgabe/i.test(label)) return 'prep';
  if (MEET.test(label)) return 'meet';
  if (TUT.test(label)) return 'tut';
  return 'prep';
}
/* Pro Tag ein Block je Kategorie: Beginn + aufgerundete Dauer, Vorbereitung weicht Tutorium/Meeting aus */
function jobDays(q, ym) {
  const step = jobRound(), byDay = new Map();
  jobRows(q, ym).filter(r => !r.s.live).forEach(r => { const k = dk(r.s.start); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(r); });
  return [...byDay.entries()].map(([k, rs]) => {
    const blocks = [];
    ['tut', 'meet', 'prep'].forEach(cat => {
      const list = rs.filter(r => jobCat(r.s) === cat); if (!list.length) return;
      const raw = list.reduce((a, r) => a + r.dur, 0), dur = roundUp(raw, step), start = Math.min(...list.map(r => r.s.start));
      blocks.push({ cat, label: JOB_CATS[cat], raw, dur, from: start, to: start + dur, what: [...new Set(list.map(r => r.what))].join(', ') });
    });
    const fixed = blocks.filter(b => b.cat !== 'prep').sort((a, b) => a.from - b.from), prep = blocks.find(b => b.cat === 'prep');
    if (prep) {
      const hit = () => fixed.find(f => prep.from < f.to && prep.to > f.from);
      let f = hit();
      if (f) { prep.to = f.from; prep.from = prep.to - prep.dur; }               // davor legen
      if (hit()) { const last = fixed[fixed.length - 1]; prep.from = last.to; prep.to = prep.from + prep.dur; } // sonst danach
    }
    blocks.sort((a, b) => a.from - b.from);
    return { k, wd: WD[wdIndex(k)], date: fmtDateDE(parseDk(k).getTime()), blocks, total: blocks.reduce((a, b) => a + b.dur, 0) };
  });
}
function jobLogHtml(q) {
  const ym = jobMonth(), [y, m] = ym.split('-').map(Number);
  const isNow = ym === today().slice(0, 7), mode = UI.jobMode || 'days', step = jobRound();
  const rows = jobRows(q, ym), days = jobDays(q, ym);
  const has = rows.length > 0;
  const catSum = cat => days.reduce((a, d) => a + d.blocks.filter(b => b.cat === cat).reduce((x, b) => x + b.dur, 0), 0);
  const total = days.reduce((a, d) => a + d.total, 0);
  const table = mode === 'days'
    ? `<table class="qtable joblog-table jl-days"><thead><tr><td>Datum</td><td>Tätigkeit</td><td>Von</td><td>Bis</td><td class="num">Dauer</td><td class="num">Std.</td><td class="num">Tag gesamt</td></tr></thead>
      ${days.map(d => `<tbody class="jl-day" data-act="job-day" data-d="${d.k}" title="Klicken: Einzelzeiten dieses Tages ansehen und korrigieren">${d.blocks.map((b, i) => `<tr>
        ${i === 0 ? `<td rowspan="${d.blocks.length}"><span class="muted">${d.wd}</span> ${d.date}</td>` : ''}
        <td title="${esc(b.what)} · tatsächlich ${fmtHMM(b.raw)}"><span class="jl-cat jl-${b.cat}">${b.label}</span></td><td>${hm(b.from)}</td><td>${hm(b.to)}</td>
        <td class="num">${fmtHMM(b.dur)}</td><td class="num">${fmtDec(b.dur)}</td>
        ${i === 0 ? `<td class="num" rowspan="${d.blocks.length}"><b>${fmtHMM(d.total)}</b><br><small class="muted">${fmtDec(d.total)} Std.</small></td>` : ''}</tr>`).join('')}</tbody>`).join('')}
      <tfoot><tr><td><b>Summe ${MONL[m - 1]}</b></td><td colspan="3" class="muted">${Object.entries(JOB_CATS).map(([c, l]) => catSum(c) ? `${l} ${fmtHMM(catSum(c))}` : '').filter(Boolean).join(' · ')}</td>
        <td class="num"><b>${fmtHMM(total)}</b></td><td class="num"><b>${fmtDec(total)}</b></td><td></td></tr></tfoot></table>`
    : `<table class="qtable joblog-table"><thead><tr><td>Datum</td><td>Von</td><td>Bis</td><td class="num">Dauer</td><td>Art</td><td>Tätigkeit</td></tr></thead><tbody>
      ${rows.map(r => `<tr ${r.s.live ? '' : `data-act="edit-session" data-id="${r.s.id}" title="Klicken zum Bearbeiten"`} class="${UI.jobDay === dk(r.s.start) ? 'hl' : ''}"><td><span class="muted">${r.wd}</span> ${r.date}</td><td>${r.from}</td><td>${r.to}</td><td class="num">${fmtHMM(r.dur)}</td><td><span class="jl-cat jl-${jobCat(r.s)}">${JOB_CATS[jobCat(r.s)]}</span></td><td class="jl-what">${esc(r.what)}</td></tr>`).join('')}
      </tbody><tfoot><tr><td colspan="3"><b>Summe ${MONL[m - 1]}</b> (exakt, ohne Aufrunden)</td><td class="num"><b>${fmtHMM(rows.reduce((a, r) => a + r.dur, 0))}</b></td><td colspan="2"></td></tr></tfoot></table>`;
  return `<div class="card joblog" style="--c:${q.color}">
    <div class="joblog-head">
      <div class="cardhead" style="margin:0">Stundenzettel</div>
      <div class="joblog-nav"><button class="iconbtn sm" data-act="job-month" data-d="-1" title="Vorheriger Monat">${IC.left}</button><b>${MONL[m - 1]} ${y}</b><button class="iconbtn sm" data-act="job-month" data-d="1" title="Nächster Monat" ${isNow ? 'disabled' : ''}>${IC.right}</button></div>
      <div class="seg-ctl"><button data-act="job-mode" data-m="days" class="${mode === 'days' ? 'on' : ''}">Pro Tag</button><button data-act="job-mode" data-m="raw" class="${mode === 'raw' ? 'on' : ''}">Einzelzeiten</button></div>
      <span class="grow"></span>
      ${has ? `<button class="btn" data-act="job-copy" data-id="${q.id}" title="Als Tabelle kopieren – direkt in Excel oder Word einfügen">Kopieren</button><button class="btn" data-act="job-csv" data-id="${q.id}">CSV speichern</button>` : ''}
    </div>
    ${has ? table : `<div class="empty">Im ${MONL[m - 1]} noch keine Arbeitszeit erfasst. Trag Tutorien im Stundenplan als „gehalten“ ein oder starte den Timer.</div>`}
    <div class="joblog-foot">
      ${mode === 'days' ? `<label class="muted">Aufrunden auf <select class="field sm js-job-round">${[[1, 'Minute (nicht runden)'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min'], [60, 'volle Stunde']].map(([v, l]) => `<option value="${v}" ${v === step ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <span class="hint">Tutorium = gehaltene Termine aus dem Stundenplan · Meeting = Termine der Art „Meeting“ oder mit „Meeting“ im Namen · Vorbereitung = alles andere. Pro Tag eine Zeile je Tätigkeit, aufgerundet und am Stück. Klick auf einen Tag zeigt seine Einzelzeiten.</span>`
        : `<span class="hint">Klick auf eine Zeile, um sie zu korrigieren.</span>`}
    </div>
  </div>`;
}
function jobExport(q, kind) {
  const ym = jobMonth(), [y, m] = ym.split('-').map(Number);
  let table;
  if ((UI.jobMode || 'days') === 'days') {
    const days = jobDays(q, ym), tot = days.reduce((a, d) => a + d.total, 0);
    table = [['Datum', 'Wochentag', 'Tätigkeit', 'Von', 'Bis', 'Dauer (h:mm)', 'Stunden', 'Tag gesamt (Std.)'],
      ...days.flatMap(d => d.blocks.map((b, i) => [d.date, d.wd, b.label, hm(b.from), hm(b.to), fmtHMM(b.dur), fmtDec(b.dur), i === d.blocks.length - 1 ? fmtDec(d.total) : ''])),
      ['Summe', '', '', '', '', fmtHMM(tot), fmtDec(tot), '']];
  } else {
    const rows = jobRows(q, ym).filter(r => !r.s.live), total = rows.reduce((a, r) => a + r.dur, 0);
    table = [['Datum', 'Wochentag', 'Von', 'Bis', 'Dauer (h:mm)', 'Stunden', 'Art', 'Tätigkeit'],
      ...rows.map(r => [r.date, r.wd, r.from, r.to, fmtHMM(r.dur), fmtDec(r.dur), JOB_CATS[jobCat(r.s)], r.what]),
      ['Summe', '', '', '', fmtHMM(total), fmtDec(total), '', '']];
  }
  const n = table.length - 2;
  if (kind === 'copy') {
    const tsv = table.map(c => c.join('\t')).join('\r\n');
    const html = `<table>${table.map((c, i) => `<tr>${c.map(x => i === 0 ? `<th>${esc(x)}</th>` : `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table>`;
    const done = () => toast(`${n} Zeilen kopiert – in Excel/Word einfügen (Strg+V)`);
    try {
      navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([tsv], { type: 'text/plain' }), 'text/html': new Blob([html], { type: 'text/html' }) })]).then(done, () => navigator.clipboard.writeText(tsv).then(done, () => toast('Kopieren nicht möglich')));
    } catch (e) { navigator.clipboard.writeText(tsv).then(done, () => toast('Kopieren nicht möglich')); }
    return;
  }
  const csv = '﻿' + table.map(c => c.map(x => /[;"\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `Stundenzettel-${q.name.replace(/[^\p{L}\p{N}]+/gu, '_')}-${y}-${pad(m)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  toast('CSV gespeichert (Downloads) – öffnet sich in Excel');
}
document.addEventListener('change', ev => {
  if (!ev.target.matches || !ev.target.matches('.js-job-round')) return;
  S.settings.jobRound = +ev.target.value; save(); render();
});

/* ---------------- Live timer ---------------- */
function updateLive() {
  if (!S.active) { document.title = APP; return; }
  const el = Date.now() - S.active.start;
  const t = taskById(S.active.taskId);
  $$('.js-clock').forEach(x => x.textContent = fmtClock(el));
  document.title = '● ' + fmtClock(el) + ' · ' + activeTitle();
  const ring = $('.js-ring');
  const showsActive = S.active.taskId ? S.focusTaskId === S.active.taskId : (!S.focusTaskId && S.focusQuestId === S.active.questId);
  const st = $('.js-subjtoday');
  if (st && showsActive) { const [d0, d1] = dayRange(today()); st.textContent = fmtH(questTracked(S.active.questId, d0, d1)); }
  if (ring && showsActive) {
    const p = UI.target ? Math.min(1, el / (UI.target * 60000)) : (el % 3600000) / 3600000;
    ring.style.width = (p * 100) + '%';
  }
  const tt = $('.js-tasktotal'); if (tt && S.active.taskId && S.focusTaskId === S.active.taskId) tt.textContent = fmtH(taskTotal(S.active.taskId));
  if (UI.target && !UI.targetHit && el >= UI.target * 60000) {
    UI.targetHit = true; chime(); toast(`${UI.target} Minuten geschafft. Zeit für eine kurze Pause?`);
    try { if (Notification.permission === 'granted') new Notification(APP, { body: `${UI.target} Minuten Fokus auf „${activeTitle()}“ geschafft.` }); } catch (e) { }
  }
}
let liveCount = 0;
setInterval(() => {
  updateLive();
  if (today() !== UI.lastDay) { UI.lastDay = today(); UI.tlDay = null; rollOver(); if (!busy()) render(); }
  if (UI.needRender && !busy()) { UI.needRender = false; render(); }
  if (++liveCount % 30 === 0 && !busy() && UI.view !== 'focus' && (S.active || UI.view === 'today')) render();
}, 1000);
function busy() {
  const a = document.activeElement;
  return UI.modal || UI.drag || (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'));
}

/* ---------------- Toast ---------------- */
function toast(msg, btn, fn) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span>${esc(msg)}</span>${btn ? `<button>${esc(btn)}</button>` : ''}`;
  if (btn) el.querySelector('button').onclick = () => { fn(); el.remove(); };
  $('#toast-root').appendChild(el);
  setTimeout(() => el.remove(), btn ? 6000 : 3200);
}

/* ---------------- Modals ---------------- */
function openModal(html, name, onMount) {
  UI.modal = name;
  $('#modal-root').innerHTML = `<div class="overlay">${html}</div>`;
  const ov = $('#modal-root .overlay');
  ov.addEventListener('mousedown', e => { if (e.target === ov) closeModal(); });
  onMount && onMount(ov);
  renderKeybar();
}
function closeModal() {
  if (!UI.modal) return;
  UI.modal = null; UI.pal = null; $('#modal-root').innerHTML = '';
  renderKeybar();
}
const questOptions = sel => `<option value="">Ohne Fach</option>${S.quests.filter(q => !q.archived || q.id === sel).map(q => `<option value="${q.id}" ${q.id === sel ? 'selected' : ''}>${esc(q.name)}${isJob(q) ? ' (Tutor-Job)' : ''}</option>`).join('')}<option value="__new">+ Neues Fach / Tutor-Job …</option>`;
/* „+ Neues Fach …“ direkt in einer Fach-Auswahl: anlegen, ohne den offenen Dialog zu verlieren */
document.addEventListener('change', ev => {
  const sel = ev.target;
  if (!sel.matches || !sel.matches('#modal-root select[name="quest"]') || sel.value !== '__new') return;
  const prev = sel.dataset.prev || '';
  const name = (prompt('Name des neuen Fachs (z. B. Lineare Algebra):') || '').trim();
  if (!name) { sel.value = prev; return; }
  const job = confirm(`„${name}“ als Tutor-Job / Arbeit anlegen?\n\nOK = Tutor-Job (zählt separat, nicht als Lernzeit)\nAbbrechen = normales Lernfach`);
  const used = new Set(S.quests.map(x => x.color));
  const q = { id: uid(), name, type: job ? 'job' : 'study', color: COLORS.find(c => !used.has(c)) || COLORS[S.quests.length % COLORS.length], weeklyGoal: 0, description: '', archived: false, createdAt: Date.now() };
  S.quests.push(q); save();
  const opt = document.createElement('option'); opt.value = q.id; opt.textContent = q.name + (job ? ' (Tutor-Job)' : '');
  sel.insertBefore(opt, sel.querySelector('option[value="__new"]'));
  sel.value = q.id; sel.dataset.prev = q.id;
  sel.dispatchEvent(new Event('change', { bubbles: true }));
  toast(`${job ? 'Tutor-Job' : 'Fach'} „${name}“ angelegt – Wochenziel kannst du unter Fächer setzen`);
});
document.addEventListener('focusin', ev => { const s = ev.target; if (s.matches && s.matches('#modal-root select[name="quest"]')) s.dataset.prev = s.value; });

function openTaskModal(task, def = {}) {
  const t = task || null;
  const qid = t ? t.questId : (def.questId ?? (UI.view === 'quests' ? UI.questId : null));
  const date = t ? t.date : (def.date !== undefined ? def.date : today());
  openModal(`<form class="modal" id="taskForm">
    <h3>${t ? 'Aufgabe bearbeiten' : 'Neue Aufgabe'}</h3>
    <input class="bigin" name="title" autocomplete="off" placeholder="Was ist zu tun?  (#fach @morgen !14.11. ~45)" value="${t ? esc(t.title) : ''}">
    <div class="row">
      <label>Fach<select class="field" name="quest">${questOptions(qid)}</select></label>
      <label>Wann<input class="field" type="date" name="date" value="${date || ''}">
        <div class="quick-dates"><button type="button" data-d="${today()}">Heute</button><button type="button" data-d="${addDays(today(), 1)}">Morgen</button><button type="button" data-d="">Ungeplant</button></div></label>
    </div>
    <div class="row">
      <label>Uhrzeit (optional)<input class="field" type="time" name="time" value="${t && t.time ? t.time : ''}"></label>
      <label>Dauer (Schätzung)<select class="field" name="estimate"><option value="">–</option>${[15, 30, 45, 60, 90, 120, 150, 180, 240].map(m => `<option value="${m}" ${t && +t.estimate === m ? 'selected' : ''}>${fmtEst(m)}</option>`).join('')}${t && t.estimate && ![15, 30, 45, 60, 90, 120, 150, 180, 240].includes(+t.estimate) ? `<option value="${t.estimate}" selected>${fmtEst(+t.estimate)}</option>` : ''}</select></label>
      <label>Deadline / Abgabe<input class="field" type="date" name="deadline" value="${t && t.deadline ? t.deadline : ''}">
        <div class="quick-dates"><button type="button" data-dl="${addDays(today(), 7)}">+1 Woche</button><button type="button" data-dl="">Keine</button></div></label>
    </div>
    <label style="margin-top:12px">Notizen<textarea class="field" name="notes">${t ? esc(t.notes || '') : ''}</textarea></label>
    <div class="actions">${t ? `<button type="button" class="btn ghost danger" data-del>Löschen</button>` : ''}<span class="grow"></span>
      <button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern <kbd>↵</kbd></button></div>
  </form>`, 'task', () => {
    const f = $('#taskForm');
    f.title.focus(); f.title.select();
    $$('.quick-dates button', f).forEach(b => b.onclick = () => { if ('dl' in b.dataset) f.deadline.value = b.dataset.dl; else f.date.value = b.dataset.d; });
    f.querySelector('[data-close]').onclick = closeModal;
    const del = f.querySelector('[data-del]'); if (del) del.onclick = () => { closeModal(); deleteTask(t.id); };
    f.notes.addEventListener('keydown', e => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const p = parseQuick(f.title.value, { questId: f.quest.value || null, date: f.date.value || null, deadline: f.deadline.value || null, estimate: +f.estimate.value || null, time: f.time.value || null });
      if (!p.title) { f.title.focus(); return; }
      if (p.time && !p.date) p.date = today();
      if (t) {
        t.title = p.title; setTaskQuest(t, p.questId); t.notes = f.notes.value; t.deadline = p.deadline; t.estimate = p.estimate;
        if (t.date !== p.date) moveTask(t, p.date);
        t.time = p.time;
      } else {
        const n = addTask({ ...p, notes: f.notes.value });
        UI.sel = n.id;
        toast(`Aufgabe angelegt · ${fmtRel(n.date)}${n.time ? ' ' + n.time : ''}${n.deadline ? ' · Abgabe ' + fmtShort(n.deadline) : ''}`);
      }
      closeModal(); commit();
    });
  });
}

/* Zeit nachtragen / Sitzung bearbeiten */
function openSessionModal(s, def = {}) {
  const editing = !!s;
  const t0 = s ? s.start : def.start || Date.now() - 3600000;
  const t1 = s ? s.end : def.end || Date.now();
  const task = s && taskById(s.taskId);
  const qid = s ? s.questId : (def.questId ?? null);
  openModal(`<form class="modal" id="sessForm">
    <h3>${editing ? 'Zeit bearbeiten' : 'Zeit nachtragen'}</h3>
    ${task ? `<p class="hint" style="margin-top:-6px">Aufgabe: <b>${esc(task.title)}</b></p>` : `<input class="bigin" name="label" autocomplete="off" placeholder="Was hast du gemacht? z. B. Vorlesung, Lernen, Übung" value="${esc(s ? s.label || '' : def.label || '')}">`}
    <div class="row">
      <label>Fach<select class="field" name="quest">${questOptions(qid)}</select></label>
      <label>Datum<input class="field" type="date" name="date" value="${dk(t0)}"></label>
    </div>
    <div class="row">
      <label>Von<input class="field" type="time" name="from" value="${hm(t0)}"></label>
      <label>Bis<input class="field" type="time" name="to" value="${hm(t1)}"></label>
      <label>Dauer<input class="field" name="dur" readonly tabindex="-1"></label>
    </div>
    <div class="hint">Zählt in deine Lernstunden, wenn ein Fach gewählt ist.</div>
    <div class="actions">${editing ? '<button type="button" class="btn ghost danger" data-del>Löschen</button>' : ''}<span class="grow"></span>
      <button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern <kbd>↵</kbd></button></div>
  </form>`, 'session', () => {
    const f = $('#sessForm');
    (f.label || f.quest).focus();
    const calc = () => { const a = parseHM(f.from.value), b = parseHM(f.to.value); f.dur.value = a != null && b != null ? (b > a ? fmtH((b - a) * 60000) : b < a ? fmtH((b + 1440 - a) * 60000) + ' (bis nächster Tag)' : '–') : ''; };
    f.from.oninput = calc; f.to.oninput = calc; calc();
    f.querySelector('[data-close]').onclick = closeModal;
    const del = f.querySelector('[data-del]');
    if (del) del.onclick = () => { closeModal(); snapshot('Zeit gelöscht'); S.sessions = S.sessions.filter(x => x.id !== s.id); save(); render(); };
    f.addEventListener('submit', e => {
      e.preventDefault();
      const a = parseHM(f.from.value), b = parseHM(f.to.value);
      if (a == null || b == null || b === a) { toast('Bitte gültige Zeiten eingeben (Bis nach Von).'); return; }
      // „Bis“ vor „Von“ = endet am nächsten Tag (über Mitternacht)
      if (b < a && !confirm(`Endet am nächsten Tag um ${f.to.value}? Das wären ${fmtH((b + 1440 - a) * 60000)}.`)) return;
      const base = parseDk(f.date.value || today()).getTime();
      const data = { questId: f.quest.value || null, start: base + a * 60000, end: base + (b < a ? b + 1440 : b) * 60000 };
      if (f.label) data.label = f.label.value.trim();
      if (editing) { Object.assign(s, data); if (task) setTaskQuest(task, data.questId); }
      else S.sessions.push({ id: uid(), taskId: null, manual: true, ...data });
      closeModal(); commit();
      toast(`${fmtH(data.end - data.start)} eingetragen`);
    });
  });
}

function openQuestModal(q) {
  const color = q ? q.color : COLORS[S.quests.length % COLORS.length];
  openModal(`<form class="modal" id="questForm">
    <h3>${q ? 'Fach bearbeiten' : 'Neues Fach'}</h3>
    <input class="bigin" name="name" autocomplete="off" placeholder="z. B. Analysis" value="${q ? esc(q.name) : ''}">
    <label>Notiz / Ziel<textarea class="field" name="description" placeholder="Optional, z. B. Klausur am 12.02.">${q ? esc(q.description || '') : ''}</textarea></label>
    <div class="row">
      <label>Farbe<div class="swatches">${COLORS.map(c => `<label><input type="radio" name="color" value="${c}" ${c === color ? 'checked' : ''}><span style="--c:${c}"></span></label>`).join('')}
        <label class="custom-sw" title="Eigene Farbe wählen"><input type="radio" name="color" value="custom" ${COLORS.includes(color) ? '' : 'checked'}><span class="js-custom-sw" style="--c:${COLORS.includes(color) ? '#888888' : color}">＋</span><input type="color" name="customColor" value="${COLORS.includes(color) ? '#e0703a' : color}"></label></div></label>
      <label>Wochenziel (Stunden)<input class="field" type="number" min="0" step="0.5" name="goal" value="${q ? (q.weeklyGoal || '') : 5}" placeholder="optional"></label>
    </div>
    <div class="row">
      <label>Kürzel für #<input class="field" name="tags" autocomplete="off" value="${esc(questTags(q).join(' '))}" placeholder="z. B. gdb  (mehrere mit Leerzeichen)"><small class="js-tag-msg muted"></small></label>
      <label>Art<select class="field" name="type"><option value="study" ${!q || !isJob(q) ? 'selected' : ''}>Lernfach (zählt als Lernzeit)</option><option value="job" ${q && isJob(q) ? 'selected' : ''}>Tutor-Job / Arbeit (zählt separat)</option></select></label>
    </div>
    <label style="margin-top:12px">Design<div class="pat-pick">${Object.entries(PATTERNS).map(([k, l]) => `<label title="${l}"><input type="radio" name="pattern" value="${k}" ${(q ? questPattern(q) : 'solid') === k ? 'checked' : ''}><span class="pat-prev pat-${k}" style="--c:${color}"><b>${l}</b></span></label>`).join('')}</div></label>
    <div class="row">
      <label>ECTS<input class="field" type="number" min="0" step="0.5" name="ects" value="${q && q.ects ? q.ects : ''}" placeholder="z. B. 8"></label>
      <label>Klausur (Datum)<input class="field" type="date" name="exam" value="${q ? questExamDate(q) || '' : ''}"><small class="muted">Midterms & Details im Tab Klausuren</small></label>
    </div>
    <div class="hint js-ects-hint"></div>
    <div class="actions">
      ${q ? `<button type="button" class="btn ghost" data-arch>${q.archived ? 'Reaktivieren' : 'Archivieren'}</button><button type="button" class="btn ghost danger" data-del>Löschen</button>` : ''}
      <span class="grow"></span><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern <kbd>↵</kbd></button></div>
  </form>`, 'quest', () => {
    const f = $('#questForm');
    f.name.focus(); f.name.select();
    f.querySelector('[data-close]').onclick = closeModal;
    // Farbe + Design: Vorschau live aktualisieren
    const curColor = () => { const v = (f.querySelector('input[name="color"]:checked') || {}).value; return v === 'custom' ? f.customColor.value : (v || color); };
    const paint = () => { const c = curColor(); $$('.pat-prev', f).forEach(p => p.style.setProperty('--c', c)); $('.js-custom-sw', f).style.setProperty('--c', f.customColor.value); };
    $$('input[name="color"]', f).forEach(r => r.onchange = paint);
    f.customColor.oninput = () => { f.querySelector('input[name="color"][value="custom"]').checked = true; paint(); };
    $('.js-custom-sw', f).onclick = ev => { ev.preventDefault(); f.customColor.click(); };
    let patTouched = !!(q && q.pattern);
    $$('input[name="pattern"]', f).forEach(r => r.onchange = () => { patTouched = true; });
    f.type.onchange = () => { if (!patTouched) { const v = f.type.value === 'job' ? 'striped' : 'solid'; f.querySelector(`input[name="pattern"][value="${v}"]`).checked = true; } };
    paint();
    const hintEl = $('.js-ects-hint', f);
    const upd = () => {
      const ects = parseFloat(f.ects.value) || 0;
      if (!ects) { hintEl.innerHTML = `ECTS × ${hoursPerEcts()} h ergibt dein Semester-Pensum. Vorlesungen und Tutorien, die du als besucht einträgst, zählen mit.`; return; }
      const full = ects * hoursPerEcts() * 3600000;
      const until = f.exam.value || workloadEnd();
      const share = semesterShare(until), total = full * share;
      const done = q ? questTracked(q.id, semStartMs()) : 0;
      const perW = until ? Math.max(0, total - done) / studyWeeksLeft(until) / 3600000 : null;
      hintEl.innerHTML = `${num(ects)} ECTS × ${hoursPerEcts()} h = <b>${num(full / 3600000, 0)} h</b> Pensum${share < 0.999 ? ` (anteilig ab ${fmtShort(countFrom())}: ${num(total / 3600000, 0)} h)` : ''}${done ? `, davon ${fmtHd(done)} schon geschafft` : ''}.` +
        (perW != null ? ` Bis ${fmtShort(until)} sind das <b>≈ ${num(perW)} h/Woche</b>. <button type="button" class="linkbtn js-take" style="font-size:12px">Als Wochenziel übernehmen</button>` : ' Mit Semesterende (⚙) oder Prüfungstermin berechne ich dein Wochenziel.');
      const tk = $('.js-take', hintEl); if (tk) tk.onclick = () => { f.goal.value = Math.ceil(perW * 2) / 2; };
    };
    f.ects.oninput = upd; f.exam.oninput = upd; upd();
    // Kürzel: doppelte Vergabe verhindern
    const tagClash = tags => { for (const t of tags) { const o = S.quests.find(x => x !== q && questTags(x).includes(t)); if (o) return [t, o]; } return null; };
    const tagMsg = () => {
      const tags = parseTags(f.tags.value), c = tagClash(tags), el = $('.js-tag-msg', f);
      el.classList.toggle('warn', !!c);
      el.textContent = c ? `#${c[0]} gehört schon zu „${c[1].name}“` : tags.length ? 'Schnelleingabe: ' + tags.map(t => '#' + t).join(' ') : '';
    };
    f.tags.oninput = tagMsg; tagMsg();
    const arch = f.querySelector('[data-arch]');
    if (arch) arch.onclick = () => { q.archived = !q.archived; closeModal(); commit(); toast(q.archived ? 'Fach archiviert' : 'Fach reaktiviert'); };
    const del = f.querySelector('[data-del]');
    if (del) del.onclick = () => {
      closeModal(); snapshot('Fach gelöscht');
      S.quests = S.quests.filter(x => x.id !== q.id);
      S.tasks.forEach(t => { if (t.questId === q.id) t.questId = null; });
      S.sessions.forEach(s => { if (s.questId === q.id) s.questId = null; });
      UI.questId = null; save(); render();
    };
    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = f.name.value.trim(); if (!name) { f.name.focus(); return; }
      const tags = parseTags(f.tags.value);
      const clash = tagClash(tags);
      if (clash) { f.tags.focus(); tagMsg(); return; }
      const data = { name, tags, description: f.description.value.trim(), color: curColor(), pattern: (f.querySelector('input[name="pattern"]:checked') || {}).value || 'solid', weeklyGoal: parseFloat(f.goal.value) || 0, ects: parseFloat(f.ects.value) || 0, type: f.type.value === 'job' ? 'job' : 'study' };
      let qq = q;
      if (q) Object.assign(q, data);
      else { qq = { id: uid(), createdAt: Date.now(), archived: false, ...data }; S.quests.push(qq); UI.view = 'quests'; UI.questId = qq.id; }
      // Klausurdatum aus dem Fach-Dialog → Eintrag im Tab Klausuren anlegen bzw. verschieben
      const ex = f.exam.value, cur = q ? questExamDate(q) : null;
      if (ex && ex !== cur) {
        const main = cur && examsOf(qq.id).find(x => isMainExam(x) && x.date === cur);
        if (main) main.date = ex; else exams().push({ id: uid(), createdAt: Date.now(), questId: qq.id, kind: 'klausur', title: '', date: ex, time: '', duration: 0, room: '', grade: '', note: '' });
      }
      closeModal(); commit();
    });
  });
}

function openHelp() {
  const keys = [
    ['Heute', 'H'], ['Woche', 'W'], ['Stundenplan', 'P'], ['Klausuren', 'K'], ['Fächer', 'Q'], ['Rückblick', 'R'], ['Fokus', 'F'], ['Meine Daten', 'D'], ['Einstellungen', ','],
    ['Neu in der aktuellen Ansicht (Aufgabe, Termin, Klausur, Fach)', 'N'], ['Neues Fach (überall)', 'Shift Q'], ['Befehlsmenü / Suche', 'Strg K'], ['Zeit nachtragen', 'Z'], ['Timer der Auswahl starten / stoppen', 'S'], ['Fach lernen (ohne Aufgabe)', 'L'], ['Fokus starten / pausieren', 'Leertaste (im Fokus)'],
    ['Im Fokus erledigen', 'Strg ↵'], ['Aufgabe auswählen', '↑ ↓'], ['Auswahl abhaken', 'Leertaste / X'],
    ['Auswahl fokussieren', '↵'], ['Auswahl bearbeiten', 'E'], ['Auswahl auf heute / morgen / ungeplant', 'T / M / B'],
    ['Auswahl löschen', 'Entf'], ['Woche vor / zurück', '← →'], ['Rückgängig', 'Strg Z'], ['Tastenkürzel', '?'],
  ];
  openModal(`<div class="modal"><h3>Tastenkürzel</h3><div class="keys">${keys.map(([a, b]) => `<div>${a}</div><div><kbd>${b}</kbd></div>`).join('')}</div>
    <div class="hint" style="margin-top:16px">Schnelleingabe: <b>#fach</b> ordnet zu · <b>@heute @morgen @fr @14.11.</b> plant den Tag · <b>@14:00</b> setzt die Uhrzeit · <b>!14.11.</b> Deadline · <b>~45</b> oder <b>~1,5h</b> geschätzte Dauer.</div>
    <div class="actions"><span class="grow"></span><button class="btn" data-close>Schließen</button></div></div>`, 'help', ov => { ov.querySelector('[data-close]').onclick = closeModal; });
}

function openSettings() {
  const th = S.settings.theme;
  openModal(`<div class="modal"><h3>Einstellungen</h3>
    <div class="set-row"><div>Design</div><div class="seg-ctl">${[['system', 'System'], ['light', 'Hell'], ['dark', 'Dunkel']].map(([v, l]) => `<button data-theme="${v}" class="${th === v ? 'on' : ''}">${l}</button>`).join('')}</div></div>
    <div class="set-row"><div>Vorlesungszeit<small>Ab Beginn wird dein Pensum gezählt. Wochenziel-basierte Fächer rechnen bis Vorlesungsende.</small></div><div style="display:flex;gap:6px;align-items:center"><input class="field" type="date" id="semS" value="${S.settings.semesterStart || ''}" style="width:auto"> – <input class="field" type="date" id="semE" value="${S.settings.semesterEnd || ''}" style="width:auto"></div></div>
    <div class="set-row"><div>Prüfungen bis<small>Ende des Prüfungszeitraums. Bis dahin verteilt Questbuch das ECTS-Pensum, denn die Klausurvorbereitung gehört dazu. Ein Prüfungstermin beim Fach hat Vorrang.</small></div><input class="field" type="date" id="exE" value="${S.settings.examEnd || ''}" style="width:auto"></div>
    <div class="set-row"><div>Lernpause<small>Zeitraum ohne Lernen, z. B. Weihnachten. Zählt nicht als Lernwoche.</small></div><div style="display:flex;gap:6px;align-items:center"><input class="field" type="date" id="brS" value="${S.settings.breakStart || ''}" style="width:auto"> – <input class="field" type="date" id="brE" value="${S.settings.breakEnd || ''}" style="width:auto"></div></div>
    <div class="set-row"><div>Zählen ab<small>Leer = automatisch ab deiner ersten erfassten Zeit${firstTrackedDay() ? ' (' + fmtShort(firstTrackedDay()) + ')' : ''}. Das Pensum wird anteilig berechnet, damit Wochen vor Questbuch nicht als Rückstand zählen.</small></div><input class="field" type="date" id="cntF" value="${S.settings.countFrom || ''}" style="width:auto"></div>
    <div class="set-row"><div>Stunden pro ECTS<small>Üblich sind 25–30 h Arbeitsaufwand pro ECTS-Punkt</small></div><select class="field" id="hpe" style="width:auto">${[25, 27, 28, 30].map(n => `<option ${hoursPerEcts() === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="set-row"><div>Lerntage pro Woche<small>Daraus wird dein Tagesziel berechnet (Wochenziele ÷ Lerntage)</small></div><select class="field" id="sdays" style="width:auto">${[3, 4, 5, 6, 7].map(n => `<option ${studyDays() === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="set-row"><div>Unerledigtes automatisch verschieben<small>Offene Aufgaben vergangener Tage landen morgens oben auf „Heute“. Die Uhrzeit entfällt, ↻ zeigt, wie oft schon verschoben wurde.</small></div><input type="checkbox" id="roll" ${S.settings.autoRoll !== false ? 'checked' : ''}></div>
    <div class="set-row"><div>Kürzel-Leiste anzeigen<small>Zeigt unten die passenden Tastenkürzel zur aktuellen Ansicht</small></div><input type="checkbox" id="keys" ${S.settings.showKeys !== false ? 'checked' : ''}></div>
    <div class="set-row"><div>Abhak-Sound<small>Das befriedigende „Tick“, wenn etwas erledigt ist</small></div><input type="checkbox" id="snd" ${S.settings.sound ? 'checked' : ''}></div>
    <div class="set-row"><div>Benachrichtigungen<small>Wenn ein Fokus-Ziel erreicht ist</small></div><button class="btn" id="notif">${('Notification' in window && Notification.permission === 'granted') ? 'Aktiv ✓' : 'Erlauben'}</button></div>
    <div class="set-row"><div>Sync zwischen Geräten<small>${SY.cfg ? `Verbunden mit <b>${esc(SY.cfg.repo)}</b> als „${esc(SY.cfg.device || '')}“${SY.last ? ' · zuletzt ' + hm(SY.last) : ''}` : 'Automatischer Abgleich über ein privates GitHub-Repo, z. B. mit deinem zweiten Laptop'}</small></div><div style="display:flex;gap:6px">${SY.cfg ? '<button class="btn" id="syncnow">Jetzt</button>' : ''}<button class="btn" id="syncset">${SY.cfg ? 'Verwalten' : 'Einrichten'}</button></div></div>
    <div class="set-row"><div>Meine Daten<small>Alle gespeicherten Fächer, Aufgaben, Zeiten, Termine und Klausuren als Tabellen ansehen und exportieren (Taste D)</small></div><button class="btn" data-act="my-data">Ansehen</button></div>
    <div class="set-row"><div>Datensicherung<small>Alles liegt lokal auf diesem PC. Exportiere regelmäßig ein Backup.</small></div><div style="display:flex;gap:6px"><button class="btn" id="exp">Exportieren</button><button class="btn" id="imp">Importieren</button></div></div>
    <div class="set-row"><div>Alle Daten löschen<small>Kann nicht rückgängig gemacht werden</small></div><button class="btn danger" id="wipe">Löschen …</button></div>
    <input type="file" id="impfile" accept=".json,application/json" hidden>
    <div class="actions"><span class="grow"></span><button class="btn" data-close>Fertig</button></div></div>`, 'settings', ov => {
    ov.querySelector('[data-close]').onclick = () => { closeModal(); render(); };
    $$('[data-theme]', ov).forEach(b => b.onclick = () => { S.settings.theme = b.dataset.theme; save(); applyTheme(); $$('[data-theme]', ov).forEach(x => x.classList.toggle('on', x === b)); });
    $('#sdays', ov).onchange = e => { S.settings.studyDays = +e.target.value; save(); };
    $('#hpe', ov).onchange = e => { S.settings.hoursPerEcts = +e.target.value; save(); };
    $('#semS', ov).onchange = e => { S.settings.semesterStart = e.target.value || null; save(); };
    $('#semE', ov).onchange = e => { S.settings.semesterEnd = e.target.value || null; save(); };
    $('#cntF', ov).onchange = e => { S.settings.countFrom = e.target.value || null; save(); };
    $('#exE', ov).onchange = e => { S.settings.examEnd = e.target.value || null; save(); };
    $('#brS', ov).onchange = e => { S.settings.breakStart = e.target.value || null; save(); };
    $('#brE', ov).onchange = e => { S.settings.breakEnd = e.target.value || null; save(); };
    $('#roll', ov).onchange = e => { S.settings.autoRoll = e.target.checked; save(); if (e.target.checked) rollOver(); };
    $('#keys', ov).onchange = e => { S.settings.showKeys = e.target.checked; save(); renderKeybar(); };
    $('#snd', ov).onchange = e => { S.settings.sound = e.target.checked; save(); if (e.target.checked) tick(); };
    $('#notif', ov).onclick = async e => { try { const p = await Notification.requestPermission(); e.target.textContent = p === 'granted' ? 'Aktiv ✓' : 'Blockiert'; } catch (x) { e.target.textContent = 'Nicht verfügbar'; } };
    $('#exp', ov).onclick = exportData;
    $('[data-act="my-data"]', ov).onclick = () => go('data');
    $('#syncset', ov).onclick = () => { closeModal(); openSyncModal(); };
    const sn = $('#syncnow', ov); if (sn) sn.onclick = () => { closeModal(); syncNow(true); };
    $('#imp', ov).onclick = () => $('#impfile', ov).click();
    $('#impfile', ov).onchange = e => importData(e.target.files[0]);
    $('#wipe', ov).onclick = () => { if (confirm('Wirklich ALLE Fächer, Aufgaben und Zeiten auf diesem Gerät löschen?' + (SY.cfg ? ' Der Sync wird dabei getrennt, die Daten im GitHub-Repo bleiben erhalten.' : ''))) { if (SY.cfg) syncDisconnect(false); S = defaults(); closeModal(); commit(); toast('Alle Daten gelöscht'); } };
  });
}
function exportData() {
  const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `questbuch-backup-${today()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  S.settings.lastBackup = Date.now(); save();
  toast('Sicherung gespeichert (Downloads)');
}
function importData(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!Array.isArray(d.tasks) || !Array.isArray(d.quests)) throw new Error('Format');
      if (!confirm(`Backup mit ${d.quests.length} Fächern und ${d.tasks.length} Aufgaben laden? Aktuelle Daten werden ersetzt.`)) return;
      UI.undo = JSON.stringify(S);
      S = Object.assign(defaults(), d); S.settings = Object.assign(defaults().settings, d.settings || {}); if (!Array.isArray(S.timetable)) S.timetable = [];
      closeModal(); commit(); toast('Backup geladen', 'Rückgängig', undo);
    } catch (e) { toast('Datei ist kein gültiges Questbuch-Backup'); }
  };
  r.readAsText(file);
}

/* ---- Befehlsmenü ---- */
function paletteItems(q) {
  const items = [];
  const A = (group, icon, label, sub, run, hint) => items.push({ group, icon, label, sub, run, hint });
  const at = S.active ? { title: activeTitle() } : null;
  if (q.trim()) {
    const p = parseQuick(q, {});
    if (p.title) A('Anlegen', '+', `Aufgabe „${p.title}“ anlegen`, `${fmtRel(p.date)}${p.time ? ' ' + p.time : ''}${p.questId ? ' · ' + questById(p.questId).name : ''}${p.estimate ? ' · ' + fmtEst(p.estimate) : ''}${p.deadline ? ' · Abgabe ' + fmtShort(p.deadline) : ''}`, () => { addTask(p); commit(); toast(`Aufgabe angelegt · ${fmtRel(p.date)}`); });
  }
  if (at) A('Aktionen', '⏸', `Timer stoppen – ${at.title}`, '', () => { stopSession(); commit(); });
  if (S.focusTaskId && !at) A('Aktionen', '▶', 'Fokus-Timer starten', taskById(S.focusTaskId)?.title || '', () => { startSession(S.focusTaskId); go('focus'); save(); });
  A('Aktionen', '+', 'Neue Aufgabe', '', () => openTaskModal(), 'N');
  A('Aktionen', '⏱', 'Zeit nachtragen (z. B. Vorlesung)', '', () => openSessionModal(null), 'Z');
  A('Aktionen', '⚑', 'Neues Fach', '', () => openQuestModal(), 'Shift Q');
  A('Navigation', '☀', 'Gehe zu Heute', '', () => go('today'), 'H');
  A('Navigation', '▦', 'Gehe zu Woche', '', () => go('plan', { weekOffset: 0 }), 'W');
  A('Navigation', '◎', 'Gehe zu Fokus', '', () => go('focus'), 'F');
  A('Navigation', '▮', 'Gehe zu Rückblick', '', () => go('review', { reviewOffset: 0 }), 'R');
  A('Navigation', '⚑', 'Gehe zu Fächer', '', () => go('quests', { questId: null }), 'Q');
  A('Navigation', '▤', 'Gehe zu Stundenplan', '', () => go('timetable'), 'P');
  A('Navigation', '✎', 'Gehe zu Klausuren', '', () => go('exams'), 'K');
  A('Navigation', '▦', 'Meine Daten ansehen / exportieren', '', () => go('data'), 'D');
  A('Aktionen', '+', 'Neue Klausur eintragen (auch Midterm)', '', () => openExamModal(null));
  A('Aktionen', '+', 'Neuer Termin im Stundenplan (Vorlesung, Tutorium …)', '', () => openTTModal(null));
  S.timetable.slice().sort(ttSort).forEach(e => A('Stundenplan', '▤', `${TT_KINDS[e.kind] || ''} ${ttTitle(e)}`, `${WD[e.weekday]} ${e.start}–${e.end}${e.room ? ' · ' + e.room : ''}${e.person ? ' · ' + e.person : ''}`, () => openTTModal(e)));
  A('Einstellungen', '◐', 'Design wechseln (Hell/Dunkel/System)', '', () => { const o = ['system', 'light', 'dark']; S.settings.theme = o[(o.indexOf(S.settings.theme) + 1) % 3]; commit(); toast('Design: ' + { system: 'System', light: 'Hell', dark: 'Dunkel' }[S.settings.theme]); });
  A('Einstellungen', '⌨', S.settings.showKeys === false ? 'Kürzel-Leiste einblenden' : 'Kürzel-Leiste ausblenden', '', () => { S.settings.showKeys = S.settings.showKeys === false; commit(); });
  A('Einstellungen', '♪', S.settings.sound ? 'Abhak-Sound ausschalten' : 'Abhak-Sound einschalten', '', () => { S.settings.sound = !S.settings.sound; commit(); });
  A('Einstellungen', '⚙', 'Einstellungen', '', openSettings, ',');
  A('Einstellungen', '☁', 'Sync zwischen Geräten einrichten', '', openSyncModal);
  A('Einstellungen', '⇩', 'Backup exportieren', '', exportData);
  A('Einstellungen', '?', 'Tastenkürzel', '', openHelp, '?');
  activeQuests().forEach(x => A('Lernen', '▶', `${x.name} lernen`, 'Lernzeit ohne Aufgabe starten', () => studyNow(x.id), 'L'));
  activeQuests().forEach(x => A('Fächer', '●', x.name, 'Fach öffnen', () => go('quests', { questId: x.id })));
  S.tasks.filter(t => !t.done).sort((a, b) => (a.date || '9') < (b.date || '9') ? -1 : 1).forEach(t => {
    const qq = questById(t.questId);
    A('Aufgaben', '○', t.title, `${fmtRel(t.date)}${qq ? ' · ' + qq.name : ''}${t.deadline ? ' · Abgabe ' + fmtShort(t.deadline) : ''}`, () => { S.focusTaskId = t.id; save(); go('focus'); }, 'Fokus');
  });
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(it => it.group === 'Anlegen' || words.every(w => (it.label + ' ' + it.sub).toLowerCase().includes(w))).slice(0, 60);
}
function openPalette() {
  if (UI.modal === 'palette') { closeModal(); return; }
  closeModal();
  UI.pal = { q: '', idx: 0, items: [] };
  openModal(`<div class="modal palette"><input id="palin" placeholder="Suchen, springen oder neue Aufgabe tippen …" autocomplete="off"><div class="pal-list" id="pallist"></div></div>`, 'palette', ov => {
    const inp = $('#palin', ov);
    const draw = () => {
      const P = UI.pal; P.items = paletteItems(P.q); P.idx = Math.min(P.idx, Math.max(0, P.items.length - 1));
      let g = '';
      $('#pallist').innerHTML = P.items.map((it, i) => {
        const head = it.group !== g ? `<div class="pal-group">${esc(it.group)}</div>` : ''; g = it.group;
        return head + `<div class="pal-item ${i === P.idx ? 'on' : ''}" data-i="${i}"><span class="ic">${esc(it.icon)}</span><span class="grow">${esc(it.label)} ${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>${it.hint ? `<kbd>${esc(it.hint)}</kbd>` : ''}</div>`;
      }).join('') || '<div class="empty">Nichts gefunden</div>';
      const on = $('.pal-item.on'); on && on.scrollIntoView({ block: 'nearest' });
    };
    const run = i => { const it = UI.pal.items[i]; if (!it) return; closeModal(); it.run(); };
    inp.addEventListener('input', () => { UI.pal.q = inp.value; UI.pal.idx = 0; draw(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); UI.pal.idx = Math.min(UI.pal.items.length - 1, UI.pal.idx + 1); draw(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); UI.pal.idx = Math.max(0, UI.pal.idx - 1); draw(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(UI.pal.idx); }
    });
    $('#pallist').addEventListener('mousemove', e => { const el = e.target.closest('.pal-item'); if (el && +el.dataset.i !== UI.pal.idx) { UI.pal.idx = +el.dataset.i; $$('.pal-item').forEach(x => x.classList.toggle('on', x === el)); } });
    $('#pallist').addEventListener('click', e => { const el = e.target.closest('.pal-item'); if (el) run(+el.dataset.i); });
    draw(); inp.focus();
  });
}

/* ---------------- Events ---------------- */
const ACT = {
  go: d => go(d.v, d.v === 'quests' ? { questId: null } : d.v === 'plan' ? { weekOffset: 0 } : {}),
  toggle: d => toggleDone(d.id),
  start: d => { startSession(d.id); commit(); const t = taskById(d.id); toast(`Timer läuft: „${t ? t.title : ''}“ · S stoppt, F öffnet den Fokus`); },
  stop: d => toggleTimer(d.id),
  complete: () => completeFocus(),
  unfocus: () => { stopSession(); S.focusTaskId = null; S.focusQuestId = null; commit(); },
  'ects-goal': d => { const q = questById(d.id); if (q) { q.weeklyGoal = +d.h; commit(); toast(`Wochenziel für ${q.name}: ${num(+d.h)} h`); } },
  'tt-yes': d => { const e = ttById(d.id); if (e) { logAttendance(e, d.d); tick(); commit(); toast(`${TT_KINDS[e.kind]} zählt für ${ttTitle(e)}`); } },
  'tt-no': d => { (S.ttSkip = S.ttSkip || []).push(d.id + '|' + d.d); commit(); },
  'tt-all-yes': () => { pendingAttendance().forEach(([e, k]) => logAttendance(e, k)); tick(); commit(); toast('Alle als besucht eingetragen'); },
  'tt-new': () => openTTModal(null),
  'tt-edit': d => { const e = ttById(d.id); if (e) openTTModal(e); },
  'tt-info': d => { const e = ttById(d.id); if (e) openTTInfo(e, d.d || today()); },
  study: d => studyNow(d.id),
  'study-toggle': d => toggleStudy(d.id),
  'study-end': () => endStudy(),
  'study-switch': () => openStudyPicker(),
  target: d => { UI.target = +d.m; UI.targetHit = S.active ? (Date.now() - S.active.start) >= UI.target * 60000 : false; render(); },
  'new-task': () => openTaskModal(null, defaultsForNew()),
  'new-quest': () => openQuestModal(),
  'open-quest': d => go('quests', { questId: d.id }),
  'edit-quest': d => openQuestModal(questById(d.id)),
  'edit-task': d => openTaskModal(taskById(d.id)),
  'job-month': d => { const [y, m] = jobMonth().split('-').map(Number); const n = new Date(y, m - 1 + +d.d, 1); const k = n.getFullYear() + '-' + pad(n.getMonth() + 1); UI.jobMonth = k > today().slice(0, 7) ? null : k; render(); },
  'job-mode': d => { UI.jobMode = d.m; UI.jobDay = null; render(); },
  'job-day': d => { UI.jobMode = 'raw'; UI.jobDay = d.d; render(); },
  'job-copy': d => { const q = questById(d.id); if (q) jobExport(q, 'copy'); },
  'job-csv': d => { const q = questById(d.id); if (q) jobExport(q, 'csv'); },
  'tum-import': () => openTumImport(),
  'data-tab': d => { UI.dataTab = d.t; render(); },
  'data-csv': d => dataCsv(d.t),
  'data-backup': () => { exportData(); render(); },
  'my-data': () => go('data'),
  'exam-new': d => openExamModal(null, { questId: d.q || null }),
  'exam-edit': d => { const x = examById(d.id); if (x) openExamModal(x); },
  'tl-day': d => { const t = today(), cur = UI.tlDay && UI.tlDay <= t ? UI.tlDay : t; const n = +d.d === 0 ? t : addDays(cur, +d.d); UI.tlDay = n >= t ? null : n; render(); },
  'edit-session': d => { const s = S.sessions.find(x => x.id === d.id); if (s) openSessionModal(s); },
  'log-time': () => openSessionModal(null),
  'open-day': d => { UI.weekOffset = 0; go('today'); if (d.d !== today()) toast('Die Tagesansicht zeigt immer heute – andere Tage planst du in der Woche.'); },
  unarchive: d => { questById(d.id).archived = false; commit(); },
  week: d => { UI.weekOffset = +d.d === 0 ? 0 : UI.weekOffset + (+d.d); render(); },
  'review-week': d => { UI.reviewOffset = +d.o; render(); },
  'overdue-today': () => { const t = today(); overdue().forEach(x => moveTask(x, t)); commit(); toast('Auf heute verschoben'); },
  'toggle-done-list': () => { UI.showDone = !UI.showDone; render(); },
  'today-fold': d => { const f = todayFolds(); f[d.k] = !f[d.k]; try { localStorage.setItem('questbuch.fold', JSON.stringify(f)); } catch (e) { } render(); },
  'hide-keys': () => { S.settings.showKeys = false; commit(); toast('Kürzel-Leiste ausgeblendet · wieder an unter ⚙ Einstellungen'); },
  palette: () => openPalette(),
  settings: () => openSettings(),
  help: () => openHelp(),
  'sync-now': () => syncNow(true),
};
function defaultsForNew() {
  if (UI.view === 'quests' && UI.questId) return { questId: UI.questId, date: null };
  if (UI.view === 'plan' && UI.weekOffset !== 0) return { date: addDays(weekStart(today()), 7 * UI.weekOffset) };
  return {};
}

document.addEventListener('click', e => {
  if (e.target.closest('#modal-root')) return;
  const el = e.target.closest('[data-act]');
  const row = e.target.closest('#view .task');
  if (el && !(row && el === row)) { e.preventDefault(); ACT[el.dataset.act]?.(el.dataset, el, e); return; }
  if (row) {
    if (UI.view === 'focus' && !S.focusTaskId && !S.focusQuestId) { S.focusTaskId = row.dataset.task; commit(); return; }
    setSel(row.dataset.task);
  }
});
document.addEventListener('dblclick', e => {
  const row = e.target.closest('#view .task');
  if (row && !e.target.closest('button')) { openTaskModal(taskById(row.dataset.task)); return; }
  const tc = e.target.closest('.tt-col');
  if (tc && !e.target.closest('.ttb')) {
    const r = tc.getBoundingClientRect();
    const m = Math.max(0, Math.min(22 * 60, Math.round(((+tc.dataset.sh) * 60 + (e.clientY - r.top) / TPX * 60) / 15) * 15));
    openTTModal(null, { weekday: +tc.dataset.wd, start: mToHM(m), end: mToHM(Math.min(23 * 60 + 45, m + 90)) });
    return;
  }
  const tl = e.target.closest('.tl');
  if (tl && !e.target.closest('.tl-block')) {
    const m = tlMinutes(tl, e.clientY);
    const base = parseDk(tl.dataset.drop.slice(3)).getTime();
    openSessionModal(null, { start: base + m * 60000, end: base + Math.min(24 * 60, m + 60) * 60000 });
  }
});
function tlMinutes(tl, clientY) {
  const r = tl.getBoundingClientRect();
  const m = (+tl.dataset.sh) * 60 + (clientY - r.top) / PX * 60;
  return Math.max(0, Math.min(23 * 60 + 45, Math.round(m / 15) * 15));
}

/* Schnelleingabe-Felder */
document.addEventListener('keydown', e => {
  const inp = e.target.closest && e.target.closest('.quickadd');
  if (!inp || e.key !== 'Enter') return;
  e.preventDefault(); e.stopPropagation();
  const v = inp.value.trim(); if (!v) return;
  const p = parseQuick(v, { date: inp.dataset.date || null, questId: inp.dataset.quest || null });
  if (!p.title) return;
  addTask(p);
  const key = inp.dataset.key;
  commit();
  const again = $(`.quickadd[data-key="${key}"]`); if (again) again.focus();
}, true);

/* Notizen automatisch speichern */
document.addEventListener('input', e => {
  const sl = e.target.closest && e.target.closest('[data-study-label]');
  if (sl) { S.studyLabel = sl.value; if (S.active && !S.active.taskId) S.active.label = sl.value; save(); renderTopbar(); updateLive(); return; }
  const ta = e.target.closest && e.target.closest('textarea[data-notes]');
  if (!ta) return;
  const t = taskById(ta.dataset.notes); if (t) { t.notes = ta.value; save(); }
});

/* Drag & Drop */
document.addEventListener('dragstart', e => {
  const el = e.target.closest && e.target.closest('[data-task][draggable]'); if (!el) return;
  UI.drag = el.dataset.task;
  e.dataTransfer.setData('text/plain', UI.drag); e.dataTransfer.effectAllowed = 'move';
  requestAnimationFrame(() => el.classList.add('dragging'));
});
document.addEventListener('dragend', () => { UI.drag = null; $$('.dragging,.dropover').forEach(x => x.classList.remove('dragging', 'dropover')); const g = $('.tl-ghost'); g && g.remove(); });
document.addEventListener('dragover', e => {
  const z = e.target.closest && e.target.closest('[data-drop]');
  if (!z || !UI.drag) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'move';
  $$('.dropover').forEach(x => x !== z && x.classList.remove('dropover'));
  z.classList.add('dropover');
  if (z.classList.contains('tl')) {
    let g = $('.tl-ghost', z);
    if (!g) { g = document.createElement('div'); g.className = 'tl-ghost'; z.appendChild(g); }
    const m = tlMinutes(z, e.clientY), t = taskById(UI.drag);
    g.style.top = ((m - (+z.dataset.sh) * 60) / 60 * PX) + 'px';
    g.style.height = (((t && +t.estimate) || 60) / 60 * PX) + 'px';
    g.textContent = mToHM(m);
  }
});
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('[data-drop]');
  if (!z || !UI.drag) return;
  e.preventDefault();
  const t = taskById(UI.drag); if (!t) return;
  if (z.dataset.drop.startsWith('tl:')) {
    const k = z.dataset.drop.slice(3), m = tlMinutes(z, e.clientY);
    if (t.date !== k) moveTask(t, k);
    t.time = mToHM(m); if (!t.estimate) t.estimate = 60;
    UI.drag = null; commit(); toast(`„${t.title}“ um ${t.time} geplant`);
    return;
  }
  const date = z.dataset.drop === 'backlog' ? null : z.dataset.drop;
  let before = e.target.closest('.task');
  if (before) {
    const r = before.getBoundingClientRect();
    if (e.clientY > r.top + r.height / 2) before = before.nextElementSibling && before.nextElementSibling.classList.contains('task') ? before.nextElementSibling : null;
  }
  const beforeId = before && before.dataset.task !== t.id ? before.dataset.task : null;
  moveTask(t, date, beforeId);
  UI.drag = null; commit();
});

/* Tastatur */
function visibleTaskIds() { return $$('#view .task').map(x => x.dataset.task); }
function setSel(id) {
  UI.sel = id;
  renderKeybar();
  $$('#view .task').forEach(x => x.classList.toggle('sel', x.dataset.task === id));
  const el = $(`#view .task[data-task="${id}"]`); el && el.scrollIntoView({ block: 'nearest' });
}
function moveSel(d) {
  const ids = visibleTaskIds(); if (!ids.length) return;
  let i = ids.indexOf(UI.sel);
  i = i < 0 ? (d > 0 ? 0 : ids.length - 1) : Math.max(0, Math.min(ids.length - 1, i + d));
  setSel(ids[i]);
}
document.addEventListener('keydown', e => {
  const tag = e.target.tagName || '';
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable;
  const ctrl = e.ctrlKey || e.metaKey;
  if (ctrl && e.key.toLowerCase() === 'k') { e.preventDefault(); openPalette(); return; }
  if (UI.modal) { if (e.key === 'Escape') { e.preventDefault(); closeModal(); } return; }
  if (ctrl && e.key === 'Enter') {
    e.preventDefault();
    if (UI.view === 'focus' && S.focusTaskId) completeFocus();
    else if (UI.view === 'focus' && S.focusQuestId) endStudy();
    else if (UI.sel) toggleDone(UI.sel);
    return;
  }
  if (typing) { if (e.key === 'Escape') e.target.blur(); return; }
  if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
  if (ctrl || e.altKey) return;
  const sel = taskById(UI.sel);
  const k = e.key;
  const handled = () => e.preventDefault();
  switch (k) {
    // N = Neues in der aktuellen Ansicht
    case 'n': case 'N': handled(); if (UI.view === 'timetable') openTTModal(null); else if (UI.view === 'exams') openExamModal(null); else if (UI.view === 'quests' && !UI.questId) openQuestModal(); else openTaskModal(null, defaultsForNew()); break;
    // Ansichten per Anfangsbuchstabe: H Heute · W Woche · P Stundenplan · K Klausuren · Q Fächer · R Rückblick · F Fokus
    case 'h': case 'H': handled(); go('today'); break;
    case 'w': case 'W': handled(); go('plan', { weekOffset: 0 }); break;
    case 'p': case 'P': handled(); go('timetable'); break;
    case 'k': case 'K': handled(); go('exams'); break;
    case 'd': case 'D': handled(); go('data'); break;
    case ',': handled(); openSettings(); break;
    case 'r': case 'R': handled(); go('review', { reviewOffset: 0 }); break;
    case 'q': handled(); go('quests', { questId: null }); break;
    case 'Q': handled(); openQuestModal(); break;
    case 'z': case 'Z': handled(); openSessionModal(null); break;
    case 'l': case 'L': handled(); openStudyPicker(); break;
    case 'f': case 'F': handled(); if (sel && !sel.done) S.focusTaskId = sel.id; go('focus'); break;
    case '1': go('today'); break;
    case '2': go('plan', { weekOffset: 0 }); break;
    case '3': go('review', { reviewOffset: 0 }); break;
    case '4': go('quests', { questId: null }); break;
    case '5': go('timetable'); break;
    case '6': go('exams'); break;
    case '?': handled(); openHelp(); break;
    case 'ArrowDown': case 'j': case 'J': handled(); moveSel(1); break;
    case 'ArrowUp': handled(); moveSel(-1); break;
    case 'ArrowLeft': case 'ArrowRight': {
      const d = k === 'ArrowLeft' ? -1 : 1;
      if (UI.view === 'plan') { UI.weekOffset += d; render(); }
      else if (UI.view === 'review') { UI.reviewOffset += d; render(); }
      break;
    }
    case ' ':
      handled();
      if (UI.view === 'focus' && !S.focusTaskId && S.focusQuestId && !sel) toggleStudy(S.focusQuestId);
      else if (UI.view === 'focus' && S.focusTaskId && !sel) toggleTimer();
      else if (sel) toggleDone(sel.id);
      else if (UI.view === 'focus' && S.focusTaskId) toggleTimer();
      break;
    case 'x': case 'X': if (sel) { handled(); toggleDone(sel.id); } break;
    case 's': case 'S':
      handled();
      if (sel && !sel.done) { const was = S.active && S.active.taskId === sel.id; toggleTimer(sel.id); toast(was ? 'Timer gestoppt' : `Timer läuft: „${sel.title}“`); }
      else if (S.active) { stopSession(); commit(); toast('Timer gestoppt'); }
      else if (S.focusTaskId) toggleTimer(S.focusTaskId);
      else if (S.focusQuestId) toggleStudy(S.focusQuestId);
      else toast('Wähle zuerst eine Aufgabe (↑ ↓), dann S drücken');
      break;
    case 'Enter':
      if (sel && !sel.done) { handled(); S.focusTaskId = sel.id; if (UI.view === 'focus') { UI.sel = null; startSession(sel.id); save(); } go('focus'); }
      break;
    case 'e': case 'E': if (sel) { handled(); openTaskModal(sel); } break;
    case 't': case 'T': if (sel) { handled(); moveTask(sel, today()); commit(); toast('Auf heute gelegt'); } break;
    case 'm': case 'M': if (sel) { handled(); moveTask(sel, addDays(today(), 1)); commit(); toast('Auf morgen verschoben'); } break;
    case 'b': case 'B': if (sel) { handled(); moveTask(sel, null); commit(); toast('Als ungeplant abgelegt'); } break;
    case 'Delete': case 'Backspace': if (sel) { handled(); deleteTask(sel.id); } break;
    case 'Escape': if (UI.sel) setSel(null); break;
  }
});

window.addEventListener('storage', e => { if (e.key === KEY) { load(); render(); } });
window.addEventListener('beforeunload', save);

UI.lastDay = today(); rollOver();
render();
setTimeout(checkStaleTimer, 400);
initSync();
