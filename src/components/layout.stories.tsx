import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter, Route, Routes } from "react-router";

import { Layout } from "./layout.tsx";

const meta = {
  title: "Components/Layout",
  component: Layout,
  tags: ["autodocs"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The page frame: a dark header with the app name and the nav links, and the current screen below it.",
      },
    },
  },
  decorators: [
    (Story) => (
      <MemoryRouter>
        <Routes>
          <Route element={<Story />}>
            <Route index element={<h1>Page content</h1>} />
          </Route>
        </Routes>
      </MemoryRouter>
    ),
  ],
} satisfies Meta<typeof Layout>;

export default meta;

export const Default: StoryObj<typeof meta> = {};
