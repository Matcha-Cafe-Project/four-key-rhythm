import { Field, FieldDescription, FieldLabel } from "@ui-sdk/react/field";
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { Switch, SwitchThumb } from "@ui-sdk/react/switch";

import { normalizeSettings, type Settings } from "../lib/storage.ts";

const formatOffset = (value: number) =>
  `${value > 0 ? "+" : ""}${value.toFixed(0)} ms`;
const formatSpeed = (value: number) => value.toFixed(1);
const formatVolume = (value: number) => `${value.toFixed(0)}%`;

interface SettingsPanelProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

export const SettingsPanel = ({ settings, onChange }: SettingsPanelProps) => {
  const update = (patch: Partial<Settings>) =>
    onChange(normalizeSettings({ ...settings, ...patch }));

  return (
    <div className="flex flex-col gap-6">
      <Field>
        <div className="flex items-baseline justify-between gap-4">
          <FieldLabel>Audio offset</FieldLabel>
          <span className="w-24 text-right font-mono text-xs tabular-nums text-muted-foreground">
            {settings.offsetMs > 0 ? "+" : ""}
            {settings.offsetMs.toFixed(0)} ms
          </span>
        </div>
        <Slider
          value={settings.offsetMs}
          min={-200}
          max={200}
          step={5}
          largeStep={25}
          format={formatOffset}
          aria-label="Audio offset in milliseconds"
          onValueChange={(value) => update({ offsetMs: Number(value) })}
        >
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb aria-label="Audio offset in milliseconds" />
            </SliderTrack>
          </SliderControl>
        </Slider>
        <FieldDescription>
          Positive values delay the notes to match sound you hear late.
        </FieldDescription>
      </Field>

      <Field>
        <div className="flex items-baseline justify-between gap-4">
          <FieldLabel>Scroll speed</FieldLabel>
          <span className="w-24 text-right font-mono text-xs tabular-nums text-muted-foreground">
            {settings.scrollSpeed.toFixed(1)}
          </span>
        </div>
        <Slider
          value={settings.scrollSpeed}
          min={1}
          max={10}
          step={0.5}
          largeStep={1}
          format={formatSpeed}
          aria-label="Scroll speed"
          onValueChange={(value) => update({ scrollSpeed: Number(value) })}
        >
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb aria-label="Scroll speed" />
            </SliderTrack>
          </SliderControl>
        </Slider>
        <FieldDescription>
          Higher values show notes for less time before the hit line.
        </FieldDescription>
      </Field>

      <Field>
        <div className="flex items-baseline justify-between gap-4">
          <FieldLabel>Volume</FieldLabel>
          <span className="w-24 text-right font-mono text-xs tabular-nums text-muted-foreground">
            {settings.volume.toFixed(0)}%
          </span>
        </div>
        <Slider
          value={settings.volume}
          min={0}
          max={100}
          step={1}
          largeStep={10}
          format={formatVolume}
          aria-label="Volume in percent"
          onValueChange={(value) => update({ volume: Number(value) })}
        >
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb aria-label="Volume in percent" />
            </SliderTrack>
          </SliderControl>
        </Slider>
        <FieldDescription>Sets the music and hit sound level.</FieldDescription>
      </Field>

      <Field>
        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <FieldLabel>Hit sounds</FieldLabel>
            <FieldDescription>
              Play a short tone when a note hits.
            </FieldDescription>
          </div>
          <Switch
            checked={settings.hitSounds}
            onCheckedChange={(checked) => update({ hitSounds: checked })}
          >
            <SwitchThumb />
          </Switch>
        </div>
      </Field>
    </div>
  );
};
