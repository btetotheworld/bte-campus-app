import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Hand-drawn style line illustrations for the public surface. Original
// drawings, decorative only: navy line, ember accent fill. Ember is allowed
// here as a fill and graphic element (docs/DESIGN_SYSTEM.md section 2, rule 1)
// and never carries meaning. Static: section 10 forbids decorative motion.
// Proposed rules for their use are in docs/design/handoff/D-006.

export type DoodleName =
  | "spark"
  | "code"
  | "bulb"
  | "plane"
  | "squiggle"
  | "calendar"
  | "notebook"
  | "pair"
  | "pin";

const DRAWINGS: Record<DoodleName, ReactNode> = {
  spark: (
    <path
      className="fill-ember stroke-none"
      d="M32 6c2 13 6 20 22 26-16 5-20 12-22 26-3-14-7-21-22-26 15-6 19-13 22-26z"
    />
  ),
  code: (
    <>
      <path d="M22 18c-5 4-9 9-14 14 5 5 9 10 14 14" />
      <path d="M42 18c5 4 9 9 14 14-5 5-9 10-14 14" />
      <path d="M37 12c-3 13-6 27-10 40" />
      <circle className="fill-ember stroke-none" cx="49" cy="9" r="3" />
    </>
  ),
  bulb: (
    <>
      <path d="M24 40c-6-4-9-10-8-17 1-8 8-13 16-13s15 6 15 14c0 6-3 11-8 15" />
      <path d="M25 40c0 3 1 6 1 9h12c0-3 1-6 1-10" />
      <path d="M27 54h10" />
      <path d="M29 30c1 3 2 6 3 10M35 30c-1 3-2 6-3 10" />
      <path className="stroke-ember" d="M8 14l5 4M56 14l-5 4M32 2v4" />
    </>
  ),
  plane: (
    <>
      <path d="M8 30l48-18-14 42-9-15z" />
      <path d="M33 39l23-27" />
      <path
        className="stroke-ember"
        strokeDasharray="2 5"
        d="M6 44c4 4 9 8 16 9"
      />
    </>
  ),
  squiggle: <path d="M4 36c6-10 10-10 14 0s8 10 14 0 8-10 14 0 8 10 14 0" />,
  calendar: (
    <>
      <path d="M10 16h44v38H10z" />
      <path d="M10 26h44M22 10v10M42 10v10" />
      <circle className="fill-ember stroke-none" cx="20" cy="36" r="3" />
      <circle className="fill-ember stroke-none" cx="32" cy="36" r="3" />
      <circle className="fill-ember stroke-none" cx="44" cy="36" r="3" />
      <circle className="fill-ember stroke-none" cx="20" cy="46" r="3" />
    </>
  ),
  notebook: (
    <>
      <path d="M16 8h32c1 16 1 32 0 48H16c-1-16-1-32 0-48z" />
      <path d="M24 20h16M24 28h16M24 36h10" />
      <path className="stroke-ember" d="M38 44l4 4 8-10" />
      <path d="M12 16h6M12 28h6M12 40h6" />
    </>
  ),
  pair: (
    <>
      <circle cx="22" cy="20" r="8" />
      <circle cx="44" cy="24" r="7" />
      <path d="M8 54c0-11 6-18 14-18s14 7 14 18" />
      <path d="M34 54c1-10 5-16 10-16s10 6 11 16" />
    </>
  ),
  pin: (
    <>
      <path d="M32 58C22 44 16 36 16 26a16 16 0 0 1 32 0c0 10-6 18-16 32z" />
      <circle className="fill-ember stroke-none" cx="32" cy="26" r="6" />
    </>
  ),
};

export function Doodle({
  name,
  className,
}: {
  name: DoodleName;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0 text-navy", className)}
    >
      {DRAWINGS[name]}
    </svg>
  );
}
