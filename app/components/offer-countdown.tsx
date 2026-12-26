"use client";

import { useEffect, useState } from "react";

type Remaining = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

function getRemaining(endsAt: string): Remaining | null {
  const distance = new Date(endsAt).getTime() - Date.now();
  if (!Number.isFinite(distance) || distance <= 0) return null;

  const totalSeconds = Math.floor(distance / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

export default function OfferCountdown({
  endsAt,
  compact = false,
}: {
  endsAt: string;
  compact?: boolean;
}) {
  // Keep the first server and client render identical. The real countdown
  // starts after hydration in the effect below.
  const [remaining, setRemaining] = useState<Remaining | null | undefined>(
    undefined,
  );

  useEffect(() => {
    const update = () => setRemaining(getRemaining(endsAt));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [endsAt]);

  if (remaining === undefined) {
    return (
      <div
        className={
          compact
            ? "flex flex-wrap items-center gap-2"
            : "flex items-center gap-3"
        }
        aria-live="off"
      >
        <span className="text-[8px] font-semibold tracking-[0.16em] text-[#a17b4f]">
          {compact ? "ENDS IN" : "OFFER ENDS IN"}
        </span>
        <div className="flex items-center gap-1.5">
          {(["D", "H", "M", "S"] as const).map((label) => (
            <span
              key={label}
              className="inline-flex min-w-8 flex-col items-center rounded-md border border-[#ead9c8] bg-white px-2 py-1"
            >
              <strong className="font-serif text-sm tabular-nums text-[#795d58]">
                --
              </strong>
              <span className="text-[7px] tracking-wider text-[#a58f84]">
                {label}
              </span>
            </span>
          ))}
        </div>
      </div>
    );
  }

  if (!remaining) {
    return (
      <span className="text-[10px] text-[#987c70]">Offer period ended</span>
    );
  }

  const units = [
    ["D", remaining.days],
    ["H", remaining.hours],
    ["M", remaining.minutes],
    ["S", remaining.seconds],
  ] as const;

  return (
    <div
      className={
        compact
          ? "flex flex-wrap items-center gap-2"
          : "flex items-center gap-3"
      }
    >
      <span className="text-[8px] font-semibold tracking-[0.16em] text-[#a17b4f]">
        {compact ? "ENDS IN" : "OFFER ENDS IN"}
      </span>
      <div className="flex items-center gap-1.5">
        {units.map(([label, value]) => (
          <span
            key={label}
            className="inline-flex min-w-8 flex-col items-center rounded-md border border-[#ead9c8] bg-white px-2 py-1"
          >
            <strong className="font-serif text-sm tabular-nums text-[#795d58]">
              {String(value).padStart(2, "0")}
            </strong>
            <span className="text-[7px] tracking-wider text-[#a58f84]">
              {label}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
