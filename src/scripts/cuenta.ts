/**
 * Controlador de "Mi selección" / "Cuenta de grupo" en la carta.
 * Solo presentación y eventos: el modelo está en src/lib/cuenta/model.ts, los importes en calc.ts
 * (céntimos enteros) y el guardado en storage.ts (localStorage versionado).
 * NO es un pedido ni un pago: nada sale de este teléfono.
 */
import { equalBp, formatBp, formatCents, parsePercent, splitCents } from '../lib/cuenta/money';
import * as M from '../lib/cuenta/model';
import { computeBill, type Bill, type Catalog, type LineResult } from '../lib/cuenta/calc';
import { browserStore, clearSession, loadSession, saveSession } from '../lib/cuenta/storage';
import type { Ui } from '../data/ui';
import type { CuentaUi } from '../data/ui-cuenta';

const { ui, c, catalog } = JSON.parse(document.getElementById('cm-data')!.textContent!) as { ui: Ui; c: CuentaUi; catalog: Catalog };

/* ───────────── estado ───────────── */
const store = browserStore();
const FRESH_MS = 6 * 60 * 60 * 1000; // cuenta sin tocar en 6 h = otra visita: se borra y se empieza de cero
const loaded = loadSession(store, new Set(Object.keys(catalog)));
if (loaded.session && Date.now() - loaded.session.updatedAt >= FRESH_MS) {
  clearSession(store);
  loaded.session = null;
}
let s: M.Session = loaded.session ?? M.createSession('solo');
let tab: 'people' | 'dishes' | 'total' = 'people';
const AVATAR = ['#2f351a', '#a64b2f', '#5d6b2e', '#6b4a2e', '#8a6a24', '#7a3b2b', '#3d5148', '#94583a'];

/* ───────────── utilidades ───────────── */
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ''));
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const itemName = (key: string) => { const i = catalog[key]; return i ? (i.label ? `${i.name} (${i.label})` : i.name) : key; };
const person = (id: string) => s.people.find((p) => p.id === id);
const who = (target: string) => (target === M.ALL ? c.everyoneLong : person(target)?.name ?? '');
const isGroup = () => s.mode === 'group';

type Kid = Node | string | null | undefined | false;
function h(tag: string, attrs: Record<string, string | number | boolean | undefined> = {}, ...kids: Kid[]): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') el.className = String(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids) if (k !== null && k !== undefined && k !== false) el.append(k);
  return el;
}
const ICONS = {
  minus: '<path d="M6 12h12" />',
  plus: '<path d="M12 6v12M6 12h12" />',
  pen: '<path d="M4.5 19.5l1-4L15.8 5.2a2 2 0 0 1 2.9 0l.1.1a2 2 0 0 1 0 2.9L8.5 18.5z" /><path d="M13.5 7.5l3 3" />',
  group: '<circle cx="8" cy="9" r="3" /><circle cx="16.5" cy="9" r="3" /><path d="M2.5 19.5c.6-3 2.7-4.7 5.5-4.7s4.9 1.7 5.5 4.7M12.5 15.4c1-.4 2.3-.6 4-.6 2.8 0 4.9 1.7 5.5 4.7" />',
  trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" />',
  alert: '<path d="M12 4l9 16H3z" /><path d="M12 10v4.5M12 17.2v.1" />',
};
const icon = (name: keyof typeof ICONS, cls = 'cm-ico') => {
  const el = h('span', { class: cls, 'aria-hidden': 'true' });
  el.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`; // solo iconos fijos, nunca texto del usuario
  return el;
};
function avatar(p: M.Person, size = '') {
  return h('span', { class: `cm-ava ${size}`, style: `--c:${AVATAR[p.color % AVATAR.length]}`, 'aria-hidden': 'true' }, [...p.name][0]?.toUpperCase() ?? '?');
}
const everyoneAvatar = (size = '') => { const e = icon('group', `cm-ava cm-ava--all ${size}`); return e; };
function stepper(attrs: Record<string, string>, qty: number, label: string) {
  const mk = (d: number, path: keyof typeof ICONS, aria: string) => {
    const b = h('button', { type: 'button', class: `cm-qty__btn cm-qty__${d < 0 ? 'dec' : 'inc'}`, 'data-lqty': d, ...attrs, 'aria-label': `${aria}: ${label}` });
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[path]}</svg>`;
    return b;
  };
  return h('div', { class: 'cm-qty cm-qty--row', 'data-n': qty }, mk(-1, 'minus', ui.remove), h('span', { class: 'cm-qty__n', 'aria-hidden': 'true' }, String(qty)), mk(1, 'plus', ui.add));
}
function bump(el: Element | null) {
  if (!el) return;
  el.classList.remove('is-bump');
  void (el as HTMLElement).offsetWidth;
  el.classList.add('is-bump');
}
const announce = (msg: string) => { $('cm-live').textContent = msg; };
const money = (n: number | null) => (n === null ? ui.consult : formatCents(n));

function persist() {
  s.updatedAt = Date.now();
  if (s.lines.length || isGroup()) saveSession(store, s);
  else clearSession(store);
}
function commit() { persist(); render(); }

/* ───────────── render ───────────── */
const sheet = $<HTMLDialogElement>('cm-sheet');

function render() {
  const bill = computeBill(s, catalog);
  document.documentElement.dataset.cuenta = s.mode;
  renderCarta();
  renderWho();
  renderBar(bill);
  renderSheet(bill);
}

function renderCarta() {
  document.querySelectorAll<HTMLElement>('.cm-dish .cm-qty').forEach((el) => {
    const n = M.qtyFor(s, el.dataset.key!);
    el.dataset.n = String(n);
    el.querySelector('.cm-qty__n')!.textContent = String(n);
  });
}

function renderWho() {
  const box = $('cm-who');
  box.hidden = !isGroup();
  if (!isGroup()) return;
  const chip = (target: string, label: string, ava: HTMLElement) =>
    h('button', { type: 'button', class: 'cm-chip', 'data-target': target, 'aria-pressed': String(s.target === target) }, ava, h('span', {}, label));
  const edit = h('button', { type: 'button', class: 'cm-chip cm-chip--edit', id: 'cm-who-edit', 'aria-label': c.editGroup }, icon('pen'));
  $('cm-who-list').replaceChildren(
    chip(M.ALL, c.everyone, everyoneAvatar('cm-ava--sm')),
    ...s.people.map((p) => chip(p.id, p.name, avatar(p, 'cm-ava--sm'))),
    edit,
  );
}

function renderBar(b: Bill) {
  const bar = $('cm-bar');
  bar.dataset.n = String(b.units);
  bar.dataset.kind = s.mode;
  bar.querySelector('.cm-bar__title')!.textContent = isGroup() ? s.name : ui.mySelection;
  const cnt = bar.querySelector<HTMLElement>('.cm-bar__count')!;
  const tot = bar.querySelector<HTMLElement>('.cm-bar__total')!;
  const dishes = count(b.units, ui.dishOne, ui.dishMany);
  cnt.hidden = !isGroup() && b.units === 0;
  cnt.textContent = isGroup() ? (b.units ? `${count(s.people.length, c.personOne, c.personMany)} · ${dishes}` : count(s.people.length, c.personOne, c.personMany)) : dishes;
  tot.hidden = b.units === 0;
  tot.textContent = b.total === 0 && b.consultUnits > 0 ? ui.consult : formatCents(b.total) + (b.consultUnits ? ' +' : '');
}

function renderSheet(b: Bill) {
  $('cm-sheet-title').textContent = isGroup() ? s.name : ui.mySelection;
  const sub = $('cm-sheet-sub');
  sub.hidden = !isGroup();
  sub.textContent = `${count(s.people.length, c.personOne, c.personMany)} · ${count(b.units, ui.dishOne, ui.dishMany)}`;

  const tabs = $('cm-tabs');
  tabs.hidden = !isGroup();
  tabs.querySelectorAll<HTMLElement>('[data-tab]').forEach((t) => {
    const on = t.dataset.tab === tab;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  const body = $('cm-sheet-body');
  if (isGroup()) { body.setAttribute('role', 'tabpanel'); body.setAttribute('aria-labelledby', `cm-tab-${tab}`); }
  else { body.removeAttribute('role'); body.removeAttribute('aria-labelledby'); }
  body.dataset.view = isGroup() ? tab : 'solo';
  body.replaceChildren(!isGroup() ? soloView(b) : tab === 'people' ? peopleView(b) : tab === 'dishes' ? dishesView(b) : totalView(b));

  $('cm-total-label').textContent = isGroup() ? c.groupTotal : b.consultUnits ? ui.totalKnown : ui.total;
  $('cm-total-value').textContent = formatCents(b.total);
  const cons = $('cm-total-consult');
  cons.hidden = b.consultUnits === 0;
  cons.textContent = b.consultUnits === 1 ? ui.plusConsultOne : fill(ui.plusConsultMany, { n: b.consultUnits });

  const link = (act: string, text: string, danger = false) => h('button', { type: 'button', class: `cm-link${danger ? ' cm-link--danger' : ''}`, 'data-link': act }, text);
  $('cm-sheet-links').replaceChildren(
    ...(isGroup()
      ? [link('edit', c.editGroup), link('new', c.newBill, true)]
      : [link('group', c.toGroup), b.units ? link('clear', ui.clear, true) : null].filter(Boolean) as HTMLElement[]),
  );
}

function soloView(b: Bill) {
  if (!b.lines.length) return h('p', { class: 'cm-empty' }, ui.empty);
  return h('ul', { class: 'cm-rows' }, ...b.lines.map((r) => {
    const label = itemName(r.line.key);
    return h('li', { class: 'cm-row' },
      h('div', { class: 'cm-row__info' },
        h('span', { class: 'cm-row__name' }, r.item.name),
        r.item.label ? h('span', { class: 'cm-row__label' }, r.item.label) : null,
        h('span', { class: 'cm-row__price' }, money(r.amount)),
      ),
      h('div', { class: 'cm-row__controls' },
        stepper({ 'data-line': r.line.id }, r.line.qty, label),
        h('button', { type: 'button', class: 'cm-link cm-row__del', 'data-ldel': r.line.id, 'aria-label': `${ui.remove}: ${label}` }, ui.remove),
      ),
    );
  }));
}

/** Detalle de cómo se reparte una línea: "Todos", "compartido · 50 %"… */
function shareText(r: LineResult, bp?: number) {
  if (r.everyone && r.shares.length > 1) return `${c.everyone} · ${formatBp(bp ?? r.shares[0]?.bp ?? 0)}`;
  if (bp !== undefined && r.shares.length > 1) return `${c.shared} · ${formatBp(bp)}`;
  return '';
}

function peopleView(b: Bill) {
  const wrap = h('div', { class: 'cm-ppl' });
  if (b.unassignedLines.length) {
    wrap.append(h('section', { class: 'cm-pblock cm-pblock--warn' },
      h('header', { class: 'cm-pblock__head' }, icon('alert', 'cm-ava cm-ava--warn'), h('h3', {}, c.unassigned), h('strong', {}, formatCents(b.unassigned))),
      h('p', { class: 'cm-pblock__hint' }, c.unassignedHint),
      h('ul', {}, ...b.unassignedLines.map((r) => itemButton(r, `× ${r.line.qty}`, r.amount))),
    ));
  }
  for (const p of b.people) {
    wrap.append(h('section', { class: 'cm-pblock', style: `--c:${AVATAR[p.person.color % AVATAR.length]}` },
      h('header', { class: 'cm-pblock__head' }, avatar(p.person), h('h3', {}, p.person.name),
        h('strong', {}, formatCents(p.total) + (p.consult ? ' +' : ''))),
      p.items.length
        ? h('ul', {}, ...p.items.map((it) => itemButton(it.line, [`× ${it.line.line.qty}`, shareText(it.line, it.bp)].filter(Boolean).join(' · '), it.amount)))
        : h('p', { class: 'cm-pblock__none' }, c.nothingYet),
    ));
  }
  return wrap;
}

function itemButton(r: LineResult, meta: string, amount: number | null) {
  return h('li', {}, h('button', { type: 'button', class: 'cm-pitem', 'data-assign': r.line.id, 'aria-label': `${itemName(r.line.key)} · ${meta} · ${money(amount)} — ${c.split}` },
    h('span', { class: 'cm-pitem__name' }, itemName(r.line.key)),
    h('span', { class: 'cm-pitem__meta' }, meta),
    h('span', { class: 'cm-pitem__amount' }, money(amount)),
  ));
}

function dishesView(b: Bill) {
  if (!b.lines.length) return h('p', { class: 'cm-empty' }, ui.empty);
  return h('ul', { class: 'cm-rows' }, ...b.lines.map((r) => {
    const label = itemName(r.line.key);
    let whoEl: HTMLElement;
    if (!r.shares.length) whoEl = h('span', { class: 'cm-tag cm-tag--warn' }, c.unassigned);
    else if (r.everyone) whoEl = h('span', { class: 'cm-tag' }, everyoneAvatar('cm-ava--xs'), c.everyone);
    else whoEl = h('span', { class: 'cm-stack' }, ...r.shares.map((x) => { const p = person(x.person)!; return h('span', { class: 'cm-stack__p' }, avatar(p, 'cm-ava--xs'), p.name); }));
    return h('li', { class: 'cm-row cm-row--dish' },
      h('div', { class: 'cm-row__info' },
        h('span', { class: 'cm-row__name' }, r.item.name),
        r.item.label ? h('span', { class: 'cm-row__label' }, r.item.label) : null,
        h('span', { class: 'cm-row__meta' }, r.unit === null ? ui.consult : `${r.line.qty} × ${formatCents(r.unit)}`),
        whoEl,
      ),
      h('div', { class: 'cm-row__controls' },
        h('span', { class: 'cm-row__price' }, money(r.amount)),
        stepper({ 'data-line': r.line.id }, r.line.qty, label),
        h('button', { type: 'button', class: 'cm-btn cm-btn--mini', 'data-assign': r.line.id, 'aria-label': `${c.split}: ${label}` }, c.split),
      ),
    );
  }));
}

function totalView(b: Bill) {
  const max = Math.max(1, ...b.people.map((p) => p.total), b.unassigned);
  const row = (ava: HTMLElement, name: string, amount: number, extra = '', cls = '') =>
    h('li', { class: `cm-brk ${cls}`, style: `--w:${(amount / max) * 100}%` }, ava, h('span', { class: 'cm-brk__name' }, name), h('span', { class: 'cm-brk__amount' }, formatCents(amount) + extra));
  return h('div', { class: 'cm-tot' },
    h('dl', { class: 'cm-stats' },
      h('div', {}, h('dt', {}, c.people), h('dd', {}, String(s.people.length))),
      h('div', {}, h('dt', {}, c.dishes), h('dd', {}, String(b.units))),
      h('div', {}, h('dt', {}, c.average), h('dd', {}, b.average === null ? '—' : formatCents(b.average))),
    ),
    h('ul', { class: 'cm-brks' },
      ...b.people.map((p) => row(avatar(p.person, 'cm-ava--sm'), p.person.name, p.total, p.consult ? ' +' : '')),
      b.unassigned || b.unassignedLines.length ? row(icon('alert', 'cm-ava cm-ava--sm cm-ava--warn'), c.unassigned, b.unassigned, '', 'cm-brk--warn') : null,
    ),
    h('p', { class: 'cm-note' }, c.averageNote),
  );
}

/* ───────────── carta: [+] / [−] ───────────── */
function changeDish(key: string, delta: number) {
  const before = M.qtyFor(s, key);
  if (delta > 0) M.addUnit(s, key); else M.removeUnit(s, key);
  if (M.qtyFor(s, key) === before) return;
  commit();
  const n = M.unitCount(s);
  const name = itemName(key);
  if (isGroup()) announce(fill(delta > 0 ? c.addedFor : c.removedFor, { name, who: who(s.target), n }));
  else announce(fill(delta > 0 ? ui.added : ui.removed, { name, n }));
  if (delta > 0) {
    bump(document.querySelector(`.cm-dish .cm-qty[data-key="${CSS.escape(key)}"] .cm-qty__n`));
    bump($('cm-bar'));
  }
}

/* ───────────── confirmación ───────────── */
const confirmDlg = $<HTMLDialogElement>('cm-confirm');
function confirmAction(title: string, body: string, yes: string): Promise<boolean> {
  $('cm-confirm-title').textContent = title;
  $('cm-confirm-body').textContent = body;
  $('cm-confirm-yes').textContent = yes;
  confirmDlg.returnValue = '';
  confirmDlg.showModal();
  confirmDlg.querySelector<HTMLElement>('[data-confirm="no"]')!.focus();
  return new Promise((res) => confirmDlg.addEventListener('close', () => res(confirmDlg.returnValue === 'yes'), { once: true }));
}

/* ───────────── bienvenida ───────────── */
const startDlg = $<HTMLDialogElement>('cm-start');
function openStart(warning = '') {
  const bill = computeBill(s, catalog);
  const has = s.lines.length > 0 || isGroup();
  $('cm-start-resume').hidden = !has;
  if (has) {
    $('cm-resume-title').textContent = isGroup() ? fill(c.resume, { name: s.name }) : c.resumeSolo;
    const parts = [isGroup() ? count(s.people.length, c.personOne, c.personMany) : '', count(bill.units, ui.dishOne, ui.dishMany), formatCents(bill.total)];
    $('cm-resume-meta').textContent = parts.filter(Boolean).join(' · ');
  }
  const warn = $('cm-start-warn');
  warn.textContent = warning || (store ? '' : c.storageOff);
  warn.hidden = !warn.textContent;
  startDlg.showModal();
}
startDlg.addEventListener('close', () => { try { sessionStorage.setItem('elolivo:inicio', '1'); } catch { /* sin almacenamiento */ } });

/* ───────────── grupo: crear / editar ───────────── */
const groupDlg = $<HTMLDialogElement>('cm-group');
const nameInput = $<HTMLInputElement>('cm-group-name');
const newPerson = $<HTMLInputElement>('cm-new-person');
type DraftPerson = { id: string | null; uid: string; name: string; color: number };
let gDraft: { mode: 'create' | 'edit' | 'convert'; people: DraftPerson[] } = { mode: 'create', people: [] };

function openGroup(mode: 'create' | 'edit' | 'convert') {
  gDraft = { mode, people: mode === 'edit' ? s.people.map((p) => ({ id: p.id, uid: p.id, name: p.name, color: p.color })) : [] };
  nameInput.value = mode === 'edit' ? s.name : '';
  newPerson.value = '';
  $('cm-group-title').textContent = mode === 'edit' ? c.editTitle : c.setupTitle;
  $('cm-group-save').textContent = mode === 'edit' ? c.save : c.goToMenu;
  groupMsg('');
  renderDraftPeople();
  groupDlg.showModal();
  (mode === 'edit' ? newPerson : nameInput).focus();
}
function groupMsg(text: string) { $('cm-group-msg').textContent = text; }
function nextColor() {
  const used = new Set(gDraft.people.map((p) => p.color));
  return [...Array(M.COLORS).keys()].find((k) => !used.has(k)) ?? gDraft.people.length % M.COLORS;
}
function renderDraftPeople() {
  $('cm-people').replaceChildren(...gDraft.people.map((p, i) =>
    h('li', { class: 'cm-person' },
      avatar({ id: p.uid, name: p.name || '?', color: p.color }),
      h('input', { class: 'cm-input', type: 'text', value: p.name, maxlength: M.MAX_NAME, autocomplete: 'off', 'data-pname': p.uid, 'aria-label': fill(c.personNameLabel, { n: i + 1 }) }),
      h('button', { type: 'button', class: 'cm-iconbtn', 'data-premove': p.uid, 'aria-label': fill(c.removePerson, { name: p.name }) }, icon('trash')),
    )));
  const names = gDraft.people.map((p) => M.cleanName(p.name).toLocaleLowerCase()).filter(Boolean);
  if (new Set(names).size !== names.length) groupMsg(c.sameName);
}
function addDraftPerson(): boolean {
  const name = M.cleanName(newPerson.value);
  if (!name) return false;
  if (gDraft.people.length >= M.MAX_PEOPLE) { groupMsg(fill(c.maxPeople, { n: M.MAX_PEOPLE })); return false; }
  gDraft.people.push({ id: null, uid: M.newId(), name, color: nextColor() });
  newPerson.value = '';
  groupMsg('');
  renderDraftPeople();
  return true;
}
async function removeDraftPerson(uid: string) {
  const p = gDraft.people.find((x) => x.uid === uid);
  if (!p) return;
  if (p.id) {
    const use = M.personUsage(s, p.id);
    if (use.solo + use.shared > 0 && !(await confirmAction(fill(c.confirmPersonTitle, { name: p.name }), c.confirmPersonBody, c.confirmPersonYes))) return;
  }
  gDraft.people = gDraft.people.filter((x) => x.uid !== uid);
  renderDraftPeople();
  newPerson.focus();
}
function saveGroup() {
  addDraftPerson();
  const people = gDraft.people.map((p) => ({ ...p, name: M.cleanName(p.name) }));
  const blank = people.findIndex((p) => !p.name);
  if (blank >= 0) { groupMsg(c.needPeople); document.querySelectorAll<HTMLInputElement>('[data-pname]')[blank]?.focus(); return; }
  if (!people.length) { groupMsg(c.needPeople); newPerson.focus(); return; }

  if (gDraft.mode === 'create') s = M.createSession('group');
  if (gDraft.mode === 'convert') M.toGroup(s);
  s.name = M.cleanName(nameInput.value) || c.defaultGroupName;
  if (gDraft.mode === 'edit') {
    const keep = new Set(people.map((p) => p.id).filter(Boolean));
    for (const p of [...s.people]) if (!keep.has(p.id)) M.removePerson(s, p.id);
    for (const p of people) if (p.id) M.renamePerson(s, p.id, p.name);
  }
  for (const p of people) if (!p.id) { const created = M.addPerson(s, p.name); if (created) created.color = p.color; }
  groupDlg.close();
  if (startDlg.open) startDlg.close();
  tab = 'people';
  commit();
  announce(fill(c.nowFor, { who: who(s.target) }));
}
$('cm-group-form').addEventListener('submit', (e) => { e.preventDefault(); saveGroup(); });
newPerson.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  if (!addDraftPerson() && gDraft.people.length) saveGroup();
  else newPerson.focus();
});
nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); newPerson.focus(); } });
$('cm-people').addEventListener('input', (e) => {
  const inp = e.target as HTMLInputElement;
  const p = gDraft.people.find((x) => x.uid === inp.dataset.pname);
  if (!p) return;
  p.name = inp.value;
  const ava = inp.previousElementSibling;
  if (ava) ava.textContent = [...M.cleanName(inp.value)][0]?.toUpperCase() ?? '?';
});

/* ───────────── repartir un plato ───────────── */
const assignDlg = $<HTMLDialogElement>('cm-assign');
let aDraft: { lineId: string; key: string; qty: number; everyone: boolean; sel: Set<string>; custom: boolean; pct: Map<string, string> } | null = null;
const pctText = (bp: number) => (bp / 100).toFixed(2).replace('.', ',').replace(/,00$/, '');

function openAssign(lineId: string) {
  const line = s.lines.find((l) => l.id === lineId);
  if (!line) return;
  const sp = line.split;
  const sel = new Set(sp.type === 'all' ? s.people.map((p) => p.id) : M.splitPeople(s, sp));
  aDraft = { lineId, key: line.key, qty: line.qty, everyone: sp.type === 'all', sel, custom: sp.type === 'custom', pct: new Map() };
  if (sp.type === 'custom') for (const x of sp.shares) aDraft.pct.set(x.person, pctText(x.bp));
  $('cm-assign-title').textContent = itemName(line.key);
  const unit = catalog[line.key]?.price ?? null;
  $('cm-assign-unit').textContent = unit === null ? ui.consult : `${formatCents(unit)} / ${ui.dishOne}`;
  renderAssign();
  assignDlg.showModal();
}
function orderedSel() { return s.people.filter((p) => aDraft!.sel.has(p.id)); }
function resetPct() {
  const ppl = orderedSel();
  const bps = equalBp(ppl.length);
  aDraft!.pct = new Map(ppl.map((p, i) => [p.id, pctText(bps[i])]));
}
function renderAssign() {
  const d = aDraft!;
  const q = $('cm-assign-qty');
  q.dataset.n = String(d.qty);
  q.querySelector('.cm-qty__n')!.textContent = String(d.qty);
  $('cm-assign-people').replaceChildren(
    h('button', { type: 'button', class: 'cm-chip', 'data-achip': M.ALL, 'aria-pressed': String(d.everyone) }, everyoneAvatar('cm-ava--sm'), h('span', {}, c.everyoneLong)),
    ...s.people.map((p) => h('button', { type: 'button', class: 'cm-chip', 'data-achip': p.id, 'aria-pressed': String(d.sel.has(p.id)) }, avatar(p, 'cm-ava--sm'), h('span', {}, p.name))),
  );
  const seg = $('cm-assign-mode');
  seg.hidden = d.sel.size < 2;
  if (d.sel.size < 2) d.custom = false;
  seg.querySelectorAll<HTMLElement>('[data-mode]').forEach((b) => b.setAttribute('aria-checked', String((b.dataset.mode === 'custom') === d.custom)));

  const list = $('cm-assign-shares');
  list.dataset.mode = d.custom ? 'custom' : 'equal';
  list.replaceChildren(...orderedSel().map((p) => h('li', { class: 'cm-share', 'data-share': p.id },
    avatar(p, 'cm-ava--sm'),
    h('span', { class: 'cm-share__name' }, p.name),
    d.custom
      ? h('label', { class: 'cm-pct' },
          h('input', { class: 'cm-input cm-pct__in', type: 'text', inputmode: 'decimal', value: d.pct.get(p.id) ?? '0', 'data-pct': p.id, 'aria-label': fill(c.pctLabel, { name: p.name }) }),
          h('span', { 'aria-hidden': 'true' }, '%'))
      : h('span', { class: 'cm-share__pct' }),
    h('span', { class: 'cm-share__amount' }),
  )));
  updateAssignPreview();
}
/** Recalcula importes y validación sin reconstruir la lista (no se pierde el foco al escribir). */
function updateAssignPreview() {
  const d = aDraft!;
  const unit = catalog[d.key]?.price ?? null;
  const total = unit === null ? null : unit * d.qty;
  $('cm-assign-total').textContent = money(total);
  const ppl = orderedSel();
  const msg = $('cm-assign-msg');
  const save = $<HTMLButtonElement>('cm-assign-save');
  msg.replaceChildren();
  msg.dataset.state = '';

  let bps: (number | null)[] = d.custom ? ppl.map((p) => parsePercent(d.pct.get(p.id) ?? '')) : equalBp(ppl.length);
  let valid = ppl.length > 0;
  if (!ppl.length) { msg.textContent = c.pickSomeone; msg.dataset.state = 'warn'; }
  if (d.custom && ppl.length) {
    const ok = bps.every((x) => x !== null);
    const sum = ok ? (bps as number[]).reduce((a, b) => a + b, 0) : NaN;
    valid = ok && sum === 10000 && (bps as number[]).some((x) => x > 0);
    msg.dataset.state = valid ? 'ok' : 'warn';
    msg.append(h('span', {}, !ok ? '0–100 %' : sum === 10000 ? c.exact : sum < 10000 ? fill(c.left, { pct: formatBp(10000 - sum) }) : fill(c.over, { pct: formatBp(sum - 10000) })));
    if (!valid) msg.append(h('button', { type: 'button', class: 'cm-link', 'data-equalize': '' }, c.equalize));
  }
  const amounts = valid && total !== null ? splitCents(total, bps as number[]) : null;
  ppl.forEach((p, i) => {
    const li = $('cm-assign-shares').querySelector<HTMLElement>(`[data-share="${CSS.escape(p.id)}"]`);
    if (!li) return;
    const pctEl = li.querySelector('.cm-share__pct');
    if (pctEl) pctEl.textContent = formatBp(bps[i] ?? 0);
    li.querySelector('.cm-share__amount')!.textContent = amounts ? formatCents(amounts[i]) : total === null ? ui.consult : '—';
    li.querySelector('.cm-pct__in')?.setAttribute('aria-invalid', String(bps[i] === null));
  });
  save.disabled = !valid;
}
function saveAssign() {
  const d = aDraft!;
  const ppl = orderedSel();
  let split: M.Split;
  if (d.custom) split = { type: 'custom', shares: ppl.map((p) => ({ person: p.id, bp: parsePercent(d.pct.get(p.id) ?? '') ?? -1 })) };
  else if (d.everyone) split = { type: 'all' };
  else split = { type: 'equal', people: ppl.map((p) => p.id) };
  const err = M.validateSplit(s, split);
  if (err) { updateAssignPreview(); return; }
  M.setQty(s, d.lineId, d.qty);
  M.setSplit(s, d.lineId, split);
  assignDlg.close();
  commit();
}
$('cm-assign-shares').addEventListener('input', (e) => {
  const inp = e.target as HTMLInputElement;
  if (!inp.dataset.pct || !aDraft) return;
  aDraft.pct.set(inp.dataset.pct, inp.value);
  updateAssignPreview();
});
assignDlg.addEventListener('close', () => { aDraft = null; });

/* ───────────── eventos ───────────── */
document.addEventListener('click', async (e) => {
  const t = e.target as HTMLElement;
  const at = <T extends HTMLElement = HTMLElement>(sel: string) => t.closest<T>(sel);
  let el: HTMLElement | null;

  // fondo de un diálogo → cerrar
  if (t instanceof HTMLDialogElement) { t.close(t === confirmDlg ? 'no' : ''); return; }

  if ((el = at('.cm-dish .cm-qty [data-act]'))) {
    changeDish(el.closest<HTMLElement>('.cm-qty')!.dataset.key!, el.dataset.act === 'inc' ? 1 : -1);
    return;
  }
  if ((el = at('[data-target]'))) {
    s.target = el.dataset.target!;
    commit();
    announce(fill(c.nowFor, { who: who(s.target) }));
    bump($('cm-who-list').querySelector(`[data-target="${CSS.escape(s.target)}"] .cm-ava`));
    return;
  }
  if (at('#cm-who-edit')) { openGroup('edit'); return; }
  if (at('#cm-bar')) { sheet.showModal(); return; }
  if ((el = at('[data-confirm]'))) { confirmDlg.close(el.dataset.confirm); return; }
  if ((el = at('[data-close]'))) { el.closest('dialog')?.close(); return; }

  // panel de la cuenta
  if ((el = at('[data-tab]'))) { tab = el.dataset.tab as typeof tab; render(); $(`cm-tab-${tab}`).focus(); return; }
  if ((el = at('[data-lqty]')) && el.dataset.line) {
    const line = s.lines.find((l) => l.id === el!.dataset.line);
    if (line) { M.setQty(s, line.id, line.qty + Number(el.dataset.lqty)); commit(); }
    return;
  }
  if ((el = at('[data-ldel]'))) { M.removeLine(s, el.dataset.ldel!); commit(); return; }
  if ((el = at('[data-assign]'))) { openAssign(el.dataset.assign!); return; }
  if ((el = at('[data-link]'))) {
    const act = el.dataset.link;
    if (act === 'group') openGroup('convert');
    else if (act === 'edit') openGroup('edit');
    else if (act === 'clear' && (await confirmAction(c.confirmClearTitle, c.confirmClearBody, c.confirmClearYes))) { s.lines = []; commit(); }
    else if (act === 'new' && (await confirmAction(c.confirmNewTitle, c.confirmNewBody, c.confirmNewYes))) {
      s = M.createSession('solo');
      clearSession(store);
      sheet.close();
      render();
      openStart();
    }
    return;
  }

  // bienvenida
  if ((el = at('[data-start]'))) {
    const act = el.dataset.start;
    if (act === 'group') { openGroup('create'); return; }
    if (act === 'solo') { s = M.createSession('solo'); commit(); }
    startDlg.close();
    return;
  }

  // grupo
  if (at('#cm-add-person')) { addDraftPerson(); newPerson.focus(); return; }
  if ((el = at('[data-premove]'))) { removeDraftPerson(el.dataset.premove!); return; }

  // repartir
  if (aDraft) {
    if ((el = at('[data-aqty]'))) {
      aDraft.qty = Math.max(1, Math.min(M.MAX_QTY, aDraft.qty + Number(el.dataset.aqty)));
      renderAssign();
      return;
    }
    if ((el = at('[data-achip]'))) {
      const id = el.dataset.achip!;
      const all = s.people.map((p) => p.id);
      if (id === M.ALL) {
        aDraft.everyone = !aDraft.everyone;
        aDraft.sel = new Set(aDraft.everyone ? all : []);
      } else {
        if (aDraft.sel.has(id)) aDraft.sel.delete(id); else aDraft.sel.add(id);
        aDraft.everyone = aDraft.sel.size === all.length && all.length > 1;
      }
      if (aDraft.custom) resetPct();
      renderAssign();
      return;
    }
    if ((el = at('[data-mode]'))) {
      aDraft.custom = el.dataset.mode === 'custom';
      if (aDraft.custom) resetPct();
      renderAssign();
      return;
    }
    if (at('[data-equalize]')) { resetPct(); renderAssign(); return; }
    if (at('#cm-assign-save')) { saveAssign(); return; }
    if (at('#cm-assign-remove')) {
      const d = aDraft;
      if (await confirmAction(fill(c.confirmDishTitle, { name: itemName(d.key) }), '', c.confirmDishYes)) {
        M.removeLine(s, d.lineId);
        assignDlg.close();
        commit();
      }
    }
  }
});

// pestañas con flechas (patrón ARIA tabs)
$('cm-tabs').addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const order = ['people', 'dishes', 'total'] as const;
  tab = order[(order.indexOf(tab) + (e.key === 'ArrowRight' ? 1 : 2)) % 3];
  render();
  $(`cm-tab-${tab}`).focus();
});

// si la cuenta cambia en otra pestaña del mismo navegador, se sincroniza
addEventListener('storage', (e) => {
  if (e.key !== null && e.key !== 'elolivo:cuenta') return;
  const r = loadSession(store, new Set(Object.keys(catalog)));
  s = r.session ?? M.createSession('solo');
  render();
});

/* ───────────── arranque ───────────── */
render();
requestAnimationFrame(() => {
  let seen = false;
  try { seen = sessionStorage.getItem('elolivo:inicio') === '1'; } catch { /* sin almacenamiento */ }
  const has = s.lines.length > 0 || isGroup();
  const fresh = Date.now() - s.updatedAt < FRESH_MS;
  try {
    if (loaded.status === 'corrupt' || loaded.status === 'future') openStart(c.restoreFailed);
    else if (has && fresh) return;
    else if (!seen) openStart();
  } catch { /* navegadores sin <dialog>: la carta funciona igual */ }
});
