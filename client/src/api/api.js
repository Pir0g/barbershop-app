const API_BASE = 'http://localhost:3001/api';
export const SERVER_ORIGIN = 'http://localhost:3001';

async function handleResponse(res) {
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Произошла ошибка');
  return data;
}

export const api = {
  getClients:    () => fetch(`${API_BASE}/clients`).then(handleResponse),
  addClient:     (client) => fetch(`${API_BASE}/clients`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(client) }).then(handleResponse),

  getMasters:    () => fetch(`${API_BASE}/masters`).then(handleResponse),
  addMaster:     (formData) => fetch(`${API_BASE}/masters`, { method:'POST', body: formData }).then(handleResponse),
  addMasterSchedule: (masterId, schedule) => fetch(`${API_BASE}/masters/${masterId}/schedule`, {
    method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ schedule })
  }).then(handleResponse),
  getMastersByService: (serviceId) => fetch(`${API_BASE}/masters/by-service/${serviceId}`).then(handleResponse),
  getAvailableTimes:   (masterId, serviceId, date) => fetch(`${API_BASE}/masters/${masterId}/available-times?service_id=${serviceId}&date=${date}`).then(handleResponse),

  getServices:   () => fetch(`${API_BASE}/services`).then(handleResponse),

  getAppointments: () => fetch(`${API_BASE}/appointments`).then(handleResponse),
  addAppointment:  (data) => fetch(`${API_BASE}/appointments`, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(data) }).then(handleResponse),
};
