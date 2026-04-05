import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, EmptyState, ConfirmDialog } from '../components/ui';
import { TenantForm } from '../components/forms/TenantForm';
import { tenantsApi } from '../services/api';
import { Trash2 } from 'lucide-react';
import type { Tenant } from '../types';

const TENANT_TYPE_FILTERS = ['All', 'Private', 'Organization'];

export const TenantsPage: React.FC = () => {
  const navigate = useNavigate();
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editTenant, setEditTenant] = useState<Tenant | null>(null);
  const [deleteTenant, setDeleteTenant] = useState<Tenant | null>(null);
  const [editLoading, setEditLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params: any = {};
    if (typeFilter !== 'All') params.tenant_type = typeFilter;
    if (search.trim()) params.search = search.trim();

    tenantsApi.getAll(params)
      .then(r => {
        setTenants(r.data || []);
      })
      .catch(e => {
        setError(e.message || 'Failed to load tenants');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [typeFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (data: Partial<Tenant>) => {
    if (editTenant) {
      await tenantsApi.update(editTenant.id, data);
    } else {
      await tenantsApi.create(data);
    }
    load();
  };

  // Fetch the full tenant record (including checks) before opening the edit form
  const handleEditClick = async (tenant: Tenant) => {
    setEditLoading(true);
    try {
      const r = await tenantsApi.getOne(tenant.id);
      setEditTenant(r.data ? { ...r.data, checks: r.data.checks ? [...r.data.checks] : [] } : tenant);
      setShowForm(true);
    } catch {
      // Fallback to list data if detail fetch fails
      setEditTenant(tenant);
      setShowForm(true);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (deleteTenant) {
      await tenantsApi.remove(deleteTenant.id);
      setDeleteTenant(null);
      load();
    }
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditTenant(null);
  };

  return (
    <AppShell
      pageTitle="Tenants"
      headerRight={
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setEditTenant(null); }}>
          + Add Tenant
        </button>
      }
    >
      <div className="page">
        <div className="page-subtitle" style={{ marginBottom: '16px', color: 'var(--text-muted)' }}>
          Manage tenant information and documentation
        </div>

        <div className="filter-bar mb-6" style={{ marginBottom: 24 }}>
          {TENANT_TYPE_FILTERS.map(f => (
            <button
              key={f}
              className={`filter-chip${typeFilter === f ? ' active' : ''}`}
              onClick={() => setTypeFilter(f)}
              type="button"
            >
              {f}
            </button>
          ))}
        </div>

        <div className="search-bar" style={{ marginBottom: 24 }}>
          <input
            type="text"
            placeholder="Search by username..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button className="btn btn-ghost btn-sm" onClick={load}>Search</button>
        </div>

        {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

        {loading ? (
          <Spinner />
        ) : tenants.length === 0 ? (
          <EmptyState icon="👥" message="No tenants found. Add your first tenant to get started." />
        ) : (
          <div className="card">
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Contact Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Type</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {tenants.map(t => (
                    <tr
                      key={t.id}
                      className="clickable-row"
                      onClick={() => navigate(`/tenants/${t.id}`)}
                      style={{ cursor: 'pointer' }}
                    >
                      <td>{t.username}</td>
                      <td>{t.contact_name || '—'}</td>
                      <td>{t.email || '—'}</td>
                      <td>{t.phone || '—'}</td>
                      <td><Badge value={t.tenant_type || 'Private'} /></td>
                      <td onClick={e => e.stopPropagation()}>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleEditClick(t)}
                            disabled={editLoading}
                          >
                            {editLoading ? '…' : 'Edit'}
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => setDeleteTenant(t)}
                            aria-label="Delete tenant"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(showForm || editTenant) && (
          <TenantForm
            initial={editTenant ? { ...editTenant, checks: editTenant.checks ? [...editTenant.checks] : [] } : {}}
            onSave={handleSave}
            onClose={handleCloseForm}
          />
        )}

        {deleteTenant && (
          <ConfirmDialog
            message={`Are you sure you want to delete ${deleteTenant.username}? This action cannot be undone.`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTenant(null)}
          />
        )}
      </div>
    </AppShell>
  );
};