import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 10000,
});

export const fetchDashboard = () => api.get('/dashboard').then((r) => r.data);

export const fetchIncidents = (params = {}) =>
  api.get('/incidents', { params }).then((r) => r.data);

export const createIncident = (payload) =>
  api.post('/incidents', payload).then((r) => r.data);

export const fetchIncidentDetail = (id) =>
  api.get(`/incidents/${id}`).then((r) => r.data);

export const updateIncident = (id, payload) =>
  api.patch(`/incidents/${id}`, payload).then((r) => r.data);

export const transitionIncidentStatus = (id, payload) =>
  api.patch(`/incidents/${id}/status`, payload).then((r) => r.data);

export const addInvestigationNote = (id, payload) =>
  api.post(`/incidents/${id}/events`, payload).then((r) => r.data);

export const savePostmortem = (id, payload) =>
  api.post(`/incidents/${id}/postmortem`, payload).then((r) => r.data);

export const fetchServices = () => api.get('/services').then((r) => r.data);

export const createService = (payload) =>
  api.post('/services', payload).then((r) => r.data);

export const fetchReleaseRisk = () =>
  api.get('/release-risk').then((r) => r.data);

export default api;
