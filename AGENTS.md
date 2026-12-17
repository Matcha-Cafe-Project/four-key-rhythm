# Project conventions

This is a Vite, React, TypeScript and Tailwind CSS v4 app, with components from UI SDK (`@ui-sdk/react`).
Every push to main runs `.github/workflows/deploy.yml`, which builds it and publishes it on GitHub Pages under `/<repo-name>/`.
Never edit anything in `.github/`.

## Structure

- Screens live in `src/pages`, one file per screen.
  Register each one in `src/app.tsx` and add it to `links` in `src/components/layout.tsx` if it belongs in the nav.
  The header hides the nav when there is only one link, so a one-screen app shows just its name.
- Shared components go in `src/components`. Merge classes with `cn` from `src/lib/cn.ts`.
- Helpers go in `src/lib`.
  For data that should survive a reload, use `useStoredState` from `src/lib/use-stored-state.ts`.
- File names are kebab-case.

## Look

The app is styled after IBM's Carbon Design System: IBM Plex Sans, square corners, a dark 48px header, gray tiles, fields with a bottom border, and blue as the one accent.
The theme lives in `src/index.css` and already covers light and dark mode.
Keep that look and build new screens from the same pieces instead of inventing new styles.

- Page titles use `<h1>` (light 42px). Section titles use `<h2>`, `<h3>` or `<h4>`, which are styled already.
- Group content in `Card` from `src/components/card.tsx`. It is a gray tile with no border or shadow, and fields inside it turn white so they stand out.
- Lay pages out with Tailwind on a 16px rhythm (`gap-4`, `p-4`, `gap-8`). Keep content left-aligned.
- Use Tailwind theme colors only: `bg-background`, `text-foreground`, `bg-layer`, `bg-layer-hover`, `text-muted-foreground`, `border-border`, `bg-primary`, `text-primary-foreground`, `text-destructive`, `text-link`.
  Don't add rounded corners, shadows or gradients.
- A project may change the accent by setting `--ui-primary`, `--primary-hover` and `--primary-active` in `src/index.css` to a Carbon palette color, for example purple `#8a3ffc` / `#7c3dd6` / `#491d8b` or teal `#007d79` / `#006b68` / `#004144`.

## Components

- Use UI SDK for anything interactive: buttons, fields, dialogs, menus, selects, tabs, toasts, sliders, date pickers and so on.
  Before using UI SDK, read `node_modules/@ui-sdk/react/docs/llms.txt`, then the page for each component you use in `node_modules/@ui-sdk/react/docs/components/`.
- Import each component from its own entry, like `import { Button } from "@ui-sdk/react/button"`. There is no root import.
- Buttons come in five kinds:
  `data-variant="solid"` for the main action (blue), no variant for secondary actions (dark gray), `data-variant="outline"`, `data-variant="ghost"` for quiet actions, and `data-variant="destructive"` for dangerous ones (red).
  An icon placed after the label sits at the button's right edge. An icon-only button needs an `aria-label`.
- The UI SDK docs wrap parts in `<div data-slot="stack">` and `<div data-slot="row">`. Those aren't styled here, so use Tailwind flex classes instead.
- In a dialog, put `DialogTitle` and `DialogDescription` first, then the content, then the actions in a `<footer>` (they become full-width buttons along the bottom, secondary first, main action last).
  End with `<DialogClose aria-label="Close">` holding an `XIcon`; it sits in the top-right corner.
- Icons come from `lucide-react`. They are drawn thinner and square to match Carbon.

## Storybook

`npm run build` also builds a Storybook of the project's components into `dist/storybook`, so every push publishes it at `/<repo-name>/storybook/`.
People open it to see each piece of the app on its own, so keep it complete.

- Give every component in `src/components` a `<name>.stories.tsx` file next to it, like `card.stories.tsx`.
- Set `title: "Components/<Name>"` and `tags: ["autodocs"]`.
- Describe the component in `parameters.docs.description.component` with one or two plain sentences that someone who doesn't code understands.
- Add one story for each state worth seeing, with realistic content.
- Wrap a component that uses routing in `MemoryRouter`, as `layout.stories.tsx` does.
- Delete the stories of a component you delete.

## Rules

- Routing is hash-based (`HashRouter`), because GitHub Pages can't serve other paths.
  Navigate with `Link`, `NavLink` and `useNavigate` from `react-router`.
- Keep `base: "./"` in `vite.config.ts`.
- Give the project its own name in `index.html` (`<title>` and the description), in the header in `src/components/layout.tsx`, and in `README.md`.
  Replace the example home page with the real app.
- Use `light-dark(<light>, <dark>)` for any new color, so both light and dark mode keep working.
- Add packages with `npm install <package>`, so `package-lock.json` stays in sync.
- Keep the two TypeScript entries in `package.json`: `@typescript/native` is TypeScript 7 and runs `tsc`, and `typescript` is TypeScript 6, which Storybook needs to read component props.
- There is no backend.
  Anything people save lives in their own browser, and public APIs that allow browser requests are fine.

## Before you finish

- `npm run build` must pass with no type errors. It builds the app and the Storybook.
- `npx oxlint` must be clean.
