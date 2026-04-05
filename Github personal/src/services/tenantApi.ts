import type { Tenant } from '../types';

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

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


export interface TenantNote {
  id: string;
  tenant_id: string;
  note: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export const tenantApi = {
  getNotes: (id: string) =>
    request<{ success: boolean; data: TenantNote[] }>(`/tenants/${id}/notes`),

  addNote: (id: string, body: { note: string; created_by: string }) =>
    request<{ success: boolean; data: { id: string } }>(`/tenants/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateNote: (tenantId: string, noteId: string, body: { note: string }) =>
    request<{ success: boolean }>(`/tenants/${tenantId}/notes/${noteId}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  removeNote: (tenantId: string, noteId: string) =>
    request<{ success: boolean }>(`/tenants/${tenantId}/notes/${noteId}`, { method: 'DELETE' }),
};
