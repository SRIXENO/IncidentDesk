import api from './axios';

export async function fetchIncidents(params, signal) {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const { data } = await api.get('/incidents', { params: cleanParams, signal });
  return data;
}

export async function fetchIncidentById(id, signal) {
  const { data } = await api.get(`/incidents/${id}`, { signal });
  return data.data;
}

export async function createIncidentRequest(payload) {
  const { data } = await api.post('/incidents', payload);
  return data.data;
}

export async function updateIncidentRequest(id, payload) {
  const { data } = await api.patch(`/incidents/${id}`, payload);
  return data.data;
}

export async function addTimelineEntryRequest(id, message) {
  const { data } = await api.post(`/incidents/${id}/timeline`, { message });
  return data.data;
}

export async function deleteIncidentRequest(id) {
  const { data } = await api.delete(`/incidents/${id}`);
  return data;
}

export async function fetchDashboardStats(signal) {
  const { data } = await api.get('/incidents/stats', { signal });
  return data.data;
}
