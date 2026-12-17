import { Button } from "@ui-sdk/react/button";
import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox";
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import { Input } from "@ui-sdk/react/input";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@ui-sdk/react/segmented-control";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@ui-sdk/react/select";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import {
  ArrowRightIcon,
  CheckIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";

import { Card } from "../components/card.tsx";
import { useStoredState } from "../lib/use-stored-state.ts";

const greetings = ["Hi", "Hello", "Kia ora", "Konnichiwa"];

export const Home = () => {
  const [name, setName] = useStoredState("name", "");
  const [greeting, setGreeting] = useStoredState("greeting", "Hi");
  const [wave, setWave] = useStoredState("wave", false);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-2xl flex-col gap-4">
        <h1>Cafe Project</h1>
        <p className="text-base leading-6 text-muted-foreground">
          A starting point for projects made by Manhattan Cafe.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col gap-6">
          <h3>Say hello</h3>
          <Field>
            <FieldLabel>Name</FieldLabel>
            <Input
              placeholder="Who's there?"
              value={name}
              onValueChange={(value) => setName(value)}
            />
            <FieldDescription>
              Your name is saved in this browser.
            </FieldDescription>
          </Field>
          <Field>
            <FieldLabel>Greeting</FieldLabel>
            <Select
              value={greeting}
              onValueChange={(value) => setGreeting(value ?? "Hi")}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {greetings.map((item) => (
                  <SelectItem key={item} value={item}>
                    {item}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <label data-slot="label">
            <Checkbox
              checked={wave}
              onCheckedChange={(checked) => setWave(checked === true)}
            >
              <CheckboxIndicator>
                <CheckIcon aria-hidden="true" />
              </CheckboxIndicator>
            </Checkbox>
            Wave too
          </label>
          <Dialog>
            <DialogTrigger
              data-variant="solid"
              disabled={!name.trim()}
              className="self-start"
            >
              Greet me
              <ArrowRightIcon aria-hidden="true" />
            </DialogTrigger>
            <DialogBackdrop />
            <DialogContent>
              <DialogTitle>
                {greeting} {name.trim()}
                {wave && " 👋"}
              </DialogTitle>
              <DialogDescription>Nice to meet you.</DialogDescription>
              <footer>
                <DialogClose>Cancel</DialogClose>
                <DialogClose data-variant="solid">Thanks</DialogClose>
              </footer>
              <DialogClose aria-label="Close">
                <XIcon aria-hidden="true" />
              </DialogClose>
            </DialogContent>
          </Dialog>
        </Card>

        <Card className="flex flex-col gap-6">
          <h3>Components</h3>
          <Tabs defaultValue="buttons">
            <TabsList aria-label="Examples">
              <TabsTab value="buttons">Buttons</TabsTab>
              <TabsTab value="controls">Controls</TabsTab>
            </TabsList>
            <TabsPanel value="buttons" className="flex flex-wrap gap-2 pt-6">
              <Button data-variant="solid">
                Primary
                <PlusIcon aria-hidden="true" />
              </Button>
              <Button>Secondary</Button>
              <Button data-variant="outline">Outline</Button>
              <Button data-variant="ghost">Ghost</Button>
              <Button data-variant="destructive">
                Delete
                <Trash2Icon aria-hidden="true" />
              </Button>
            </TabsPanel>
            <TabsPanel value="controls" className="pt-6">
              <SegmentedControl defaultValue="list" aria-label="View">
                <SegmentedControlIndicator />
                <SegmentedControlItem value="list">List</SegmentedControlItem>
                <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
                <SegmentedControlItem value="board">Board</SegmentedControlItem>
              </SegmentedControl>
            </TabsPanel>
          </Tabs>
        </Card>
      </div>
    </div>
  );
};
