import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, Modal, EmptyState } from '../components/ui';
import { contactsApi } from '../services/api';
import { tenancyApi } from '../services/tenancyApi';
import type { Contact, Tenancy } from '../types';

const fmtDate = (d: string) => new Date(d).toLocaleDateString('en-GB');
const fmtDT = (d: string) => new Date(d).toLocaleString('en-GB');

type Tab = 'overview' | 'linked_properties' | 'notes' | 'documents' | 'tenancy_agreements';

export const ContactDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [contact, setContact] = useState<Contact | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [error, setError] = useState<string | null>(null);
  const [tenancies, setTenancies] = useState<Tenancy[]>([]);
  const [tenanciesLoading, setTenanciesLoading] = useState(false);

  // Form states for adding items
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [showDocForm, setShowDocForm] = useState(false);
  const [showLinkPropertyForm, setShowLinkPropertyForm] = useState(false);
  const [propertyToLink, setPropertyToLink] = useState('');
  const [propertyRole, setPropertyRole] = useState<'Owner' | 'Tenant' | 'Buyer'>('Owner');
  const [linkError, setLinkError] = useState<string | null>(null);
  const [noteText, setNoteText] = useState('');
  const [docForm, setDocForm] = useState({ document_name: '', document_url: '', document_type: '' });

  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    setError(null);
    contactsApi.getOne(id)
      .then(r => {
        setContact(r.data || null);
      })
      .catch(e => {
        setError(e.message || 'Failed to load contact');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible' && id) load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [id, load]);

  // Load tenancies for all owner-linked properties
  useEffect(() => {
    if (!contact) return;
    const ownerPropertyIds = (contact.linked_properties || [])
      .filter(p => p.role === 'Owner')
      .map(p => p.property_id);
    if (ownerPropertyIds.length === 0) { setTenancies([]); return; }
    setTenanciesLoading(true);
    Promise.all(ownerPropertyIds.map(pid => tenancyApi.getAll({ property_id: pid })))
      .then(results => setTenancies(results.flatMap(r => r.data || [])))
      .catch(() => setTenancies([]))
      .finally(() => setTenanciesLoading(false));
  }, [contact]);

  const addNote = async () => {
    if (!contact || !noteText.trim()) return;
    await contactsApi.addNote(contact.id, { note_text: noteText });
    setShowNoteForm(false);
    setNoteText('');
    load();
  };

  const addDocument = async () => {
    if (!contact || !docForm.document_name || !docForm.document_url) return;
    await contactsApi.addDocument(contact.id, docForm);
    setShowDocForm(false);
    setDocForm({ document_name: '', document_url: '', document_type: '' });
    load();
  };

  const linkProperty = async () => {
    if (!contact || !propertyToLink) {
      setLinkError('Property ID is required');
      return;
    }

    try {
      setLinkError(null);
      await contactsApi.linkProperty(contact.id, { property_id: propertyToLink, role: propertyRole });
      setShowLinkPropertyForm(false);
      setPropertyToLink('');
      setPropertyRole('Owner');
      load();
    } catch (err) {
      setLinkError((err as Error).message || 'Failed to link property');
    }
  };

  if (loading) return <AppShell><Spinner /></AppShell>;
  if (error || !contact) {
    return (
      <AppShell>
        <div className="page">
          <div className="alert alert-error">{error || 'Contact not found'}</div>
          <Link to="/contacts" className="btn btn-ghost">← Back to Contacts</Link>
        </div>
      </AppShell>
    );
  }

  const linkedProperties = contact.linked_properties || [];
  const ownerProperties = linkedProperties.filter(p => p.role === 'Owner');

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'linked_properties', label: 'Linked Properties', count: linkedProperties.length },
    { key: 'notes', label: 'Notes', count: contact.notes?.length },
    { key: 'documents', label: 'Documents', count: contact.documents?.length },
    { key: 'tenancy_agreements', label: 'Tenancy Agreements', count: tenancies.length },
  ];

  return (
    <AppShell pageTitle={contact.full_name || contact.organization_name}>
      <Link to="/contacts" className="back-link">← Back to Owners</Link>

      <div className="card mb-6" style={{ borderColor: 'var(--border-2)' }}>
        <div style={{ padding: '28px 28px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: 6 }}>
              {contact.contact_type}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, marginBottom: 6 }}>
              {contact.full_name}
            </h2>
            <div style={{ color: 'var(--muted-2)', fontSize: '0.9rem', marginBottom: 12 }}>
              {contact.email || '—'} • {contact.phone || '—'}
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--muted-2)' }}>
              <span>Created {fmtDate(contact.created_at)}</span>
              <span>{contact.contact_type}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Badge value={contact.contact_type} />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 300, color: 'var(--white)', marginTop: 8 }} />
            <div style={{ fontSize: '0.8rem', color: 'var(--muted-2)' }}>CRM Contact</div>
            {ownerProperties.length > 0 ? (
              <div style={{ marginTop: 12, fontSize: '0.85rem' }}>
                <div style={{ fontWeight: 600 }}>Owner of {ownerProperties.length} property(ies)</div>
                <div style={{ color: 'var(--muted-2)' }}>
                  {ownerProperties.slice(0, 2).map(p => p.property_reference || p.title).join(', ')}
                  {ownerProperties.length > 2 ? ` +${ownerProperties.length - 2} more` : ''}
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 12, fontSize: '0.85rem', color: 'var(--muted-2)' }}>No owned property assigned</div>
            )}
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
            {tab.label} {tab.count !== undefined && `(${tab.count})`}
          </button>
        ))}
      </div>

      <div className="tab-content">
        {activeTab === 'overview' && (
          <>
            <div className="form-grid">
              <div className="card">
                <div className="card-header"><span className="card-title">Contact Information</span></div>
                <div className="card-body">
                  <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value">{contact.full_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{contact.email || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{contact.phone || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Contact Type</span><span className="detail-value"><Badge value={contact.contact_type} /></span></div>
                  <div className="detail-row"><span className="detail-label">Organization</span><span className="detail-value">{contact.organization_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Landlord ID check</span><span className="detail-value">{contact.landlord_id_check ? 'Yes' : 'No'}</span></div>
                  <div className="detail-row"><span className="detail-label">Proof of address</span><span className="detail-value">{contact.proof_of_address ? 'Yes' : 'No'}</span></div>
                  <div className="detail-row"><span className="detail-label">Passport</span><span className="detail-value">{contact.passport ? 'Yes' : 'No'}</span></div>
                  <div className="detail-row"><span className="detail-label">Landlord agreement</span><span className="detail-value">{contact.landlord_agreement ? 'Yes' : 'No'}</span></div>
                  <div className="detail-row"><span className="detail-label">Created</span><span className="detail-value">{fmtDate(contact.created_at)}</span></div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Bank Details</span></div>
                <div className="card-body">
                  <div className="detail-row"><span className="detail-label">Account Holder</span><span className="detail-value">{contact.account_holder_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Bank Name</span><span className="detail-value">{contact.bank_name || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Sort Code</span><span className="detail-value">{contact.sort_code || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Account Number</span><span className="detail-value">{contact.account_number || '—'}</span></div>
                </div>
              </div>

              <div className="card">
                <div className="card-header"><span className="card-title">Address</span></div>
                <div className="card-body">
                  <div className="detail-row"><span className="detail-label">Line 1</span><span className="detail-value">{contact.line1 || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Line 2</span><span className="detail-value">{contact.line2 || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{contact.city || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Postcode</span><span className="detail-value">{contact.postcode || '—'}</span></div>
                  <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{contact.country || '—'}</span></div>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'linked_properties' && (
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="card-title">Linked Properties</span>
              <button className="btn btn-primary btn-sm" onClick={() => setShowLinkPropertyForm(true)}>+ Link Property</button>
            </div>
            <div className="card-body">
              {linkedProperties.length === 0 ? (
                <EmptyState message="No linked properties added yet." />
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Title</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Price</th>
                        <th>Location</th>
                      </tr>
                    </thead>
                    <tbody>
                      {linkedProperties.map(prop => (
                        <tr key={prop.property_id}>
                          <td>
                            {prop.property_id ? (
                              <Link className="property-link" to={`/properties/${prop.property_id}`}>
                                {prop.property_reference || '—'}
                              </Link>
                            ) : prop.property_reference || '—'}
                          </td>
                          <td>
                            {prop.property_id ? (
                              <Link className="property-link" to={`/properties/${prop.property_id}`}>
                                {prop.title || '—'}
                              </Link>
                            ) : prop.title || '—'}
                          </td>
                          <td>{prop.role}</td>
                          <td><Badge value={prop.status || '—'} /></td>
                          <td>{prop.listed_price != null ? `£${prop.listed_price.toLocaleString('en-GB')}` : '—'}</td>
                          <td>{[prop.line1, prop.city, prop.postcode].filter(Boolean).join(', ') || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Notes</span>
              <button className="btn btn-primary btn-sm" onClick={() => setShowNoteForm(true)}>+ Add Note</button>
            </div>
            {contact.notes?.length === 0 ? (
              <EmptyState message="No notes added yet." />
            ) : (
              <div className="notes-list">
                {contact.notes?.map(note => (
                  <div key={note.id} className="note-item">
                    <div className="note-meta">
                      <span>{fmtDT(note.created_at)}</span>
                      {note.created_by && <span>by {note.created_by}</span>}
                    </div>
                    <p>{note.note_text}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="section">
            <div className="section-header">
              <span className="section-title">Documents</span>
              <button className="btn btn-primary btn-sm" onClick={() => setShowDocForm(true)}>+ Add Document</button>
            </div>
            {contact.documents?.length === 0 ? (
              <EmptyState message="No documents uploaded yet." />
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Uploaded</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contact.documents?.map(doc => (
                      <tr key={doc.id}>
                        <td>{doc.document_name}</td>
                        <td>{doc.document_type || '—'}</td>
                        <td>{fmtDate(doc.uploaded_at)}</td>
                        <td>
                          <a href={doc.document_url} target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                            View
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'tenancy_agreements' && (
          <div className="card" style={{ marginTop: 16 }}>
            <div className="card-header">
              <span className="card-title">Tenancies</span>
            </div>
            <div className="card-body">
              {tenanciesLoading ? (
                <Spinner />
              ) : tenancies.length === 0 ? (
                <EmptyState message="No tenancies found for this owner's properties." />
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
                              {linkedProperties.find(p => p.property_id === t.property_id)?.property_reference || t.property_id}
                            </Link>
                          </td>
                          <td>{t.tenancy_type}</td>
                          <td>{t.start_date ? fmtDate(t.start_date) : '—'}</td>
                          <td>{t.end_date ? fmtDate(t.end_date) : '—'}</td>
                          <td>{t.rent != null ? `£${t.rent.toLocaleString('en-GB')}` : '—'}</td>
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
          </div>
        )}

        {/* Note Form Modal */}
        {showNoteForm && (
          <Modal
            title="Add Note"
            onClose={() => setShowNoteForm(false)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setShowNoteForm(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={addNote}>Add Note</button>
              </>
            }
          >
            <textarea
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder="Enter note text..."
              rows={4}
              style={{ width: '100%' }}
            />
          </Modal>
        )}

        {/* Document Form Modal */}
        {showDocForm && (
          <Modal
            title="Add Document"
            onClose={() => setShowDocForm(false)}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => setShowDocForm(false)}>Cancel</button>
                <button className="btn btn-primary" onClick={addDocument}>Add Document</button>
              </>
            }
          >
            <div className="form-grid">
              <div className="form-group form-full">
                <label>Document Name *</label>
                <input
                  value={docForm.document_name}
                  onChange={e => setDocForm(f => ({ ...f, document_name: e.target.value }))}
                  placeholder="e.g. ID Document.pdf"
                />
              </div>
              <div className="form-group form-full">
                <label>Document URL *</label>
                <input
                  value={docForm.document_url}
                  onChange={e => setDocForm(f => ({ ...f, document_url: e.target.value }))}
                  placeholder="https://cdn.example.com/docs/file.pdf"
                />
              </div>
              <div className="form-group">
                <label>Document Type</label>
                <input
                  value={docForm.document_type}
                  onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value }))}
                  placeholder="PDF, DOCX, etc."
                />
              </div>
            </div>
          </Modal>
        )}

        {/* Link Property Modal */}
        {showLinkPropertyForm && (
          <Modal
            title="Link Property"
            onClose={() => { setShowLinkPropertyForm(false); setLinkError(null); }}
            footer={
              <>
                <button className="btn btn-ghost" onClick={() => { setShowLinkPropertyForm(false); setLinkError(null); }}>Cancel</button>
                <button className="btn btn-primary" onClick={linkProperty}>Link Property</button>
              </>
            }
          >
            <div className="form-grid">
              <div className="form-group form-full">
                <label>Property ID *</label>
                <input
                  value={propertyToLink}
                  onChange={e => setPropertyToLink(e.target.value)}
                  placeholder="e.g. 11111111-1111-1111-1111-111111111111"
                />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={propertyRole} onChange={e => setPropertyRole(e.target.value as 'Owner' | 'Tenant' | 'Buyer')}>
                  <option>Owner</option>
                  <option>Tenant</option>
                  <option>Buyer</option>
                </select>
              </div>
              {linkError && <div className="alert alert-error" style={{ marginTop: 8 }}>{linkError}</div>}
            </div>
          </Modal>
        )}
      </div>
    </AppShell>
  );
};