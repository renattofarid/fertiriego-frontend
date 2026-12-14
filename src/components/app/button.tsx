/**
 * Botón de la app: extiende el de shadcn (`components/ui/button`, que no se
 * edita) con `color`, `tooltip` y las variantes `neutral` y `tertiary`.
 */
import * as React from "react";
import type { VariantProps } from "class-variance-authority";
import {
  Button as BaseButton,
  buttonVariants,
} from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type BaseProps = VariantProps<typeof buttonVariants>;
type BaseVariant = NonNullable<BaseProps["variant"]>;

export type ButtonVariant = BaseVariant | "neutral" | "tertiary";
export type ButtonSize = NonNullable<BaseProps["size"]>;

// Las clases van escritas completas: Tailwind no detecta nombres armados.
const colorClasses = {
  primary: {
    text: "text-primary dark:text-blue-400",
    border: "border-primary dark:border-blue-500",
    solid:
      "bg-primary text-primary-foreground dark:bg-blue-600 hover:bg-primary/90 dark:hover:bg-blue-600",
    hover:
      "hover:bg-primary/5 dark:hover:bg-blue-950 hover:text-primary dark:hover:text-blue-400",
  },
  muted: {
    text: "text-muted-foreground",
    border: "border-muted-foreground",
    solid: "bg-muted text-foreground hover:bg-muted/90",
    hover: "hover:bg-muted/50 hover:text-muted-foreground",
  },
  slate: {
    text: "text-slate-500 dark:text-slate-400",
    border: "border-slate-500 dark:border-slate-400",
    solid:
      "bg-slate-500 dark:bg-slate-600 text-white hover:bg-slate-600 dark:hover:bg-slate-700",
    hover:
      "hover:bg-slate-50 dark:hover:bg-slate-950 hover:text-slate-600 dark:hover:text-slate-400",
  },
  gray: {
    text: "text-gray-500 dark:text-gray-400",
    border: "border-gray-500 dark:border-gray-400",
    solid:
      "bg-gray-500 dark:bg-gray-600 text-white hover:bg-gray-600 dark:hover:bg-gray-700",
    hover:
      "hover:bg-gray-50 dark:hover:bg-gray-950 hover:text-gray-600 dark:hover:text-gray-400",
  },
  zinc: {
    text: "text-zinc-500 dark:text-zinc-400",
    border: "border-zinc-500 dark:border-zinc-400",
    solid:
      "bg-zinc-500 dark:bg-zinc-600 text-white hover:bg-zinc-600 dark:hover:bg-zinc-700",
    hover:
      "hover:bg-zinc-50 dark:hover:bg-zinc-950 hover:text-zinc-600 dark:hover:text-zinc-400",
  },
  neutral: {
    text: "text-neutral-500 dark:text-neutral-400",
    border: "border-neutral-500 dark:border-neutral-400",
    solid:
      "bg-neutral-500 dark:bg-neutral-600 text-white hover:bg-neutral-600 dark:hover:bg-neutral-700",
    hover:
      "hover:bg-neutral-50 dark:hover:bg-neutral-950 hover:text-neutral-600 dark:hover:text-neutral-400",
  },
  stone: {
    text: "text-stone-500 dark:text-stone-400",
    border: "border-stone-500 dark:border-stone-400",
    solid:
      "bg-stone-500 dark:bg-stone-600 text-white hover:bg-stone-600 dark:hover:bg-stone-700",
    hover:
      "hover:bg-stone-50 dark:hover:bg-stone-950 hover:text-stone-600 dark:hover:text-stone-400",
  },
  red: {
    text: "text-red-500 dark:text-red-400",
    border: "border-red-500 dark:border-red-400",
    solid:
      "bg-red-500 dark:bg-red-600 text-white hover:bg-red-600 dark:hover:bg-red-700",
    hover:
      "hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400",
  },
  rose: {
    text: "text-rose-500 dark:text-rose-400",
    border: "border-rose-500 dark:border-rose-400",
    solid:
      "bg-rose-500 dark:bg-rose-600 text-white hover:bg-rose-600 dark:hover:bg-rose-700",
    hover:
      "hover:bg-rose-50 dark:hover:bg-rose-950 hover:text-rose-600 dark:hover:text-rose-400",
  },
  orange: {
    text: "text-orange-500 dark:text-orange-400",
    border: "border-orange-500 dark:border-orange-400",
    solid:
      "bg-orange-500 dark:bg-orange-600 text-white hover:bg-orange-600 dark:hover:bg-orange-700",
    hover:
      "hover:bg-orange-50 dark:hover:bg-orange-950 hover:text-orange-600 dark:hover:text-orange-400",
  },
  amber: {
    text: "text-amber-500 dark:text-amber-400",
    border: "border-amber-500 dark:border-amber-400",
    solid:
      "bg-amber-500 dark:bg-amber-600 text-white hover:bg-amber-600 dark:hover:bg-amber-700",
    hover:
      "hover:bg-amber-50 dark:hover:bg-amber-950 hover:text-amber-600 dark:hover:text-amber-400",
  },
  yellow: {
    text: "text-yellow-500 dark:text-yellow-400",
    border: "border-yellow-500 dark:border-yellow-400",
    solid:
      "bg-yellow-500 dark:bg-yellow-600 text-white hover:bg-yellow-600 dark:hover:bg-yellow-700",
    hover:
      "hover:bg-yellow-50 dark:hover:bg-yellow-950 hover:text-yellow-600 dark:hover:text-yellow-400",
  },
  lime: {
    text: "text-lime-500 dark:text-lime-400",
    border: "border-lime-500 dark:border-lime-400",
    solid:
      "bg-lime-500 dark:bg-lime-600 text-white hover:bg-lime-600 dark:hover:bg-lime-700",
    hover:
      "hover:bg-lime-50 dark:hover:bg-lime-950 hover:text-lime-600 dark:hover:text-lime-400",
  },
  green: {
    text: "text-green-500 dark:text-green-400",
    border: "border-green-500 dark:border-green-400",
    solid:
      "bg-green-500 dark:bg-green-600 text-white hover:bg-green-600 dark:hover:bg-green-700",
    hover:
      "hover:bg-green-50 dark:hover:bg-green-950 hover:text-green-600 dark:hover:text-green-400",
  },
  emerald: {
    text: "text-emerald-500 dark:text-emerald-400",
    border: "border-emerald-500 dark:border-emerald-400",
    solid:
      "bg-emerald-500 dark:bg-emerald-600 text-white hover:bg-emerald-600 dark:hover:bg-emerald-700",
    hover:
      "hover:bg-emerald-50 dark:hover:bg-emerald-950 hover:text-emerald-600 dark:hover:text-emerald-400",
  },
  teal: {
    text: "text-teal-500 dark:text-teal-400",
    border: "border-teal-500 dark:border-teal-400",
    solid:
      "bg-teal-500 dark:bg-teal-600 text-white hover:bg-teal-600 dark:hover:bg-teal-700",
    hover:
      "hover:bg-teal-50 dark:hover:bg-teal-950 hover:text-teal-600 dark:hover:text-teal-400",
  },
  cyan: {
    text: "text-cyan-500 dark:text-cyan-400",
    border: "border-cyan-500 dark:border-cyan-400",
    solid:
      "bg-cyan-500 dark:bg-cyan-600 text-white hover:bg-cyan-600 dark:hover:bg-cyan-700",
    hover:
      "hover:bg-cyan-50 dark:hover:bg-cyan-950 hover:text-cyan-600 dark:hover:text-cyan-400",
  },
  sky: {
    text: "text-sky-500 dark:text-sky-400",
    border: "border-sky-500 dark:border-sky-400",
    solid:
      "bg-sky-500 dark:bg-sky-600 text-white hover:bg-sky-600 dark:hover:bg-sky-700",
    hover:
      "hover:bg-sky-50 dark:hover:bg-sky-950 hover:text-sky-600 dark:hover:text-sky-400",
  },
  blue: {
    text: "text-blue-500 dark:text-blue-400",
    border: "border-blue-500 dark:border-blue-400",
    solid:
      "bg-blue-500 dark:bg-blue-600 text-white hover:bg-blue-600 dark:hover:bg-blue-700",
    hover:
      "hover:bg-blue-50 dark:hover:bg-blue-950 hover:text-blue-600 dark:hover:text-blue-400",
  },
  indigo: {
    text: "text-indigo-500 dark:text-indigo-400",
    border: "border-indigo-500 dark:border-indigo-400",
    solid:
      "bg-indigo-500 dark:bg-indigo-600 text-white hover:bg-indigo-600 dark:hover:bg-indigo-700",
    hover:
      "hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-600 dark:hover:text-indigo-400",
  },
  violet: {
    text: "text-violet-500 dark:text-violet-400",
    border: "border-violet-500 dark:border-violet-400",
    solid:
      "bg-violet-500 dark:bg-violet-600 text-white hover:bg-violet-600 dark:hover:bg-violet-700",
    hover:
      "hover:bg-violet-50 dark:hover:bg-violet-950 hover:text-violet-600 dark:hover:text-violet-400",
  },
  purple: {
    text: "text-purple-500 dark:text-purple-400",
    border: "border-purple-500 dark:border-purple-400",
    solid:
      "bg-purple-500 dark:bg-purple-600 text-white hover:bg-purple-600 dark:hover:bg-purple-700",
    hover:
      "hover:bg-purple-50 dark:hover:bg-purple-950 hover:text-purple-600 dark:hover:text-purple-400",
  },
  fuchsia: {
    text: "text-fuchsia-500 dark:text-fuchsia-400",
    border: "border-fuchsia-500 dark:border-fuchsia-400",
    solid:
      "bg-fuchsia-500 dark:bg-fuchsia-600 text-white hover:bg-fuchsia-600 dark:hover:bg-fuchsia-700",
    hover:
      "hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950 hover:text-fuchsia-600 dark:hover:text-fuchsia-400",
  },
  pink: {
    text: "text-pink-500 dark:text-pink-400",
    border: "border-pink-500 dark:border-pink-400",
    solid:
      "bg-pink-500 dark:bg-pink-600 text-white hover:bg-pink-600 dark:hover:bg-pink-700",
    hover:
      "hover:bg-pink-50 dark:hover:bg-pink-950 hover:text-pink-600 dark:hover:text-pink-400",
  },
} as const;

export type ButtonColor = keyof typeof colorClasses;

const extraVariants = {
  neutral: { base: "ghost", className: "bg-background text-foreground" },
  tertiary: { base: "outline", className: "" },
} as const;

function colorClass(variant: ButtonVariant, color: ButtonColor) {
  const c = colorClasses[color];
  switch (variant) {
    case "outline":
    case "ghost":
      return cn(c.text, c.hover);
    case "tertiary":
      return cn(c.text, c.border, c.hover);
    case "link":
      return c.text;
    case "neutral":
      return "";
    default:
      return c.solid;
  }
}

export interface ButtonProps
  extends Omit<React.ComponentProps<"button">, "color"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  color?: ButtonColor;
  asChild?: boolean;
  tooltip?: React.ReactNode;
  delayDuration?: number;
}

export function Button({
  className,
  variant = "default",
  size = "default",
  color,
  tooltip,
  delayDuration = 300,
  ...props
}: ButtonProps) {
  const extra =
    variant === "neutral" || variant === "tertiary"
      ? extraVariants[variant]
      : undefined;

  const button = (
    <BaseButton
      variant={extra ? extra.base : (variant as BaseVariant)}
      size={size}
      className={cn(
        "cursor-pointer",
        extra?.className,
        color && colorClass(variant, color),
        className,
      )}
      {...props}
    />
  );

  if (!tooltip) return button;

  return (
    <Tooltip delayDuration={delayDuration} disableHoverableContent>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  );
}
