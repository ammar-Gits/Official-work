import { propertyNotesApi } from '../services/api';
import { EditNoteModal } from '../components/forms/EditNoteModal';
import { Download } from 'lucide-react';

// Utility to download property note as Word doc
function downloadPropertyNoteAsWord(note: import('../services/api').PropertyNote) {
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

const PropertyNotesSection: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [notes, setNotes] = React.useState<import('../services/api').PropertyNote[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [showNoteForm, setShowNoteForm] = React.useState(false);
  const [noteForm, setNoteForm] = React.useState({ note_type: 'General', title: '', created_by: '' });
  const noteEditorRef = React.useRef<HTMLDivElement>(null);
  const [selectedNote, setSelectedNote] = React.useState<import('../services/api').PropertyNote | null>(null);
  const [editNote, setEditNote] = React.useState<import('../services/api').PropertyNote | null>(null);

  const loadNotes = React.useCallback(() => {
    propertyNotesApi.getAll(propertyId).then((r: any) => { setNotes(r.data || []); setLoading(false); }).catch(() => setLoading(false));
  }, [propertyId]);
  React.useEffect(() => { loadNotes(); }, [loadNotes]);

  const addNote = async (): Promise<void> => {
    const noteHtml = noteEditorRef.current?.innerHTML || '';
    if (!propertyId || !noteForm.title.trim() || !noteHtml.replace(/<[^>]*>/g, '').trim()) return;
    await propertyNotesApi.add(propertyId, {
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

  const handleEditNote = async (note: import('../services/api').PropertyNote, data: any): Promise<void> => {
    await propertyNotesApi.update(propertyId, note.id, data);
    setEditNote(null);
    loadNotes();
  };

  const handleDeleteNote = async (note: import('../services/api').PropertyNote): Promise<void> => {
    await propertyNotesApi.remove(propertyId, note.id);
    loadNotes();
  };

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="card-title">Notes</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowNoteForm(true)}>+ Add Note</button>
      </div>
      <div className="card-body">
        {loading ? <Spinner /> : notes.length === 0 ? <EmptyState icon="📝" message="No notes yet." /> : (
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Type</th><th>Title</th><th>Date</th><th>By</th><th></th></tr></thead>
              <tbody>
                {notes.map(note => (
                  <tr key={note.id}>
                    <td><Badge value={note.note_type} /></td>
                    <td>
                      <button className="btn-link" style={{ color: 'var(--accent)' }} onClick={() => setSelectedNote(note)}>{note.title}</button>
                    </td>
                    <td>{fmtDT(note.created_at)}</td>
                    <td>{note.created_by || '–'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditNote(note)}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteNote(note)}><Trash2 size={16} /></button>
                        <button className="btn btn-ghost btn-sm" title="Download as Word" onClick={() => downloadPropertyNoteAsWord(note)}><Download size={16} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {showNoteForm && (
        <Modal title="Add Note" onClose={() => setShowNoteForm(false)} footer={
          <><button className="btn btn-ghost" onClick={() => setShowNoteForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={addNote}>Save</button></>
        }>
          <div className="form-grid">
            <div className="form-group">
              <label>Type</label>
              <select value={noteForm.note_type} onChange={e => setNoteForm(f => ({ ...f, note_type: e.target.value }))}>
                {['General', 'Action'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group form-full">
              <label>Title</label>
              <input value={noteForm.title} onChange={e => setNoteForm(f => ({ ...f, title: e.target.value }))} />
            </div>
            <div className="form-group form-full">
              <label>Created By</label>
              <input value={noteForm.created_by} onChange={e => setNoteForm(f => ({ ...f, created_by: e.target.value }))} />
            </div>
            <div className="form-group form-full">
              <label>Note</label>
              <div ref={noteEditorRef} contentEditable className="note-editor" style={{ minHeight: 80, border: '1px solid var(--border)', borderRadius: 4, padding: 8, background: 'var(--bg-2)' }} />
            </div>
          </div>
        </Modal>
      )}
      {selectedNote && (
        <Modal title={selectedNote.title} onClose={() => setSelectedNote(null)} footer={
          <button className="btn btn-ghost" onClick={() => setSelectedNote(null)}>Close</button>
        }>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{
                fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em',
                padding: '2px 10px', borderRadius: '4px',
                background: selectedNote.note_type === 'Action' ? 'rgba(239,68,68,0.15)' : 'rgba(99,102,241,0.15)',
                color: selectedNote.note_type === 'Action' ? '#ef4444' : '#818cf8',
              }}>
                {selectedNote.note_type || 'General'}
              </span>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{fmtDT(selectedNote.created_at)}{selectedNote.created_by ? ` · by ${selectedNote.created_by}` : ''}</span>
            </div>
            <div style={{ lineHeight: 1.8, fontSize: '0.93rem', color: 'var(--text-secondary)' }}
              dangerouslySetInnerHTML={{ __html: selectedNote.note_text }}
            />
          </div>
        </Modal>
      )}
      {editNote && (
        <EditNoteModal
          note={editNote as any}
          onClose={() => setEditNote(null)}
          onSave={(data: any) => handleEditNote(editNote, data)}
        />
      )}
    </div>
  );
};
import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Badge, Spinner, Modal, EmptyState, ConfirmDialog } from '../components/ui';
import { propertiesApi, mediaApi, complianceApi, viewingsApi, offersApi, tenancyAgreementsApi } from '../services/api';
import { tenancyApi } from '../services/tenancyApi';
import { Trash2 } from 'lucide-react';
import type { Property, Media, MediaType, Compliance, Viewing, Offer, PropertyTenancyAgreement, Tenancy } from '../types';

const fmt = (n?: number) => n != null ? `£${n.toLocaleString('en-GB')}` : '—';
const fmtDate = (d?: string) => d ? new Date(d).toLocaleDateString('en-GB') : '—';
const fmtDT = (d?: string) => d ? new Date(d).toLocaleString('en-GB') : '—';

const PROPERTY_STATUS_LABELS: Record<string, string> = {
  Available: 'Available',
  Completed: 'Completed',
  FallenThrough: 'Fallen through',
  LetOffMarket: 'Let (off market)',
  LetAgreed: 'Let agreed',
  UnderOffer: 'Under offer',
  Sold: 'Sold',
  Let: 'Let',
};
const propertyStatusLabel = (s: string) => PROPERTY_STATUS_LABELS[s] || s;

const yn = (v: boolean | number | string | undefined) =>
  v === true || v === 1 || v === '1' ? 'Yes' : 'No';

const lettingTypeLabel = (v?: string) =>
  v === 'LetOnly' ? 'Let only' : v === 'Managed' ? 'Managed' : v || '—';

const letFeeTypeLabel = (v?: string) =>
  v === 'fixed_fee' ? 'Fixed fee' : v === 'percentage' ? 'Percentage' : v || '—';

const keysLabel = (v?: string) =>
  v === 'Agent' ? 'Keys with Agent' : v === 'Landlord' ? 'Keys with Landlord' : v === 'Tenant' ? 'Keys with Tenant' : v || '—';

type Tab = 'overview' | 'notes' | 'media' | 'documents' | 'compliance' | 'viewings' | 'offers' | 'tenancy_agreement';

// ─── Sub-section: Media ───────────────────────────────────────
const MediaTab: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [items, setItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delItem, setDelItem] = useState<Media | null>(null);
  const [form, setForm] = useState<Partial<Media>>({ media_type: 'Photo', file_name: '', file_url: '', is_primary: false, display_order: 0 });

  const load = useCallback(() => {
    mediaApi.getAll(propertyId).then(r => { setItems(r.data || []); setLoading(false); });
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    // Calculate next display_order automatically
    const maxOrder = mediaItems.length > 0 ? Math.max(...mediaItems.map(m => m.display_order)) : -1;
    const nextOrder = maxOrder + 1;

    await mediaApi.create(propertyId, { ...form, display_order: nextOrder });
    setShowForm(false);
    load();
  };

  const moveUp = async (item: Media) => {
    if (item.display_order === 0) return; // already at top

    const targetOrder = item.display_order - 1;
    const targetItem = mediaItems.find(m => m.display_order === targetOrder);

    if (targetItem) {
      // Swap orders
      await mediaApi.update(propertyId, item.id, { display_order: targetOrder });
      await mediaApi.update(propertyId, targetItem.id, { display_order: item.display_order });
      load();
    }
  };

  const moveDown = async (item: Media) => {
    const maxOrder = Math.max(...mediaItems.map(m => m.display_order));
    if (item.display_order === maxOrder) return; // already at bottom

    const targetOrder = item.display_order + 1;
    const targetItem = mediaItems.find(m => m.display_order === targetOrder);

    if (targetItem) {
      // Swap orders
      await mediaApi.update(propertyId, item.id, { display_order: targetOrder });
      await mediaApi.update(propertyId, targetItem.id, { display_order: item.display_order });
      load();
    }
  };

  const mediaItems = items.filter(item => item.media_type !== 'Document');

  return (
    <>
      <div className="section-header">
        <span className="section-title">Media</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ Add</button>
      </div>
      {loading ? <Spinner /> : mediaItems.length === 0 ? <EmptyState icon="📷" message="No media uploaded yet." /> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Type</th><th>File</th><th>Primary</th><th>Order</th><th>Actions</th></tr></thead>
            <tbody>
              {mediaItems.map(m => (
                <tr key={m.id}>
                  <td><Badge value={m.media_type} /></td>
                  <td>
                    {m.media_type === 'Photo' ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <img src={m.file_url} alt={m.file_name} style={{ maxWidth: 100, maxHeight: 80, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--border)' }} />
                        <a href={m.file_url} target="_blank" rel="noreferrer" style={{ color: 'var(--gold)' }}>{m.file_name}</a>
                      </div>
                    ) : (
                      <a href={m.file_url} target="_blank" rel="noreferrer" style={{ color: 'var(--gold)' }}>{m.file_name}</a>
                    )}
                  </td>
                  <td>{m.is_primary ? '✓' : '—'}</td>
                  <td>{m.display_order}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => moveUp(m)}
                        disabled={m.display_order === 0}
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => moveDown(m)}
                        disabled={m.display_order === Math.max(...mediaItems.map(item => item.display_order))}
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDelItem(m)} aria-label="Delete media item">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showForm && (
        <Modal title="Add Media" onClose={() => setShowForm(false)} footer={
          <><button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button></>
        }>
          <div className="form-grid">
            <div className="form-group">
              <label>Type</label>
              <select value={form.media_type} onChange={e => setForm(f => ({ ...f, media_type: e.target.value as MediaType }))}>
                {['Photo', 'Floorplan'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group form-full">
              <label>File Name</label>
              <input value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} />
            </div>
            <div className="form-group form-full">
              <label>File URL</label>
              <input value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
      {delItem && <ConfirmDialog message={`Delete "${delItem.file_name}"?`} onConfirm={async () => { await mediaApi.remove(propertyId, delItem.id); setDelItem(null); load(); }} onCancel={() => setDelItem(null)} />}
    </>
  );
};

const DocumentTab: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [items, setItems] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delItem, setDelItem] = useState<Media | null>(null);
  const [form, setForm] = useState({ file_name: '', file_url: '', is_primary: false, display_order: 0 });

  const load = useCallback(() => {
    mediaApi.getAll(propertyId).then(r => { setItems(r.data || []); setLoading(false); });
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    // Calculate next display_order automatically
    const maxOrder = documentItems.length > 0 ? Math.max(...documentItems.map(m => m.display_order)) : -1;
    const nextOrder = maxOrder + 1;

    await mediaApi.create(propertyId, { ...form, media_type: 'Document', display_order: nextOrder });
    setShowForm(false);
    load();
  };

  const moveUp = async (item: Media) => {
    if (item.display_order === 0) return; // already at top

    const targetOrder = item.display_order - 1;
    const targetItem = documentItems.find(m => m.display_order === targetOrder);

    if (targetItem) {
      // Swap orders
      await mediaApi.update(propertyId, item.id, { display_order: targetOrder });
      await mediaApi.update(propertyId, targetItem.id, { display_order: item.display_order });
      load();
    }
  };

  const moveDown = async (item: Media) => {
    const maxOrder = Math.max(...documentItems.map(m => m.display_order));
    if (item.display_order === maxOrder) return; // already at bottom

    const targetOrder = item.display_order + 1;
    const targetItem = documentItems.find(m => m.display_order === targetOrder);

    if (targetItem) {
      // Swap orders
      await mediaApi.update(propertyId, item.id, { display_order: targetOrder });
      await mediaApi.update(propertyId, targetItem.id, { display_order: item.display_order });
      load();
    }
  };

  const documentItems = items.filter(item => item.media_type === 'Document');

  return (
    <>
      <div className="section-header">
        <span className="section-title">Documents</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ Add</button>
      </div>
      {loading ? <Spinner /> : documentItems.length === 0 ? <EmptyState icon="📄" message="No documents uploaded yet." /> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Type</th><th>File</th><th>Primary</th><th>Order</th><th>Actions</th></tr></thead>
            <tbody>
              {documentItems.map(m => (
                <tr key={m.id}>
                  <td><Badge value={m.media_type} /></td>
                  <td><a href={m.file_url} target="_blank" rel="noreferrer" style={{ color: 'var(--gold)' }}>{m.file_name}</a></td>
                  <td>{m.is_primary ? '✓' : '—'}</td>
                  <td>{m.display_order}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => moveUp(m)}
                        disabled={m.display_order === 0}
                        title="Move up"
                      >
                        ↑
                      </button>
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => moveDown(m)}
                        disabled={m.display_order === Math.max(...documentItems.map(item => item.display_order))}
                        title="Move down"
                      >
                        ↓
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDelItem(m)} aria-label="Delete document">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showForm && (
        <Modal title="Add Document" onClose={() => setShowForm(false)} footer={
          <><button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button></>
        }>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>File Name</label>
              <input value={form.file_name} onChange={e => setForm(f => ({ ...f, file_name: e.target.value }))} />
            </div>
            <div className="form-group form-full">
              <label>File URL</label>
              <input value={form.file_url} onChange={e => setForm(f => ({ ...f, file_url: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
      {delItem && <ConfirmDialog message={`Delete "${delItem.file_name}"?`} onConfirm={async () => { await mediaApi.remove(propertyId, delItem.id); setDelItem(null); load(); }} onCancel={() => setDelItem(null)} />}
    </>
  );
};

// ─── Sub-section: Compliance ──────────────────────────────────
const ComplianceTab: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [items, setItems] = useState<Compliance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delItem, setDelItem] = useState<Compliance | null>(null);
  const [editItem, setEditItem] = useState<Compliance | null>(null);
  const [form, setForm] = useState({ compliance_type: 'EPC', compliance_status: 'Pending', certificate_number: '', issue_date: '', expiry_date: '', issued_by: '', remarks: '' });

  const load = useCallback(() => {
    complianceApi.getAll(propertyId).then(r => { setItems(r.data || []); setLoading(false); });
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (editItem) {
      // Update existing compliance
      await complianceApi.update(propertyId, editItem.id, form as any);
      setEditItem(null);
    } else {
      // Create new compliance
      await complianceApi.create(propertyId, form as any);
    }
    setShowForm(false);
    load();
  };

  const handleEdit = (item: Compliance) => {
    setEditItem(item);
    setForm({
      compliance_type: item.compliance_type,
      compliance_status: item.compliance_status,
      certificate_number: item.certificate_number || '',
      issue_date: item.issue_date || '',
      expiry_date: item.expiry_date || '',
      issued_by: item.issued_by || '',
      remarks: item.remarks || '',
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditItem(null);
    setForm({ compliance_type: 'EPC', compliance_status: 'Pending', certificate_number: '', issue_date: '', expiry_date: '', issued_by: '', remarks: '' });
  };

  return (
    <>
      <div className="section-header">
        <span className="section-title">Compliance</span>
        <button className="btn btn-primary btn-sm" onClick={() => { setEditItem(null); setForm({ compliance_type: 'EPC', compliance_status: 'Pending', certificate_number: '', issue_date: '', expiry_date: '', issued_by: '', remarks: '' }); setShowForm(true); }}>+ Add</button>
      </div>
      {loading ? <Spinner /> : items.length === 0 ? <EmptyState icon="📋" message="No compliance records." /> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Type</th><th>Certificate</th><th>Issue Date</th><th>Expiry</th><th>Status</th><th>Issued By</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(c => (
                <tr key={c.id}>
                  <td><Badge value={c.compliance_type} /></td>
                  <td className="text-muted">{c.certificate_number || '—'}</td>
                  <td className="text-muted">{fmtDate(c.issue_date)}</td>
                  <td className="text-muted">{fmtDate(c.expiry_date)}</td>
                  <td><Badge value={c.compliance_status} /></td>
                  <td className="text-muted">{c.issued_by || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => handleEdit(c)}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => setDelItem(c)} aria-label="Delete compliance">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showForm && (
        <Modal title={editItem ? "Edit Compliance" : "Add Compliance"} onClose={handleCancel} footer={
          <><button className="btn btn-ghost" onClick={handleCancel}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button></>
        }>
          <div className="form-grid">
            <div className="form-group">
              <label>Type</label>
              <select value={form.compliance_type} onChange={e => setForm(f => ({ ...f, compliance_type: e.target.value }))}>
                {['EPC', 'Gas', 'EICR', 'Licensing'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.compliance_status} onChange={e => setForm(f => ({ ...f, compliance_status: e.target.value }))}>
                {['Valid', 'ExpiringSoon', 'Expired', 'Pending'].map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group form-full">
              <label>Certificate Number</label>
              <input value={form.certificate_number} onChange={e => setForm(f => ({ ...f, certificate_number: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Issue Date</label>
              <input type="date" value={form.issue_date} onChange={e => setForm(f => ({ ...f, issue_date: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Expiry Date</label>
              <input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} />
            </div>
            <div className="form-group form-full">
              <label>Issued By</label>
              <input value={form.issued_by} onChange={e => setForm(f => ({ ...f, issued_by: e.target.value }))} />
            </div>
            <div className="form-group form-full">
              <label>Remarks</label>
              <textarea value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
      {delItem && <ConfirmDialog message="Delete this compliance record?" onConfirm={async () => { await complianceApi.remove(propertyId, delItem.id); setDelItem(null); load(); }} onCancel={() => setDelItem(null)} />}
    </>
  );
};

// ─── Sub-section: Viewings ────────────────────────────────────
const ViewingsTab: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [items, setItems] = useState<Viewing[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delItem, setDelItem] = useState<Viewing | null>(null);
  const [form, setForm] = useState({ scheduled_at: '', viewer_name: '', viewer_contact: '', outcome: '', feedback: '' });

  const load = useCallback(() => {
    viewingsApi.getAll(propertyId).then(r => { setItems(r.data || []); setLoading(false); });
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    await viewingsApi.create(propertyId, form as any);
    setShowForm(false);
    load();
  };

  return (
    <>
      <div className="section-header">
        <span className="section-title">Viewings</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ Schedule</button>
      </div>
      {loading ? <Spinner /> : items.length === 0 ? <EmptyState icon="👁" message="No viewings scheduled." /> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>Scheduled</th><th>Viewer</th><th>Contact</th><th>Outcome</th><th>Feedback</th><th></th></tr></thead>
            <tbody>
              {items.map(v => (
                <tr key={v.id}>
                  <td>{fmtDT(v.scheduled_at)}</td>
                  <td>{v.viewer_name}</td>
                  <td className="text-muted">{v.viewer_contact || '—'}</td>
                  <td>{v.outcome || '—'}</td>
                  <td className="text-muted" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.feedback || '—'}</td>
                  <td><button className="btn btn-danger btn-sm" onClick={() => setDelItem(v)} aria-label="Delete viewing">
                    <Trash2 size={16} />
                  </button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showForm && (
        <Modal title="Schedule Viewing" onClose={() => setShowForm(false)} footer={
          <><button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button></>
        }>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Scheduled At</label>
              <input type="datetime-local" value={form.scheduled_at} onChange={e => setForm(f => ({ ...f, scheduled_at: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Viewer Name</label>
              <input value={form.viewer_name} onChange={e => setForm(f => ({ ...f, viewer_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Contact</label>
              <input value={form.viewer_contact} onChange={e => setForm(f => ({ ...f, viewer_contact: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Outcome</label>
              <input value={form.outcome} onChange={e => setForm(f => ({ ...f, outcome: e.target.value }))} placeholder="Interested, Follow-up…" />
            </div>
            <div className="form-group form-full">
              <label>Feedback</label>
              <textarea value={form.feedback} onChange={e => setForm(f => ({ ...f, feedback: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
      {delItem && <ConfirmDialog message="Delete this viewing?" onConfirm={async () => { await viewingsApi.remove(propertyId, delItem.id); setDelItem(null); load(); }} onCancel={() => setDelItem(null)} />}
    </>
  );
};

// ─── Sub-section: Offers ──────────────────────────────────────
const OffersTab: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [items, setItems] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delItem, setDelItem] = useState<Offer | null>(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ offered_by_name: '', offered_by_contact: '', amount: '', currency_code: 'GBP', offer_date: '', status: 'Submitted', notes: '' });

  const load = useCallback(() => {
    offersApi.getAll(propertyId).then(r => { setItems(r.data || []); setLoading(false); });
  }, [propertyId]);

  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setError('');
    const res = await offersApi.create(propertyId, { ...form, amount: +form.amount } as any);
    if (!res.success) { setError(res.message || 'Failed'); return; }
    setShowForm(false);
    load();
  };

  const updateStatus = async (id: string, status: string) => {
    const res = await offersApi.update(propertyId, id, { status } as any);
    if (!(res as any).success) alert((res as any).message);
    load();
  };

  return (
    <>
      <div className="section-header">
        <span className="section-title">Offers</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShowForm(true)}>+ Add Offer</button>
      </div>
      {loading ? <Spinner /> : items.length === 0 ? <EmptyState icon="💷" message="No offers received." /> : (
        <div className="table-wrapper">
          <table>
            <thead><tr><th>From</th><th>Amount</th><th>Date</th><th>Status</th><th>Notes</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(o => (
                <tr key={o.id}>
                  <td>{o.offered_by_name}</td>
                  <td style={{ color: 'var(--gold)', fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{fmt(o.amount)}</td>
                  <td className="text-muted">{fmtDate(o.offer_date)}</td>
                  <td><Badge value={o.status} /></td>
                  <td className="text-muted" style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.notes || '—'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      {o.status === 'Submitted' && <button className="btn btn-ghost btn-sm" onClick={() => updateStatus(o.id, 'Accepted')}>Accept</button>}
                      {(o.status === 'Submitted' || o.status === 'UnderReview') && <button className="btn btn-ghost btn-sm" onClick={() => updateStatus(o.id, 'Rejected')}>Reject</button>}
                      <button className="btn btn-danger btn-sm" onClick={() => setDelItem(o)} aria-label="Delete offer">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {showForm && (
        <Modal title="Add Offer" onClose={() => { setShowForm(false); setError(''); }} footer={
          <><button className="btn btn-ghost" onClick={() => { setShowForm(false); setError(''); }}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button></>
        }>
          {error && <div className="alert alert-error mb-4">{error}</div>}
          <div className="form-grid">
            <div className="form-group">
              <label>Offered By</label>
              <input value={form.offered_by_name} onChange={e => setForm(f => ({ ...f, offered_by_name: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Contact</label>
              <input value={form.offered_by_contact} onChange={e => setForm(f => ({ ...f, offered_by_contact: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Amount (£)</label>
              <input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Offer Date</label>
              <input type="date" value={form.offer_date} onChange={e => setForm(f => ({ ...f, offer_date: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                {['Submitted', 'UnderReview', 'Accepted', 'Rejected', 'Withdrawn'].map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group form-full">
              <label>Notes</label>
              <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
        </Modal>
      )}
      {delItem && <ConfirmDialog message="Delete this offer?" onConfirm={async () => { await offersApi.remove(propertyId, delItem.id); setDelItem(null); load(); }} onCancel={() => setDelItem(null)} />}
    </>
  );
};

// ─── Sub-section: Tenancy agreements ─────────────────────────
const TenancyAgreementTab: React.FC<{ propertyId: string }> = ({ propertyId }) => {
  const [items, setItems] = useState<PropertyTenancyAgreement[]>([]);
  const [loading, setLoading] = useState(true);
  const [tenancies, setTenancies] = useState<Tenancy[]>([]);
  const [tenanciesLoading, setTenanciesLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [delItem, setDelItem] = useState<PropertyTenancyAgreement | null>(null);
  const [editItem, setEditItem] = useState<PropertyTenancyAgreement | null>(null);
  const [form, setForm] = useState({
    agreement_name: '',
    tenant_names: '',
    start_date: '',
    end_date: '',
    document_url: '',
    notes: '',
  });

  const load = useCallback(() => {
    tenancyAgreementsApi
      .getAll(propertyId)
      .then((r) => {
        setItems(r.data || []);
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
    tenancyApi
      .getAll({ property_id: propertyId })
      .then(r => setTenancies(r.data || []))
      .catch(() => setTenancies([]))
      .finally(() => setTenanciesLoading(false));
  }, [propertyId]);

  useEffect(() => {
    load();
  }, [load]);

  const emptyForm = () => ({
    agreement_name: '',
    tenant_names: '',
    start_date: '',
    end_date: '',
    document_url: '',
    notes: '',
  });

  const save = async () => {
    if (editItem) {
      await tenancyAgreementsApi.update(propertyId, editItem.id, form);
      setEditItem(null);
    } else {
      await tenancyAgreementsApi.create(propertyId, form);
    }
    setShowForm(false);
    load();
  };

  const handleEdit = (item: PropertyTenancyAgreement) => {
    setEditItem(item);
    setForm({
      agreement_name: item.agreement_name || '',
      tenant_names: item.tenant_names || '',
      start_date: item.start_date || '',
      end_date: item.end_date || '',
      document_url: item.document_url || '',
      notes: item.notes || '',
    });
    setShowForm(true);
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditItem(null);
    setForm(emptyForm());
  };

  return (
    <>
      {/* ── Tenancies (created via TenancyForm) ── */}
      <div className="section-header" style={{ marginBottom: 8 }}>
        <span className="section-title">Tenancies</span>
      </div>
      {tenanciesLoading ? (
        <Spinner />
      ) : tenancies.length === 0 ? (
        <EmptyState icon="🏠" message="No tenancies recorded for this property." />
      ) : (
        <div className="table-wrapper" style={{ marginBottom: 32 }}>
          <table>
            <thead>
              <tr>
                <th>Reference</th>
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
                  <td>{t.tenancy_type}</td>
                  <td className="text-muted">{fmtDate(t.start_date)}</td>
                  <td className="text-muted">{fmtDate(t.end_date)}</td>
                  <td>{fmt(t.rent)}</td>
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
    </>
  );
};

// ─── Main Detail Page ─────────────────────────────────────────
export const PropertyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');
  const [notesCount, setNotesCount] = useState(0);

  useEffect(() => {
    if (!id) return;
    propertiesApi.getOne(id).then(r => { setProperty(r.data || null); setLoading(false); });
  }, [id]);

  // For tab label count
  useEffect(() => {
    if (id) propertyNotesApi.getAll(id).then((r: any) => setNotesCount(r.data?.length || 0));
  }, [id]);

  if (loading) return <AppShell><Spinner /></AppShell>;
  if (!property) return <AppShell><EmptyState icon="🔍" message="Property not found." /></AppShell>;

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'notes', label: `Notes${notesCount ? ` (${notesCount})` : ''}` },
    { key: 'media', label: 'Media' },
    { key: 'documents', label: 'Documents' },
    { key: 'compliance', label: 'Compliance' },
    { key: 'viewings', label: 'Viewings' },
    { key: 'offers', label: 'Offers' },
    { key: 'tenancy_agreement', label: 'Tenancy agreement' },
  ];

  return (
    <AppShell pageTitle={property.property_reference}>
      <Link to="/properties" className="back-link">← Back to Properties</Link>

      {/* Hero */}
      <div className="card mb-6" style={{ borderColor: 'var(--border-2)' }}>
        <div style={{ padding: '28px 28px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: 6 }}>
              {property.property_reference}
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', fontWeight: 300, marginBottom: 6 }}>
              {property.title}
            </h2>
            <div style={{ color: 'var(--muted-2)', fontSize: '0.9rem', marginBottom: 12 }}>
              {[property.company_or_flat, property.door_number, property.line1, property.line2, property.area_name, property.city, property.postcode]
                .filter(Boolean)
                .join(', ')}
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.85rem', color: 'var(--muted-2)' }}>
              <span>🛏 {property.bedrooms} bed</span>
              <span>🚿 {property.bathrooms} bath</span>
              <span>🪑 {property.receptions} reception</span>
              <span>
                📐{' '}
                {property.size_area ||
                  (property.internal_area_sqm ? `${property.internal_area_sqm} sqm` : '—')}
              </span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Badge value={propertyStatusLabel(property.status)} />
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 300, color: 'var(--white)', marginTop: 8 }}>
              {property.listed_price ? `£${property.listed_price.toLocaleString('en-GB')}` : '—'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--muted-2)' }}>
              {[property.price_rent_label, property.property_category, property.tenure, property.property_type].filter(Boolean).join(' · ')}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs">
        {tabs.map(t => (
          <button key={t.key} className={`tab-btn ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      {tab === 'overview' && (
        <div>
          <div className="form-grid">
            {property.owner_id && (
              <div className="card">
                <div className="card-header"><span className="card-title">Owner</span></div>
                <div className="card-body">
                  <div className="detail-row">
                    <span className="detail-label">Name</span>
                    <span className="detail-value">{property.owner_full_name || '—'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Email</span>
                    <span className="detail-value">{property.owner_email || '—'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Phone</span>
                    <span className="detail-value">{property.owner_phone || '—'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Type</span>
                    <span className="detail-value">
                      {property.owner_contact_type ? <Badge value={property.owner_contact_type} /> : '—'}
                    </span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Organization</span>
                    <span className="detail-value">{property.owner_organization_name || '—'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Bank name</span>
                    <span className="detail-value">{property.owner_bank_name || '—'}</span>
                  </div>
                  <div className="detail-row">
                    <span className="detail-label">Address</span>
                    <span className="detail-value">
                      {[
                        property.owner_address_line1,
                        property.owner_address_line2,
                        [property.owner_address_city, property.owner_address_county]
                          .filter(Boolean)
                          .join(', '),
                        property.owner_address_postcode,
                        property.owner_address_country,
                      ]
                        .filter((part) => part && String(part).trim() !== '')
                        .join(', ') || '—'}
                    </span>
                  </div>
                </div>
              </div>
            )}
            <div className="card">
              <div className="card-header"><span className="card-title">Property Info</span></div>
              <div className="card-body">
                {[
                  ['Category', property.property_category],
                  ['Type', property.property_type],
                  ['Status', propertyStatusLabel(property.status)],
                  ['Tenure', property.tenure],
                  ['Bedrooms', property.bedrooms],
                  ['Bathrooms', property.bathrooms],
                  ['Receptions', property.receptions],
                  ['Size / area', property.size_area || '—'],
                  ['Internal Area', property.internal_area_sqm ? `${property.internal_area_sqm} sqm` : '—'],
                  ['Plot Area', property.plot_area_sqm ? `${property.plot_area_sqm} sqm` : '—'],
                  ['Price / rent label', property.price_rent_label || '—'],
                  ['Letting type', lettingTypeLabel(property.letting_type)],
                  ['Let fee type', letFeeTypeLabel(property.let_fee_type)],
                  ['Let fee (plus VAT)', property.let_fee_plus_vat != null ? fmt(property.let_fee_plus_vat) : '—'],
                  ['Keys', keysLabel(property.property_keys)],
                  ['Check: meter', yn(property.check_meter_location)],
                  ['Check: EPC', yn(property.check_epc)],
                  ['Check: shutters', yn(property.check_shutters)],
                  ['Check: electrical', yn(property.check_electrical)],
                  ['Available From', fmtDate(property.available_from)],
                  ['Created', fmtDate(property.created_at)],
                ].map(([k, v]) => (
                  <div className="detail-row" key={k as string}>
                    <span className="detail-label">{k}</span>
                    <span className="detail-value">{v as string}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Address</span></div>
              <div className="card-body">
                {[
                  ['Company / flat', property.company_or_flat],
                  ['Door number', property.door_number],
                  ['Line 1', property.line1],
                  ['Line 2', property.line2],
                  ['Area', property.area_name],
                  ['City', property.city],
                  ['County', property.county],
                  ['Postcode', property.postcode],
                  ['Country', property.country],
                  ['Latitude', property.latitude],
                  ['Longitude', property.longitude],
                ].map(([k, v]) => (
                  <div className="detail-row" key={k as string}>
                    <span className="detail-label">{k}</span>
                    <span className="detail-value">{v || '—'}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {(property.short_description || property.landlord_requirements || property.meter_location) && (
            <div className="card" style={{ marginTop: 16 }}>
              <div className="card-header"><span className="card-title">Letting details</span></div>
              <div className="card-body">
                {property.short_description && (
                  <p style={{ color: 'var(--white-dim)', lineHeight: 1.7, marginBottom: 12 }}>
                    <strong style={{ color: 'var(--muted-2)' }}>Short description</strong>
                    <br />
                    {property.short_description}
                  </p>
                )}
                {property.landlord_requirements && (
                  <p style={{ color: 'var(--white-dim)', lineHeight: 1.7, marginBottom: 12 }}>
                    <strong style={{ color: 'var(--muted-2)' }}>Landlord requirements</strong>
                    <br />
                    {property.landlord_requirements}
                  </p>
                )}
                {property.meter_location && (
                  <p style={{ color: 'var(--white-dim)', lineHeight: 1.7 }}>
                    <strong style={{ color: 'var(--muted-2)' }}>Meter location</strong>
                    <br />
                    {property.meter_location}
                  </p>
                )}
              </div>
            </div>
          )}
          {Array.from({ length: 10 }, (_, i) => property[`property_feature_${i + 1}` as keyof Property]).some(Boolean) && (
            <div className="card" style={{ marginTop: 16 }}>
              <div className="card-header"><span className="card-title">Features</span></div>
              <div className="card-body">
                {Array.from({ length: 10 }, (_, i) => {
                  const k = `property_feature_${i + 1}` as keyof Property;
                  const v = property[k] as string | undefined;
                  return v ? (
                    <div className="detail-row" key={k}>
                      <span className="detail-label">{i + 1}</span>
                      <span className="detail-value">{v}</span>
                    </div>
                  ) : null;
                })}
              </div>
            </div>
          )}
          {property.description && (
            <div className="card" style={{ marginTop: 16 }}>
              <div className="card-header"><span className="card-title">Description</span></div>
              <div className="card-body">
                <p style={{ color: 'var(--white-dim)', lineHeight: 1.7 }}>{property.description}</p>
              </div>
            </div>
          )}
          {property.notes && (
            <div className="card" style={{ marginTop: 16 }}>
              <div className="card-header"><span className="card-title">Notes</span></div>
              <div className="card-body">
                <p style={{ color: 'var(--white-dim)', lineHeight: 1.7 }}>{property.notes}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'notes' && <PropertyNotesSection propertyId={id!} />}
      {tab === 'media' && <MediaTab propertyId={id!} />}
      {tab === 'documents' && <DocumentTab propertyId={id!} />}
      {tab === 'compliance' && <ComplianceTab propertyId={id!} />}
      {tab === 'viewings' && <ViewingsTab propertyId={id!} />}
      {tab === 'offers' && <OffersTab propertyId={id!} />}
      {tab === 'tenancy_agreement' && <TenancyAgreementTab propertyId={id!} />}
    </AppShell>
  );
};
