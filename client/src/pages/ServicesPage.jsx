import { useEffect, useState } from 'react';
import { Plus, ArrowRight } from 'lucide-react';
import { fetchServices } from '../services/api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import CreateServiceModal from '../components/CreateServiceModal.jsx';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const data = await fetchServices();
      setServices(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Service Registry & Impact Map</h1>
          <p className="text-sm text-slate-500">
            Registered backend services, live status derived from active incidents, and declared dependencies.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          <Plus className="h-4 w-4" />
          Register Service
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-sm text-slate-500">Loading services...</div>
      ) : (
        <>
          {/* Service Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {services.map((svc) => (
              <div
                key={svc._id}
                className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{svc.name}</h2>
                    <StatusBadge status={svc.status} />
                  </div>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {svc.description || 'No description provided.'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span>{svc.environment}</span>
                  <span>
                    {svc.activeIncidentCount} active{' '}
                    {svc.activeIncidentCount === 1 ? 'incident' : 'incidents'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Dependency / Impact Map */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Service Dependency Map</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Manually registered upstream relationships showing how degraded dependencies can affect callers.
            </p>

            <div className="mt-4 space-y-3">
              {services.map((svc) => (
                <div
                  key={svc._id}
                  className="flex flex-wrap items-center gap-3 rounded border border-slate-100 bg-slate-50 px-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-2 font-medium text-slate-900">
                    <span>{svc.name}</span>
                    <StatusBadge status={svc.status} />
                  </div>

                  <ArrowRight className="h-4 w-4 text-slate-400" />

                  {svc.dependencies && svc.dependencies.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-slate-500">depends on</span>
                      {svc.dependencies.map((dep) => (
                        <span
                          key={dep._id}
                          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-xs font-medium ${
                            dep.status !== 'Operational'
                              ? 'border-amber-300 bg-amber-50 text-amber-900'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {dep.name}
                          <span className="opacity-70">({dep.status})</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-slate-500">No upstream service dependencies</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {showCreate && (
        <CreateServiceModal
          existingServices={services}
          onClose={() => setShowCreate(false)}
          onCreated={() => load()}
        />
      )}
    </div>
  );
}
