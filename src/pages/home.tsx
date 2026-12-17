import { useMemo } from "react";
import { useNavigate } from "react-router";
import { Button } from "@ui-sdk/react/button";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import { PlayIcon } from "lucide-react";

import { Card } from "../components/card.tsx";
import { SettingsPanel } from "../components/settings-panel.tsx";
import { unlockAudio } from "../lib/audio.ts";
import {
  DIFFICULTIES,
  DIFFICULTY_ORDER,
  approachSeconds,
  generateChart,
  type Difficulty,
} from "../lib/chart.ts";
import {
  normalizeSettings,
  readScores,
  useSettings,
} from "../lib/storage.ts";
import { useStoredState } from "../lib/use-stored-state.ts";

const readDifficulty = (value: string): Difficulty =>
  DIFFICULTY_ORDER.includes(value as Difficulty)
    ? (value as Difficulty)
    : "normal";

export const Home = () => {
  const navigate = useNavigate();
  const [storedDifficulty, setStoredDifficulty] = useStoredState<string>(
    "beatline:difficulty",
    "normal",
  );
  const difficulty = readDifficulty(storedDifficulty);
  const [rawSettings, setRawSettings] = useSettings();
  const settings = normalizeSettings(rawSettings);
  const scores = readScores();

  const info = DIFFICULTIES[difficulty];
  const chart = useMemo(() => generateChart(difficulty), [difficulty]);
  const effectiveSpeed = settings.scrollSpeed * info.scrollFactor;
  const approach = approachSeconds(settings.scrollSpeed, difficulty);

  const start = () => {
    unlockAudio();
    navigate("/play", { state: { difficulty } });
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h1>Beatline</h1>
          <p className="text-base leading-6 text-muted-foreground">
            Four lanes, falling notes and music made in your browser. Hit each
            note on the line with D F J K or the arrow keys, or tap the lanes on
            a touch screen.
          </p>
        </div>
        <div
          className="hidden h-16 items-end gap-1 md:flex"
          aria-hidden="true"
        >
          {[44, 64, 32, 56, 48, 64, 36, 52, 40, 60].map((height, index) => (
            <span
              key={index}
              className="eq-bar block w-2 bg-primary"
              style={{
                height: `${height}px`,
                animationDelay: `${(index % 5) * 0.12}s`,
              }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-6">
          <h2>Play</h2>
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Difficulty</span>
            <SegmentedControl
              value={difficulty}
              aria-label="Difficulty"
              onValueChange={(value) => {
                if (value) setStoredDifficulty(value);
              }}
            >
              <SegmentedControlIndicator />
              {DIFFICULTY_ORDER.map((item) => (
                <SegmentedControlItem key={item} value={item}>
                  {DIFFICULTIES[item].label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <p className="text-xs text-muted-foreground">
              {info.description}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">BPM</dt>
              <dd className="font-mono text-lg tabular-nums">
                {info.bpm.toFixed(0)}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">
                Effective scroll speed
              </dt>
              <dd className="font-mono text-lg tabular-nums">
                {effectiveSpeed.toFixed(1)}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Notes</dt>
              <dd className="font-mono text-lg tabular-nums">
                {chart.notes.length.toLocaleString("en-US")}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Length</dt>
              <dd className="font-mono text-lg tabular-nums">
                {Math.round(chart.duration).toFixed(0)} s
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">
                Note approach time
              </dt>
              <dd className="font-mono text-lg tabular-nums">
                {approach.toFixed(2)} s
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-xs text-muted-foreground">Best score</dt>
              <dd className="font-mono text-lg tabular-nums">
                {(scores[difficulty] ?? 0).toLocaleString("en-US")}
              </dd>
            </div>
          </dl>

          <div className="flex flex-col gap-2 text-xs text-muted-foreground">
            <p>
              Lanes 1 to 4: D F J K. Arrow keys Left, Down, Up, Right also hit
              lanes 1 to 4.
            </p>
            <p>
              Shapes mark each lane: square, diamond, triangle, ringed square.
              Blue notes are single taps, chords are wider with two marks, and
              streams are shorter with one mark.
            </p>
            <p>Press Escape or Pause during a run to pause.</p>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Button data-variant="solid" onClick={start}>
              Start
              <PlayIcon aria-hidden="true" />
            </Button>
            <span className="text-xs text-muted-foreground">
              Music plays through your browser audio.
            </span>
          </div>
        </Card>

        <Card className="flex flex-col gap-6">
          <h2>Settings</h2>
          <SettingsPanel
            settings={settings}
            onChange={(next) => setRawSettings(next)}
          />
        </Card>
      </div>
    </div>
  );
};
