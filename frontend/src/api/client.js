const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:')) {
    return path;
  }
  return `${API_BASE}${path}`;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : { message: await response.text() };

  if (!response.ok) {
    const details = Array.isArray(payload.details) ? ` (${payload.details.join(', ')})` : '';
    throw new Error((payload.message || 'Request failed') + details);
  }

  return payload;
}

export async function fetchHealth() {
  return request('/api/health');
}

export async function fetchHouses({ search = '', status = 'all' } = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (status && status !== 'all') params.set('status', status);
  const qs = params.toString();
  return request(`/api/houses${qs ? `?${qs}` : ''}`);
}

export async function createHouse(formData) {
  return request('/api/houses', {
    method: 'POST',
    body: formData,
  });
}

export async function updateHouse(id, formData) {
  return request(`/api/houses/${id}`, {
    method: 'PUT',
    body: formData,
  });
}

export async function deleteHouse(id) {
  return request(`/api/houses/${id}`, {
    method: 'DELETE',
  });
}

export async function upsertPayment(houseId, paymentData) {
  return request(`/api/houses/${houseId}/payments`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(paymentData),
  });
}
