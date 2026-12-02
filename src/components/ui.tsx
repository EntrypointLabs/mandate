import type { ReactNode } from "react";
import { exactPct, signedPct } from "@/lib/format";
import type { Stock } from "@/lib/universe";

export function Tray({
  label,
  aside,
  children,
  className = "",
}: {
  label?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-[28px] bg-tray p-2 ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-3 px-3.5 pb-2.5 pt-2 text-[14px] font-medium text-ink-2">
          <span>{label}</span>
          {aside && <span className="font-normal text-ink-3">{aside}</span>}
        </div>
      )}
      <div className="overflow-hidden rounded-[22px] border border-line bg-white shadow-[0_8px_40px_rgb(0_0_0/0.03)]">
        {children}
      </div>
    </section>
  );
}

export function StockIcon({ stock, size = 28 }: { stock?: Stock; size?: number }) {
  if (!stock?.icon)
    return (
      <span
        className="grid shrink-0 place-items-center rounded-full bg-tray text-[10px] font-semibold text-ink-2"
        style={{ width: size, height: size }}
      >
        {stock?.symbol.slice(0, 2) ?? "?"}
      </span>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={stock.icon}
      alt=""
      width={size}
      height={size}
      className="shrink-0 rounded-full bg-white ring-1 ring-line"
      style={{ width: size, height: size }}
    />
  );
}

/** Shade for the nth slice of an index, darkest first, in the index's own hue. */
export const sliceColor = (hue: number, i: number, n: number) =>
  `oklch(${0.42 + (0.46 * i) / Math.max(1, n - 1 || 1)} ${0.13 - 0.07 * (i / Math.max(1, n))} ${hue})`;

/** The index's logo: a ring drawn from its own weights. */
export function IndexMark({
  weights,
  hue,
  size = 36,
}: {
  weights: number[];
  hue: number;
  size?: number;
}) {
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  const stops = weights.reduce<{ at: number; parts: string[] }>(
    (acc, w, i) => {
      const end = acc.at + (w / total) * 100;
      acc.parts.push(`${sliceColor(hue, i, weights.length)} ${acc.at}% ${end}%`);
      return { at: end, parts: acc.parts };
    },
    { at: 0, parts: [] },
  ).parts;
  return (
    <span
      aria-hidden
      className="block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        background: `conic-gradient(${stops.join(",")})`,
        mask: "radial-gradient(circle, transparent 34%, #000 35%)",
        WebkitMask: "radial-gradient(circle, transparent 34%, #000 35%)",
      }}
    />
  );
}

export function WeightBar({
  parts,
  cash,
  hue,
  cap,
  height = 10,
}: {
  parts: { symbol: string; weight: number }[];
  cash: number;
  hue: number;
  cap?: number;
  height?: number;
}) {
  return (
    <div
      className="flex w-full gap-[2px] overflow-hidden rounded-full"
      style={{ height }}
      role="img"
      aria-label={parts.map((p) => `${p.symbol} ${exactPct(p.weight)}`).join(", ") + `, cash ${exactPct(cash)}`}
    >
      {parts.map((p, i) => (
        <span
          key={p.symbol}
          title={`${p.symbol} ${exactPct(p.weight)}`}
          className="h-full transition-[flex-grow] duration-500"
          style={{
            flexGrow: p.weight,
            flexBasis: 0,
            background: cap && p.weight > cap + 0.01 ? "#ff5000" : sliceColor(hue, i, parts.length),
          }}
        />
      ))}
      {cash > 0 && (
        <span title={`Cash ${exactPct(cash)}`} className="h-full bg-ink/10" style={{ flexGrow: cash, flexBasis: 0 }} />
      )}
    </div>
  );
}

export function Delta({ value, className = "" }: { value: number; className?: string }) {
  const up = value >= 0;
  return (
    <span className={`num inline-flex items-center gap-1 ${up ? "text-up" : "text-down"} ${className}`}>
      <svg width="8" height="7" viewBox="0 0 8 7" aria-hidden className={up ? "" : "rotate-180"}>
        <path d="M4 0l4 7H0z" fill="currentColor" />
      </svg>
      {signedPct(value).replace(/^[+−]/, "")}
    </span>
  );
}

export function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center whitespace-nowrap rounded-full bg-tray px-2.5 py-1 text-[12px] font-medium text-ink-2">
      {children}
    </span>
  );
}

export function Pills<T extends string | number>({
  options,
  value,
  onChange,
  size = "sm",
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  size?: "sm" | "lg";
}) {
  return (
    <div className={`flex w-fit max-w-full shrink-0 gap-0.5 overflow-x-auto ${size === "sm" ? "rounded-full bg-tray p-0.5" : ""}`}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={
              size === "lg"
                ? `whitespace-nowrap rounded-full px-3.5 py-1.5 text-[19px] font-medium tracking-[-0.01em] transition-colors sm:text-[21px] ${on ? "bg-tray text-ink" : "text-ink-3 hover:text-ink"}`
                : `num whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors ${on ? "bg-white text-ink shadow-[0_1px_2px_rgb(0_0_0/0.12)]" : "text-ink-3 hover:text-ink"}`
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({
  on,
  onChange,
  label,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${on ? "bg-up-line" : "bg-ink/20"}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : ""}`} />
    </button>
  );
}

export const BUY_BUTTON =
  "h-12 w-full rounded-full bg-up-line text-[15px] font-semibold text-ink transition-[transform,opacity,filter] hover:brightness-95 active:scale-[0.98] disabled:opacity-35";

export const QUIET_BUTTON =
  "h-11 w-full rounded-full text-[14px] font-semibold text-ink transition-colors hover:bg-tray";
