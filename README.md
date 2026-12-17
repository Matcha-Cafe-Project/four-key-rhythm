# Beatline

Beatline is a four lane vertical scrolling rhythm game. Notes fall toward a hit line over music synthesized with the Web Audio API. Every chart is generated in code, so the app has no audio files and makes no network requests.

## Play

- Pick Easy, Normal or Hard on the start screen and press Start.
- Hit lane 1 to 4 with D F J K or the arrow keys Left, Down, Up, Right.
- On a touch screen, tap the lane where the note crosses the hit line.
- Press Escape or the Pause button to pause, change settings, restart or return to the menu.
- Each run lasts about 90 seconds and ends on the results screen with score, accuracy, judgement counts, rank and your best score for that difficulty.

Settings for audio offset, scroll speed, volume and hit sounds are saved in your browser. Best scores are saved per difficulty in your browser.

## Develop

```sh
npm install
npm run dev
```

Run `npm run build` to build the app and its Storybook. Run `npx oxlint` to lint. The published Storybook lives at `/<repo-name>/storybook/`.
