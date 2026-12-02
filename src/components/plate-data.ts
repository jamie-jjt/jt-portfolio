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
