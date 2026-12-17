# Beatline

A browser rhythm game in the style of a 4-key vertical scrolling rhythm game. Notes fall down four lanes toward a hit line. The music and chart are generated in code and timed with the Web Audio API clock. No audio files, images or network requests are used.

## Screens

- Start (`/`): title, difficulty picker, chart summary, controls hint, settings, Start button, and the best score for the selected difficulty.
- Play (`/play`): four lanes, hit line, falling notes, live score, combo, multiplier, accuracy, progress, last hit offset bar, judgement text, pause button. Escape pauses.
- Results (`/results`): rank, score, best score for the difficulty, new best badge, max combo, accuracy, judgement counts, Retry and Menu buttons.
- Settings panel is on the start screen and in the pause dialog.

## Decisions

- Difficulty (default Normal): Easy, Normal, Hard. Each sets note density, BPM and a scroll speed factor.
- Keys: D F J K for lanes 1 to 4. Arrow keys Left, Down, Up, Right map to lanes 1 to 4. Tapping a lane hits it on touch screens.
- Music: synthesized with Web Audio (kick, snare, hat, bass line, chord stabs). A minor progression: Am, F, C, G, one chord per bar.
- Chart length: about 90 seconds, then the results screen.
- Judgements: PERFECT, GREAT, GOOD, MISS. Missing a note past its window is a MISS. Pressing a lane with no note inside the GOOD window is a MISS and breaks combo.
- Score: base points times combo multiplier. Multiplier is 1.00x plus 0.01x per combo, capped at 2.00x at 100 combo. Base points: PERFECT 300, GREAT 200, GOOD 100, MISS 0. Points use the combo before the hit.
- Accuracy weights: PERFECT 1, GREAT 0.7, GOOD 0.4, MISS 0. The denominator is the larger of total chart notes and total judgements including empty-press misses.
- Rank from accuracy: S at 95 percent or more, A at 90, B at 80, C at 70, D below 70.
- Audio offset shifts note timing and judgement against the audio timeline. Positive values delay notes to match audio that is heard late.
- Scroll speed changes how long notes are visible, from the top of the board to the hit line.
- Best score is saved per difficulty in localStorage.

## Numbers

| Value | Range | Step | Display | Default |
| --- | --- | --- | --- | --- |
| Audio offset | -200 to 200 ms | 5 ms | 0 decimals, signed, `ms` | 0 ms |
| Scroll speed | 1.0 to 10.0 | 0.5 | 1 decimal | 5.0 |
| Music volume | 0 to 100 percent | 1 | 0 decimals, `%` | 80% |
| Hit sounds | on or off | none | on or off | on |
| Difficulty BPM | Easy 128, Normal 148, Hard 168 | fixed | 0 decimals, `BPM` | Normal |
| Difficulty scroll factor | Easy 0.85, Normal 1.00, Hard 1.15 | fixed | 2 decimals | Normal |
| Score | integer, 0 or more | 1 | 0 decimals with thousands separators | 0 |
| Combo | integer, 0 or more | 1 | 0 decimals | 0 |
| Multiplier | 1.00 to 2.00 | 0.01 | 2 decimals, `x` | 1.00x |
| Accuracy | 0 to 100 percent | 0.01 | 2 decimals, `%` | 100.00% |
| Hit offset | -140 to 140 ms shown | 0.1 ms | 1 decimal, signed, `ms` | 0.0 ms |
| Judgement counts | integer, 0 or more | 1 | 0 decimals | 0 |
| Progress time | 0 to chart length | 1 s | `m:ss` | 0:00 |

Judgement windows: PERFECT within plus or minus 45 ms, GREAT within 90 ms, GOOD within 140 ms. Beyond 140 ms is MISS.

Derived values shown on the start and play screens:

- BPM: integer, 0 decimals.
- Effective scroll speed: scroll speed setting times difficulty scroll factor, 1 decimal.
- Note approach time: 11 divided by effective scroll speed, clamped to 0.55 to 4.00 seconds, 2 decimals with `s`.
- Chart notes: integer, 0 decimals with thousands separators.
- Chart length: whole seconds, 0 decimals with `s`.
- Progress time: minutes and seconds as `m:ss`.

## Chart and audio rules

- Charts are deterministic per difficulty.
- Beat grid is quantized to 16th notes. Charts contain single notes, occasional two-note chords, and short streams in later bars.
- The first two bars are a music intro with no notes. Notes start at bar 3. Later bars add 16th pickups, chords and streams.
- Music scheduler uses the AudioContext clock with lookahead. Pausing suspends the AudioContext so the clock freezes.
- The gameplay clock is AudioContext time minus the chart start time minus the audio offset. Music events are scheduled from the same chart start time on the AudioContext clock.
- Hit sound is a short synthesized tone on PERFECT, GREAT and GOOD hits, respecting the hit sound toggle and volume.
- Empty presses and passed notes count as MISS and reset combo. Empty presses add to the MISS count.

## Persistence

- Settings: localStorage key `beatline:settings` with `offsetMs`, `scrollSpeed`, `volume`, `hitSounds`.
- Best scores: localStorage key `beatline:scores` with one best score per difficulty.
- Last result: localStorage key `beatline:last-result` so the results screen survives a reload.

## Accessibility and polish

- Lane shapes differ per lane (square, diamond, triangle, ringed square).
- Note types have non-color cues as well as colors. Single notes are blue and plain. Chord notes use the text color, are wider and carry two inner marks. Stream notes use muted gray, are shorter and carry one inner mark.
- Slider controls are 32 px tall with 26 px thumbs so each range input has a 24 by 24 px target. The hit sounds switch is 44 by 24 px.
- Slider values expose aria-valuetext that matches the visible readout: signed milliseconds for audio offset, one decimal for scroll speed and percent for volume.
- Slider tracks, hit error bar border and ticks, the unfilled progress track, play board border and lane dividers use the line color (#6f6f6f in light mode, #8d8d8d in dark mode) for at least 3:1 contrast against their backgrounds.
- Page titles use h1 and top-level card sections use h2. Home has h1 Beatline, h2 Play and h2 Settings. Results has h1 Results and h2 Judgements.
- Lane touch targets have aria labels. Buttons use UI SDK. Focus outlines are visible. Closing the pause dialog returns focus to the play board.
- Judgement and combo changes are announced in an aria-live region.
- Background animations only run when prefers-reduced-motion is not set. Canvas effects avoid motion when reduced motion is set.
- Layout works at 1280 by 800 desktop and 390 by 844 phone in portrait.
