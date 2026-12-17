import { defaultScores, type Difficulty, type Judgement, rankFor } from "./chart.ts";
import { useStoredState } from "./use-stored-state.ts";

export interface Settings {
  offsetMs: number;
  scrollSpeed: number;
  volume: number;
  hitSounds: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  offsetMs: 0,
  scrollSpeed: 5,
  volume: 80,
  hitSounds: true,
};

export const SETTINGS_KEY = "beatline:settings";

export const useSettings = () =>
  useStoredState<Settings>(SETTINGS_KEY, DEFAULT_SETTINGS);

const clampNumber = (value: unknown, min: number, max: number, fallback: number) => {
  const number = typeof value === "number" && Number.isFinite(value) ? value : fallback;
  return Math.min(max, Math.max(min, number));
};

export const normalizeSettings = (settings: Settings): Settings => ({
  offsetMs: clampNumber(settings.offsetMs, -200, 200, DEFAULT_SETTINGS.offsetMs),
  scrollSpeed: clampNumber(settings.scrollSpeed, 1, 10, DEFAULT_SETTINGS.scrollSpeed),
  volume: clampNumber(settings.volume, 0, 100, DEFAULT_SETTINGS.volume),
  hitSounds:
    typeof settings.hitSounds === "boolean"
      ? settings.hitSounds
      : DEFAULT_SETTINGS.hitSounds,
});

export type ScoreRecord = Record<Difficulty, number>;

export const SCORES_KEY = "beatline:scores";

const readJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as T) };
  } catch {
    return fallback;
  }
};

export const readScores = (): ScoreRecord =>
  readJson<ScoreRecord>(SCORES_KEY, defaultScores());

export const saveScore = (
  difficulty: Difficulty,
  score: number,
): { previousBest: number; isNewBest: boolean } => {
  const scores = readScores();
  const previousBest = scores[difficulty] ?? 0;
  const isNewBest = score > previousBest;
  if (isNewBest) {
    scores[difficulty] = score;
    try {
      localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
    } catch {
      // Storage may be unavailable in private mode.
    }
  }
  return { previousBest, isNewBest };
};

export type JudgementCounts = Record<Judgement, number>;

export interface ResultData {
  difficulty: Difficulty;
  score: number;
  maxCombo: number;
  accuracy: number;
  counts: JudgementCounts;
  totalNotes: number;
  rank: string;
  previousBest: number;
  isNewBest: boolean;
}

export const LAST_RESULT_KEY = "beatline:last-result";

export const saveLastResult = (result: ResultData) => {
  try {
    localStorage.setItem(LAST_RESULT_KEY, JSON.stringify(result));
  } catch {
    // Storage may be unavailable in private mode.
  }
};

export const readLastResult = (): ResultData | null => {
  try {
    const raw = localStorage.getItem(LAST_RESULT_KEY);
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as ResultData;
    if (!parsed || typeof parsed.score !== "number") return null;
    return parsed;
  } catch {
    return null;
  }
};

export const computeResult = ({
  difficulty,
  score,
  maxCombo,
  counts,
  totalNotes,
}: {
  difficulty: Difficulty;
  score: number;
  maxCombo: number;
  counts: JudgementCounts;
  totalNotes: number;
}): ResultData => {
  const judged = counts.PERFECT + counts.GREAT + counts.GOOD + counts.MISS;
  const denominator = Math.max(totalNotes, judged, 1);
  const weighted =
    counts.PERFECT + counts.GREAT * 0.7 + counts.GOOD * 0.4;
  const accuracy = (weighted / denominator) * 100;
  const { previousBest, isNewBest } = saveScore(difficulty, score);
  return {
    difficulty,
    score,
    maxCombo,
    accuracy,
    counts,
    totalNotes,
    rank: rankFor(accuracy),
    previousBest,
    isNewBest,
  };
};
