// ─── Property Notes ──────────────────────────────────────────
export interface PropertyNote {
  id: string;
  property_id: string;
  note_type: string;
  title: string;
  note_text: string;
  created_by?: string;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
}

export const propertyNotesApi = {
  getAll: (propertyId: string) => request<PropertyNote[]>(`/properties/${propertyId}/notes`),
  add: (propertyId: string, body: Partial<PropertyNote>) =>
    request<{ id: string }>(`/properties/${propertyId}/notes`, { method: 'POST', body: JSON.stringify(body) }),
  update: (propertyId: string, noteId: string, body: Partial<PropertyNote>) =>
    request<void>(`/properties/${propertyId}/notes/${noteId}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (propertyId: string, noteId: string) =>
    request<void>(`/properties/${propertyId}/notes/${noteId}`, { method: 'DELETE' }),
};
import type {
  Property, Media, Compliance, Viewing, Offer, PropertyTenancyAgreement, ApiResponse, Contact, Tenant
} from '../types';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
console.log('API BASE URL:', BASE);

async function request<T>(path: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`API error ${res.status}: ${body}`);
  }

  return res.json();
}

// ─── Properties ───────────────────────────────────────────────
export const propertiesApi = {
  getAll: (params?: { status?: string; search?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<Property[]>(`/properties${qs ? '?' + qs : ''}`);
  },
  getOne: (id: string) => request<Property>(`/properties/${id}`),
  create: (body: Partial<Property>) =>
    request<{ id: string }>('/properties', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: Partial<Property>) =>
    request<void>(`/properties/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id: string) => request<void>(`/properties/${id}`, { method: 'DELETE' }),
};

// ─── Media ────────────────────────────────────────────────────
export const mediaApi = {
  getAll: (propertyId: string) => request<Media[]>(`/properties/${propertyId}/media`),
  getOne: (propertyId: string, id: string) => request<Media>(`/properties/${propertyId}/media/${id}`),
  create: (propertyId: string, body: Partial<Media>) =>
    request<{ id: string }>(`/properties/${propertyId}/media`, { method: 'POST', body: JSON.stringify(body) }),
  update: (propertyId: string, id: string, body: Partial<Media>) =>
    request<void>(`/properties/${propertyId}/media/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (propertyId: string, id: string) =>
    request<void>(`/properties/${propertyId}/media/${id}`, { method: 'DELETE' }),
};

// ─── Compliance ───────────────────────────────────────────────
export const complianceApi = {
  getAll: (propertyId: string, params?: { type?: string; status?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<Compliance[]>(`/properties/${propertyId}/compliance${qs ? '?' + qs : ''}`);
  },
  create: (propertyId: string, body: Partial<Compliance>) =>
    request<{ id: string }>(`/properties/${propertyId}/compliance`, { method: 'POST', body: JSON.stringify(body) }),
  update: (propertyId: string, id: string, body: Partial<Compliance>) =>
    request<void>(`/properties/${propertyId}/compliance/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (propertyId: string, id: string) =>
    request<void>(`/properties/${propertyId}/compliance/${id}`, { method: 'DELETE' }),
};

// ─── Viewings ─────────────────────────────────────────────────
export const viewingsApi = {
  getAll: (propertyId: string) => request<Viewing[]>(`/properties/${propertyId}/viewings`),
  create: (propertyId: string, body: Partial<Viewing>) =>
    request<{ id: string }>(`/properties/${propertyId}/viewings`, { method: 'POST', body: JSON.stringify(body) }),
  update: (propertyId: string, id: string, body: Partial<Viewing>) =>
    request<void>(`/properties/${propertyId}/viewings/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (propertyId: string, id: string) =>
    request<void>(`/properties/${propertyId}/viewings/${id}`, { method: 'DELETE' }),
};

// ─── Offers ───────────────────────────────────────────────────
export const offersApi = {
  getAll: (propertyId: string, params?: { status?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<Offer[]>(`/properties/${propertyId}/offers${qs ? '?' + qs : ''}`);
  },
  create: (propertyId: string, body: Partial<Offer>) =>
    request<{ id: string }>(`/properties/${propertyId}/offers`, { method: 'POST', body: JSON.stringify(body) }),
  update: (propertyId: string, id: string, body: Partial<Offer>) =>
    request<void>(`/properties/${propertyId}/offers/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (propertyId: string, id: string) =>
    request<void>(`/properties/${propertyId}/offers/${id}`, { method: 'DELETE' }),
};

// ─── Tenancy agreements (per property) ────────────────────────
export const tenancyAgreementsApi = {
  getAll: (propertyId: string) =>
    request<PropertyTenancyAgreement[]>(`/properties/${propertyId}/tenancy-agreements`),
  create: (propertyId: string, body: Partial<PropertyTenancyAgreement>) =>
    request<{ id: string }>(`/properties/${propertyId}/tenancy-agreements`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (propertyId: string, id: string, body: Partial<PropertyTenancyAgreement>) =>
    request<void>(`/properties/${propertyId}/tenancy-agreements/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  remove: (propertyId: string, id: string) =>
    request<void>(`/properties/${propertyId}/tenancy-agreements/${id}`, { method: 'DELETE' }),
};

// ─── Contacts ─────────────────────────────────────────────────
export const contactsApi = {
  getAll: (params?: { contact_type?: string; search?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<Contact[]>(`/contacts${qs ? '?' + qs : ''}`);
  },
  getOne: (id: string) => request<Contact>(`/contacts/${id}`),
  create: (body: Partial<Contact>) =>
    request<{ id: string }>('/contacts', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: Partial<Contact>) =>
    request<void>(`/contacts/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id: string) => request<void>(`/contacts/${id}`, { method: 'DELETE' }),
  addNote: (_id: string, body: { note_text: string; created_by?: string }) =>
    request(`/contacts/${_id}/notes`, { method: 'POST', body: JSON.stringify(body) }),
  addDocument: (_id: string, body: { document_name: string; document_url: string; document_type?: string }) =>
    request(`/contacts/${_id}/documents`, { method: 'POST', body: JSON.stringify(body) }),
  addCommunication: (_id: string, body: { type: string; subject?: string; description?: string; date_time: string; created_by?: string }) =>
    request(`/contacts/${_id}/communications`, { method: 'POST', body: JSON.stringify(body) }),
  linkProperty: (_id: string, body: { property_id: string; role: string }) =>
    request(`/contacts/${_id}/properties`, { method: 'POST', body: JSON.stringify(body) }),
};

// ─── Tenants ──────────────────────────────────────────────────
export const tenantsApi = {
  getAll: (params?: { tenant_type?: string; search?: string }) => {
    const qs = new URLSearchParams(params as any).toString();
    return request<Tenant[]>(`/tenants${qs ? '?' + qs : ''}`);
  },
  getOne: (id: string) => request<Tenant>(`/tenants/${id}`),
  create: (body: Partial<Tenant>) =>
    request<{ id: string }>('/tenants', { method: 'POST', body: JSON.stringify(body) }),
  update: (id: string, body: Partial<Tenant>) =>
    request<void>(`/tenants/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  remove: (id: string) => request<void>(`/tenants/${id}`, { method: 'DELETE' }),
};
