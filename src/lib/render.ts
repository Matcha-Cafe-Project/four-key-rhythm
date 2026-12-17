import { LANE_KEYS, type Judgement, type NoteType } from "./chart.ts";

export interface RenderNote {
  time: number;
  lane: number;
  type: NoteType;
  state: "pending" | "done";
}

export interface BoardColors {
  background: string;
  foreground: string;
  muted: string;
  border: string;
  line: string;
  primary: string;
  destructive: string;
}

export interface RenderState {
  width: number;
  height: number;
  songTime: number;
  approach: number;
  notes: RenderNote[];
  laneFlash: number[];
  lastJudgement: { text: Judgement; songTime: number } | null;
  reducedMotion: boolean;
}

export const readBoardColors = (element: HTMLElement): BoardColors => {
  const styles = getComputedStyle(element);
  const read = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;
  return {
    background: read("--ui-background", "#161616"),
    foreground: read("--ui-foreground", "#f4f4f4"),
    muted: read("--ui-muted-foreground", "#c6c6c6"),
    border: read("--ui-border", "#393939"),
    line: read("--ui-line", "#8d8d8d"),
    primary: read("--ui-primary", "#0f62fe"),
    destructive: read("--ui-destructive", "#fa4d56"),
  };
};

const drawSquare = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
) => {
  ctx.rect(cx - w / 2, cy - h / 2, w, h);
};

const drawDiamond = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
) => {
  ctx.moveTo(cx, cy - h / 2 - 2);
  ctx.lineTo(cx + w / 2, cy);
  ctx.lineTo(cx, cy + h / 2 + 2);
  ctx.lineTo(cx - w / 2, cy);
  ctx.closePath();
};

const drawTriangle = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  w: number,
  h: number,
) => {
  ctx.moveTo(cx, cy + h / 2 + 2);
  ctx.lineTo(cx - w / 2, cy - h / 2);
  ctx.lineTo(cx + w / 2, cy - h / 2);
  ctx.closePath();
};

const drawNote = (
  ctx: CanvasRenderingContext2D,
  lane: number,
  cx: number,
  cy: number,
  w: number,
  h: number,
  color: string,
) => {
  ctx.beginPath();
  if (lane === 0) {
    drawSquare(ctx, cx, cy, w, h);
    ctx.fillStyle = color;
    ctx.fill();
  } else if (lane === 1) {
    drawDiamond(ctx, cx, cy, w, h);
    ctx.fillStyle = color;
  } else if (lane === 2) {
    drawTriangle(ctx, cx, cy, w, h);
    ctx.fillStyle = color;
  } else {
    drawSquare(ctx, cx, cy, w, h);
    drawSquare(ctx, cx, cy, w / 2, h / 2);
    ctx.fillStyle = color;
    ctx.fill("evenodd");
    return;
  }
  ctx.fill();
};

export const drawBoard = (
  ctx: CanvasRenderingContext2D,
  state: RenderState,
  colors: BoardColors,
) => {
  const { width, height, songTime, approach, notes, laneFlash, reducedMotion } =
    state;
  const laneWidth = width / 4;
  const hitLineY = height * 0.84;
  const noteWidth = Math.min(laneWidth * 0.64, 86);
  const noteHeight = Math.min(26, Math.max(18, laneWidth * 0.3));

  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, width, height);

  if (!reducedMotion) {
    for (let lane = 0; lane < 4; lane += 1) {
      const elapsed = songTime - laneFlash[lane]!;
      if (elapsed >= 0 && elapsed < 0.14) {
        const alpha = (1 - elapsed / 0.14) * 0.22;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = colors.primary;
        ctx.fillRect(lane * laneWidth, 0, laneWidth, height);
        ctx.globalAlpha = 1;
      }
    }
  }

  ctx.strokeStyle = colors.line;
  ctx.lineWidth = 1;
  for (let lane = 1; lane < 4; lane += 1) {
    const x = Math.round(lane * laneWidth) + 0.5;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  const judgementColor: Record<Judgement, string> = {
    PERFECT: colors.primary,
    GREAT: colors.foreground,
    GOOD: colors.muted,
    MISS: colors.destructive,
  };

  const noteBounds = hitLineY + 40;
  for (const note of notes) {
    if (note.state !== "pending") continue;
    const delta = note.time - songTime;
    if (delta > approach + 0.05) continue;
    const y = hitLineY - (delta / approach) * hitLineY;
    if (y < -noteHeight || y > noteBounds) continue;
    const cx = laneWidth * note.lane + laneWidth / 2;
    const color =
      note.type === "chord"
        ? colors.foreground
        : note.type === "stream"
          ? colors.muted
          : colors.primary;
    const noteW =
      note.type === "chord" ? Math.min(laneWidth * 0.74, 94) : noteWidth;
    const noteH = note.type === "stream" ? noteHeight * 0.72 : noteHeight;
    drawNote(ctx, note.lane, cx, y, noteW, noteH, color);
    if (note.type !== "tap") {
      ctx.fillStyle = note.lane === 3 ? color : colors.background;
      const mark = Math.max(3, Math.min(5, noteHeight * 0.2));
      if (note.type === "chord") {
        const gap = mark * 0.85;
        const top = y - mark / 2;
        ctx.fillRect(cx - gap / 2 - mark, top, mark, mark);
        ctx.fillRect(cx + gap / 2, top, mark, mark);
      } else {
        const barW = Math.max(2, mark * 0.55);
        const barH = noteH * 0.5;
        ctx.fillRect(cx - barW / 2, y - barH / 2, barW, barH);
      }
    }
  }

  ctx.fillStyle = colors.foreground;
  ctx.fillRect(0, Math.round(hitLineY) - 1, width, 2);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = '600 13px "IBM Plex Sans", system-ui, sans-serif';
  ctx.fillStyle = colors.muted;
  for (let lane = 0; lane < 4; lane += 1) {
    const cx = laneWidth * lane + laneWidth / 2;
    ctx.fillText(LANE_KEYS[lane]!, cx, height - 16);
  }

  const judgement = state.lastJudgement;
  if (judgement) {
    const elapsed = songTime - judgement.songTime;
    if (elapsed >= 0 && elapsed < 0.6) {
      const phase = elapsed / 0.6;
      const alpha =
        reducedMotion || phase < 0.7 ? 1 : Math.max(0, 1 - (phase - 0.7) / 0.3);
      const rise = reducedMotion ? 0 : phase * 8;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = judgementColor[judgement.text];
      ctx.font = '700 22px "IBM Plex Sans", system-ui, sans-serif';
      ctx.fillText(judgement.text, width / 2, hitLineY - 46 - rise);
      ctx.globalAlpha = 1;
    }
  }
};
