import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { Button } from "@ui-sdk/react/button";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import { HomeIcon, PauseIcon, PlayIcon, RotateCcwIcon, XIcon } from "lucide-react";

import { HitErrorBar } from "../components/hit-error-bar.tsx";
import { SettingsPanel } from "../components/settings-panel.tsx";
import { AudioEngine } from "../lib/audio.ts";
import {
  BASE_POINTS,
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  LANE_ARROWS,
  LANE_KEYS,
  WINDOWS,
  approachSeconds,
  comboMultiplier,
  generateChart,
  type Difficulty,
  type Judgement,
  type Note,
} from "../lib/chart.ts";
import {
  drawBoard,
  readBoardColors,
  type BoardColors,
} from "../lib/render.ts";
import {
  computeResult,
  normalizeSettings,
  saveLastResult,
  useSettings,
  type JudgementCounts,
} from "../lib/storage.ts";

const CODE_TO_LANE: Record<string, number> = {
  KeyD: 0,
  KeyF: 1,
  KeyJ: 2,
  KeyK: 3,
  ArrowLeft: 0,
  ArrowDown: 1,
  ArrowUp: 2,
  ArrowRight: 3,
};

const LANE_SHAPES = ["square", "diamond", "triangle", "ringed square"];

interface NoteState extends Note {
  state: "pending" | "done";
  judgement?: Judgement;
}

interface JudgementFlash {
  id: number;
  text: Judgement;
  songTime: number;
}

interface GameData {
  notes: NoteState[];
  score: number;
  combo: number;
  maxCombo: number;
  counts: JudgementCounts;
  lastOffsetMs: number | null;
  lastJudgement: JudgementFlash | null;
  laneFlash: number[];
  judgementSeq: number;
  finished: boolean;
}

const createGameData = (chartNotes: Note[]): GameData => ({
  notes: chartNotes.map((note) => ({ ...note, state: "pending" as const })),
  score: 0,
  combo: 0,
  maxCombo: 0,
  counts: { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 },
  lastOffsetMs: null,
  lastJudgement: null,
  laneFlash: [-10, -10, -10, -10],
  judgementSeq: 0,
  finished: false,
});

const formatTime = (seconds: number) => {
  const whole = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(whole / 60);
  const rest = whole % 60;
  return `${minutes}:${rest.toString().padStart(2, "0")}`;
};

const readDifficulty = (value: unknown): Difficulty =>
  DIFFICULTY_ORDER.includes(value as Difficulty)
    ? (value as Difficulty)
    : "normal";

export const Play = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as { difficulty?: unknown } | null;
  const difficulty = readDifficulty(locationState?.difficulty);

  const chart = useMemo(() => generateChart(difficulty), [difficulty]);
  const info = DIFFICULTIES[difficulty];
  const totalNotes = chart.notes.length;

  const [rawSettings, setRawSettings] = useSettings();
  const settings = useMemo(
    () => normalizeSettings(rawSettings),
    [rawSettings],
  );
  const settingsRef = useRef(settings);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    multiplier: 1,
    accuracy: 100,
    lastOffsetMs: null as number | null,
    lastJudgement: null as JudgementFlash | null,
  });
  const [clock, setClock] = useState({ elapsed: 0, progress: 0 });

  const engineRef = useRef<AudioEngine | null>(null);
  const gameRef = useRef<GameData>(createGameData(chart.notes));
  const boardRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const colorsRef = useRef<BoardColors>({
    background: "#161616",
    foreground: "#f4f4f4",
    muted: "#c6c6c6",
    border: "#393939",
    line: "#8d8d8d",
    primary: "#0f62fe",
    destructive: "#fa4d56",
  });
  const reducedMotionRef = useRef(false);

  const syncHud = useCallback(() => {
    const game = gameRef.current;
    const judged =
      game.counts.PERFECT + game.counts.GREAT + game.counts.GOOD + game.counts.MISS;
    const weighted =
      game.counts.PERFECT + game.counts.GREAT * 0.7 + game.counts.GOOD * 0.4;
    const accuracy = judged === 0 ? 100 : (weighted / judged) * 100;
    setHud({
      score: game.score,
      combo: game.combo,
      multiplier: comboMultiplier(game.combo),
      accuracy,
      lastOffsetMs: game.lastOffsetMs,
      lastJudgement: game.lastJudgement,
    });
  }, []);

  const startEngine = useCallback(() => {
    const previous = engineRef.current;
    if (previous) {
      previous.stop();
      previous.resume();
    }
    const engine = new AudioEngine(
      chart.bpm,
      chart.totalBeats,
      settingsRef.current.volume,
      settingsRef.current.hitSounds,
    );
    engineRef.current = engine;
    engine.start();
  }, [chart.bpm, chart.totalBeats]);

  useEffect(() => {
    startEngine();
    return () => {
      const engine = engineRef.current;
      engineRef.current = null;
      if (engine) {
        engine.stop();
        engine.resume();
      }
    };
  }, [startEngine]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setVolume(settings.volume);
    engine.setHitSounds(settings.hitSounds);
  }, [settings.volume, settings.hitSounds]);

  useEffect(() => {
    pausedRef.current = paused;
    const engine = engineRef.current;
    if (!engine) return;
    if (paused) engine.pause();
    else engine.resume();
  }, [paused]);

  useEffect(() => {
    const board = boardRef.current;
    const canvas = canvasRef.current;
    if (!board || !canvas) return;

    const resize = () => {
      const rect = board.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(rect.width));
      const height = Math.max(1, Math.round(rect.height));
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      sizeRef.current = { width, height, dpr };
      colorsRef.current = readBoardColors(board);
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(board);

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onMotionChange = () => {
      reducedMotionRef.current = media.matches;
    };
    onMotionChange();
    media.addEventListener("change", onMotionChange);

    return () => {
      observer.disconnect();
      media.removeEventListener("change", onMotionChange);
    };
  }, []);

  const pressLane = useCallback(
    (lane: number) => {
      if (pausedRef.current || gameRef.current.finished) return;
      const engine = engineRef.current;
      if (!engine) return;
      engine.resume();
      const offsetSec = settingsRef.current.offsetMs / 1000;
      const songTime = engine.currentTime() - offsetSec;
      if (songTime < -WINDOWS.good) return;

      const game = gameRef.current;
      game.laneFlash[lane] = songTime;

      let best: NoteState | null = null;
      let bestDiff = Infinity;
      for (const note of game.notes) {
        if (note.state !== "pending" || note.lane !== lane) continue;
        const diff = Math.abs(note.time - songTime);
        if (diff <= WINDOWS.good && diff < bestDiff) {
          best = note;
          bestDiff = diff;
        }
      }

      if (!best) {
        game.counts.MISS += 1;
        game.combo = 0;
        game.judgementSeq += 1;
        game.lastJudgement = {
          id: game.judgementSeq,
          text: "MISS",
          songTime,
        };
        syncHud();
        return;
      }

      const judgement: Judgement =
        bestDiff <= WINDOWS.perfect
          ? "PERFECT"
          : bestDiff <= WINDOWS.great
            ? "GREAT"
            : "GOOD";
      const multiplier = comboMultiplier(game.combo);
      // oxlint-disable-next-line react/immutability
      best.state = "done";
      best.judgement = judgement;
      game.counts[judgement] += 1;
      game.combo += 1;
      if (game.combo > game.maxCombo) game.maxCombo = game.combo;
      game.score += Math.round(BASE_POINTS[judgement] * multiplier);
      game.lastOffsetMs = (songTime - best.time) * 1000;
      game.judgementSeq += 1;
      game.lastJudgement = {
        id: game.judgementSeq,
        text: judgement,
        songTime,
      };
      engine.playHit(lane);
      syncHud();
    },
    [syncHud],
  );

  const finish = useCallback(() => {
    const game = gameRef.current;
    if (game.finished) return;
    game.finished = true;
    const engine = engineRef.current;
    if (engine) engine.stop();
    const result = computeResult({
      difficulty,
      score: game.score,
      maxCombo: game.maxCombo,
      counts: game.counts,
      totalNotes,
    });
    saveLastResult(result);
    navigate("/results", { replace: true, state: { result } });
  }, [difficulty, navigate, totalNotes]);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      const engine = engineRef.current;
      if (!canvas || !context || !engine) return;
      if (pausedRef.current || gameRef.current.finished) return;
      const { width, height, dpr } = sizeRef.current;
      if (width <= 0 || height <= 0) return;

      const songTime =
        engine.currentTime() - settingsRef.current.offsetMs / 1000;
      const game = gameRef.current;
      let changed = false;
      for (const note of game.notes) {
        if (note.state === "pending" && songTime > note.time + WINDOWS.good) {
          note.state = "done";
          note.judgement = "MISS";
          game.counts.MISS += 1;
          game.combo = 0;
          game.judgementSeq += 1;
          game.lastJudgement = {
            id: game.judgementSeq,
            text: "MISS",
            songTime,
          };
          changed = true;
        }
      }
      if (changed) syncHud();

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawBoard(
        context,
        {
          width,
          height,
          songTime,
          approach: approachSeconds(
            settingsRef.current.scrollSpeed,
            difficulty,
          ),
          notes: game.notes,
          laneFlash: game.laneFlash,
          lastJudgement: game.lastJudgement,
          reducedMotion: reducedMotionRef.current,
        },
        colorsRef.current,
      );

      if (songTime >= chart.duration + 0.8) finish();
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [chart.duration, difficulty, finish, syncHud]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const engine = engineRef.current;
      if (!engine || pausedRef.current) return;
      const songTime =
        engine.currentTime() - settingsRef.current.offsetMs / 1000;
      const elapsed = Math.min(Math.max(songTime, 0), chart.duration);
      setClock({
        elapsed,
        progress: elapsed / chart.duration,
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [chart.duration]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented) return;
        if (!pausedRef.current && !gameRef.current.finished) {
          event.preventDefault();
          setPaused(true);
        }
        return;
      }
      if (pausedRef.current || gameRef.current.finished) return;
      if (event.repeat) return;
      const lane = CODE_TO_LANE[event.code];
      if (lane !== undefined) {
        event.preventDefault();
        pressLane(lane);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pressLane]);

  const restart = useCallback(() => {
    gameRef.current = createGameData(chart.notes);
    setHud({
      score: 0,
      combo: 0,
      multiplier: 1,
      accuracy: 100,
      lastOffsetMs: null,
      lastJudgement: null,
    });
    setClock({ elapsed: 0, progress: 0 });
    pausedRef.current = false;
    setPaused(false);
    startEngine();
    boardRef.current?.focus();
  }, [chart.notes, startEngine]);

  const resume = useCallback(() => {
    setPaused(false);
    boardRef.current?.focus();
  }, []);

  const leave = useCallback(() => {
    navigate("/");
  }, [navigate]);

  const updateSettings = useCallback(
    (next: typeof settings) => setRawSettings(next),
    [setRawSettings],
  );

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[1.75rem] leading-tight md:text-[2.25rem]">
            {info.label}
          </h1>
          <p className="text-muted-foreground">
            {info.bpm} BPM, {totalNotes} notes, {Math.round(chart.duration)} s
          </p>
        </div>
        <Button data-variant="outline" onClick={() => setPaused(true)}>
          Pause
          <PauseIcon aria-hidden="true" />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="flex flex-col gap-1 bg-layer p-3">
          <span className="text-xs text-muted-foreground">Score</span>
          <span className="font-mono text-2xl tabular-nums">
            {hud.score.toLocaleString("en-US")}
          </span>
        </div>
        <div className="flex flex-col gap-1 bg-layer p-3">
          <span className="text-xs text-muted-foreground">Combo</span>
          <span className="font-mono text-2xl tabular-nums">
            <span className="inline-block min-w-[4ch]">
              {hud.combo.toFixed(0)}
            </span>
            <span className="ml-2 inline-block min-w-[6ch] text-sm text-muted-foreground">
              {hud.multiplier.toFixed(2)}x
            </span>
          </span>
        </div>
        <div className="flex flex-col gap-1 bg-layer p-3">
          <span className="text-xs text-muted-foreground">Accuracy</span>
          <span className="font-mono text-2xl tabular-nums">
            {hud.accuracy.toFixed(2)}%
          </span>
        </div>
        <div className="flex flex-col gap-2 bg-layer p-3">
          <span className="text-xs text-muted-foreground">Progress</span>
          <span className="font-mono text-base tabular-nums md:text-lg">
            {formatTime(clock.elapsed)} / {formatTime(chart.duration)}
          </span>
          <div className="h-1 w-full bg-line" aria-hidden="true">
            <div
              className="h-full bg-primary"
              style={{ width: `${clock.progress * 100}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-3">
        <div
          ref={boardRef}
          tabIndex={-1}
          className="game-board relative h-[clamp(250px,44dvh,440px)] w-full touch-none select-none border border-line bg-background outline-none md:h-[clamp(320px,48dvh,460px)]"
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 block h-full w-full"
            aria-hidden="true"
          />
          <div className="absolute inset-0 grid grid-cols-4">
            {[0, 1, 2, 3].map((lane) => (
              <button
                key={lane}
                type="button"
                aria-label={`Lane ${lane + 1}, ${LANE_SHAPES[lane]} notes, key ${LANE_KEYS[lane]} or arrow ${LANE_ARROWS[lane]}`}
                className="lane-key h-full w-full cursor-pointer touch-none appearance-none border-0 bg-transparent p-0 select-none"
                onPointerDown={(event) => {
                  event.preventDefault();
                  pressLane(lane);
                }}
                onKeyDown={(event) => {
                  if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
                    event.preventDefault();
                    pressLane(lane);
                  }
                }}
              />
            ))}
          </div>
        </div>

        <HitErrorBar offsetMs={hud.lastOffsetMs} />

        <p className="text-xs text-muted-foreground">
          Keys D F J K or arrows. Tap lanes on touch. Chords are wide with two
          marks. Streams are short with one mark.
        </p>
      </div>

      <div aria-live="polite" className="sr-only opacity-0">
        {hud.lastJudgement
          ? `${hud.lastJudgement.text}. Combo ${hud.combo.toFixed(0)}.`
          : ""}
      </div>

      <Dialog
        open={paused}
        onOpenChange={(open) => setPaused(open)}
        onOpenChangeComplete={(open) => {
          if (!open && !gameRef.current.finished) {
            boardRef.current?.focus();
          }
        }}
      >
        <DialogBackdrop />
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>Paused</DialogTitle>
          <DialogDescription>
            Gameplay is paused. Resume, restart, or change settings.
          </DialogDescription>
          <div className="flex flex-col gap-6">
            <h3>Settings</h3>
            <SettingsPanel
              settings={settings}
              onChange={updateSettings}
            />
          </div>
          <footer className="flex-col sm:flex-row">
            <Button data-variant="solid" onClick={resume}>
              Resume
              <PlayIcon aria-hidden="true" />
            </Button>
            <Button onClick={restart}>
              Restart
              <RotateCcwIcon aria-hidden="true" />
            </Button>
            <Button onClick={leave}>
              Menu
              <HomeIcon aria-hidden="true" />
            </Button>
          </footer>
          <DialogClose aria-label="Close">
            <XIcon aria-hidden="true" />
          </DialogClose>
        </DialogContent>
      </Dialog>
    </div>
  );
};
