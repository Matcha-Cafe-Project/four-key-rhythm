import { useLocation, useNavigate } from "react-router";
import { Button } from "@ui-sdk/react/button";
import { HomeIcon, RotateCcwIcon } from "lucide-react";

import { Card } from "../components/card.tsx";
import { DIFFICULTIES, type Difficulty, type Judgement } from "../lib/chart.ts";
import { unlockAudio } from "../lib/audio.ts";
import { readLastResult, type ResultData } from "../lib/storage.ts";

const JUDGEMENT_ORDER: Judgement[] = ["PERFECT", "GREAT", "GOOD", "MISS"];

const readResult = (value: unknown): ResultData | null => {
  if (value && typeof value === "object" && "score" in value) {
    return value as ResultData;
  }
  return readLastResult();
};

export const Results = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const result = readResult(
    (location.state as { result?: unknown } | null)?.result,
  );

  if (!result) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1>Results</h1>
        <p className="text-muted-foreground">
          There is no finished run yet. Play a chart to see your results.
        </p>
        <Button data-variant="solid" onClick={() => navigate("/")}>
          Menu
          <HomeIcon aria-hidden="true" />
        </Button>
      </div>
    );
  }

  const info = DIFFICULTIES[result.difficulty as Difficulty];
  const retry = () => {
    unlockAudio();
    navigate("/play", { state: { difficulty: result.difficulty } });
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <h1>Results</h1>
        <p className="text-base text-muted-foreground">
          {info?.label ?? result.difficulty} chart finished.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <Card className="flex flex-col items-start gap-4">
          <div className="flex flex-col gap-2">
            <span className="text-xs text-muted-foreground">Rank</span>
            <div className="flex items-center gap-4">
              <div className="flex h-24 w-24 items-center justify-center bg-primary text-primary-foreground">
                <span className="text-6xl font-light leading-none">
                  {result.rank}
                </span>
              </div>
              {result.isNewBest && (
                <span className="bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
                  New best
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Score</span>
            <span className="font-mono text-4xl tabular-nums">
              {result.score.toLocaleString("en-US")}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Previous best
            </span>
            <span className="font-mono text-lg tabular-nums">
              {result.previousBest.toLocaleString("en-US")}
            </span>
          </div>
        </Card>

        <Card className="flex flex-col gap-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Accuracy</span>
              <span className="font-mono text-2xl tabular-nums">
                {result.accuracy.toFixed(2)}%
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted-foreground">Max combo</span>
              <span className="font-mono text-2xl tabular-nums">
                {result.maxCombo.toLocaleString("en-US")}
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <h2>Judgements</h2>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {JUDGEMENT_ORDER.map((judgement) => (
                <div key={judgement} className="flex flex-col gap-1">
                  <span className="text-xs text-muted-foreground">
                    {judgement}
                  </span>
                  <span className="font-mono text-xl tabular-nums">
                    {(result.counts[judgement] ?? 0).toLocaleString("en-US")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap gap-4">
        <Button data-variant="solid" onClick={retry}>
          Retry
          <RotateCcwIcon aria-hidden="true" />
        </Button>
        <Button onClick={() => navigate("/")}>
          Menu
          <HomeIcon aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};
