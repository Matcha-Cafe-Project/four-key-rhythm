import { create } from "storybook/theming";

const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;

export const theme = create({
  base: dark ? "dark" : "light",
  colorPrimary: "#0f62fe",
  colorSecondary: "#0f62fe",
  appBg: dark ? "#161616" : "#f4f4f4",
  appContentBg: dark ? "#161616" : "#ffffff",
  appPreviewBg: dark ? "#161616" : "#ffffff",
  appBorderColor: dark ? "#393939" : "#e0e0e0",
  appBorderRadius: 0,
  inputBorderRadius: 0,
  barBg: dark ? "#262626" : "#ffffff",
  fontBase: '"IBM Plex Sans", system-ui, sans-serif',
  fontCode: '"IBM Plex Mono", ui-monospace, monospace',
});
