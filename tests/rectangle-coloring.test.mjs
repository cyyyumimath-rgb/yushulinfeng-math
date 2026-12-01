import assert from 'node:assert/strict';
import test from 'node:test';
import {
  classifyShape, countChanges, inspectCells, matchesPartial, SCHEMES,
} from '../lib/rectangle-coloring.mjs';

// Independent oracle: read the sides of the diagram by position.
// Do not import the constructor's rectangle list or its validity checker.
function validByDiagram(board) {
  const [up, right, down, left, nwTop, neTop, neRight, seRight,
    seBottom, swBottom, swLeft, nwLeft] = board;
  const reds = (...sides) => sides.filter(color => color === 'red').length;
  return reds(nwTop, up, left, nwLeft) === 2 &&
    reds(neTop, neRight, right, up) === 2 &&
    reds(right, seRight, seBottom, down) === 2 &&
    reds(left, down, swBottom, swLeft) === 2;
}

const schemeKey = board => board.map(color => color === 'red' ? 'R' : 'B').join('');
const brute = [];
for (let word = 0; word < 2 ** 12; word++) {
  const board = Array.from({ length: 12 }, (_, i) => word & (1 << i) ? 'red' : 'blue');
  if (validByDiagram(board)) brute.push(board);
}

test('the constructed schemes match the exhaustive 4096-board oracle, without duplicates', () => {
  const actual = new Set(SCHEMES.map(schemeKey));
  assert.equal(brute.length, 82);
  assert.equal(actual.size, SCHEMES.length);
  assert.deepEqual(actual, new Set(brute.map(schemeKey)));
});

// Independent membership criteria. The two cyclically alternating inner patterns
// are the only ways two red edges can face each other. To count transitions,
// count red runs in the closed ring (each run has two boundaries).
const shapes = {
  same: s => s === 'RRRR' || s === 'BBBB',
  minority: s => [1, 3].includes(s.split('R').length - 1),
  adjacent: s => ['RRBB', 'BRRB', 'BBRR', 'RBBR'].includes(s),
  opposite: s => s === 'RBRB' || s === 'BRBR',
};
function closedChanges(inner) {
  const ring = inner + inner[0];
  return 2 * [...ring.matchAll(/BR/g)].length;
}

test('every valid board belongs to exactly one class under each method, with the predicted subtotals', () => {
  const byShape = { same: 0, minority: 0, adjacent: 0, opposite: 0 };
  const byChange = { 0: 0, 2: 0, 4: 0 };
  for (const board of brute) {
    const inner = schemeKey(board).slice(0, 4);
    const shapeMatches = Object.keys(shapes).filter(name => shapes[name](inner));
    assert.equal(shapeMatches.length, 1, inner);
    const changes = closedChanges(inner);
    assert.ok(Object.hasOwn(byChange, changes), inner);
    assert.equal(classifyShape(board), shapeMatches[0], inner);
    assert.equal(countChanges(board), changes, inner);
    byShape[shapeMatches[0]]++;
    byChange[changes]++;
  }
  assert.deepEqual(byShape, { same: 2, minority: 32, adjacent: 16, opposite: 32 });
  assert.deepEqual(byChange, { 0: 2, 2: 48, 4: 32 });
  assert.equal(byShape.minority + byShape.adjacent, byChange[2]);
  assert.equal(Object.values(byShape).reduce((a, b) => a + b, 0), brute.length);
  assert.equal(Object.values(byChange).reduce((a, b) => a + b, 0), brute.length);
});

test('each of the 16 inner patterns admits exactly 2^k independent completions', () => {
  const counts = new Map();
  for (const board of brute) {
    const inner = schemeKey(board).slice(0, 4);
    counts.set(inner, (counts.get(inner) ?? 0) + 1);
  }
  assert.equal(counts.size, 16);
  for (const [inner, count] of counts) {
    assert.equal(count, 2 ** closedChanges(inner), inner);
  }
});

test('an unfinished ring has no class, while a completed ring includes the left-to-up transition', () => {
  assert.equal(classifyShape(['blue', 'red', null, 'red']), null);
  assert.equal(countChanges(['blue', 'red', null, 'red']), null);
  assert.equal(classifyShape(['red', 'blue', 'blue', 'red']), 'adjacent');
  assert.equal(countChanges(['red', 'blue', 'blue', 'blue']), 2);
  assert.equal(countChanges(['blue', 'red', 'blue', 'red']), 4);
});

test('painting one shared inner edge changes both incident cells exactly once', () => {
  const partial = Array(12).fill(null);
  partial[0] = 'red';
  assert.deepEqual(inspectCells(partial).map(({ label, red }) => [label, red]),
    [['右上', 1], ['右下', 0], ['左下', 0], ['左上', 1]]);
  partial[1] = partial[5] = 'red';
  const cells = inspectCells(partial);
  assert.deepEqual(cells.map(cell => cell.status), ['conflict', 'open', 'open', 'open']);
  assert.equal(SCHEMES.filter(s => matchesPartial(s, partial)).length, 0);
  for (const board of brute) {
    assert.ok(inspectCells(board).every(c => c.red === 2 && c.blue === 2 && c.empty === 0 && c.status === 'valid'));
  }
});

test('clearing an edge and browsing matching schemes preserves all remaining colors', () => {
  assert.equal(SCHEMES.filter(s => matchesPartial(s, Array(12).fill(null))).length, 82);
  for (const board of brute) {
    for (let i = 0; i < 12; i++) {
      const partial = board.slice();
      partial[i] = null;
      // The other three sides of any incident rectangle force this edge.
      const matches = SCHEMES.filter(s => matchesPartial(s, partial));
      assert.deepEqual(matches, [board]);
    }
  }
});
