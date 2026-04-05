import type { Contractor } from '../types';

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

export const contractorApi = {
  getAll: (params?: any) => {
    const searchParams = params ? new URLSearchParams(params).toString() : '';
    return request<{ success: boolean; data: Contractor[] }>(`/contractors?${searchParams}`);
  },
  getOne: (id: string) => request<{ success: boolean; data: Contractor }>(`/contractors/${id}`),
  create: (data: Partial<Contractor>) => request<{ success: boolean; data: Contractor }>('/contractors', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  update: (id: string, data: Partial<Contractor>) => request<{ success: boolean; data: Contractor }>(`/contractors/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
  remove: (id: string) => request<{ success: boolean; message: string }>(`/contractors/${id}`, {
    method: 'DELETE',
  }),
};