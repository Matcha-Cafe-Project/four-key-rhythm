import type { Preview } from "@storybook/react-vite";

import "../src/index.css";
import { theme } from "./theme.ts";

const preview: Preview = {
  parameters: { layout: "padded", docs: { theme } },
};

export default preview;
