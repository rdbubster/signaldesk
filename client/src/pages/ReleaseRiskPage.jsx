import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { fetchReleaseRisk } from '../services/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

export default function ReleaseRiskPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchReleaseRisk();
      setReport(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return <div className="py-12 text-sm text-slate-500">Calculating release risk...</div>;
  }

  const levelTone =
    report.riskLevel === 'High'
      ? 'border-red-200 bg-red-50 text-red-900'
      : report.riskLevel === 'Moderate'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : 'border-emerald-200 bg-emerald-50 text-emerald-900';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Release Risk Intelligence</h1>
          <p className="text-sm text-slate-500">
            Deterministic risk score computed directly from unresolved incidents in MongoDB.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Recalculate
        </button>
      </div>

      {/* Score Banner */}
      <div className={`rounded-lg border p-6 ${levelTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
              Release Readiness Verdict
            </div>
            <div className="mt-1 text-3xl font-bold">
              {report.riskLevel.toUpperCase()} RISK — {report.score} / 100
            </div>
            <p className="mt-2 text-sm opacity-90">{report.recommendation}</p>
          </div>
          <div className="text-right text-xs opacity-80">
            <div>Unresolved incidents: {report.unresolvedCount}</div>
            {report.capped && <div>Raw score ({report.rawScore}) capped at 100</div>}
          </div>
        </div>
      </div>

      {/* Scoring Breakdown */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-slate-900">Score Calculation Breakdown</h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Thresholds: 0–19 Low · 20–49 Moderate · 50–100 High (capped at 100).
        </p>

        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
            <tr>
              <th className="py-2 font-medium">Severity</th>
              <th className="py-2 font-medium">Unresolved Count</th>
              <th className="py-2 font-medium">Weight</th>
              <th className="py-2 font-medium text-right">Points Contributed</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {report.breakdown.map((row) => (
              <tr key={row.severity}>
                <td className="py-2.5">
                  <SeverityBadge severity={row.severity} />
                </td>
                <td className="py-2.5 text-slate-700">{row.count}</td>
                <td className="py-2.5 text-slate-500">+{row.pointsPerIncident} pts</td>
                <td className="py-2.5 text-right font-medium text-slate-900">
                  +{row.totalPoints}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Contributing Incidents */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-3.5">
          <h2 className="text-sm font-semibold text-slate-900">
            Contributing Unresolved Incidents ({report.contributingIncidents.length})
          </h2>
        </div>

        {report.contributingIncidents.length === 0 ? (
          <div className="p-6 text-sm text-slate-500">
            No unresolved incidents. Release risk is 0.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {report.contributingIncidents.map((inc) => (
              <Link
                key={inc._id}
                to={`/incidents/${inc._id}`}
                className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{inc.incidentCode}</span>
                    <span className="text-sm font-medium text-slate-900">{inc.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {inc.serviceName} · Owner: {inc.owner}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <SeverityBadge severity={inc.severity} />
                  <StatusBadge status={inc.status} />
                  <span className="w-14 text-right text-xs font-semibold text-slate-700">
                    +{inc.points} pts
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
