import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner } from '../components/ui';
import { contractorApi } from '../services/contractorApi';
import type { Contractor } from '../types';

const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB');

type Tab = 'overview';

export const ContractorDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [contractor, setContractor] = useState<Contractor | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    contractorApi.getOne(id)
      .then((r: any) => {
        setContractor(r.data || null);
      })
      .catch((e: any) => {
        setError(e.message || 'Failed to load contractor');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <AppShell><Spinner /></AppShell>;
  if (error || !contractor) {
    return (
      <AppShell>
        <div className="page">
          <div className="alert alert-error">{error || 'Contractor not found'}</div>
          <Link to="/contractors" className="btn btn-ghost">← Back to Contractors</Link>
        </div>
      </AppShell>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
  ];

  return (
    <AppShell pageTitle={`${contractor.first_name} ${contractor.last_name}`}>
      <Link to="/contractors" className="back-link">← Back to Contractors</Link>

      <div className="card mb-6" style={{ borderColor: 'var(--border-2)' }}>
        <div style={{ padding: '28px 28px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: 6 }}>
              Contractor
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, marginBottom: 6 }}>
              {contractor.first_name} {contractor.last_name}
            </h2>
            <div style={{ color: 'var(--muted-2)', fontSize: '0.9rem', marginBottom: 12 }}>
              {contractor.email || '—'} • {contractor.phone || '—'}
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--muted-2)' }}>
              <span>Contact #{contractor.contact_number}</span>
              <span>Created {fmtDate(contractor.created_at)}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Badge value="Contractor" />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 300, color: 'var(--white)', marginTop: 8 }}>
              {contractor.contact_number}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--muted-2)' }}>Contractor ID</div>
          </div>
        </div>
      </div>

      <div className="tabs">
        {tabs.map(tab => (
          <button
            key={tab.key}
            className={`tab-btn ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <>
            <div className="form-grid">
              <div className="card">
                <div className="card-header"><span className="card-title">Contractor Information</span></div>
                <div className="card-body">
                  <div className="detail-row"><span className="detail-label">Contact Number</span><span className="detail-value"><Badge value={contractor.contact_number} /></span></div>
                  <div className="detail-row"><span className="detail-label">First Name</span><span className="detail-value">{contractor.first_name}</span></div>
                  <div className="detail-row"><span className="detail-label">Last Name</span><span className="detail-value">{contractor.last_name}</span></div>
                  <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{contractor.email || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{contractor.phone || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Company</span><span className="detail-value">{contractor.organization_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Description</span><span className="detail-value">{contractor.description || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{fmtDate(contractor.created_at)}</span></div>
                  <div className="detail-row"><span className="detail-label">Updated</span><span className="detail-value">{fmtDate(contractor.updated_at)}</span></div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Bank Details</span></div>
                <div className="card-body">
                  <div className="detail-row"><span className="detail-label">Account Holder</span><span className="detail-value">{contractor.account_holder_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Bank Name</span><span className="detail-value">{contractor.bank_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Sort Code</span><span className="detail-value">{contractor.sort_code || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Account Number</span><span className="detail-value">{contractor.account_number || '—'}</span></div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Address</span></div>
                <div className="card-body">
                  <div className="detail-row"><span className="detail-label">Address Line 1</span><span className="detail-value">{contractor.address_line1 || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Address Line 2</span><span className="detail-value">{contractor.address_line2 || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{contractor.city || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">County</span><span className="detail-value">{contractor.county || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Postcode</span><span className="detail-value">{contractor.postcode || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{contractor.country || '—'}</span></div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppShell>
  );
};