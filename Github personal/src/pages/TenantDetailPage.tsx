import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, ConfirmDialog, EmptyState } from '../components/ui';
import { TenantForm } from '../components/forms/TenantForm';
import { tenantsApi } from '../services/api';
import { tenantApi } from '../services/tenantApi';
import { tenancyApi } from '../services/tenancyApi';
import { Modal } from '../components/ui';
import { Trash2 } from 'lucide-react';
import type { Tenant, Tenancy } from '../types';

const fmtDate = (d?: string) => d ? new Date(d).toLocaleDateString('en-GB') : '—';
const fmtCurrency = (n?: number) => n != null ? `£${n.toLocaleString('en-GB')}` : '—';

type Tab = 'overview' | 'notes' | 'documents' | 'tenancy_agreement' | 'guarantor' | 'special_instructions';

type TenantNote = {
  id: string;
  tenant_id: string;
  note: string;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export const TenantDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [deleteTenant, setDeleteTenant] = useState<Tenant | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [tenancies, setTenancies] = useState<Tenancy[]>([]);
  const [tenanciesLoading, setTenanciesLoading] = useState(false);
  const [notes, setNotes] = useState<TenantNote[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [showAddNote, setShowAddNote] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [noteError, setNoteError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    tenantsApi.getOne(id)
      .then(r => {
        setTenant(r.data || null);
      })
      .catch(e => {
        setError(e.message || 'Failed to load tenant');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!id) return;
    setTenanciesLoading(true);
    tenancyApi.getAll({ tenant_id: id })
      .then(r => setTenancies(r.data || []))
      .catch(() => setTenancies([]))
      .finally(() => setTenanciesLoading(false));
  }, [id]);

  const handleSave = async (data: Partial<Tenant>) => {
    if (editingTenant) {
      await tenantsApi.update(editingTenant.id, data);
      setEditingTenant(null);
      load();
    }
  };

  const handleDelete = async () => {
    if (deleteTenant) {
      await tenantsApi.remove(deleteTenant.id);
      setDeleteTenant(null);
      navigate('/tenants');
    }
  };

  // Load notes
  const loadNotes = useCallback(() => {
    if (!id) return;
    setNotesLoading(true);
    tenantApi.getNotes(id)
      .then(r => setNotes(r.data || []))
      .catch(() => setNotes([]))
      .finally(() => setNotesLoading(false));
  }, [id]);

  useEffect(() => {
    if (activeTab === 'notes') loadNotes();
  }, [activeTab, loadNotes]);

  const handleAddNote = async () => {
    setNoteError(null);
    if (!noteText.trim()) {
      setNoteError('Note cannot be empty');
      return;
    }
    try {
      await tenantApi.addNote(id!, { note: noteText, created_by: tenant!.username });
      setShowAddNote(false);
      setNoteText('');
      loadNotes();
    } catch (e: any) {
      setNoteError(e.message || 'Failed to add note');
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    await tenantApi.removeNote(id!, noteId);
    loadNotes();
  };

  if (loading) return <AppShell><Spinner /></AppShell>;
  if (error || !tenant) {
    return (
      <AppShell>
        <div className="page">
          <div className="alert alert-error">{error || 'Tenant not found'}</div>
          <Link to="/tenants" className="btn btn-ghost">← Back to Tenants</Link>
        </div>
      </AppShell>
    );
  }

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'notes', label: 'Notes' },
    { key: 'documents', label: 'Documents' },
    { key: 'tenancy_agreement', label: 'Tenancy Agreement' },
    { key: 'guarantor', label: 'Guarantor' },
    { key: 'special_instructions', label: 'Special Instructions' },
  ];

  return (
    <AppShell pageTitle={tenant.username}>
      <Link to="/tenants" className="back-link">← Back to Tenants</Link>

      <div className="card mb-6" style={{ borderColor: 'var(--border-2)' }}>
        <div style={{ padding: '28px 28px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: 6 }}>
              {tenant.tenant_type || 'Private'}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, marginBottom: 6 }}>
              {tenant.username}
            </h2>
            <div style={{ color: 'var(--muted-2)', fontSize: '0.9rem', marginBottom: 12 }}>
              {tenant.username}
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--muted-2)' }}>
              <span>Created {fmtDate(tenant.created_at)}</span>
              <span>{tenant.tenant_type || 'Private'}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Badge value={tenant.tenant_type || 'Private'} />
            <div style={{ fontSize: '0.8rem', color: 'var(--muted-2)', marginTop: 12 }}>Tenant Record</div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '16px', justifyContent: 'flex-end' }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => setEditingTenant({ ...tenant, checks: tenant.checks ? [...tenant.checks] : [] })}
              >
                Edit
              </button>
              <button
                className="btn btn-danger btn-sm"
                onClick={() => setDeleteTenant(tenant)}
                aria-label="Delete tenant record"
              >
                <Trash2 size={16} />
              </button>
            </div>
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
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '24px' }}>

            {/* Tenant Information Card — full width so emails are never cut off */}
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-header"><span className="card-title">Tenant Information</span></div>
              <div className="card-body">
                <div className="detail-row"><span className="detail-label">Username</span><span className="detail-value">{tenant.username || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Contact Name</span><span className="detail-value">{tenant.contact_name || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Tenant Type</span><span className="detail-value"><Badge value={tenant.tenant_type || 'Private'} /></span></div>
                <div className="detail-row"><span className="detail-label">Title</span><span className="detail-value">{tenant.title || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Primary Email</span><span className="detail-value">{tenant.email || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Secondary Email 1</span><span className="detail-value">{tenant.email_2 || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Secondary Email 2</span><span className="detail-value">{tenant.email_3 || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Secondary Email 3</span><span className="detail-value">{tenant.email_4 || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Contact Number</span><span className="detail-value">{tenant.phone || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Date of Birth</span><span className="detail-value">{tenant.date_of_birth ? fmtDate(tenant.date_of_birth) : '—'}</span></div>
                <div className="detail-row"><span className="detail-label">NI Number</span><span className="detail-value">{tenant.ni_number || '—'}</span></div>
                <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{fmtDate(tenant.created_at)}</span></div>
              </div>
            </div>

            {/* Bank Details Card */}
            <div className="card">
              <div className="card-header"><span className="card-title">Bank Details</span></div>
              <div className="card-body">
                {tenant.bank_details && tenant.bank_details.length > 0 ? (
                  <>
                    {tenant.bank_details.map((bd, idx) => (
                      <div key={idx}>
                        {idx > 0 && <hr style={{ margin: '12px 0', borderColor: 'var(--border-1)' }} />}
                        <div className="detail-row"><span className="detail-label">Account Holder</span><span className="detail-value">{bd.account_holder_name || '—'}</span></div>
                        <div className="detail-row"><span className="detail-label">Bank Name</span><span className="detail-value">{bd.bank_name || '—'}</span></div>
                        <div className="detail-row"><span className="detail-label">Sort Code</span><span className="detail-value">{bd.sort_code || '—'}</span></div>
                        <div className="detail-row"><span className="detail-label">Account Number</span><span className="detail-value">{bd.account_number || '—'}</span></div>
                      </div>
                    ))}
                  </>
                ) : (
                  <EmptyState message="No bank details added." />
                )}
              </div>
            </div>

            {/* Address Card */}
            <div className="card">
              <div className="card-header"><span className="card-title">Address</span></div>
              <div className="card-body">
                {tenant.addresses && tenant.addresses.length > 0 ? (
                  <>
                    {tenant.addresses.map((addr, idx) => (
                      <div key={idx}>
                        {idx > 0 && <hr style={{ margin: '12px 0', borderColor: 'var(--border-1)' }} />}
                        {addr.company_or_flat && <div className="detail-row"><span className="detail-label">Company/Flat</span><span className="detail-value">{addr.company_or_flat}</span></div>}
                        {addr.door_number && <div className="detail-row"><span className="detail-label">Door Number</span><span className="detail-value">{addr.door_number}</span></div>}
                        <div className="detail-row"><span className="detail-label">Address Line 1</span><span className="detail-value">{addr.address_line1 || '—'}</span></div>
                        {addr.address_line2 && <div className="detail-row"><span className="detail-label">Address Line 2</span><span className="detail-value">{addr.address_line2}</span></div>}
                        {addr.area_name && <div className="detail-row"><span className="detail-label">Area</span><span className="detail-value">{addr.area_name}</span></div>}
                        <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{addr.city || '—'}</span></div>
                        <div className="detail-row"><span className="detail-label">Postcode</span><span className="detail-value">{addr.postcode || '—'}</span></div>
                      </div>
                    ))}
                  </>
                ) : (
                  <EmptyState message="No address added." />
                )}
              </div>
            </div>

            {/* Tenant Checks Card */}
            <div className="card">
              <div className="card-header"><span className="card-title">Verification Checks</span></div>
              <div className="card-body">
                {[
                  { label: 'Tenant ID Check', type: 'ID_CHECK' },
                  { label: 'Proof of Address (within last 3 months)', type: 'PROOF_OF_ADDRESS' },
                  { label: 'Passport Check', type: 'PASSPORT' },
                  { label: 'Proof of Income', type: 'PROOF_OF_INCOME' },
                  { label: 'Bank Statement', type: 'BANK_STATEMENT' },
                  { label: 'Reference', type: 'REFERENCES' },
                  { label: 'Credit Check', type: 'CREDIT_CHECK' },
                ].map(({ label, type }) => (
                  <div key={type} className="detail-row">
                    <span className="detail-label">{label}</span>
                    <span className="detail-value" style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Badge value={tenant.checks?.some(c => c.check_type === type) ? 'Yes' : 'No'} />
                    </span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {activeTab === 'notes' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Notes</span>
              <button className="btn btn-primary btn-sm" onClick={() => setShowAddNote(true)}>+ Add Note</button>
            </div>
            {notesLoading ? (
              <Spinner />
            ) : notes.length === 0 ? (
              <EmptyState message="No notes added yet." />
            ) : (
              <div className="notes-list">
                {notes.map(n => (
                  <div key={n.id} className="note-card">
                    <div className="note-meta">
                      <span className="note-author">{n.created_by}</span>
                      <span className="note-date">{fmtDate(n.created_at)}</span>
                      <button className="btn btn-danger btn-xs" style={{ float: 'right' }} onClick={() => handleDeleteNote(n.id)}>Delete</button>
                    </div>
                    <div className="note-body">{n.note}</div>
                  </div>
                ))}
              </div>
            )}
            {showAddNote && (
              <Modal title="Add Note" onClose={() => setShowAddNote(false)}>
                <div className="form-group">
                  <label>Note</label>
                  <textarea value={noteText} onChange={e => setNoteText(e.target.value)} rows={5} />
                  {noteError && <div className="alert alert-error">{noteError}</div>}
                </div>
                <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                  <button className="btn btn-ghost" onClick={() => setShowAddNote(false)}>Cancel</button>
                  <button className="btn btn-primary" onClick={handleAddNote}>Add Note</button>
                </div>
              </Modal>
            )}
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Documents</span>
              <button className="btn btn-primary btn-sm">+ Add Document</button>
            </div>
            <EmptyState message="No documents uploaded yet." />
          </div>
        )}

        {activeTab === 'tenancy_agreement' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Tenancies</span>
            </div>
            {tenanciesLoading ? (
              <Spinner />
            ) : tenancies.length === 0 ? (
              <EmptyState message="No tenancies found for this tenant." />
            ) : (
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Reference</th>
                      <th>Property</th>
                      <th>Type</th>
                      <th>Start</th>
                      <th>End</th>
                      <th>Rent</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {tenancies.map(t => (
                      <tr key={t.id}>
                        <td>
                          <Link className="property-link" to={`/tenancies/${t.id}`}>
                            {t.tenancy_reference}
                          </Link>
                        </td>
                        <td>
                          <Link className="property-link" to={`/properties/${t.property_id}`}>
                            {t.property_id}
                          </Link>
                        </td>
                        <td>{t.tenancy_type}</td>
                        <td>{fmtDate(t.start_date)}</td>
                        <td>{fmtDate(t.end_date)}</td>
                        <td>{fmtCurrency(t.rent)}</td>
                        <td><Badge value={t.status} /></td>
                        <td>
                          <Link className="btn btn-ghost btn-sm" to={`/tenancies/${t.id}`}>View</Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'guarantor' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Guarantor</span>
              <button className="btn btn-primary btn-sm">+ Add Guarantor</button>
            </div>
            <EmptyState message="No guarantor information added yet." />
          </div>
        )}

        {activeTab === 'special_instructions' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Special Instructions</span>
            </div>
            {(tenant.special_instruction_1 || tenant.special_instruction_2) ? (
              <div className="card">
                <div className="card-body">
                  {tenant.special_instruction_1 && (
                    <div className="detail-row">
                      <span className="detail-label">Instruction 1</span>
                      <span className="detail-value">{tenant.special_instruction_1}</span>
                    </div>
                  )}
                  {tenant.special_instruction_2 && (
                    <div className="detail-row">
                      <span className="detail-label">Instruction 2</span>
                      <span className="detail-value">{tenant.special_instruction_2}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <EmptyState message="No special instructions added." />
            )}
          </div>
        )}
      </div>

      {editingTenant && (
        <TenantForm
          initial={editingTenant}
          onSave={handleSave}
          onClose={() => setEditingTenant(null)}
        />
      )}

      {deleteTenant && (
        <ConfirmDialog
          message={`Are you sure you want to delete ${deleteTenant.username}? This action cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTenant(null)}
        />
      )}
    </AppShell>
  );
};