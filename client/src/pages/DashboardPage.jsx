import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { fetchDashboard } from '../services/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatRelativeTime } from '../utils/formatters.js';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDashboard();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) {
    return <div className="py-12 text-sm text-slate-500">Loading operations overview...</div>;
  }

  if (error) {
    return (
      <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    );
  }

  const { summary, severityDistribution, releaseRisk, services, recentIncidents } = data;

  const riskAccent =
    releaseRisk.riskLevel === 'High'
      ? 'border-red-200 bg-red-50 text-red-900'
      : releaseRisk.riskLevel === 'Moderate'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : 'border-emerald-200 bg-emerald-50 text-emerald-900';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Operations Command Center</h1>
          <p className="text-sm text-slate-500">
            Live incident posture, service health, and release readiness derived from MongoDB.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Active Incidents</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {summary.activeIncidents}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            of {summary.totalIncidents} total recorded
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Critical Unresolved</div>
          <div className="mt-1 text-2xl font-semibold text-red-700">
            {summary.criticalActive}
          </div>
          <div className="mt-1 text-xs text-slate-500">Immediate attention required</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Resolved Incidents</div>
          <div className="mt-1 text-2xl font-semibold text-emerald-700">
            {summary.resolvedIncidents}
          </div>
          <div className="mt-1 text-xs text-slate-500">Closed with audit history</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs font-medium text-slate-500">Monitored Services</div>
          <div className="mt-1 text-2xl font-semibold text-slate-900">
            {summary.totalServices}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {summary.degradedServices} currently degraded
          </div>
        </div>
      </div>

      {/* Release Risk Banner + Severity Chart */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className={`flex flex-col justify-between rounded-lg border p-5 ${riskAccent}`}>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide opacity-80">
              Current Release Risk
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold">{releaseRisk.score}</span>
              <span className="text-sm opacity-75">/ 100</span>
              <span className="ml-auto rounded border border-current px-2 py-0.5 text-xs font-semibold uppercase">
                {releaseRisk.riskLevel}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed opacity-90">
              {releaseRisk.recommendation}
            </p>
          </div>
          <Link
            to="/release-risk"
            className="mt-4 inline-flex items-center gap-1 text-sm font-medium underline underline-offset-4"
          >
            View score breakdown <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Severity Distribution</h2>
            <span className="text-xs text-slate-500">Active vs. Resolved</span>
          </div>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityDistribution} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="severity" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="active" name="Active" fill="#0f172a" radius={[3, 3, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#94a3b8" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Incidents & Service Health */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Recent Incident Activity</h2>
            <Link to="/incidents" className="text-xs font-medium text-slate-600 hover:text-slate-900">
              View all
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {recentIncidents.map((inc) => (
              <Link
                key={inc._id}
                to={`/incidents/${inc._id}`}
                className="flex items-center justify-between px-5 py-3 hover:bg-slate-50"
              >
                <div className="min-w-0 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-slate-500">{inc.incidentCode}</span>
                    <span className="truncate text-sm font-medium text-slate-900">{inc.title}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {inc.service?.name || 'Unknown'} · Owner: {inc.owner} ·{' '}
                    {formatRelativeTime(inc.createdAt)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <SeverityBadge severity={inc.severity} />
                  <StatusBadge status={inc.status} />
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Service Health</h2>
            <Link to="/services" className="text-xs font-medium text-slate-600 hover:text-slate-900">
              Impact map
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {services.map((svc) => (
              <div key={svc._id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <div className="text-sm font-medium text-slate-900">{svc.name}</div>
                  <div className="text-xs text-slate-500">{svc.environment}</div>
                </div>
                <StatusBadge status={svc.status} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
