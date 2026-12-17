import type { Meta, StoryObj } from "@storybook/react-vite";

import { HitErrorBar } from "./hit-error-bar.tsx";

const meta = {
  title: "Components/HitErrorBar",
  component: HitErrorBar,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "Shows how early or late the last hit was in milliseconds on a bar from early to late.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div className="max-w-md">
        <Story />
      </div>
    ),
  ],
  args: { offsetMs: null },
} satisfies Meta<typeof HitErrorBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NoHit: Story = {};

export const Early: Story = {
  args: { offsetMs: -34.5 },
};

export const Late: Story = {
  args: { offsetMs: 21.8 },
};

export const OnTime: Story = {
  args: { offsetMs: 0.4 },
};
