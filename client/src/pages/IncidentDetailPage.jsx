import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Clock, MessageSquarePlus, FileCheck2 } from 'lucide-react';
import {
  fetchIncidentDetail,
  transitionIncidentStatus,
  addInvestigationNote,
  updateIncident,
  savePostmortem,
} from '../services/api.js';
import SeverityBadge from '../components/SeverityBadge.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { formatTimestamp } from '../utils/formatters.js';

export default function IncidentDetailPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [events, setEvents] = useState([]);
  const [allowedNext, setAllowedNext] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [noteText, setNoteText] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('');
  const [transitionNote, setTransitionNote] = useState('');
  const [ownerInput, setOwnerInput] = useState('');

  const [postmortemForm, setPostmortemForm] = useState({
    rootCause: '',
    resolution: '',
    preventiveAction: '',
    lessonsLearned: '',
  });
  const [feedback, setFeedback] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchIncidentDetail(id);
      setIncident(res.incident);
      setEvents(res.events);
      setAllowedNext(res.allowedNextStatuses);
      setOwnerInput(res.incident.owner || '');
      setPostmortemForm({
        rootCause: res.incident.postmortem?.rootCause || '',
        resolution: res.incident.postmortem?.resolution || '',
        preventiveAction: res.incident.postmortem?.preventiveAction || '',
        lessonsLearned: res.incident.postmortem?.lessonsLearned || '',
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load incident');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleTransition = async (nextStatus) => {
    setFeedback('');
    try {
      await transitionIncidentStatus(id, {
        status: nextStatus,
        note: transitionNote,
        author: ownerInput || incident.owner,
      });
      setTransitionNote('');
      await load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Status transition failed');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setFeedback('');
    try {
      await addInvestigationNote(id, {
        message: noteText,
        author: noteAuthor || incident.owner,
      });
      setNoteText('');
      await load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not add update');
    }
  };

  const handleOwnerUpdate = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await updateIncident(id, { owner: ownerInput });
      await load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not update owner');
    }
  };

  const handlePostmortemSubmit = async (e) => {
    e.preventDefault();
    setFeedback('');
    try {
      await savePostmortem(id, {
        ...postmortemForm,
        author: incident.owner,
      });
      setFeedback('Postmortem saved.');
      await load();
    } catch (err) {
      setFeedback(err.response?.data?.message || 'Could not save postmortem');
    }
  };

  if (loading) return <div className="py-12 text-sm text-slate-500">Loading incident...</div>;
  if (error) return <div className="rounded border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;

  return (
    <div className="space-y-6">
      <Link
        to="/incidents"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Incidents
      </Link>

      {/* Header Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-xs font-semibold text-slate-500">
                {incident.incidentCode}
              </span>
              <SeverityBadge severity={incident.severity} />
              <StatusBadge status={incident.status} />
            </div>
            <h1 className="mt-2 text-xl font-semibold text-slate-900">{incident.title}</h1>
            <p className="mt-1.5 text-sm text-slate-600">{incident.description}</p>
          </div>
          <div className="text-right text-xs text-slate-500">
            <div>Service: <strong className="text-slate-800">{incident.service?.name}</strong></div>
            <div className="mt-1">Environment: {incident.environment}</div>
            <div className="mt-1">Reported: {formatTimestamp(incident.createdAt)}</div>
          </div>
        </div>

        {/* Owner + Lifecycle Controls */}
        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 md:grid-cols-2">
          <form onSubmit={handleOwnerUpdate} className="flex items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Assigned Owner
              </label>
              <input
                type="text"
                value={ownerInput}
                onChange={(e) => setOwnerInput(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Update
            </button>
          </form>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              Lifecycle Transition (Enforced Order)
            </label>
            {allowedNext.length > 0 ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Optional transition note..."
                  value={transitionNote}
                  onChange={(e) => setTransitionNote(e.target.value)}
                  className="flex-1 rounded border border-slate-300 px-3 py-1.5 text-sm"
                />
                {allowedNext.map((nextStatus) => (
                  <button
                    key={nextStatus}
                    onClick={() => handleTransition(nextStatus)}
                    className="rounded bg-slate-900 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Move to {nextStatus}
                  </button>
                ))}
              </div>
            ) : (
              <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm text-emerald-800">
                Incident resolved on {formatTimestamp(incident.resolvedAt)}.
              </div>
            )}
          </div>
        </div>

        {feedback && (
          <div className="mt-3 rounded border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
            {feedback}
          </div>
        )}
      </div>

      {/* Timeline + Add Note */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">
              Investigation Timeline ({events.length} events)
            </h2>
          </div>

          <ol className="relative space-y-5 border-l border-slate-200 pl-5">
            {events.map((ev) => (
              <li key={ev._id} className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-slate-900" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {ev.eventType.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-slate-400">{formatTimestamp(ev.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm text-slate-800">{ev.message}</p>
                <div className="mt-0.5 text-xs text-slate-500">By {ev.author}</div>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-slate-500" />
            <h2 className="text-sm font-semibold text-slate-900">Add Investigation Update</h2>
          </div>
          <form onSubmit={handleAddNote} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">Author</label>
              <input
                type="text"
                placeholder={incident.owner}
                value={noteAuthor}
                onChange={(e) => setNoteAuthor(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-600">
                Technical Finding / Update
              </label>
              <textarea
                rows={4}
                required
                placeholder="Log hypotheses, metrics checked, or mitigation steps..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Append to Timeline
            </button>
          </form>
        </div>
      </div>

      {/* Postmortem Section */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Postmortem & Resolution Record</h2>
        </div>

        {incident.status !== 'Resolved' ? (
          <p className="text-sm text-slate-500">
            Transition this incident to <strong>Resolved</strong> to record the root cause,
            resolution summary, and preventive actions.
          </p>
        ) : (
          <form onSubmit={handlePostmortemSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">Root Cause *</label>
              <textarea
                rows={3}
                required
                value={postmortemForm.rootCause}
                onChange={(e) =>
                  setPostmortemForm({ ...postmortemForm, rootCause: e.target.value })
                }
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Resolution Summary *
              </label>
              <textarea
                rows={3}
                required
                value={postmortemForm.resolution}
                onChange={(e) =>
                  setPostmortemForm({ ...postmortemForm, resolution: e.target.value })
                }
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Preventive Action
              </label>
              <textarea
                rows={2}
                value={postmortemForm.preventiveAction}
                onChange={(e) =>
                  setPostmortemForm({ ...postmortemForm, preventiveAction: e.target.value })
                }
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Lessons Learned
              </label>
              <textarea
                rows={2}
                value={postmortemForm.lessonsLearned}
                onChange={(e) =>
                  setPostmortemForm({ ...postmortemForm, lessonsLearned: e.target.value })
                }
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2 flex justify-end">
              <button
                type="submit"
                className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Save Postmortem
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
