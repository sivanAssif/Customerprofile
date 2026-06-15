type Level = "red" | "amber" | "green";

const LABELS: Record<Level, string> = {
  red: "לא מוכן",
  amber: "בתהליך",
  green: "מוכן",
};

export function StatusPill({ level, label }: { level: Level; label?: string }) {
  return <span className={`pill pill-${level}`}>{label ?? LABELS[level]}</span>;
}
