"use client";

export function PrintButton({ label = "🖨 הדפסה / שמירה כ-PDF" }: { label?: string }) {
  return (
    <button
      onClick={() => window.print()}
      className="no-print text-sm border border-border rounded-lg px-4 py-2 hover:bg-background"
    >
      {label}
    </button>
  );
}
