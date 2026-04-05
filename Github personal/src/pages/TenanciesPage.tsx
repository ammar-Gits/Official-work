import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, EmptyState, ConfirmDialog } from '../components/ui';
import { TenancyForm } from '../components/forms/TenancyForm';
import { tenancyApi } from '../services/tenancyApi';
import { propertiesApi } from '../services/api';
import { tenantsApi } from '../services/api';
import { Trash2 } from 'lucide-react';
import type { Tenancy, Property, Tenant } from '../types';

const fmtDate = (d?: string) => d ? new Date(d).toLocaleDateString('en-GB') : '—';
const fmtCurrency = (n?: number) => n != null ? `£${n.toLocaleString('en-GB')}` : '—';

const STATUS_FILTERS = ['All', 'Active', 'Pending', 'Terminated'];
const TYPE_FILTERS = ['All', 'Managed', 'Let Only'];

export const TenanciesPage: React.FC = () => {
  const [tenancies, setTenancies] = useState<Tenancy[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editTenancy, setEditTenancy] = useState<Tenancy | null>(null);
  const [deleteTenancy, setDeleteTenancy] = useState<Tenancy | null>(null);
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenantsList, setTenantsList] = useState<Tenant[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params: any = {};
    if (statusFilter !== 'All') params.status = statusFilter;
    if (typeFilter !== 'All') params.tenancy_type = typeFilter;
    if (search.trim()) params.search = search.trim();

    Promise.all([
      tenancyApi.getAll(params),
      propertiesApi.getAll({}),
      tenantsApi.getAll({}),
    ])
      .then(([tenRes, propRes, tenRes2]) => {
        setTenancies(tenRes.data || []);
        setProperties(propRes.data || []);
        setTenantsList(tenRes2.data || []);
        setLoading(false);
      })
      .catch(e => {
        setError(e?.message || 'Failed to load tenancies');
        setLoading(false);
      });
  }, [statusFilter, typeFilter, search]);

  useEffect(() => { load(); }, [load]);

  const getPropertyTitle = (id: string) =>
    properties.find(p => p.id === id)?.title || id.substring(0, 8);

  const getTenantName = (id: string) =>
    tenantsList.find(t => t.id === id)?.username || '—';

  const handleCreate = async (data: any) => {
    const payload = {
      ...data,
      rent: Number(data.rent),
      management_fee: data.management_fee ? Number(data.management_fee) : null,
      let_fee: data.let_fee ? Number(data.let_fee) : null,
      deposit: data.deposit ? Number(data.deposit) : null,
      rent_due_date: Number(data.rent_due_date),
      term_months: Number(data.term_months),
    };
    await tenancyApi.create(payload);
    load();
    setShowForm(false);
  };

  const handleUpdate = async (data: any) => {
    const payload = {
      ...data,
      rent: Number(data.rent),
      management_fee: data.management_fee ? Number(data.management_fee) : null,
      let_fee: data.let_fee ? Number(data.let_fee) : null,
      deposit: data.deposit ? Number(data.deposit) : null,
      rent_due_date: Number(data.rent_due_date),
      term_months: Number(data.term_months),
    };
    await tenancyApi.update(editTenancy!.id, payload);
    setEditTenancy(null);
    load();
  };

  const handleDelete = async () => {
    await tenancyApi.remove(deleteTenancy!.id);
    setDeleteTenancy(null);
    load();
  };

  return (
    <AppShell
      pageTitle="Tenancies"
      headerRight={
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Tenancy</button>
      }
    >
      {/* Filters */}
      <div className="search-bar">
        <input
          placeholder="Search tenancies…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && load()}
        />
        <button className="btn btn-ghost btn-sm" onClick={load}>Search</button>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
          <button className={`btn btn-ghost btn-sm btn-icon ${view === 'grid' ? 'active' : ''}`} onClick={() => setView('grid')}>⊞</button>
          <button className={`btn btn-ghost btn-sm btn-icon ${view === 'table' ? 'active' : ''}`} onClick={() => setView('table')}>☰</button>
        </div>
      </div>

      {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

      <div className="filter-bar mb-6">
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em' }}>Status:</span>
          {STATUS_FILTERS.map(s => (
            <button
              key={s}
              className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
              onClick={() => setStatusFilter(s)}
            >{s}</button>
          ))}
          <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--text-muted)', letterSpacing: '0.1em', marginLeft: '16px' }}>Type:</span>
          {TYPE_FILTERS.map(t => (
            <button
              key={t}
              className={`filter-chip ${typeFilter === t ? 'active' : ''}`}
              onClick={() => setTypeFilter(t)}
            >{t}</button>
          ))}
        </div>
      </div>

      {loading ? <Spinner /> : tenancies.length === 0 ? (
        <EmptyState icon="📋" message="No tenancies found. Add your first tenancy." />
      ) : view === 'grid' ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, 360px)',
          gap: '24px',
        }}>
          {tenancies.map(ten => (
            <div key={ten.id} style={{ width: '360px', flexShrink: 0 }}>
              <Link
                to={`/tenancies/${ten.id}`}
                className="property-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  width: '360px',
                  overflow: 'hidden',
                  textDecoration: 'none',
                  minHeight: '420px',
                }}
              >
                {/* Card body */}
                <div
                  className="property-card-body"
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '16px' }}
                >
                  {/* Ref + Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexShrink: 0 }}>
                    <div className="property-card-ref" style={{ fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '55%', color: 'var(--gold)' }}>
                      {ten.tenancy_reference}
                    </div>
                    <Badge value={ten.status} />
                  </div>

                  {/* Type Badge */}
                  <div style={{ marginBottom: 8, flexShrink: 0 }}>
                    <Badge value={ten.tenancy_type} />
                  </div>

                  {/* Property */}
                  <div
                    className="property-card-title"
                    style={{ marginBottom: 4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', flexShrink: 0, lineHeight: '1.35', fontSize: '0.95rem' }}
                  >
                    {getPropertyTitle(ten.property_id)}
                  </div>

                  {/* Tenants */}
                  <div
                    className="property-card-address"
                    style={{ marginBottom: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flexShrink: 0, fontSize: '0.85rem' }}
                  >
                    👥 {getTenantName(ten.tenant_1_id)}
                    {ten.tenant_2_id && `, ${getTenantName(ten.tenant_2_id)}`}
                    {ten.tenant_3_id && `, ${getTenantName(ten.tenant_3_id)}`}
                    {ten.tenant_4_id && `, ${getTenantName(ten.tenant_4_id)}`}
                  </div>

                  {/* Dates */}
                  <div className="property-card-meta" style={{ flexShrink: 0, marginBottom: 10, fontSize: '0.85rem' }}>
                    <span>📅 {fmtDate(ten.start_date)}</span>
                    <span>-</span>
                    <span>{fmtDate(ten.end_date)}</span>
                  </div>

                  {/* Rent */}
                  <div style={{ marginBottom: 10, flexShrink: 0, lineHeight: '1.4' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rent</div>
                    <div style={{ fontSize: '1rem', color: 'var(--gold)', fontFamily: 'var(--font-display)' }}>
                      {fmtCurrency(ten.rent)} / {ten.rent_frequency}
                    </div>
                  </div>

                  {/* Spacer */}
                  <div style={{ flex: 1 }} />

                  {/* Footer */}
                  <div className="property-card-footer" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end', flexShrink: 0, gap: '6px' }}>
                    <button className="btn btn-ghost btn-sm" onClick={(e) => { e.preventDefault(); setEditTenancy(ten); }}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={(e) => { e.preventDefault(); setDeleteTenancy(ten); }} aria-label="Delete tenancy">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead><tr>
                <th>Ref</th><th>Property</th><th>Status</th><th>Type</th>
                <th>Primary Tenant</th><th>Rent</th><th>Start Date</th><th>End Date</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {tenancies.map(ten => (
                  <tr key={ten.id}>
                    <td><span className="text-gold text-sm">{ten.tenancy_reference}</span></td>
                    <td><Link to={`/tenancies/${ten.id}`}>{getPropertyTitle(ten.property_id)}</Link></td>
                    <td><Badge value={ten.status} /></td>
                    <td><Badge value={ten.tenancy_type} /></td>
                    <td className="text-muted">{getTenantName(ten.tenant_1_id)}</td>
                    <td>{fmtCurrency(ten.rent)} / {ten.rent_frequency}</td>
                    <td className="text-muted">{fmtDate(ten.start_date)}</td>
                    <td className="text-muted">{fmtDate(ten.end_date)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditTenancy(ten)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteTenancy(ten)} aria-label="Delete tenancy">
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

      {showForm && (
        <TenancyForm
          key="new"
          properties={properties.map(p => ({ id: p.id, label: p.title }))}
          tenants={tenantsList.map(t => ({ id: t.id, label: t.username }))}
          onSave={handleCreate}
          onClose={() => setShowForm(false)}
        />
      )}
      {editTenancy && (
        <TenancyForm
          key={editTenancy.id}
          initial={{
            ...editTenancy,
            rent: String(editTenancy.rent),
            management_fee: editTenancy.management_fee ? String(editTenancy.management_fee) : '',
            let_fee: editTenancy.let_fee ? String(editTenancy.let_fee) : '',
            deposit: editTenancy.deposit ? String(editTenancy.deposit) : '',
            rent_due_date: String(editTenancy.rent_due_date),
            term_months: String(editTenancy.term_months),
          } as any}
          properties={properties.map(p => ({ id: p.id, label: p.title }))}
          tenants={tenantsList.map(t => ({ id: t.id, label: t.username }))}
          onSave={handleUpdate}
          onClose={() => setEditTenancy(null)}
        />
      )}
      {deleteTenancy && (
        <ConfirmDialog
          message={`Delete tenancy ${deleteTenancy.tenancy_reference}? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTenancy(null)}
        />
      )}
    </AppShell>
  );
};
