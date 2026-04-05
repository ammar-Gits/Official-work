
import type { Tenancy } from '../types';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// ...existing code...


// (Removed duplicate export. The main export with all methods is below.)

async function request<T>(path: string, options?: RequestInit): Promise<T> {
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

export interface TenancyFilters {
  status?: string;
  tenancy_type?: string;
  property_id?: string;
  tenant_id?: string;
  search?: string;
}

export interface TenancyNote {
  id: string;
  tenancy_id: string;
  note_type: string;
  title: string;
  note_text: string;
  created_by?: string;
  deleted_at?: string;
  created_at: string;
}

export interface TenancyDocument {
  id: string;
  tenancy_id: string;
  document_name: string;
  document_url: string;
  document_type?: string;
  deleted_at?: string;
  uploaded_at: string;
}

export interface TenancyCertificate {
  id: string;
  tenancy_id: string;
  cert_name: string;
  cert_type?: string;
  cert_url?: string;
  issue_date?: string;
  expiry_date?: string;
  deleted_at?: string;
  created_at: string;
}

export interface TenancyCommunication {
  id: string;
  tenancy_id: string;
  from_name: string;
  to_name?: string;
  subject?: string;
  message: string;
  date_time: string;
  deleted_at?: string;
  created_at: string;
}

export const tenancyApi = {
  getAll: (params?: TenancyFilters) => {
    const qs = params ? new URLSearchParams(params as any).toString() : '';
    return request<{ success: boolean; data: Tenancy[] }>(`/tenancies${qs ? '?' + qs : ''}`);
  },

  getOne: (id: string) =>
    request<{ success: boolean; data: Tenancy }>(`/tenancies/${id}`),

  create: (data: Partial<Tenancy>) =>
    request<{ success: boolean; data: { id: string; tenancy_reference: string } }>('/tenancies', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: Partial<Tenancy>) =>
    request<{ success: boolean; message: string }>(`/tenancies/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  remove: (id: string) =>
    request<{ success: boolean; message: string }>(`/tenancies/${id}`, {
      method: 'DELETE',
    }),

  // ── Notes ──────────────────────────────────────────────────
  getNotes: (id: string) =>
    request<{ success: boolean; data: TenancyNote[] }>(`/tenancies/${id}/notes`),

  addNote: (id: string, body: { note_type?: string; title: string; note_text: string; created_by?: string }) =>
    request<{ success: boolean; data: { id: string } }>(`/tenancies/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  removeNote: (id: string, noteId: string) =>
    request<{ success: boolean }>(`/tenancies/${id}/notes/${noteId}`, { method: 'DELETE' }),

  // ── Documents ──────────────────────────────────────────────
  getDocuments: (id: string) =>
    request<{ success: boolean; data: TenancyDocument[] }>(`/tenancies/${id}/documents`),

  addDocument: (id: string, body: { document_name: string; document_url: string; document_type?: string }) =>
    request<{ success: boolean; data: { id: string } }>(`/tenancies/${id}/documents`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  removeDocument: (id: string, docId: string) =>
    request<{ success: boolean }>(`/tenancies/${id}/documents/${docId}`, { method: 'DELETE' }),

  // ── Certificates ───────────────────────────────────────────
  getCertificates: (id: string) =>
    request<{ success: boolean; data: TenancyCertificate[] }>(`/tenancies/${id}/certificates`),

  addCertificate: (id: string, body: { cert_name: string; cert_type?: string; cert_url?: string; issue_date?: string; expiry_date?: string }) =>
    request<{ success: boolean; data: { id: string } }>(`/tenancies/${id}/certificates`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  removeCertificate: (id: string, certId: string) =>
    request<{ success: boolean }>(`/tenancies/${id}/certificates/${certId}`, { method: 'DELETE' }),

  // ── Communications ─────────────────────────────────────────
  getCommunications: (id: string) =>
    request<{ success: boolean; data: TenancyCommunication[] }>(`/tenancies/${id}/communications`),

  addCommunication: (id: string, body: { from_name: string; to_name?: string; subject?: string; message: string; date_time: string }) =>
    request<{ success: boolean; data: { id: string } }>(`/tenancies/${id}/communications`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  removeCommunication: (id: string, commId: string) =>
    request<{ success: boolean }>(`/tenancies/${id}/communications/${commId}`, { method: 'DELETE' }),

  // Update a note (edit)
  updateNote: (tenancyId: string, noteId: string, body: { note_type?: string; title: string; note_text: string; created_by?: string }) =>
    request<{ success: boolean }>(`/tenancies/${tenancyId}/notes/${noteId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
};
