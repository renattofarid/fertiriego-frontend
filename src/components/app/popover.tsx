import * as React from "react";

import { PopoverContent as BasePopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export {
  Popover,
  PopoverAnchor,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";

/**
 * El preset usa `menuColor: default-translucent`, pero shadcn solo lo aplica a
 * menús y selects. Aquí se da el mismo efecto a los popovers, que en esta app
 * funcionan como desplegables.
 */
const translucent = cn(
  "relative bg-popover/70",
  "before:pointer-events-none before:absolute before:inset-0 before:-z-1 before:rounded-[inherit]",
  "before:backdrop-blur-2xl before:backdrop-saturate-150",
  // `Command` trae su propio fondo sólido y taparía el efecto.
  "**:data-[slot=command]:bg-transparent",
  "**:data-[slot=command-item]:data-selected:bg-foreground/10",
);

export function PopoverContent({
  className,
  ...props
}: React.ComponentProps<typeof BasePopoverContent>) {
  return (
    <BasePopoverContent className={cn(translucent, className)} {...props} />
  );
}
