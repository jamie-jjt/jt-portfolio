/**
 * Plate data � the drafted compositions, as data.
 *
 * Separated from the components that render them so each file has one job:
 * this is the drawing office, plates.tsx is the press. It also keeps
 * plates.tsx exporting components only, which is what Fast Refresh needs.
 *
 * Coordinates are in the viewBox declared beside each set. The vocabulary is
 * deliberately tiny � box, line, dot, ring, bar, text � so seven very
 * different sections still read as one drawing system.
 */
export type Shape =
  | { k: 'box'; x: number; y: number; w: number; h: number; r?: number; label?: string; accent?: boolean }
  | { k: 'line'; d: string; accent?: boolean; dash?: boolean; pulse?: boolean }
  | { k: 'dot'; x: number; y: number; r?: number; accent?: boolean }
  | { k: 'ring'; x: number; y: number; r: number; accent?: boolean }
  | { k: 'bar'; x: number; y: number; w: number; h: number; accent?: boolean }
  | {
      k: 'text';
      x: number;
      y: number;
      t: string;
      s?: number;
      anchor?: 'start' | 'middle' | 'end';
      accent?: boolean;
    };

/* ------------------------------------------------------------------ */
/* 02 / Service schematics — one topology per service, 520x200        */
/* ------------------------------------------------------------------ */

export const SERVICE_VIEWBOX = '0 0 520 200';

export const serviceSchematics: Shape[][] = [
  // Discovery & scoping: one brief, three probes, one agreed scope.
  [
    { k: 'box', x: 16, y: 76, w: 104, h: 48, label: 'BRIEF' },
    { k: 'box', x: 208, y: 14, w: 92, h: 44, label: 'GOALS' },
    { k: 'box', x: 208, y: 78, w: 92, h: 44, label: 'ENV' },
    { k: 'box', x: 208, y: 142, w: 92, h: 44, label: 'RISK' },
    { k: 'box', x: 388, y: 76, w: 116, h: 48, label: 'SCOPE', accent: true },
    { k: 'line', d: 'M120 100H164V36H208' },
    { k: 'line', d: 'M120 100H208', pulse: true },
    { k: 'line', d: 'M120 100H164V164H208' },
    { k: 'line', d: 'M300 36H344V100H388' },
    { k: 'line', d: 'M300 100H388', accent: true },
    { k: 'line', d: 'M300 164H344V100H388' },
  ],
  // Solution mapping: needs cross-connect into the right platforms.
  [
    { k: 'box', x: 16, y: 14, w: 96, h: 42, label: 'NEED' },
    { k: 'box', x: 16, y: 79, w: 96, h: 42, label: 'DATA' },
    { k: 'box', x: 16, y: 144, w: 96, h: 42, label: 'BUDGET' },
    { k: 'box', x: 216, y: 58, w: 88, h: 84, label: 'MAP', accent: true },
    { k: 'line', d: 'M240 58V142M268 58V142' },
    { k: 'line', d: 'M216 86H304M216 114H304' },
    { k: 'box', x: 408, y: 36, w: 96, h: 42, label: 'CLOUD' },
    { k: 'box', x: 408, y: 122, w: 96, h: 42, label: 'AI / DATA' },
    { k: 'line', d: 'M112 35H164V100H216' },
    { k: 'line', d: 'M112 100H216', pulse: true },
    { k: 'line', d: 'M112 165H164V100H216' },
    { k: 'line', d: 'M304 100H356V57H408', accent: true },
    { k: 'line', d: 'M304 100H356V143H408', accent: true },
  ],
  // Demos: a linear narrative that ends in a decision.
  [
    { k: 'box', x: 16, y: 72, w: 92, h: 56, label: 'FRAME' },
    { k: 'box', x: 148, y: 72, w: 92, h: 56, label: 'STORY' },
    { k: 'box', x: 280, y: 50, w: 112, h: 100, accent: true },
    { k: 'line', d: 'M280 74H392', accent: true },
    { k: 'line', d: 'M322 96l26 14-26 14z', accent: true },
    { k: 'text', x: 336, y: 64, t: 'DEMO', anchor: 'middle', s: 11, accent: true },
    { k: 'box', x: 432, y: 72, w: 72, h: 56, label: 'YES' },
    { k: 'line', d: 'M108 100H148' },
    { k: 'line', d: 'M240 100H280', pulse: true },
    { k: 'line', d: 'M392 100H432' },
    { k: 'dot', x: 128, y: 100, r: 3.5 },
    { k: 'dot', x: 260, y: 100, r: 3.5, accent: true },
    { k: 'dot', x: 412, y: 100, r: 3.5 },
  ],
  // Enablement: one session, five audiences.
  [
    { k: 'box', x: 16, y: 66, w: 120, h: 68, label: 'SESSION', accent: true },
    { k: 'box', x: 340, y: 10, w: 164, h: 28, label: 'TECHNICAL' },
    { k: 'box', x: 340, y: 50, w: 164, h: 28, label: 'SALES' },
    { k: 'box', x: 340, y: 90, w: 164, h: 28, label: 'INDUSTRY' },
    { k: 'box', x: 340, y: 130, w: 164, h: 28, label: 'ONBOARDING' },
    { k: 'box', x: 340, y: 170, w: 164, h: 28, label: 'POSITIONING' },
    { k: 'line', d: 'M136 100H238V24H340' },
    { k: 'line', d: 'M136 100H238V64H340' },
    { k: 'line', d: 'M136 100H340', pulse: true },
    { k: 'line', d: 'M136 100H238V144H340' },
    { k: 'line', d: 'M136 100H238V184H340' },
    { k: 'line', d: 'M238 24V184', dash: true },
  ],
  // BOM: line items resolving into a single costed total.
  [
    { k: 'line', d: 'M16 14H504' },
    { k: 'bar', x: 16, y: 26, w: 128, h: 11 },
    { k: 'bar', x: 360, y: 26, w: 60, h: 11 },
    { k: 'line', d: 'M16 48H504', dash: true },
    { k: 'bar', x: 16, y: 60, w: 176, h: 11 },
    { k: 'bar', x: 360, y: 60, w: 84, h: 11 },
    { k: 'line', d: 'M16 82H504', dash: true },
    { k: 'bar', x: 16, y: 94, w: 104, h: 11 },
    { k: 'bar', x: 360, y: 94, w: 44, h: 11 },
    { k: 'line', d: 'M16 116H504', dash: true },
    { k: 'bar', x: 16, y: 128, w: 208, h: 11 },
    { k: 'bar', x: 360, y: 128, w: 112, h: 11 },
    { k: 'line', d: 'M16 152H504', accent: true },
    { k: 'text', x: 16, y: 176, t: 'TOTAL / ESTIMATED', s: 11 },
    { k: 'bar', x: 360, y: 168, w: 144, h: 16, accent: true },
  ],
  // GTM: four quarters and the curve they are supposed to produce.
  [
    { k: 'line', d: 'M16 24V170' },
    { k: 'line', d: 'M16 170H504' },
    { k: 'line', d: 'M138 170V158' },
    { k: 'line', d: 'M260 170V158' },
    { k: 'line', d: 'M382 170V158' },
    { k: 'line', d: 'M496 170V158' },
    { k: 'text', x: 138, y: 188, t: 'Q1', anchor: 'middle', s: 11 },
    { k: 'text', x: 260, y: 188, t: 'Q2', anchor: 'middle', s: 11 },
    { k: 'text', x: 382, y: 188, t: 'Q3', anchor: 'middle', s: 11 },
    { k: 'text', x: 496, y: 188, t: 'Q4', anchor: 'middle', s: 11 },
    { k: 'line', d: 'M138 146C198 146 212 108 260 104S330 72 382 56 452 32 496 26', accent: true, pulse: true },
    { k: 'line', d: 'M16 104H504', dash: true },
    { k: 'dot', x: 138, y: 146, r: 4.5 },
    { k: 'dot', x: 260, y: 104, r: 4.5 },
    { k: 'dot', x: 382, y: 56, r: 4.5 },
    { k: 'dot', x: 496, y: 26, r: 4.5, accent: true },
  ],
];


/* ------------------------------------------------------------------ */
/* 04 / Capability plates — 440x300                                   */
/* ------------------------------------------------------------------ */

export const CAPABILITY_VIEWBOX = '0 0 440 300';

const instructionStack = (x: number, accent: boolean): Shape[] =>
  [0, 1, 2, 3, 4].map((row) => ({
    k: 'box' as const,
    x,
    y: 48 + row * 42,
    w: 92,
    h: 30,
    accent: accent && row === 2,
  }));

export const capabilityPlates: Shape[][] = [
  // Graviton Converter — two instruction sets and the gate between them.
  [
    { k: 'text', x: 18, y: 26, t: 'X86 / X64', s: 12 },
    { k: 'text', x: 422, y: 26, t: 'ARM64', s: 12, anchor: 'end', accent: true },
    ...instructionStack(18, false),
    ...instructionStack(330, true),
    { k: 'box', x: 170, y: 110, w: 100, h: 80, label: 'GATE', accent: true },
    { k: 'line', d: 'M110 93H170V140' },
    { k: 'line', d: 'M110 135H146V150H170' },
    { k: 'line', d: 'M110 177H170V160' },
    { k: 'line', d: 'M270 150H300V93H330', accent: true, pulse: true },
    { k: 'line', d: 'M270 150H330', accent: true },
    { k: 'line', d: 'M270 150H300V219H330', accent: true },
    { k: 'line', d: 'M194 110V190M222 110V190M246 110V190', dash: true },
    { k: 'text', x: 220, y: 276, t: 'SCAN / REWRITE / VALIDATE', s: 11, anchor: 'middle' },
    { k: 'line', d: 'M18 254H422', dash: true },
  ],
  // Spin the Wheel — a segmented dial with one weighted slice.
  [
    { k: 'ring', x: 220, y: 150, r: 118 },
    { k: 'ring', x: 220, y: 150, r: 96, accent: true },
    { k: 'ring', x: 220, y: 150, r: 30 },
    { k: 'line', d: 'M220 54V246M124 150H316' },
    { k: 'line', d: 'M152 82L288 218M288 82L152 218' },
    { k: 'line', d: 'M220 150L288 82', accent: true },
    { k: 'line', d: 'M220 20V48', accent: true },
    { k: 'line', d: 'M208 32h24l-12 20z', accent: true },
    { k: 'dot', x: 220, y: 150, r: 7, accent: true },
    { k: 'dot', x: 288, y: 82, r: 5 },
    { k: 'text', x: 220, y: 288, t: 'WEIGHTED SELECTION', s: 11, anchor: 'middle' },
  ],
  // DevPath — twelve tracks, a staircase of lessons, a code runner.
  [
    { k: 'line', d: 'M18 252h58v-40h58v-40h58v-40h58v-40h58V52' },
    { k: 'box', x: 58, y: 232, w: 36, h: 36 },
    { k: 'box', x: 116, y: 192, w: 36, h: 36 },
    { k: 'box', x: 174, y: 152, w: 36, h: 36 },
    { k: 'box', x: 232, y: 112, w: 36, h: 36, accent: true },
    { k: 'box', x: 290, y: 72, w: 36, h: 36 },
    { k: 'dot', x: 308, y: 52, r: 6, accent: true },
    { k: 'box', x: 330, y: 150, w: 92, h: 118 },
    { k: 'line', d: 'M330 172H422' },
    { k: 'line', d: 'M344 194h40M344 212h58M344 230h30', accent: true },
    { k: 'text', x: 376, y: 161, t: 'RUN', s: 10, anchor: 'middle' },
    ...Array.from({ length: 12 }, (_, i) => ({
      k: 'line' as const,
      d: `M${18 + i * 34} 22v${i % 3 === 0 ? 16 : 9}`,
    })),
    { k: 'text', x: 18, y: 290, t: '12 TRACKS / 100+ LESSONS', s: 11 },
  ],
  // Dashboards — four reporting modules on one surface.
  [
    { k: 'box', x: 18, y: 22, w: 194, h: 124 },
    { k: 'line', d: 'M18 46H212' },
    { k: 'line', d: 'M44 128V96M72 128V74M100 128V108M128 128V62M156 128V88M184 128V104' },
    { k: 'bar', x: 38, y: 118, w: 12, h: 10, accent: true },
    { k: 'box', x: 228, y: 22, w: 194, h: 124 },
    { k: 'line', d: 'M228 46H422' },
    { k: 'line', d: 'M246 124C276 124 284 86 312 82S366 62 404 58', accent: true },
    { k: 'dot', x: 404, y: 58, r: 5, accent: true },
    { k: 'box', x: 18, y: 162, w: 194, h: 116 },
    { k: 'ring', x: 115, y: 220, r: 40 },
    { k: 'line', d: 'M115 180a40 40 0 0 1 34 61', accent: true },
    { k: 'text', x: 115, y: 220, t: '72%', s: 16, anchor: 'middle', accent: true },
    { k: 'box', x: 228, y: 162, w: 194, h: 116 },
    { k: 'text', x: 248, y: 196, t: 'ACTIVE / NOW', s: 11 },
    { k: 'text', x: 248, y: 238, t: '1,284', s: 34, accent: true },
    { k: 'line', d: 'M248 262h154', dash: true },
  ],
  // E-commerce — catalogue, basket, checkout.
  [
    ...Array.from({ length: 6 }, (_, i) => ({
      k: 'box' as const,
      x: 18 + (i % 3) * 64,
      y: 36 + Math.floor(i / 3) * 74,
      w: 52,
      h: 60,
      accent: i === 4,
    })),
    { k: 'text', x: 18, y: 22, t: 'CATALOGUE', s: 11 },
    { k: 'line', d: 'M214 106H256', accent: true, pulse: true },
    { k: 'box', x: 256, y: 56, w: 100, h: 100, label: 'BASKET' },
    { k: 'line', d: 'M276 84h60M276 102h48M276 120h36', dash: true },
    { k: 'line', d: 'M306 156V196' },
    { k: 'box', x: 18, y: 206, w: 110, h: 42, label: 'ADDRESS' },
    { k: 'box', x: 150, y: 206, w: 110, h: 42, label: 'PAY' },
    { k: 'box', x: 282, y: 206, w: 140, h: 42, label: 'CONFIRMED', accent: true },
    { k: 'line', d: 'M128 227H150' },
    { k: 'line', d: 'M260 227H282', accent: true },
    { k: 'line', d: 'M306 196H73V206' },
    { k: 'text', x: 18, y: 282, t: 'BROWSE / BASKET / BUY', s: 11 },
  ],
  // Games — a closed loop with a token on it and a score column.
  [
    { k: 'line', d: 'M120 44h180a76 76 0 0 1 0 152H120a76 76 0 0 1 0-152Z', accent: true, pulse: true },
    { k: 'text', x: 210, y: 104, t: 'GAME LOOP', s: 12, anchor: 'middle' },
    { k: 'text', x: 210, y: 136, t: 'INPUT / STEP / DRAW', s: 11, anchor: 'middle' },
    { k: 'dot', x: 120, y: 44, r: 6 },
    { k: 'dot', x: 300, y: 196, r: 6 },
    { k: 'line', d: 'M18 236h384', dash: true },
    ...Array.from({ length: 9 }, (_, i) => ({
      k: 'bar' as const,
      x: 18 + i * 44,
      y: 252 - i * 2,
      w: 26,
      h: 10 + i * 3,
      accent: i === 8,
    })),
    { k: 'text', x: 18, y: 292, t: 'SCORE', s: 11 },
  ],
  // Business apps — a request queue through one approval gate.
  [
    { k: 'text', x: 18, y: 22, t: 'REQUESTS', s: 11 },
    ...Array.from({ length: 5 }, (_, i) => ({
      k: 'box' as const,
      x: 18,
      y: 38 + i * 44,
      w: 132,
      h: 32,
      accent: i === 2,
    })),
    { k: 'line', d: 'M150 54H196V148' },
    { k: 'line', d: 'M150 98H178V148' },
    { k: 'line', d: 'M150 142H196V148', accent: true, pulse: true },
    { k: 'line', d: 'M150 186H178V148' },
    { k: 'line', d: 'M150 230H196V148' },
    { k: 'box', x: 196, y: 112, w: 92, h: 72, label: 'APPROVE', accent: true },
    { k: 'line', d: 'M288 148H326V74H376' },
    { k: 'line', d: 'M288 148H326V222H376' },
    { k: 'box', x: 338, y: 52, w: 84, h: 44, label: 'ISSUED', accent: true },
    { k: 'box', x: 338, y: 200, w: 84, h: 44, label: 'HELD' },
    { k: 'text', x: 18, y: 286, t: 'RBAC / AUDIT TRAIL', s: 11 },
  ],
];


/* ------------------------------------------------------------------ */
/* 01 / About — the translation diagram and the identity plate         */
/* ------------------------------------------------------------------ */

export const methodDiagram: Shape[] = [
  { k: 'line', d: 'M20 90H880', dash: true },
  { k: 'line', d: 'M120 90H780', accent: true, pulse: true },
  { k: 'ring', x: 120, y: 90, r: 30 },
  { k: 'ring', x: 450, y: 90, r: 30 },
  { k: 'ring', x: 780, y: 90, r: 30, accent: true },
  { k: 'dot', x: 120, y: 90, r: 7 },
  { k: 'dot', x: 450, y: 90, r: 7 },
  { k: 'dot', x: 780, y: 90, r: 7, accent: true },
  { k: 'line', d: 'M120 30V60M450 30V60M780 30V60', dash: true },
  { k: 'line', d: 'M285 90V128M615 90V128', dash: true },
  { k: 'text', x: 285, y: 148, t: 'INTERPRET', s: 12, anchor: 'middle' },
  { k: 'text', x: 615, y: 148, t: 'SPECIFY', s: 12, anchor: 'middle' },
];

/**
 * Stands in for a portrait. A drafted identity plate: aperture frame, monogram,
 * and the same data block the rest of the site uses. Ships with zero assets and
 * still reads as a deliberate object rather than an empty box.
 */

/* ------------------------------------------------------------------ */
/* 03 / Work — the fulfillment blueprint                               */
/* ------------------------------------------------------------------ */

export const WORK_VIEWBOX = '0 0 900 420';

export const workBlueprint: Shape[] = [
  { k: 'line', d: 'M20 60H880', dash: true },
  { k: 'line', d: 'M20 210H880', dash: true },
  { k: 'line', d: 'M20 360H880', dash: true },
  { k: 'text', x: 20, y: 40, t: 'LANE / USER', s: 12 },
  { k: 'text', x: 20, y: 190, t: 'LANE / APPROVAL', s: 12 },
  { k: 'text', x: 20, y: 340, t: 'LANE / FULFILMENT', s: 12 },
  { k: 'box', x: 70, y: 82, w: 160, h: 70, label: 'REQUEST' },
  { k: 'box', x: 370, y: 232, w: 160, h: 70, label: 'APPROVE', accent: true },
  { k: 'box', x: 670, y: 82, w: 170, h: 70, label: 'FULFILL', accent: true },
  { k: 'line', d: 'M150 152V196H450V232', pulse: true },
  { k: 'line', d: 'M450 302V336H755V152', accent: true },
  { k: 'box', x: 370, y: 82, w: 160, h: 70, label: 'PRICE' },
  { k: 'line', d: 'M230 117H370', dash: true },
  { k: 'line', d: 'M530 117H670', dash: true },
  { k: 'dot', x: 300, y: 117, r: 5 },
  { k: 'dot', x: 600, y: 117, r: 5, accent: true },
  { k: 'line', d: 'M450 152V232', dash: true },
  { k: 'text', x: 880, y: 390, t: 'MULTI-CURRENCY / RULE-BASED', s: 12, anchor: 'end' },
];


