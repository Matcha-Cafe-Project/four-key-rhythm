import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { DEFAULT_SETTINGS, type Settings } from "../lib/storage.ts";
import { SettingsPanel } from "./settings-panel.tsx";

const meta = {
  title: "Components/SettingsPanel",
  component: SettingsPanel,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Controls for audio offset, scroll speed, volume and hit sounds. Changes are saved in the browser when used in the app.",
      },
    },
  },
  args: {
    settings: DEFAULT_SETTINGS,
    onChange: () => undefined,
  },
} satisfies Meta<typeof SettingsPanel>;

export default meta;

type Story = StoryObj<typeof meta>;

const InteractiveSettings = ({ initial }: { initial: Settings }) => {
  const [settings, setSettings] = useState(initial);
  return (
    <div className="max-w-md">
      <SettingsPanel settings={settings} onChange={setSettings} />
    </div>
  );
};

export const Default: Story = {};

export const Adjusted: Story = {
  render: () => (
    <InteractiveSettings
      initial={{ offsetMs: 40, scrollSpeed: 7.5, volume: 55, hitSounds: false }}
    />
  ),
};
