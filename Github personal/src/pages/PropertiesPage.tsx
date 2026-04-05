import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, EmptyState, ConfirmDialog } from '../components/ui';
import { PropertyForm } from '../components/forms/PropertyForm';
import { propertiesApi, mediaApi } from '../services/api';
import { Trash2 } from 'lucide-react';
import type { Property } from '../types';

const fmt = (n?: number) => n != null ? `£${n.toLocaleString('en-GB')}` : '—';
const STATUS_FILTERS = [
  'All',
  'Available',
  'Completed',
  'FallenThrough',
  'LetOffMarket',
  'LetAgreed',
  'UnderOffer',
  'Sold',
  'Let',
];

export const PropertiesPage: React.FC = () => {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editProp, setEditProp] = useState<Property | null>(null);
  const [deleteProp, setDeleteProp] = useState<Property | null>(null);
  const [view, setView] = useState<'grid' | 'table'>('grid');
  const [propertyPhotos, setPropertyPhotos] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const params: any = {};
    if (statusFilter !== 'All') params.status = statusFilter;
    if (search.trim()) params.search = search.trim();

    propertiesApi.getAll(params)
      .then(async r => {
        const props = r.data || [];
        setProperties(props);

        const photoMap: Record<string, string> = {};
        await Promise.all(props.map(async (p: Property) => {
          try {
            const mediaRes = await mediaApi.getAll(p.id);
            const photos = (mediaRes.data || []).filter(m => m.media_type === 'Photo');
            if (photos.length === 0) return;
            const primary = photos.find(m => m.display_order === 0) || photos[0];
            if (primary) photoMap[p.id] = primary.file_url;
          } catch {
            // ignore media fetch failures for a single property
          }
        }));

        setPropertyPhotos(photoMap);
        setLoading(false);
      })
      .catch(e => {
        setError(e?.message || 'Failed to load properties');
        setLoading(false);
      });
  }, [statusFilter, search]);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async (data: Partial<Property>) => {
    await propertiesApi.create(data);
    load();
  };

  const handleUpdate = async (data: Partial<Property>) => {
    await propertiesApi.update(editProp!.id, data);
    setEditProp(null);
    load();
  };

  const handleDelete = async () => {
    await propertiesApi.remove(deleteProp!.id);
    setDeleteProp(null);
    load();
  };

  return (
    <AppShell
      pageTitle="Properties"
      headerRight={
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Property</button>
      }
    >
      {/* Filters */}
      <div className="search-bar">
        <input
          placeholder="Search properties…"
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
        {STATUS_FILTERS.map(s => (
          <button
            key={s}
            className={`filter-chip ${statusFilter === s ? 'active' : ''}`}
            onClick={() => setStatusFilter(s)}
          >{s}</button>
        ))}
      </div>

      {loading ? <Spinner /> : properties.length === 0 ? (
        <EmptyState icon="🏠" message="No properties found. Add your first property." />
      ) : view === 'grid' ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, 360px)',
          gap: '24px',
        }}>
          {properties.map(p => (
            <div key={p.id} style={{ width: '360px', flexShrink: 0 }}>
              <Link
                to={`/properties/${p.id}`}
                className="property-card"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  width: '360px',
                  height: '500px',
                  overflow: 'hidden',
                  textDecoration: 'none',
                }}
              >
                {/* Fixed-height image */}
                <div style={{ width: '360px', height: '220px', flexShrink: 0, overflow: 'hidden', position: 'relative' }}>
                  {propertyPhotos[p.id] ? (
                    <img
                      src={propertyPhotos[p.id]}
                      alt={`${p.title} photo`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-2)', fontSize: '2rem' }}>
                      🏠
                    </div>
                  )}
                </div>

                {/* Card body — fixed height, no overflow */}
                <div
                  className="property-card-body"
                  style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '16px' }}
                >
                  {/* Ref + Badge */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, flexShrink: 0 }}>
                    <div className="property-card-ref" style={{ fontSize: '0.7rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '55%' }}>
                      {p.property_reference}
                    </div>
                    <Badge value={p.status} />
                  </div>

                  {/* Title */}
                  <div
                    className="property-card-title"
                    style={{ marginBottom: 4, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', flexShrink: 0, lineHeight: '1.35' }}
                  >
                    {p.title}
                  </div>

                  {/* Address */}
                  <div
                    className="property-card-address"
                    style={{ marginBottom: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    {[p.line1, p.city, p.postcode].filter(Boolean).join(', ')}
                  </div>

                  {/* Meta */}
                  <div className="property-card-meta" style={{ flexShrink: 0, marginBottom: 10 }}>
                    <span>🛏 {p.bedrooms}</span>
                    <span>🚿 {p.bathrooms}</span>
                    <span>🪑 {p.receptions}</span>
                    <span>{p.property_type}</span>
                  </div>

                  {/* Spacer */}
                  <div style={{ flex: 1 }} />

                  {/* Footer — always at bottom */}
                  <div className="property-card-footer" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexShrink: 0 }}>
                    <div>
                      <span className="property-price">{fmt(p.listed_price)}</span>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>{p.tenure}</div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button className="btn btn-ghost btn-sm" onClick={(e) => { e.preventDefault(); setEditProp(p); }}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={(e) => { e.preventDefault(); setDeleteProp(p); }} aria-label="Delete property">
                        <Trash2 size={16} />
                      </button>
                    </div>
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
                <th>Ref</th><th>Title</th><th>Location</th><th>Type</th>
                <th>Beds</th><th>Price</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {properties.map(p => (
                  <tr key={p.id}>
                    <td><span className="text-gold text-sm">{p.property_reference}</span></td>
                    <td><Link to={`/properties/${p.id}`}>{p.title}</Link></td>
                    <td className="text-muted">{[p.city, p.postcode].filter(Boolean).join(', ')}</td>
                    <td className="text-muted">{p.property_type}</td>
                    <td className="text-muted">{p.bedrooms}</td>
                    <td>{fmt(p.listed_price)}</td>
                    <td><Badge value={p.status} /></td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditProp(p)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => setDeleteProp(p)} aria-label="Delete property">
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

      {showForm && <PropertyForm key="new" onSave={handleCreate} onClose={() => setShowForm(false)} />}
      {editProp && (
        <PropertyForm key={editProp.id} initial={editProp} onSave={handleUpdate} onClose={() => setEditProp(null)} />
      )}
      {deleteProp && (
        <ConfirmDialog
          message={`Delete "${deleteProp.title}"? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteProp(null)}
        />
      )}
    </AppShell>
  );
};