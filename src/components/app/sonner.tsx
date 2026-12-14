/**
 * Toaster de la app: extiende el de shadcn (`components/ui/sonner`, que no se
 * edita) con posición, colores por tipo e íconos propios.
 */
import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import type { ToasterProps } from "sonner";
import { Toaster as BaseToaster } from "@/components/ui/sonner";

export function Toaster(props: ToasterProps) {
  return (
    <BaseToaster
      position="top-center"
      icons={{
        success: <CircleCheckIcon className="size-4 text-primary!" />,
        info: <InfoIcon className="size-4 text-sky-600!" />,
        warning: <TriangleAlertIcon className="size-4 text-amber-600!" />,
        error: <OctagonXIcon className="size-4 text-red-600!" />,
        loading: (
          <Loader2Icon className="size-4 text-slate-600! animate-spin" />
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "bg-background/60! backdrop-blur-md! shadow-lg! border! border-slate-200/50! dark:border-slate-700/50!",
          description: "text-muted-foreground!",
          actionButton:
            "!bg-primary !text-primary-foreground hover:!bg-primary/90",
          success: "[&_button]:!bg-primary [&_button]:hover:!bg-primary/90",
          error: "[&_button]:!bg-red-600 [&_button]:hover:!bg-red-700",
          warning: "[&_button]:!bg-amber-600 [&_button]:hover:!bg-amber-700",
          info: "[&_button]:!bg-sky-600 [&_button]:hover:!bg-sky-700",
        },
      }}
      {...props}
    />
  );
}
