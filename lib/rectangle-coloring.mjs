// Each physical segment has a single index, shared by both incident rectangles.
export const EDGE_LABELS = Object.freeze([
  '上内边', '右内边', '下内边', '左内边',
  '上方左段', '上方右段', '右侧上段', '右侧下段',
  '下方右段', '下方左段', '左侧下段', '左侧上段',
]);

// Each cell starts with its two inner edges, then its two outer edges.
export const CELLS = [
  { label: '右上', edges: [0, 1, 5, 6] },
  { label: '右下', edges: [1, 2, 7, 8] },
  { label: '左下', edges: [2, 3, 9, 10] },
  { label: '左上', edges: [3, 0, 11, 4] },
];

export const SHAPE_LABELS = Object.freeze({
  same: '四边同色',
  minority: '三同一异',
  adjacent: '两红相邻',
  opposite: '两红相对',
});

function innerComplete(colors) {
  return [0, 1, 2, 3].every(i => colors[i] === 'red' || colors[i] === 'blue');
}

export function classifyShape(colors) {
  if (!innerComplete(colors)) return null;
  const redCount = colors.slice(0, 4).filter(color => color === 'red').length;
  if (redCount === 0 || redCount === 4) return 'same';
  if (redCount === 1 || redCount === 3) return 'minority';
  return colors[0] === colors[2] ? 'opposite' : 'adjacent';
}

export function countChanges(colors) {
  if (!innerComplete(colors)) return null;
  return [0, 1, 2, 3].filter(i => colors[i] !== colors[(i + 1) % 4]).length;
}

export function inspectCells(colors) {
  return CELLS.map(({ label, edges }) => {
    const red = edges.filter(i => colors[i] === 'red').length;
    const blue = edges.filter(i => colors[i] === 'blue').length;
    const empty = 4 - red - blue;
    let status = 'open';
    if (red > 2 || blue > 2) status = 'conflict';
    else if (empty === 0) status = 'valid';
    return { label, edges, red, blue, empty, status };
  });
}

export function matchesPartial(scheme, colors) {
  return colors.every((color, i) => color === null || color === scheme[i]);
}

// There are 16 assignments of the inner edges. Complete each assignment by
// choosing the two outer edges of one cell at a time. No outer edge is shared.
function enumerateSchemes() {
  const schemes = [];
  const colors = Array(EDGE_LABELS.length).fill(null);
  function completeCell(cellIndex) {
    if (cellIndex === CELLS.length) {
      schemes.push(Object.freeze(colors.slice()));
      return;
    }
    const [first, second, outerA, outerB] = CELLS[cellIndex].edges;
    const innerReds = Number(colors[first] === 'red') + Number(colors[second] === 'red');
    const pairs = outerPairs[2 - innerReds];
    for (const [a, b] of pairs) {
      colors[outerA] = a;
      colors[outerB] = b;
      completeCell(cellIndex + 1);
    }
  }
  // Indexed by the required number of red outer edges.
  const outerPairs = [
    [['blue', 'blue']],
    [['red', 'blue'], ['blue', 'red']],
    [['red', 'red']],
  ];
  for (let mask = 0; mask < 16; mask++) {
    for (let i = 0; i < 4; i++) colors[i] = (mask & (1 << i)) ? 'red' : 'blue';
    completeCell(0);
  }
  return Object.freeze(schemes);
}

export const SCHEMES = enumerateSchemes();
