"use client";

import { useEffect, useRef, useState } from "react";

type Chapter = {
  zone: "roof" | "wall" | "window";
  title: string;
  body: string;
  note: string;
};

const chapters: Chapter[] = [
  {
    zone: "roof",
    title: "The roof goes first",
    body: "Warm air rises, and an uninsulated attic is usually the cheapest place to stop it. In most Irish homes this is the first job that returns more than it costs.",
    note: "Smallest spend per unit of heat kept in.",
  },
  {
    zone: "wall",
    title: "Then the walls",
    body: "Cavity or solid, the walls are the largest surface a house has. Settle this before you size a heat pump, or you will pay for a bigger one than your house needs.",
    note: "Largest surface. Heat pump sizing comes after.",
  },
  {
    zone: "window",
    title: "Windows last, and only if they need it",
    body: "Windows lose less heat than walls. Replacing good double glazing rarely pays back, which is why it sits third here and not first.",
    note: "Often optional. Sound double glazing is usually not worth replacing.",
  },
];

function Plume({
  x,
  y,
  rotate = 0,
}: {
  x: number;
  y: number;
  rotate?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate})`}>
      <path
        d="M0 0 L0 -13"
        stroke="var(--color-heat)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M-4 -9 L0 -15 L4 -9"
        fill="none"
        stroke="var(--color-heat)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

export function HeatSection() {
  const [stage, setStage] = useState(1);
  const chapterRefs = useRef<Array<HTMLLIElement | null>>([]);

  useEffect(() => {
    // The stage is the last chapter whose top edge has crossed the middle of
    // the viewport. Computed from positions rather than observed, so a fast
    // scroll or a hash jump lands on the right state instead of skipping it.
    const read = () => {
      const nodes = chapterRefs.current.filter(
        (node): node is HTMLLIElement => node !== null,
      );
      if (nodes.length === 0) return;

      const middle = window.innerHeight * 0.5;
      let next = 1;

      nodes.forEach((node, index) => {
        if (node.getBoundingClientRect().top <= middle) next = index + 1;
      });

      setStage(next);
    };

    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read, { passive: true });

    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, []);

  return (
    <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
      {/* Figure */}
      <div className="lg:col-span-5">
        <div className="sticky top-0 z-10 bg-ground pb-4 pt-2 lg:top-24">
          <svg
            aria-hidden="true"
            viewBox="60 58 300 252"
            className="heat-diagram h-auto w-full max-w-[420px]"
            data-stage={stage}
          >
            {/* ground */}
            <line
              x1="24"
              y1="300"
              x2="396"
              y2="300"
              stroke="var(--color-line)"
              strokeWidth="1.5"
            />

            {/* interior warmth, grows as routes are sealed */}
            <path
              d="M110 300 L110 170 L210 88 L310 170 L310 300 Z"
              fill="var(--color-heat)"
              data-glow
            />

            {/* house */}
            <g
              fill="none"
              stroke="var(--color-ink)"
              strokeWidth="1.5"
              strokeLinejoin="round"
            >
              <path d="M110 300 L110 170 L210 88 L310 170 L310 300" />
              <path d="M96 178 L210 84 L324 178" stroke="var(--color-muted)" />
              <path d="M250 132 L250 94 L266 94 L266 132" />
              <path d="M246 94 L270 94" />
              <rect x="190" y="248" width="40" height="52" />
              <rect x="132" y="208" width="34" height="28" />
              <rect x="254" y="208" width="34" height="28" />
              <line x1="149" y1="208" x2="149" y2="236" stroke="var(--color-muted)" />
              <line x1="271" y1="208" x2="271" y2="236" stroke="var(--color-muted)" />
            </g>

            {/* escaping heat, one group per route */}
            <g data-zone="roof">
              <Plume x={150} y={150} />
              <Plume x={210} y={118} />
              <Plume x={270} y={150} />
            </g>
            <g data-zone="wall">
              <Plume x={100} y={215} rotate={-90} />
              <Plume x={100} y={268} rotate={-90} />
              <Plume x={320} y={215} rotate={90} />
              <Plume x={320} y={268} rotate={90} />
            </g>
            <g data-zone="window">
              <Plume x={120} y={222} rotate={-90} />
              <Plume x={300} y={222} rotate={90} />
            </g>

            {/* insulation layers, revealed as each route is sealed */}
            <g
              fill="none"
              stroke="var(--color-cold)"
              strokeWidth="3"
              strokeLinecap="round"
            >
              <polyline
                points="106,174 210,92 314,174"
                data-layer="roof"
              />
              <line x1="116" y1="176" x2="116" y2="296" data-layer="wall" />
              <line x1="304" y1="176" x2="304" y2="296" data-layer="wall" />
              <rect x="135" y="211" width="28" height="22" data-layer="window" />
              <rect x="257" y="211" width="28" height="22" data-layer="window" />
            </g>
          </svg>

          {/* Legend: what the two colours mean */}
          <div className="mt-4 flex items-center gap-5 border-t border-line pt-3">
            <span className="label flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-px w-6 bg-heat"
              />
              Escaping
            </span>
            <span className="label flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-block h-px w-6 bg-cold"
              />
              Sealed
            </span>
          </div>
        </div>
      </div>

      {/* Chapters */}
      <div className="lg:col-span-7">
        <ol className="border-t border-line">
          {chapters.map((chapter, index) => (
            <li
              key={chapter.zone}
              data-chapter={index}
              ref={(node) => {
                chapterRefs.current[index] = node;
              }}
              className="border-b border-line py-8 lg:py-12"
            >
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="max-w-md text-2xl text-ink sm:text-3xl">
                  {chapter.title}
                </h3>
                <span className="label shrink-0 tabular-nums">
                  {`${String(index + 1).padStart(2, "0")} / ${String(
                    chapters.length,
                  ).padStart(2, "0")}`}
                </span>
              </div>
              <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-muted">
                {chapter.body}
              </p>
              <p className="mt-4 flex items-start gap-2 text-sm text-ink">
                <span
                  aria-hidden="true"
                  className="mt-1.5 inline-block size-1.5 shrink-0 bg-heat"
                />
                {chapter.note}
              </p>
            </li>
          ))}
        </ol>

        <p className="mt-6 label">
          Routes sealed: {stage} of {chapters.length}
        </p>
        <div className="mt-3 flex gap-1.5" aria-hidden="true">
          {chapters.map((chapter, index) => (
            <span
              key={chapter.zone}
              className={
                index < stage
                  ? "h-1 w-full bg-heat transition-colors duration-500"
                  : "h-1 w-full bg-line transition-colors duration-500"
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
