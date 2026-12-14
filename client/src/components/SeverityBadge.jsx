const STYLES = {
  Critical: 'bg-red-100 text-red-800 border-red-200',
  High: 'bg-amber-100 text-amber-800 border-amber-200',
  Medium: 'bg-sky-100 text-sky-800 border-sky-200',
  Low: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function SeverityBadge({ severity }) {
  const cls = STYLES[severity] || STYLES.Low;
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium ${cls}`}
    >
      {severity}
    </span>
  );
}
