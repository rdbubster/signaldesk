const STYLES = {
  Open: 'bg-rose-50 text-rose-700 border-rose-200',
  Acknowledged: 'bg-amber-50 text-amber-700 border-amber-200',
  Investigating: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Operational: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Degraded: 'bg-amber-50 text-amber-800 border-amber-200',
  Outage: 'bg-red-50 text-red-800 border-red-200',
};

export default function StatusBadge({ status }) {
  const cls = STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cls}`}
    >
      {status}
    </span>
  );
}
