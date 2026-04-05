// Utility to download note as Word doc
function downloadNoteAsWord(note: TenancyNote) {
  // Create a simple Word-compatible HTML document
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${note.title}</title></head><body>` +
    `<h2>${note.title}</h2>` +
    `<div><strong>Type:</strong> ${note.note_type || 'General'}</div>` +
    `<div><strong>Date:</strong> ${fmtDT(note.created_at)}</div>` +
    `<div><strong>Created By:</strong> ${note.created_by || '–'}</div>` +
    `<hr/>` +
    note.note_text +
    `</body></html>`;
  const blob = new Blob([html], { type: 'application/msword' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${note.title.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'note'}.doc`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, EmptyState, ConfirmDialog, Modal } from '../components/ui';
import { TenancyForm } from '../components/forms/TenancyForm';
import { EditNoteModal } from '../components/forms/EditNoteModal';
import { tenancyApi } from '../services/tenancyApi';
import type { TenancyNote, TenancyDocument, TenancyCertificate, TenancyCommunication } from '../services/tenancyApi';
import { propertiesApi, tenantsApi, mediaApi, contactsApi } from '../services/api';
import { Trash2, ArrowLeft, Download } from 'lucide-react';
import type { Tenancy, Property, Tenant, Contact, Media } from '../types';

const fmtDate     = (d?: string) => d ? new Date(d).toLocaleDateString('en-GB') : '–';
const fmtDT       = (d?: string) => d ? new Date(d).toLocaleString('en-GB') : '–';
const fmtCurrency = (n?: number) => n != null ? `£${n.toLocaleString('en-GB')}` : '–';

type Tab = 'overview' | 'owner' | 'tenancy_agreement' | 'images' | 'documents' | 'notes' | 'certificates' | 'viewings';

// ── Note Detail Modal ─────────────────────────────────────────────────────────
const NoteDetailModal: React.FC<{
  note: TenancyNote;
  onClose: () => void;
}> = ({ note, onClose }) => (
  <Modal title={note.title} onClose={onClose} footer={
    <button className="btn btn-ghost" onClick={onClose}>Close</button>
  }>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <span style={{
          fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em',
          padding: '2px 10px', borderRadius: '4px',
          background: note.note_type === 'Action' ? 'rgba(239,68,68,0.15)' : 'rgba(99,102,241,0.15)',
          color: note.note_type === 'Action' ? '#ef4444' : '#818cf8',
        }}>
          {note.note_type || 'General'}
        </span>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {fmtDT(note.created_at)}{note.created_by ? ` · by ${note.created_by}` : ''}
        </span>
      </div>
      <div
        style={{ lineHeight: 1.8, fontSize: '0.93rem', color: 'var(--text-secondary)' }}
        dangerouslySetInnerHTML={{ __html: note.note_text }}
      />
    </div>
  </Modal>
);

// ── Main Page ─────────────────────────────────────────────────────────────────
export const TenancyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();

  // ── Core data ──────────────────────────────────────────────────────────────
  const [tenancy, setTenancy]   = useState<Tenancy | null>(null);
  const [property, setProperty] = useState<Property | null>(null);
  const [tenants, setTenants]   = useState<Record<string, Tenant>>({});
  const [owner, setOwner]       = useState<Contact | null>(null);
  const [media, setMedia]       = useState<Media[]>([]);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState<Tab>('overview');
  const [editMode, setEditMode] = useState(false);
  const [deleteTenancy, setDeleteTenancy] = useState(false);

  // ── Sub-resource state ─────────────────────────────────────────────────────
  const [notes, setNotes] = useState<TenancyNote[]>([]);
  const [docs, setDocs]   = useState<TenancyDocument[]>([]);
  const [certs, setCerts] = useState<TenancyCertificate[]>([]);
  const [comms, setComms] = useState<TenancyCommunication[]>([]);

  // ── Modal forms ────────────────────────────────────────────────────────────
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteForm, setNoteForm] = useState({ note_type: 'General', title: '', created_by: '' });
  const noteEditorRef = useRef<HTMLDivElement>(null);

  const [showDocForm, setShowDocForm] = useState(false);
  const [docForm, setDocForm] = useState({ document_name: '', document_url: '', document_type: '' });

  const [showCertForm, setShowCertForm] = useState(false);
  const [certForm, setCertForm] = useState({ cert_name: '', cert_type: '', cert_url: '', issue_date: '', expiry_date: '' });

  const [showCommForm, setShowCommForm] = useState(false);
  const [commForm, setCommForm] = useState({ from_name: '', to_name: '', subject: '', message: '', date_time: '' });

  const [selectedNote, setSelectedNote] = useState<TenancyNote | null>(null);
  const [editNote, setEditNote] = useState<TenancyNote | null>(null);

  // ── Load main tenancy data ─────────────────────────────────────────────────
  const load = useCallback(() => {
    if (!id) return;
    setLoading(true);
    tenancyApi.getOne(id)
      .then(async (res) => {
        const t = res.data;
        setTenancy(t);

        const promises: Promise<any>[] = [];

        if (t.property_id) {
          promises.push(
            propertiesApi.getOne(t.property_id).then(async (propRes) => {
              const prop = propRes.data;
              if (prop) {
                setProperty(prop);
                if (prop.owner_id) {
                  const ownerRes = await contactsApi.getOne(prop.owner_id);
                  if (ownerRes.data) setOwner(ownerRes.data);
                }
                mediaApi.getAll(t.property_id).then(m => setMedia(m.data || []));
              }
            })
          );
        }

        const tenantIds = [t.tenant_1_id, t.tenant_2_id, t.tenant_3_id, t.tenant_4_id].filter(Boolean) as string[];
        const uniqueIds = [...new Set(tenantIds)];
        const tenantMap: Record<string, Tenant> = {};
        promises.push(
          Promise.all(uniqueIds.map(async (tid) => {
            try {
              const tenRes = await tenantsApi.getOne(tid);
              if (tenRes.data) tenantMap[tid] = tenRes.data;
            } catch { /* ignore */ }
          })).then(() => setTenants(tenantMap))
        );

        await Promise.all(promises);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [id]);

  // ── Load sub-resources ─────────────────────────────────────────────────────
  const loadNotes = useCallback(() => { if (id) tenancyApi.getNotes(id).then(r => setNotes(r.data || [])).catch(() => {}); }, [id]);
  const loadDocs  = useCallback(() => { if (id) tenancyApi.getDocuments(id).then(r => setDocs(r.data || [])).catch(() => {}); }, [id]);
  const loadCerts = useCallback(() => { if (id) tenancyApi.getCertificates(id).then(r => setCerts(r.data || [])).catch(() => {}); }, [id]);
  const loadComms = useCallback(() => { if (id) tenancyApi.getCommunications(id).then(r => setComms(r.data || [])).catch(() => {}); }, [id]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadNotes(); loadDocs(); loadCerts(); loadComms(); }, [loadNotes, loadDocs, loadCerts, loadComms]);

  const getTenantName = (tid?: string) => tid ? (tenants[tid]?.username || '–') : null;

  const handleUpdate = async (data: any) => {
    if (!id) return;
    await tenancyApi.update(id, {
      ...data,
      rent: Number(data.rent),
      management_fee: data.management_fee ? Number(data.management_fee) : null,
      let_fee: data.let_fee ? Number(data.let_fee) : null,
      deposit: data.deposit ? Number(data.deposit) : null,
      term_months: Number(data.term_months),
      rent_due_date: Number(data.rent_due_date),
    });
    setEditMode(false);
    load();
  };

  const handleDelete = async () => {
    if (!id) return;
    await tenancyApi.remove(id);
    window.location.href = '/tenancies';
  };

  const addNote = async () => {
    const noteHtml = noteEditorRef.current?.innerHTML || '';
    if (!id || !noteForm.title.trim() || !noteHtml.replace(/<[^>]*>/g, '').trim()) return;
    await tenancyApi.addNote(id, {
      note_type: noteForm.note_type,
      title: noteForm.title,
      note_text: noteHtml,
      created_by: noteForm.created_by || undefined,
    });
    setNoteForm({ note_type: 'General', title: '', created_by: '' });
    if (noteEditorRef.current) noteEditorRef.current.innerHTML = '';
    setShowNoteForm(false);
    loadNotes();
  };

  const addDoc = async () => {
    if (!id || !docForm.document_name || !docForm.document_url) return;
    await tenancyApi.addDocument(id, docForm);
    setDocForm({ document_name: '', document_url: '', document_type: '' });
    setShowDocForm(false);
    loadDocs();
  };

  const addCert = async () => {
    if (!id || !certForm.cert_name) return;
    await tenancyApi.addCertificate(id, certForm);
    setCertForm({ cert_name: '', cert_type: '', cert_url: '', issue_date: '', expiry_date: '' });
    setShowCertForm(false);
    loadCerts();
  };

  const addComm = async () => {
    if (!id || !commForm.from_name || !commForm.message || !commForm.date_time) return;
    await tenancyApi.addCommunication(id, commForm);
    setCommForm({ from_name: '', to_name: '', subject: '', message: '', date_time: '' });
    setShowCommForm(false);
    loadComms();
  };

  if (loading) return <AppShell pageTitle="Loading…"><Spinner /></AppShell>;
  if (!tenancy) return <AppShell pageTitle="Tenancy Not Found"><EmptyState icon="❌" message="Tenancy not found." /></AppShell>;

  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'overview',          label: 'Overview' },
    { key: 'owner',             label: 'Owner' },
    { key: 'tenancy_agreement', label: 'Tenancy Agreement' },
    { key: 'images',            label: 'Images' },
    { key: 'documents',         label: 'Documents' },
    { key: 'notes',             label: `Notes${notes.length ? ` (${notes.length})` : ''}` },
    { key: 'certificates',      label: 'Certificates' },
    { key: 'viewings',          label: 'Viewings' },
  ];

  return (
    <AppShell
      pageTitle={`Tenancy ${tenancy.tenancy_reference}`}
      headerRight={
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-ghost" onClick={() => window.history.back()}>
            <ArrowLeft size={16} /> Back
          </button>
          <button className="btn btn-primary" onClick={() => setEditMode(true)}>Edit</button>
          <button className="btn btn-danger" onClick={() => setDeleteTenancy(true)}>
            <Trash2 size={16} />
          </button>
        </div>
      }
    >
      {/* Status bar */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
        <Badge value={tenancy.status} />
        <Badge value={tenancy.tenancy_type} />
        <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
          Term: {tenancy.term_months} months &nbsp;·&nbsp; {fmtDate(tenancy.start_date)} – {fmtDate(tenancy.end_date)}
        </span>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tabs.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── OVERVIEW ──────────────────────────────────────────────────────── */}
      {tab === 'overview' && (
        <div className="form-grid">
          {property && (
            <div className="card">
              <div className="card-header"><span className="card-title">Property</span></div>
              <div className="card-body">
                <div className="detail-row"><span className="detail-label">Reference</span><span className="detail-value">{property.property_reference}</span></div>
                <div className="detail-row"><span className="detail-label">Title</span><span className="detail-value"><Link to={`/properties/${property.id}`} style={{ color: 'var(--accent)' }}>{property.title}</Link></span></div>
                <div className="detail-row"><span className="detail-label">Address</span><span className="detail-value">{[property.line1, property.city, property.postcode].filter(Boolean).join(', ') || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value">{property.property_type}</span></div>
                <div className="detail-row"><span className="detail-label">Bedrooms</span><span className="detail-value">{property.bedrooms}</span></div>
              </div>
            </div>
          )}
          <div className="card">
            <div className="card-header"><span className="card-title">Tenancy Summary</span></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Reference</span><span className="detail-value">{tenancy.tenancy_reference}</span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><Badge value={tenancy.status} /></span></div>
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><Badge value={tenancy.tenancy_type} /></span></div>
              <div className="detail-row"><span className="detail-label">Rent</span><span className="detail-value" style={{ fontWeight: 600 }}>{fmtCurrency(tenancy.rent)} / {tenancy.rent_frequency}</span></div>
              <div className="detail-row"><span className="detail-label">Start</span><span className="detail-value">{fmtDate(tenancy.start_date)}</span></div>
              <div className="detail-row"><span className="detail-label">End</span><span className="detail-value">{fmtDate(tenancy.end_date)}</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Tenants</span></div>
            <div className="card-body">
              {[
                ['Primary Tenant', tenancy.tenant_1_id],
                ...(tenancy.tenant_2_id ? [['2nd Tenant', tenancy.tenant_2_id]] : []),
                ...(tenancy.tenant_3_id ? [['3rd Tenant', tenancy.tenant_3_id]] : []),
                ...(tenancy.tenant_4_id ? [['4th Tenant', tenancy.tenant_4_id]] : []),
              ].map(([label, tid]) => (
                <div key={label as string} className="detail-row">
                  <span className="detail-label">{label as string}</span>
                  <span className="detail-value">
                    {tid
                      ? <Link to={`/tenants/${tid}`} style={{ color: 'var(--accent)' }}>{getTenantName(tid as string)}</Link>
                      : '–'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── OWNER ─────────────────────────────────────────────────────────── */}
      {tab === 'owner' && (
        owner ? (
          <div className="form-grid">
            <div className="card">
              <div className="card-header"><span className="card-title">Contact Information</span></div>
              <div className="card-body">
                <div className="detail-row"><span className="detail-label">Name</span><span className="detail-value"><Link to={`/contacts/${owner.id}`} style={{ color: 'var(--accent)' }}>{owner.full_name || '–'}</Link></span></div>
                <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><Badge value={owner.contact_type} /></span></div>
                <div className="detail-row"><span className="detail-label">Organisation</span><span className="detail-value">{owner.organization_name || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Email</span><span className="detail-value">{owner.email || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Phone</span><span className="detail-value">{owner.phone || '–'}</span></div>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Address</span></div>
              <div className="card-body">
                <div className="detail-row"><span className="detail-label">Line 1</span><span className="detail-value">{owner.line1 || owner.address_line1 || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Line 2</span><span className="detail-value">{owner.line2 || owner.address_line2 || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">City</span><span className="detail-value">{owner.city || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">County</span><span className="detail-value">{owner.county || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Postcode</span><span className="detail-value">{owner.postcode || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Country</span><span className="detail-value">{owner.country || '–'}</span></div>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Bank Details</span></div>
              <div className="card-body">
                <div className="detail-row"><span className="detail-label">Account Holder</span><span className="detail-value">{owner.account_holder_name || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Bank Name</span><span className="detail-value">{owner.bank_name || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Sort Code</span><span className="detail-value">{owner.sort_code || '–'}</span></div>
                <div className="detail-row"><span className="detail-label">Account Number</span><span className="detail-value">{owner.account_number || '–'}</span></div>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Verification Checks</span></div>
              <div className="card-body">
                <div className="detail-row"><span className="detail-label">ID Check</span><span className="detail-value">{owner.landlord_id_check ? 'Yes' : 'No'}</span></div>
                <div className="detail-row"><span className="detail-label">Proof of Address</span><span className="detail-value">{owner.proof_of_address ? 'Yes' : 'No'}</span></div>
                <div className="detail-row"><span className="detail-label">Passport</span><span className="detail-value">{owner.passport ? 'Yes' : 'No'}</span></div>
                <div className="detail-row"><span className="detail-label">Landlord Agreement</span><span className="detail-value">{owner.landlord_agreement ? 'Yes' : 'No'}</span></div>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState icon="👤" message="Owner information not available for this property." />
        )
      )}

      {/* ── TENANCY AGREEMENT ─────────────────────────────────────────────── */}
      {tab === 'tenancy_agreement' && (
        <div className="form-grid">
          <div className="card">
            <div className="card-header"><span className="card-title">Agreement Details</span></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Reference</span><span className="detail-value">{tenancy.tenancy_reference}</span></div>
              <div className="detail-row"><span className="detail-label">Type</span><span className="detail-value"><Badge value={tenancy.tenancy_type} /></span></div>
              <div className="detail-row"><span className="detail-label">Status</span><span className="detail-value"><Badge value={tenancy.status} /></span></div>
              <div className="detail-row"><span className="detail-label">Agreement Date</span><span className="detail-value">{fmtDate(tenancy.agreement_date)}</span></div>
              <div className="detail-row"><span className="detail-label">Start Date</span><span className="detail-value">{fmtDate(tenancy.start_date)}</span></div>
              <div className="detail-row"><span className="detail-label">Term</span><span className="detail-value">{tenancy.term_months} months</span></div>
              <div className="detail-row"><span className="detail-label">End Date</span><span className="detail-value">{fmtDate(tenancy.end_date)}</span></div>
              <div className="detail-row"><span className="detail-label">Rent Due Day</span><span className="detail-value">{tenancy.rent_due_date}th of the month</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Rent & Fees</span></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Rent</span><span className="detail-value" style={{ fontWeight: 600 }}>{fmtCurrency(tenancy.rent)} / {tenancy.rent_frequency}</span></div>
              <div className="detail-row"><span className="detail-label">Management Fee</span><span className="detail-value">{tenancy.management_fee != null ? `${tenancy.management_fee}${tenancy.management_fee_type === 'percentage' ? '%' : ' £'}${tenancy.management_fee_exclude_vat ? ' (excl. VAT)' : ''}` : '–'}</span></div>
              <div className="detail-row"><span className="detail-label">Let Fee</span><span className="detail-value">{tenancy.let_fee != null ? `${tenancy.let_fee}${tenancy.let_fee_type === 'percentage' ? '%' : ' £'}` : '–'}</span></div>
              <div className="detail-row"><span className="detail-label">Deposit</span><span className="detail-value">{fmtCurrency(tenancy.deposit)}</span></div>
              <div className="detail-row"><span className="detail-label">Deposit Held By</span><span className="detail-value">{tenancy.deposit_held_by || '–'}</span></div>
              <div className="detail-row"><span className="detail-label">Deposit Reference</span><span className="detail-value">{tenancy.deposit_reference || '–'}</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Utilities Notified</span></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Gas</span><span className="detail-value">{tenancy.notified_gas}</span></div>
              <div className="detail-row"><span className="detail-label">Electric</span><span className="detail-value">{tenancy.notified_electric}</span></div>
              <div className="detail-row"><span className="detail-label">Water</span><span className="detail-value">{tenancy.notified_water}</span></div>
              <div className="detail-row"><span className="detail-label">Council</span><span className="detail-value">{tenancy.notified_council}</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Certificates Provided</span></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">How to Rent Guide</span><span className="detail-value">{tenancy.how_to_rent_guide}</span></div>
              <div className="detail-row"><span className="detail-label">Gas Certificate</span><span className="detail-value">{tenancy.gas_certificate}</span></div>
              <div className="detail-row"><span className="detail-label">Electric Certificate</span><span className="detail-value">{tenancy.electric_certificate}</span></div>
              <div className="detail-row"><span className="detail-label">EPC Certificate</span><span className="detail-value">{tenancy.epc_certificate}</span></div>
            </div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Meter Readings</span></div>
            <div className="card-body">
              <div className="detail-row"><span className="detail-label">Gas Meter</span><span className="detail-value">{tenancy.gas_meter}</span></div>
              <div className="detail-row"><span className="detail-label">Electric Meter</span><span className="detail-value">{tenancy.electric_meter}</span></div>
              <div className="detail-row"><span className="detail-label">Water Meter</span><span className="detail-value">{tenancy.water_meter}</span></div>
            </div>
          </div>
          {tenancy.description && (
            <div className="card" style={{ gridColumn: '1 / -1' }}>
              <div className="card-header"><span className="card-title">Description / Notes</span></div>
              <div className="card-body">
                <p style={{ whiteSpace: 'pre-wrap', color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>{tenancy.description}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── IMAGES ────────────────────────────────────────────────────────── */}
      {tab === 'images' && (
        <div>
          <div className="section-header" style={{ marginBottom: '16px' }}>
            <span className="section-title">Property Images</span>
          </div>
          {media.filter(m => m.media_type === 'Photo').length === 0 ? (
            <EmptyState icon="📷" message="No images uploaded for this property." />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '16px' }}>
              {media.filter(m => m.media_type === 'Photo').map(img => (
                <div key={img.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <img
                    src={img.file_url}
                    alt={img.file_name}
                    style={{ width: '100%', height: '160px', objectFit: 'cover', display: 'block' }}
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                  />
                  <div style={{ padding: '8px 12px', fontSize: '0.8rem', color: 'var(--text-muted)', borderTop: '1px solid var(--border)' }}>
                    {img.file_name} {img.is_primary && <Badge value="Primary" />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── DOCUMENTS ─────────────────────────────────────────────────────── */}
      {tab === 'documents' && (
        <div>
          <div className="section-header">
            <span className="section-title">Documents</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowDocForm(true)}>+ Add Document</button>
          </div>
          {docs.length === 0 ? (
            <EmptyState icon="📄" message="No documents uploaded yet." />
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Name</th><th>Type</th><th>Uploaded</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {docs.map(d => (
                    <tr key={d.id}>
                      <td><a href={d.document_url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>{d.document_name}</a></td>
                      <td className="text-muted">{d.document_type || '–'}</td>
                      <td className="text-muted">{fmtDate(d.uploaded_at)}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={async () => { await tenancyApi.removeDocument(id!, d.id); loadDocs(); }} aria-label="Delete">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── NOTES ─────────────────────────────────────────────────────────── */}
      {tab === 'notes' && (
        <div>
          <div className="section-header">
            <span className="section-title">Notes</span>
            <button className="btn btn-primary" style={{ minWidth: 110 }} onClick={() => setShowNoteForm(true)}>+ Add Note</button>
          </div>
          {notes.length === 0 ? (
            <EmptyState icon="📝" message="No notes added yet." />
          ) : (
            <div className="card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>Title</th>
                      <th style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>Type</th>
                      <th style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>Date</th>
                      <th style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>Created By</th>
                      <th style={{ textTransform: 'uppercase', fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', letterSpacing: '0.04em' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {notes.map(n => (
                      <tr key={n.id} className="clickable-row" style={{ cursor: 'pointer' }}>
                        <td style={{ fontSize: '0.97rem' }}>
                          <span
                            style={{ fontWeight: 500, color: 'var(--accent)', fontSize: '0.97rem' }}
                            onClick={e => { e.stopPropagation(); setSelectedNote(n); }}
                          >
                            {n.title}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.97rem' }}><Badge value={n.note_type || 'General'} /></td>
                        <td className="text-muted" style={{ fontSize: '0.97rem' }}>{fmtDT(n.created_at)}</td>
                        <td className="text-muted" style={{ fontSize: '0.97rem' }}>{n.created_by || '–'}</td>
                        <td onClick={e => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => setSelectedNote(n)}>View</button>
                            <button className="btn btn-ghost btn-sm" onClick={() => setEditNote(n)}>Edit</button>
                            <button className="btn btn-ghost btn-sm" onClick={() => downloadNoteAsWord(n)} title="Download as Word">
                              <Download size={16} />
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={async () => { await tenancyApi.removeNote(id!, n.id); loadNotes(); }} aria-label="Delete note">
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

          {/* Note detail modal */}
          {selectedNote && (
            <NoteDetailModal
              note={selectedNote}
              onClose={() => setSelectedNote(null)}
            />
          )}
          {/* Note edit modal */}
          {editNote && (
            <EditNoteModal
              note={editNote}
              onSave={async (data) => {
                // Use updateNote (to be implemented) instead of addNote for editing
                await tenancyApi.updateNote(editNote.tenancy_id, editNote.id, data);
                setEditNote(null);
                loadNotes();
              }}
              onClose={() => setEditNote(null)}
            />
          )}
        </div>
      )}

      {/* ── CERTIFICATES ──────────────────────────────────────────────────── */}
      {tab === 'certificates' && (
        <div>
          <div className="section-header">
            <span className="section-title">Legal Certificates</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCertForm(true)}>+ Add Certificate</button>
          </div>
          {certs.length === 0 ? (
            <EmptyState icon="📋" message="No certificates uploaded yet." />
          ) : (
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr><th>Name</th><th>Type</th><th>Issue Date</th><th>Expiry Date</th><th>Document</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {certs.map(c => (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 500 }}>{c.cert_name}</td>
                      <td className="text-muted">{c.cert_type || '–'}</td>
                      <td className="text-muted">{fmtDate(c.issue_date)}</td>
                      <td className="text-muted">{fmtDate(c.expiry_date)}</td>
                      <td>{c.cert_url ? <a href={c.cert_url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent)' }}>View ↗</a> : '–'}</td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={async () => { await tenancyApi.removeCertificate(id!, c.id); loadCerts(); }} aria-label="Delete">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── VIEWINGS (communication log) ──────────────────────────────────── */}
      {tab === 'viewings' && (
        <div>
          <div className="section-header">
            <span className="section-title">Email &amp; Communication Log</span>
            <button className="btn btn-primary btn-sm" onClick={() => setShowCommForm(true)}>+ Add Communication</button>
          </div>
          {comms.length === 0 ? (
            <EmptyState icon="✉️" message="No communications recorded yet." />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {comms.map(c => (
                <div key={c.id} className="card" style={{ position: 'relative' }}>
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                      <div>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{c.subject || '(no subject)'}</span>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          From: <strong>{c.from_name}</strong>
                          {c.to_name && <> &nbsp;·&nbsp; To: <strong>{c.to_name}</strong></>}
                          &nbsp;·&nbsp; {fmtDT(c.date_time)}
                        </div>
                      </div>
                      <button className="btn btn-danger btn-sm" onClick={async () => { await tenancyApi.removeCommunication(id!, c.id); loadComms(); }} aria-label="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <p style={{ whiteSpace: 'pre-wrap', fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>{c.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── MODALS ────────────────────────────────────────────────────────── */}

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
          <div className="form-grid">
            <div className="form-group">
              <label>Note Type *</label>
              <select value={noteForm.note_type} onChange={e => setNoteForm(f => ({ ...f, note_type: e.target.value }))}>
                <option value="General">General</option>
                <option value="Action">Action</option>
              </select>
            </div>
            <div className="form-group form-full">
              <label>Title *</label>
              <input
                value={noteForm.title}
                onChange={e => setNoteForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Note title…"
              />
            </div>
            <div className="form-group form-full">
              <label>Detail *</label>
              <div style={{ border: '1px solid var(--border)', borderRadius: '6px', overflow: 'hidden' }}>
                {/* Toolbar */}
                <div style={{ display: 'flex', gap: '2px', padding: '6px 8px', borderBottom: '1px solid var(--border)', background: 'var(--bg-2)', flexWrap: 'wrap' }}>
                  {[
                    { cmd: 'bold',                label: <strong>B</strong> },
                    { cmd: 'italic',              label: <em>I</em> },
                    { cmd: 'underline',           label: <u>U</u> },
                    { cmd: 'formatBlock',         label: 'H1', arg: 'h1' },
                    { cmd: 'formatBlock',         label: 'H2', arg: 'h2' },
                    { cmd: 'formatBlock',         label: 'H3', arg: 'h3' },
                    { cmd: 'insertUnorderedList', label: '• List' },
                    { cmd: 'insertOrderedList',   label: '1. List' },
                    { cmd: 'formatBlock',         label: 'P',  arg: 'p' },
                    { cmd: 'removeFormat',        label: '✕ Format' },
                  ].map(({ cmd, label, arg }) => (
                    <button
                      key={cmd + (arg || '')}
                      type="button"
                      className="btn btn-ghost btn-sm"
                      style={{ minWidth: '36px', padding: '2px 6px', fontSize: '0.78rem' }}
                      onMouseDown={e => {
                        e.preventDefault();
                        document.execCommand(cmd, false, arg);
                        noteEditorRef.current?.focus();
                      }}
                    >{label}</button>
                  ))}
                </div>
                {/* Editor */}
                <div
                  ref={noteEditorRef}
                  contentEditable
                  suppressContentEditableWarning
                  style={{
                    minHeight: '220px',
                    padding: '14px 16px',
                    outline: 'none',
                    lineHeight: 1.8,
                    fontSize: '0.95rem',
                    background: 'var(--bg)',
                    color: 'var(--text)',
                  }}
                  data-placeholder="Write your note here…"
                  onFocus={e => { if (!e.currentTarget.innerHTML) document.execCommand('formatBlock', false, 'p'); }}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Created By</label>
              <input
                value={noteForm.created_by}
                onChange={e => setNoteForm(f => ({ ...f, created_by: e.target.value }))}
                placeholder="Your name"
              />
            </div>
          </div>
        </Modal>
      )}

      {showDocForm && (
        <Modal
          title="Add Document"
          onClose={() => setShowDocForm(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowDocForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addDoc}>Add Document</button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-group form-full"><label>Document Name *</label><input value={docForm.document_name} onChange={e => setDocForm(f => ({ ...f, document_name: e.target.value }))} placeholder="e.g. Tenancy Agreement.pdf" /></div>
            <div className="form-group form-full"><label>Document URL *</label><input value={docForm.document_url} onChange={e => setDocForm(f => ({ ...f, document_url: e.target.value }))} placeholder="https://…" /></div>
            <div className="form-group"><label>Document Type</label><input value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value }))} placeholder="PDF, DOCX…" /></div>
          </div>
        </Modal>
      )}

      {showCertForm && (
        <Modal
          title="Add Certificate"
          onClose={() => setShowCertForm(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowCertForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addCert}>Add Certificate</button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-group form-full"><label>Certificate Name *</label><input value={certForm.cert_name} onChange={e => setCertForm(f => ({ ...f, cert_name: e.target.value }))} placeholder="e.g. Gas Safety Certificate" /></div>
            <div className="form-group"><label>Type</label><input value={certForm.cert_type} onChange={e => setCertForm(f => ({ ...f, cert_type: e.target.value }))} placeholder="EPC, Gas, EICR…" /></div>
            <div className="form-group form-full"><label>Document URL</label><input value={certForm.cert_url} onChange={e => setCertForm(f => ({ ...f, cert_url: e.target.value }))} placeholder="https://…" /></div>
            <div className="form-group"><label>Issue Date</label><input type="date" value={certForm.issue_date} onChange={e => setCertForm(f => ({ ...f, issue_date: e.target.value }))} /></div>
            <div className="form-group"><label>Expiry Date</label><input type="date" value={certForm.expiry_date} onChange={e => setCertForm(f => ({ ...f, expiry_date: e.target.value }))} /></div>
          </div>
        </Modal>
      )}

      {showCommForm && (
        <Modal
          title="Add Communication"
          onClose={() => setShowCommForm(false)}
          footer={
            <>
              <button className="btn btn-ghost" onClick={() => setShowCommForm(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={addComm}>Add</button>
            </>
          }
        >
          <div className="form-grid">
            <div className="form-group"><label>From *</label><input value={commForm.from_name} onChange={e => setCommForm(f => ({ ...f, from_name: e.target.value }))} placeholder="Sender name" /></div>
            <div className="form-group"><label>To</label><input value={commForm.to_name} onChange={e => setCommForm(f => ({ ...f, to_name: e.target.value }))} placeholder="Recipient name" /></div>
            <div className="form-group form-full"><label>Subject</label><input value={commForm.subject} onChange={e => setCommForm(f => ({ ...f, subject: e.target.value }))} placeholder="Email subject…" /></div>
            <div className="form-group"><label>Date &amp; Time *</label><input type="datetime-local" value={commForm.date_time} onChange={e => setCommForm(f => ({ ...f, date_time: e.target.value }))} /></div>
            <div className="form-group form-full"><label>Message *</label><textarea value={commForm.message} onChange={e => setCommForm(f => ({ ...f, message: e.target.value }))} rows={5} style={{ width: '100%' }} placeholder="Paste email body or write message…" /></div>
          </div>
        </Modal>
      )}

      {/* ── EDIT / DELETE ─────────────────────────────────────────────────── */}
      {editMode && (
        <TenancyForm
          key={tenancy.id}
          initial={{
            ...tenancy,
            rent: String(tenancy.rent),
            management_fee: tenancy.management_fee ? String(tenancy.management_fee) : '',
            let_fee: tenancy.let_fee ? String(tenancy.let_fee) : '',
            deposit: String(tenancy.deposit || ''),
            term_months: String(tenancy.term_months),
            rent_due_date: String(tenancy.rent_due_date),
            management_fee_exclude_vat: Boolean(tenancy.management_fee_exclude_vat),
          }}
          properties={[{ id: tenancy.property_id, label: property?.title || 'Property' }]}
          tenants={Object.entries(tenants).map(([tid, t]) => ({ id: tid, label: t.username }))}
          onSave={handleUpdate}
          onClose={() => setEditMode(false)}
        />
      )}

      {deleteTenancy && (
        <ConfirmDialog
          message={`Delete tenancy ${tenancy.tenancy_reference}? This cannot be undone.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTenancy(false)}
        />
      )}
    </AppShell>
  );
};