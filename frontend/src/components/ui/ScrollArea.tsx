"use client";

import { forwardRef, HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export const ScrollArea = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, children, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "scrollbar-thin scrollbar-track-transparent scrollbar-thumb-surface-300 dark:scrollbar-thumb-surface-600",
        "hover:scrollbar-thumb-surface-400 dark:hover:scrollbar-thumb-surface-500",
        className
      )}
      {...props}
    >
      {children}
    </div>
  )
);

ScrollArea.displayName = "ScrollArea";