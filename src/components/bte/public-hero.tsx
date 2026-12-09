import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Public surface only (D-006). A full-width event photo with a navy panel
// over it. Breaks out of the public layout's content column, so the layout
// root must clip horizontal overflow (it does: overflow-x-clip).

export function PublicHero({
  labelledBy,
  photo,
  children,
  aside,
  tall = false,
}: {
  labelledBy: string;
  photo: { src: string; alt: string };
  children: ReactNode;
  aside?: ReactNode;
  /** Fill the screen on large displays, for the home page */
  tall?: boolean;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        "relative left-1/2 -mt-8 mb-16 flex w-screen -translate-x-1/2 flex-col lg:justify-end",
        tall && "mb-24 lg:min-h-screen"
      )}
    >
      {/* A subtle navy tint: navy behind the photo, the photo slightly
          see-through, so the overlay needs no extra colour token. */}
      <div className="bg-navy lg:absolute lg:size-full">
        <Image
          src={photo.src}
          width={1800}
          height={1200}
          alt={photo.alt}
          priority
          sizes="100vw"
          className="aspect-video w-full object-cover opacity-75 lg:aspect-auto lg:size-full"
        />
      </div>
      <div className="relative mx-auto grid w-full max-w-content grid-cols-1 gap-6 px-4 pt-6 md:px-6 lg:grid-cols-12 lg:items-end lg:px-8 lg:pt-24 lg:pb-12">
        <div
          className={cn(
            "relative flex flex-col gap-6 overflow-hidden rounded-public bg-navy p-6 md:p-10",
            aside ? "lg:col-span-7" : "lg:col-span-8"
          )}
        >
          {children}
        </div>
        {aside ? <div className="lg:col-span-5">{aside}</div> : null}
      </div>
    </section>
  );
}
