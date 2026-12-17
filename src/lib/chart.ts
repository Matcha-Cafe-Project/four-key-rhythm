export type Difficulty = "easy" | "normal" | "hard";
export type NoteType = "tap" | "chord" | "stream";
export type Judgement = "PERFECT" | "GREAT" | "GOOD" | "MISS";

export interface Note {
  id: number;
  time: number;
  lane: number;
  type: NoteType;
}

export interface Chart {
  difficulty: Difficulty;
  bpm: number;
  totalBeats: number;
  duration: number;
  notes: Note[];
}

export const DIFFICULTY_ORDER: Difficulty[] = ["easy", "normal", "hard"];

export const DIFFICULTIES: Record<
  Difficulty,
  {
    label: string;
    bpm: number;
    totalBeats: number;
    scrollFactor: number;
    description: string;
  }
> = {
  easy: {
    label: "Easy",
    bpm: 128,
    totalBeats: 192,
    scrollFactor: 0.85,
    description: "Quarter notes and open gaps.",
  },
  normal: {
    label: "Normal",
    bpm: 148,
    totalBeats: 224,
    scrollFactor: 1,
    description: "Eighth note patterns with a few chords.",
  },
  hard: {
    label: "Hard",
    bpm: 168,
    totalBeats: 252,
    scrollFactor: 1.15,
    description: "Dense sixteenth pickups, chords and streams.",
  },
};

export const WINDOWS = {
  perfect: 0.045,
  great: 0.09,
  good: 0.14,
} as const;

export const BASE_POINTS: Record<Judgement, number> = {
  PERFECT: 300,
  GREAT: 200,
  GOOD: 100,
  MISS: 0,
};

export const ACCURACY_WEIGHT: Record<Judgement, number> = {
  PERFECT: 1,
  GREAT: 0.7,
  GOOD: 0.4,
  MISS: 0,
};

export const LANE_KEYS = ["D", "F", "J", "K"] as const;
export const LANE_ARROWS = ["Left", "Down", "Up", "Right"] as const;

export const comboMultiplier = (combo: number) =>
  1 + Math.min(combo, 100) / 100;

export const rankFor = (accuracy: number): string => {
  if (accuracy >= 95) return "S";
  if (accuracy >= 90) return "A";
  if (accuracy >= 80) return "B";
  if (accuracy >= 70) return "C";
  return "D";
};

export const approachSeconds = (
  scrollSpeed: number,
  difficulty: Difficulty,
) => {
  const effective = scrollSpeed * DIFFICULTIES[difficulty].scrollFactor;
  return Math.min(4, Math.max(0.55, 11 / effective));
};

const mulberry32 = (seed: number) => {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const SEEDS: Record<Difficulty, number> = {
  easy: 0x51f15e,
  normal: 0x9e3779b9,
  hard: 0xc0ffee,
};

const pickWeighted = <T,>(
  rng: () => number,
  options: { value: T; weight: number }[],
): T => {
  const total = options.reduce((sum, item) => sum + item.weight, 0);
  let roll = rng() * total;
  for (const item of options) {
    roll -= item.weight;
    if (roll <= 0) return item.value;
  }
  return options[options.length - 1]!.value;
};

export const generateChart = (difficulty: Difficulty): Chart => {
  const info = DIFFICULTIES[difficulty];
  const beatSeconds = 60 / info.bpm;
  const stepSeconds = beatSeconds / 4;
  const bars = info.totalBeats / 4;
  const rng = mulberry32(SEEDS[difficulty]);
  const notes: Note[] = [];
  const recent: { lane: number; time: number }[] = [];

  const noteTime = (bar: number, step: number) =>
    (bar * 16 + step) * stepSeconds;

  const isBlocked = (lane: number, time: number) =>
    recent.some(
      (entry) => entry.lane === lane && Math.abs(entry.time - time) < 0.22,
    );

  const pickLane = (time: number) => {
    const options = [0, 1, 2, 3].filter((lane) => !isBlocked(lane, time));
    const pool = options.length > 0 ? options : [0, 1, 2, 3];
    return pool[Math.floor(rng() * pool.length)]!;
  };

  const pushNote = (time: number, lane: number, type: NoteType) => {
    notes.push({ id: notes.length, time, lane, type });
    recent.push({ lane, time });
  };

  const addSingle = (bar: number, step: number, type: NoteType = "tap") => {
    const time = noteTime(bar, step);
    pushNote(time, pickLane(time), type);
  };

  const addChord = (bar: number, step: number) => {
    const time = noteTime(bar, step);
    pushNote(time, pickLane(time), "chord");
    pushNote(time, pickLane(time), "chord");
  };

  const addStream = (bar: number, fromStep: number, count: number) => {
    let previous = -1;
    for (let i = 0; i < count; i += 1) {
      const step = fromStep + i;
      const time = noteTime(bar, step);
      const blocked = (lane: number) => isBlocked(lane, time) || lane === previous;
      const preferred = [
        previous < 0 ? Math.floor(rng() * 4) : (previous + 1) % 4,
        previous < 0 ? 0 : (previous + 2) % 4,
        previous < 0 ? 0 : (previous + 3) % 4,
      ];
      let lane = preferred.find((candidate) => !blocked(candidate));
      if (lane === undefined) {
        lane = [0, 1, 2, 3].find((candidate) => !blocked(candidate)) ?? 0;
      }
      pushNote(time, lane, "stream");
      previous = lane;
    }
  };

  const addMask = (
    bar: number,
    mask: number[],
    chordSteps: number[] = [],
      ) => {
    for (const step of mask) {
      if (chordSteps.includes(step)) {
        addChord(bar, step);
      } else {
        addSingle(bar, step);
      }
    }
  };

  if (difficulty === "easy") {
    for (let bar = 2; bar < bars - 1; bar += 1) {
      const streamBar = bar >= bars / 2 && bar % 8 === 6 && bar < bars - 3;
      if (streamBar) {
        if (bar % 8 === 6) addChord(bar, 0);
        addSingle(bar, 4);
        addStream(bar, 8, 4);
        continue;
      }
      const mask = pickWeighted(rng, [
        { value: [0, 8], weight: 0.25 },
        { value: [0, 4, 8], weight: 0.35 },
        { value: [0, 4, 8, 12], weight: 0.25 },
        { value: [0, 2, 8, 10], weight: 0.15 },
      ]);
      const chordSteps = bar % 8 === 0 ? [0] : [];
      if (bar % 8 === 4 && rng() < 0.35 && mask.includes(8)) {
        chordSteps.push(8);
      }
      addMask(bar, mask, chordSteps);
    }
    addChord(bars - 1, 0);
    addSingle(bars - 1, 8);
  } else if (difficulty === "normal") {
    for (let bar = 2; bar < bars - 1; bar += 1) {
      const streamBar = bar >= bars / 2 && bar % 8 === 4 && bar < bars - 3;
      if (streamBar) {
        addChord(bar, 0);
        addSingle(bar, 4);
        addStream(bar, 8, 8);
        continue;
      }
      const mask = pickWeighted(rng, [
        { value: [0, 4, 8, 12], weight: 0.22 },
        { value: [0, 2, 4, 8, 10, 12], weight: 0.26 },
        { value: [0, 4, 6, 8, 12, 14], weight: 0.2 },
        { value: [0, 2, 4, 8, 12, 14], weight: 0.16 },
        { value: [0, 4, 8, 12, 14, 15], weight: 0.16 },
      ]);
      const chordSteps: number[] = [];
      if (bar % 4 === 0) chordSteps.push(0);
      if (bar % 8 === 6 && mask.includes(8)) chordSteps.push(8);
      addMask(bar, mask, chordSteps);
    }
    addChord(bars - 1, 0);
    addSingle(bars - 1, 8);
  } else {
    for (let bar = 2; bar < bars - 1; bar += 1) {
      const longStream =
        bar >= bars / 2 && bar % 12 === 6 && bar < bars - 3;
      const shortStream =
        bar >= 20 && bar % 4 === 2 && bar < bars - 3 && !longStream;
      if (longStream) {
        addChord(bar, 0);
        addStream(bar, 4, 12);
        continue;
      }
      if (shortStream) {
        addChord(bar, 0);
        addSingle(bar, 4);
        addStream(bar, 8, 8);
        continue;
      }
      const mask = pickWeighted(rng, [
        { value: [0, 2, 4, 8, 10, 12], weight: 0.24 },
        { value: [0, 2, 4, 6, 8, 12], weight: 0.18 },
        { value: [0, 4, 6, 8, 10, 12, 14], weight: 0.18 },
        { value: [0, 2, 4, 8, 10, 12, 14, 15], weight: 0.16 },
        { value: [0, 2, 4, 6, 8, 10, 12, 14], weight: 0.12 },
        { value: [0, 2, 3, 4, 8, 10, 12, 14], weight: 0.12 },
      ]);
      const chordSteps: number[] = [];
      if (bar % 2 === 0) chordSteps.push(0);
      if (bar % 4 === 0 && mask.includes(8)) chordSteps.push(8);
      addMask(bar, mask, chordSteps);
    }
    addChord(bars - 1, 0);
    addChord(bars - 1, 8);
  }

  notes.sort((a, b) => a.time - b.time || a.lane - b.lane);
  notes.forEach((note, index) => {
    note.id = index;
  });

  return {
    difficulty,
    bpm: info.bpm,
    totalBeats: info.totalBeats,
    duration: info.totalBeats * beatSeconds,
    notes,
  };
};

export const defaultScores = (): Record<Difficulty, number> => ({
  easy: 0,
  normal: 0,
  hard: 0,
});
