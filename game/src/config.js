// LANTERN DEPTHS — tuning constants and the five-level descent table.
// Each level adds a reasoned twist, not just size: locked gate (2), turnstiles
// and a torch (2+), hunting wisps (3+), faster wisps and tighter braiding (4-5).
export const VIEW = { width: 1280, height: 720 };
export const BOARD = { x: 28, y: 104, width: 908, height: 588 };
export const PANEL = { x: 956, y: 104, width: 296, height: 588 };

export const LEVELS = [
  { name: 'Ember Threshold', cols: 15, rows: 11, wisps: 0, gems: 6, needsKey: false, braid: 0.16,
    turnstiles: 0, torches: 0, wispSpeed: 0, huntRadius: 0,
    theme: { floor: '#e8d5ae', floorAlt: '#dfc79c', seen: '#f6e7c0', seenAlt: '#eed9ac',
             dim: '#77694f', dimAlt: '#6d5f47', wall: '#1d2c52', wallEdge: '#3d5a96' } },
  { name: 'Chalk Galleries', cols: 19, rows: 13, wisps: 1, gems: 8, needsKey: true, braid: 0.13,
    turnstiles: 2, torches: 1, wispSpeed: 2.0, huntRadius: 0,
    theme: { floor: '#dfe3d8', floorAlt: '#ccd2c2', seen: '#f2f4e8', seenAlt: '#e2e7d4',
             dim: '#5f665c', dimAlt: '#555c52', wall: '#24344d', wallEdge: '#4d6f9e' } },
  { name: 'The Drowned Stair', cols: 23, rows: 15, wisps: 2, gems: 10, needsKey: true, braid: 0.11,
    turnstiles: 3, torches: 1, wispSpeed: 2.2, huntRadius: 6,
    theme: { floor: '#bcd8d2', floorAlt: '#a5c8c0', seen: '#dcf0e8', seenAlt: '#c2e0d4',
             dim: '#4c615c', dimAlt: '#42554f', wall: '#12343f', wallEdge: '#2e7d8c' } },
  { name: 'Wisp Warren', cols: 27, rows: 17, wisps: 3, gems: 12, needsKey: true, braid: 0.09,
    turnstiles: 4, torches: 2, wispSpeed: 2.4, huntRadius: 8,
    theme: { floor: '#d8cbe8', floorAlt: '#c4b2dc', seen: '#efe6fa', seenAlt: '#ddcdef',
             dim: '#5d5470', dimAlt: '#524a63', wall: '#2c1e4d', wallEdge: '#6d4fae' } },
  { name: 'Heart of the Deep', cols: 31, rows: 19, wisps: 4, gems: 14, needsKey: true, braid: 0.07,
    turnstiles: 5, torches: 2, wispSpeed: 2.6, huntRadius: 9,
    theme: { floor: '#e8c4ae', floorAlt: '#dcab8f', seen: '#f8ddc4', seenAlt: '#efc9a6',
             dim: '#6e5142', dimAlt: '#61463a', wall: '#3d1626', wallEdge: '#9e3d5a' } },
];

export const PALETTE = {
  ink: '#0b1020', deep: '#111a33', wall: '#1d2c52', wallEdge: '#3d5a96',
  floor: '#e8d5ae', floorDim: '#8d7c5c', floorSeen: '#f4e3ba',
  gold: '#ffc93c', exit: '#2ee66b', player: '#fff3c4', accent: '#ff7a45',
  gem: '#37d5e8', key: '#ffd94d', wisp: '#c792ff', text: '#f5eedd', muted: '#a9b4d0',
  turnstile: '#2ee6c8', torch: '#ff9a3c',
};

export const TUNING = {
  walkCellsPerSecond: 5.2,
  sprintMultiplier: 1.65,
  staminaMax: 100,
  staminaDrainPerSecond: 34,
  staminaRegenPerSecond: 22,
  wispTimePenaltySeconds: 10,
  pulseChargesPerLevel: 3,
  pulseSeconds: 2.2,
  revealRadius: 3,
  revealRadiusMax: 5,
  gemScore: 100,
  keyScore: 250,
  torchScore: 50,
  levelClearScore: 500,
  // Par time assumes a clean route walked briskly with turns: ~3.1 cells/sec.
  parSecondsPerStep: 0.32,
};
