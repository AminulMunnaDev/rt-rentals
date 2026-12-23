import * as React from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  interactive?: boolean;
}

export function Card({ interactive = false, className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "tactile-card rounded-2xl",
        interactive && "tactile-card-interactive",
        className
      )}
      {...props}
    />
  );
}
