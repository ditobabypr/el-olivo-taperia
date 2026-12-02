/**
 * Pruebas de la lógica de la cuenta (sin navegador).
 * Ejecutar: npm test
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { equalBp, formatCents, parsePercent, splitCents, toCents } from '../src/lib/cuenta/money.ts';
import {
  ALL, addPerson, addUnit, createSession, personUsage, qtyFor, removePerson, removeUnit, setQty, setSplit, toGroup,
  type Session,
} from '../src/lib/cuenta/model.ts';
import { computeBill, isBalanced, type Catalog } from '../src/lib/cuenta/calc.ts';
import { STORAGE_KEY, loadSession, parseStored, saveSession, serialize, type StoreLike } from '../src/lib/cuenta/storage.ts';

const catalog: Catalog = {
  croquetas: { name: 'Croquetas', price: 1200 },
  ensaladilla: { name: 'Ensaladilla', price: 800 },
  bravas: { name: 'Bravas', price: 800 },
  pan: { name: 'Pan', price: 100 },
  'gambas:half': { name: 'Gambas', label: '½', price: 550 },
  'gambas:full': { name: 'Gambas', label: 'Ración', price: 700 },
  jamon: { name: 'Jamón', price: null },
  raro: { name: 'Raro', price: 1001 },
};

function group(names: string[]) {
  const s = createSession('group');
  const ids = names.map((n) => addPerson(s, n)!.id);
  return { s, ids };
}
const personTotal = (s: Session, id: string) => computeBill(s, catalog).people.find((p) => p.person.id === id)!.total;

/* ── dinero ── */
test('splitCents reparte sin perder céntimos y de forma determinista', () => {
  assert.deepEqual(splitCents(1000, [1, 1, 1]), [334, 333, 333]);
  assert.deepEqual(splitCents(1001, [1, 1, 1, 1]), [251, 250, 250, 250]);
  assert.deepEqual(splitCents(1, [1, 1]), [1, 0]);
  assert.deepEqual(splitCents(1200, [5000, 5000]), [600, 600]);
  assert.deepEqual(splitCents(999, [7000, 3000]), [699, 300]);
  for (let t = 0; t < 2000; t += 7) for (const w of [[1, 2, 3], [3333, 3333, 3334], [1, 1, 1, 1, 1, 1, 1]])
    assert.equal(splitCents(t, w).reduce((a, b) => a + b, 0), t);
  assert.throws(() => splitCents(100, [0, 0]));
  assert.throws(() => splitCents(1.5, [1]));
});

test('conversión y formato', () => {
  assert.equal(toCents(8.5), 850);
  assert.equal(toCents(0.1 + 0.2), 30);
  assert.equal(formatCents(850), '8,50 €');
  assert.equal(formatCents(5), '0,05 €');
  assert.deepEqual(equalBp(3), [3334, 3333, 3333]);
  assert.equal(parsePercent('33,33'), 3333);
  assert.equal(parsePercent('100'), 10000);
  assert.equal(parsePercent('101'), null);
  assert.equal(parsePercent('abc'), null);
  assert.equal(parsePercent('12.345'), null);
});

/* ── casos de la especificación ── */
test('1. una persona pide un plato', () => {
  const { s, ids: [laura] } = group(['Laura']);
  addUnit(s, 'croquetas', laura);
  const b = computeBill(s, catalog);
  assert.equal(b.total, 1200);
  assert.equal(personTotal(s, laura), 1200);
  assert.ok(isBalanced(b));
});

test('2. dos personas comparten un plato (12 € → 6 € + 6 €) y el total cuenta el plato una vez', () => {
  const { s, ids: [laura, pablo] } = group(['Laura', 'Pablo']);
  const l = addUnit(s, 'croquetas', laura)!;
  addUnit(s, 'ensaladilla', laura);
  addUnit(s, 'bravas', pablo);
  assert.equal(setSplit(s, l.id, { type: 'equal', people: [laura, pablo] }), null);
  const b = computeBill(s, catalog);
  assert.equal(b.total, 1200 + 800 + 800);
  assert.equal(personTotal(s, laura), 600 + 800);
  assert.equal(personTotal(s, pablo), 600 + 800);
  assert.ok(isBalanced(b));
});

test('3. cuatro personas comparten una ración que no divide exacto', () => {
  const { s, ids } = group(['Laura', 'Pablo', 'Marta', 'Carlos']);
  addUnit(s, 'raro', ALL);
  const b = computeBill(s, catalog);
  assert.deepEqual(ids.map((id) => personTotal(s, id)), [251, 250, 250, 250]);
  assert.equal(b.total, 1001);
  assert.ok(isBalanced(b));
  assert.equal(b.average, 250);
});

test('4. varias unidades: cantidad ≠ número de personas', () => {
  const { s, ids: [laura, pablo] } = group(['Laura', 'Pablo']);
  const l = addUnit(s, 'croquetas', laura)!;
  addUnit(s, 'croquetas', laura);
  addUnit(s, 'croquetas', laura);
  assert.equal(qtyFor(s, 'croquetas', laura), 3);
  setSplit(s, l.id, { type: 'equal', people: [laura, pablo] });
  const b = computeBill(s, catalog);
  assert.equal(b.lines[0].line.qty, 3);
  assert.equal(b.total, 3600);
  assert.equal(personTotal(s, laura), 1800);
  assert.equal(personTotal(s, pablo), 1800);
});

test('5. eliminar un participante', () => {
  const { s, ids: [laura, pablo, marta] } = group(['Laura', 'Pablo', 'Marta']);
  const solo = addUnit(s, 'bravas', pablo)!;
  const shared = addUnit(s, 'croquetas', laura)!;
  setSplit(s, shared.id, { type: 'equal', people: [laura, pablo] });
  const custom = addUnit(s, 'ensaladilla', marta)!;
  setSplit(s, custom.id, { type: 'custom', shares: [{ person: laura, bp: 2000 }, { person: pablo, bp: 5000 }, { person: marta, bp: 3000 }] });
  addUnit(s, 'pan', ALL);
  s.target = pablo;
  assert.deepEqual(personUsage(s, pablo), { solo: 1, shared: 3 });

  removePerson(s, pablo);
  const b = computeBill(s, catalog);
  assert.equal(s.target, ALL);
  assert.ok(!JSON.stringify(s.lines).includes(pablo), 'no quedan referencias a la persona eliminada');
  assert.equal(b.unassigned, 800, 'sus bravas quedan sin asignar');
  assert.equal(b.unassignedLines[0].line.id, solo.id);
  assert.equal(personTotal(s, laura), 1200 + 320 + 50);     // croquetas enteras + 40 % ensaladilla + ½ pan
  assert.equal(personTotal(s, marta), 480 + 50);            // 60 % ensaladilla + ½ pan
  const cu = s.lines.find((l) => l.key === 'ensaladilla')!.split;
  assert.equal(cu.type, 'custom');
  if (cu.type === 'custom') assert.equal(cu.shares.reduce((a, x) => a + x.bp, 0), 10000);
  assert.equal(b.total, 1200 + 800 + 800 + 100);
  assert.ok(isBalanced(b));
});

test('6. cambiar la asignación y fusionar líneas idénticas', () => {
  const { s, ids: [laura, pablo] } = group(['Laura', 'Pablo']);
  addUnit(s, 'croquetas', laura);
  const p = addUnit(s, 'croquetas', pablo)!;
  assert.equal(s.lines.length, 2);
  setSplit(s, p.id, { type: 'equal', people: [laura] });
  assert.equal(s.lines.length, 1);
  assert.equal(s.lines[0].qty, 2);
  assert.equal(personTotal(s, laura), 2400);
  setSplit(s, s.lines[0].id, { type: 'all' });
  assert.equal(personTotal(s, pablo), 1200);
});

test('7. modificar la cantidad', () => {
  const { s, ids: [laura, pablo] } = group(['Laura', 'Pablo']);
  const l = addUnit(s, 'bravas', ALL)!;
  setQty(s, l.id, 3);
  assert.equal(personTotal(s, laura), 1200);
  assert.equal(personTotal(s, pablo), 1200);
  removeUnit(s, 'bravas', ALL);
  assert.equal(computeBill(s, catalog).total, 1600);
  setQty(s, l.id, 0);
  assert.equal(s.lines.length, 0);
});

test('8. reparto manual con céntimos sobrantes', () => {
  const { s, ids: [a, b, c] } = group(['A', 'B', 'C']);
  const l = addUnit(s, 'raro', a)!; // 10,01 €
  assert.equal(setSplit(s, l.id, { type: 'custom', shares: [{ person: a, bp: 3333 }, { person: b, bp: 3333 }, { person: c, bp: 3334 }] }), null);
  const bill = computeBill(s, catalog);
  const amounts = [a, b, c].map((id) => personTotal(s, id));
  assert.equal(amounts.reduce((x, y) => x + y, 0), 1001);
  assert.deepEqual(amounts, [334, 333, 334]); // 2 céntimos sobrantes: al mayor resto (C) y, en empate, al primero (A)
  assert.ok(isBalanced(bill));
});

test('repartos inválidos se rechazan', () => {
  const { s, ids: [a, b] } = group(['A', 'B']);
  const l = addUnit(s, 'pan', a)!;
  assert.equal(setSplit(s, l.id, { type: 'custom', shares: [{ person: a, bp: 5000 }, { person: b, bp: 4000 }] }), 'not-100');
  assert.equal(setSplit(s, l.id, { type: 'equal', people: ['fantasma'] }), 'unknown-person');
  assert.equal(setSplit(s, l.id, { type: 'equal', people: [] }), 'empty');
  assert.equal(setSplit(s, l.id, { type: 'equal', people: [a, a] }), 'duplicate');
  assert.equal(addUnit(s, 'pan', 'fantasma'), null);
  assert.equal(personTotal(s, a), 100);
});

test('precio a consultar: cuenta unidades, no importe', () => {
  const { s, ids: [a] } = group(['A', 'B']);
  addUnit(s, 'jamon', a);
  addUnit(s, 'pan', ALL);
  const b = computeBill(s, catalog);
  assert.equal(b.total, 100);
  assert.equal(b.consultUnits, 1);
  assert.equal(b.people[0].consult, 1);
  assert.ok(isBalanced(b));
});

test('modo individual y paso a grupo', () => {
  const s = createSession('solo');
  addUnit(s, 'croquetas'); addUnit(s, 'croquetas'); addUnit(s, 'gambas:half');
  assert.equal(computeBill(s, catalog).total, 2950);
  addPerson(s, 'Ana'); addPerson(s, 'Luis');
  toGroup(s);
  const b = computeBill(s, catalog);
  assert.equal(b.people[0].total + b.people[1].total, 2950);
  assert.ok(isBalanced(b));
});

/* ── persistencia ── */
class MemStore implements StoreLike {
  m = new Map<string, string>();
  getItem(k: string) { return this.m.get(k) ?? null; }
  setItem(k: string, v: string) { this.m.set(k, v); }
  removeItem(k: string) { this.m.delete(k); }
}

test('9. cerrar y volver a abrir: la sesión se recupera igual', () => {
  const store = new MemStore();
  const { s, ids: [laura, pablo] } = group(['Laura', 'Pablo']);
  s.name = 'Cena del sábado';
  const l = addUnit(s, 'croquetas', laura)!;
  setSplit(s, l.id, { type: 'custom', shares: [{ person: laura, bp: 2500 }, { person: pablo, bp: 7500 }] });
  s.target = pablo;
  saveSession(store, s);
  const { session, status } = loadSession(store, new Set(Object.keys(catalog)));
  assert.equal(status, 'ok');
  assert.deepEqual(session, s);
  assert.equal(personTotal(session!, pablo), 900);
});

test('datos corruptos, versiones futuras y platos retirados', () => {
  const store = new MemStore();
  store.setItem(STORAGE_KEY, '{no es json');
  assert.equal(loadSession(store).status, 'corrupt');
  assert.equal(store.getItem(STORAGE_KEY), null, 'se borra lo corrupto');

  store.setItem(STORAGE_KEY, JSON.stringify({ v: 999, session: {} }));
  assert.equal(loadSession(store).status, 'future');

  assert.equal(parseStored(JSON.stringify({ v: 1, session: { mode: 'group' } })).status, 'corrupt');
  assert.equal(parseStored(JSON.stringify([1, 2])).status, 'corrupt');

  const { s, ids: [a] } = group(['A']);
  addUnit(s, 'croquetas', a);
  addUnit(s, 'pan', a);
  const raw = JSON.parse(serialize(s));
  raw.session.lines.push({ id: 'x', key: 'croquetas', qty: -3, split: { type: 'all' } });
  raw.session.lines.push({ id: 'y', key: 'bravas', qty: 2, split: { type: 'equal', people: ['fantasma'] } });
  raw.session.people.push({ id: 'z', name: '   ' });
  const { session } = parseStored(JSON.stringify(raw), new Set(['croquetas', 'bravas']));
  assert.ok(session);
  assert.deepEqual(session!.lines.map((l) => l.key), ['croquetas', 'bravas'], 'sin el plato retirado (pan) ni la línea negativa');
  assert.deepEqual(session!.lines[1].split, { type: 'equal', people: [] }, 'asignación a alguien inexistente → sin asignar');
  assert.equal(session!.people.length, 1);
});

test('10. nueva cuenta: empieza vacía con otro id', () => {
  const a = createSession('group');
  addPerson(a, 'X');
  const b = createSession('solo');
  assert.notEqual(a.id, b.id);
  assert.equal(b.lines.length + b.people.length, 0);
});
