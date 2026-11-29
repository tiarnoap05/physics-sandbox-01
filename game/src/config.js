// Wreckwright: a 2D physics sandbox. Field, physics and palette constants.
export const FIELD = { width: 1280, height: 720 };
export const GRAVITY = 1500;
export const STEP = 1 / 60;
export const SUBSTEPS = 3;
export const ITERATIONS = 10;
export const GROUND_Y = 620;
export const GAP = { x0: 560, x1: 760, floor: 700 };
export const GOAL = { x: 1120, y: 560, r: 34 };
export const COLORS = {
  skyTop: '#7ec8f7',
  skyMid: '#bfe6fb',
  skyBot: '#eaf7ff',
  hillFar: '#9ccb8e',
  hillNear: '#7fb877',
  ground: '#8a6b46',
  grass: '#58a34c',
  beam: '#b5793a',
  beamEdge: '#7d5222',
  crate: '#c98f4e',
  crateEdge: '#8a5f2c',
  ball: '#e4572e',
  wheel: '#22252b',
  wheelHub: '#f2f2f2',
  rope: '#e8dcc3',
  bomb: '#2b2f36',
  star: '#ffd23f',
  starEdge: '#d9a400',
};
export const TOOL_DEFS = [
  { id: 'beam', key: '1', label: 'Beam', hint: 'drag to span a beam' },
  { id: 'box', key: '2', label: 'Crate', hint: 'drag to size a crate' },
  { id: 'ball', key: '3', label: 'Ball', hint: 'click to drop a bouncy ball' },
  { id: 'wheel', key: '4', label: 'Wheel', hint: 'click to drop a wheel' },
  { id: 'rope', key: '5', label: 'Rope', hint: 'drag between two parts' },
  { id: 'bomb', key: '6', label: 'Bomb', hint: 'click to detonate' },
  { id: 'grab', key: '7', label: 'Grab', hint: 'drag parts around' },
  { id: 'erase', key: '8', label: 'Erase', hint: 'click a part to remove it' },
];
