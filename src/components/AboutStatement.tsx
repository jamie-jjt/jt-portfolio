import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';

/**
 * About's opening statement, played like a text edit but driven by scroll.
 *
 * One timeline runs across both paragraphs. Words rise out of a mask in
 * sequence, with a short pause before each new sentence. Beats:
 *  - "gap" first appears with its letters spread apart, and closes up the
 *    moment the next sentence names it again.
 *  - "what the business needs" slides in from the left, "what actually gets
 *    built" from the right, and meet in the middle of the sentence.
 *  - Key phrases pop in blue, settle to ink and get a blue underline.
 *  - Finished sentences step back to half strength while the next one plays,
 *    then everything comes back to full for the last line, which lands in blue.
 *
 * Marks on a word: @ spreading gap, # key without underline, * key,
 * < slides in from the left, > from the right, ^ final line.
 *
 * Reduced Motion: the finished paragraph, no movement.
 */

type Kind = 'plain' | 'gap' | 'key' | 'soft' | 'left' | 'right' | 'final';
type Tok = { word: string; kind: Kind };

const MARKS: Record<string, Kind> = { '@': 'gap', '#': 'soft', '*': 'key', '<': 'left', '>': 'right', '^': 'final' };

const parse = (line: string): Tok[] =>
  line.split(' ').map((raw) => {
    const kind = MARKS[raw[0]];
    return kind ? { word: raw.slice(1), kind } : { word: raw, kind: 'plain' };
  });

const PARAGRAPHS: Tok[][][] = [
  [
    parse('Most projects stall in the @gap between <what <the <business <needs and >what >actually >gets >built.'),
    parse('That #gap is where I *work.'),
  ],
  [
    parse(
      'I sit in on the *discovery *call, turn what I hear into a clear *scope *and *cost, and then stay on to *build it.',
    ),
    parse('^Nothing ^gets ^lost ^in ^the ^handover.'),
  ],
];

const INK = '#071a3d';
const BLUE = '#0757d9';
const PAUSE = 6; // slots of silence before each new sentence
const WORD = 0.055; // scroll length of one word's entrance
const FROM = 0.01;
const HOLD = 14; // slots the first gap stays open, then closes, before the sentence moves on
const TO = 0.8;
const DIM = 0.5;

type Plan = { tok: Tok; start: number; sentence: number }[];

function plan(): { words: Plan; sentenceStart: number[]; gapClose: [number, number] } {
  const flat: { tok: Tok; sentence: number; slot: number }[] = [];
  const firstSlot: number[] = [];
  let slot = 0;
  let sentence = 0;
  let gapSlot = 0;
  for (const para of PARAGRAPHS) {
    for (const line of para) {
      if (sentence > 0) slot += PAUSE;
      firstSlot[sentence] = slot;
      for (const tok of line) {
        flat.push({ tok, sentence, slot: slot++ });
        if (tok.kind === 'gap') {
          gapSlot = slot - 1;
          slot += HOLD;
        }
      }
      sentence += 1;
    }
  }
  const at = (s: number) => FROM + (s / slot) * (TO - FROM);
  return {
    words: flat.map((f) => ({ tok: f.tok, sentence: f.sentence, start: at(f.slot) })),
    sentenceStart: firstSlot.map(at),
    gapClose: [at(gapSlot + 7), at(gapSlot + 13)],
  };
}

const { words: WORDS, sentenceStart: SENTENCE_START, gapClose: GAP_CLOSE } = plan();

/** Gap letters sit apart until `close` reaches 1. */
function GapLetters({ word, close }: { word: string; close: MotionValue<number> }) {
  return (
    <>
      {word.split('').map((ch, i, all) => (
        <GapLetter key={i} ch={ch} index={i} count={all.length} close={close} />
      ))}
    </>
  );
}

function GapLetter({ ch, index, count, close }: { ch: string; index: number; count: number; close: MotionValue<number> }) {
  const spread = (index - (count - 1) / 2) * 0.42;
  const x = useTransform(close, [0, 1], [`${spread}em`, '0em']);
  return (
    <motion.span className="sw-letter" style={{ x }}>
      {ch}
    </motion.span>
  );
}

function Word({
  tok,
  start,
  progress,
  gapClose,
}: {
  tok: Tok;
  start: number;
  progress: MotionValue<number>;
  gapClose: MotionValue<number>;
}) {
  const end = start + WORD;
  const { kind, word } = tok;

  const rise = useTransform(progress, [start, end], ['108%', '0%']);
  const opacity = useTransform(progress, [start, start + WORD * 0.6], [0, 1]);
  const slide = useTransform(
    progress,
    [start, end],
    [kind === 'left' ? -34 : kind === 'right' ? 34 : 0, 0],
  );
  const pop = useTransform(progress, [start, start + WORD * 0.7, end + WORD * 0.6], [0.86, 1.1, 1]);
  const flash = useTransform(progress, [start + WORD * 0.5, end + WORD], [BLUE, INK]);
  const toBlue = useTransform(progress, [start, end + WORD], [INK, BLUE]);
  const gapScale = useTransform(gapClose, [0, 1], [1.1, 1]);
  const gapSpace = useTransform(gapClose, [0, 1], ['0.62em', '0em']);
  const bar = useTransform(progress, [end, end + WORD], [0, 1]);

  if (kind === 'gap') {
    return (
      <motion.span className="sw-gap" style={{ opacity, y: rise, scale: gapScale, marginLeft: gapSpace, marginRight: gapSpace }}>
        <GapLetters word={word} close={gapClose} />
      </motion.span>
    );
  }

  if (kind === 'left' || kind === 'right') {
    return (
      <motion.span className="sw-free" style={{ opacity, x: slide }}>
        {word}
      </motion.span>
    );
  }

  const isKey = kind === 'key';
  const style =
    kind === 'final'
      ? { y: rise, color: toBlue }
      : isKey || kind === 'soft'
        ? { y: rise, scale: pop, color: flash, originY: 1 }
        : { y: rise };

  return (
    <span className="sw-mask">
      <motion.span className="sw-word" style={{ ...style, opacity }}>
        {word}
      </motion.span>
      {isKey && <motion.i className="sw-bar" style={{ scaleX: bar }} />}
    </span>
  );
}

function Sentence({
  tokens,
  index,
  progress,
  gapClose,
  first,
}: {
  tokens: Tok[];
  index: number;
  progress: MotionValue<number>;
  gapClose: MotionValue<number>;
  first: number;
}) {
  const next = SENTENCE_START[index + 1];
  // Steps back when the next sentence starts, comes back for the finish.
  const dim = useTransform(
    progress,
    next === undefined ? [0, 1] : [next, next + 0.04, 0.9, 0.98],
    next === undefined ? [1, 1] : [1, DIM, DIM, 1],
  );

  return (
    <motion.span style={{ opacity: dim }}>
      {tokens.map((tok, i) => {
        const w = WORDS[first + i];
        return (
          <span key={i}>
            {i > 0 && ' '}
            <Word tok={tok} start={w.start} progress={progress} gapClose={gapClose} />
          </span>
        );
      })}
    </motion.span>
  );
}

export function AboutStatement() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.8', 'end end'] });

  // The first "gap" closes as the second sentence names it again.
  const gapClose = useTransform(scrollYProgress, GAP_CLOSE, [0, 1]);

  if (reduce) {
    return (
      <div ref={ref}>
        {PARAGRAPHS.map((para, p) => (
          <p key={p} className="scroll-words">
            {para.map((line, l) => (
              <span key={l}>
                {l > 0 && ' '}
                {line.map((tok, i) => (
                  <span key={i}>
                    {i > 0 && ' '}
                    <span className={`sw-still sw-still-${tok.kind}`}>{tok.word}</span>
                  </span>
                ))}
              </span>
            ))}
          </p>
        ))}
      </div>
    );
  }

  let first = 0;
  let sentence = 0;
  return (
    <div ref={ref} className="sw-pin">
      <div className="sw-pin-inner">
      {PARAGRAPHS.map((para, p) => (
        <p key={p} className="scroll-words">
          {para.map((line, l) => {
            const node = (
              <span key={l}>
                {l > 0 && ' '}
                <Sentence
                  tokens={line}
                  index={sentence}
                  progress={scrollYProgress}
                  gapClose={gapClose}
                  first={first}
                />
              </span>
            );
            first += line.length;
            sentence += 1;
            return node;
          })}
        </p>
      ))}
      </div>
    </div>
  );
}
