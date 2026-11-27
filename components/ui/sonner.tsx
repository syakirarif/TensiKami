"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CheckCircleIcon,
  InfoIcon,
  WarningIcon,
  XCircleIcon,
  SpinnerIcon,
} from "@phosphor-icons/react";

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme();

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CheckCircleIcon weight="bold" className="size-4" />,
        info: <InfoIcon weight="bold" className="size-4" />,
        warning: <WarningIcon weight="bold" className="size-4" />,
        error: <XCircleIcon weight="bold" className="size-4" />,
        loading: (
          <SpinnerIcon
            weight="bold"
            className="size-4 motion-safe:animate-spin"
          />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--surface)",
          "--normal-text": "var(--text)",
          "--normal-border": "var(--border-strong)",
          "--border-radius": "10px",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast",
          // Important: Sonner's own styles are unlayered and set 20px; DESIGN.md bagian 6 asks 48px.
          closeButton: "!size-12",
          actionButton: "!min-h-12 !px-4 !text-body",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
