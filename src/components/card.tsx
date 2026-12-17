import type { ComponentProps } from "react";

import { cn } from "../lib/cn.ts";

export const Card = ({ className, ...props }: ComponentProps<"section">) => (
  <section
    className={cn("bg-layer p-4 [--field:var(--field-on-layer)]", className)}
    {...props}
  />
);
