import { Button } from "@ui-sdk/react/button";
import { Field, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import type { Meta, StoryObj } from "@storybook/react-vite";

import { Card } from "./card.tsx";

const meta = {
  title: "Components/Card",
  component: Card,
  tags: ["autodocs"],
  parameters: {
    docs: {
      description: {
        component:
          "A gray tile that groups related content. Fields inside a card turn white so they stand out.",
      },
    },
  },
  argTypes: { children: { control: false } },
} satisfies Meta<typeof Card>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Text: Story = {
  args: {
    className: "flex max-w-sm flex-col gap-2",
    children: (
      <>
        <h3>Card</h3>
        <p className="text-muted-foreground">A gray tile that groups related content.</p>
      </>
    ),
  },
};

export const WithForm: Story = {
  args: {
    className: "flex max-w-sm flex-col gap-6",
    children: (
      <>
        <h3>Sign the guestbook</h3>
        <Field>
          <FieldLabel>Name</FieldLabel>
          <Input placeholder="Who's there?" />
        </Field>
        <Button data-variant="solid">Save</Button>
      </>
    ),
  },
};
