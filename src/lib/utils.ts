import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The design system replaces Tailwind's type scale (globals.css). Without
// this, tailwind-merge reads `text-body` as a colour, so `text-body
// text-white` silently drops the size. Keep this list in step with the
// `--text-*` tokens.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "hero",
            "display",
            "h1",
            "h2",
            "h3",
            "body-lg",
            "body",
            "sm",
            "mono-sm",
          ],
        },
      ],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
