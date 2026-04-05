// EditNoteModal.tsx
import React, { useState, useRef, useEffect } from 'react';
import { Modal } from '../ui';
import type { TenancyNote } from '../../services/tenancyApi';

interface EditNoteModalProps {
  note: TenancyNote;
  onSave: (data: { note_type: string; title: string; note_text: string; created_by?: string }) => void;
  onClose: () => void;
}


export const EditNoteModal: React.FC<EditNoteModalProps> = ({ note, onSave, onClose }) => {
  const [form, setForm] = useState({
    note_type: note.note_type || 'General',
    title: note.title,
    created_by: note.created_by || '',
  });
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.innerHTML = note.note_text;
    }
  }, [note]);

  const handleSave = () => {
    const note_text = editorRef.current?.innerHTML || '';
    onSave({ ...form, note_text });
  };

  return (
    <Modal
      title={`Edit Note: ${note.title}`}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSave}>Save Changes</button>
        </>
      }
    >
      <div className="form-grid">
        <div className="form-group">
          <label>Note Type *</label>
          <select value={form.note_type} onChange={e => setForm(f => ({ ...f, note_type: e.target.value }))}>
            <option value="General">General</option>
            <option value="Action">Action</option>
          </select>
        </div>
        <div className="form-group form-full">
          <label>Title *</label>
          <input
            value={form.title}
            onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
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
                    editorRef.current?.focus();
                  }}
                >{label}</button>
              ))}
            </div>
            {/* Editor */}
            <div
              ref={editorRef}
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
            value={form.created_by}
            onChange={e => setForm(f => ({ ...f, created_by: e.target.value }))}
            placeholder="Your name"
          />
        </div>
      </div>
    </Modal>
  );
};
