import React from 'react';

// ─── Badge ────────────────────────────────────────────────────
interface BadgeProps { value: string; className?: string; }
export const Badge: React.FC<BadgeProps> = ({ value }) => {
  const cls = value.toLowerCase().replace(/[^a-z0-9]/g, '');
  return <span className={`badge badge-${cls}`}>{value}</span>;
};

// ─── Spinner ──────────────────────────────────────────────────
export const Spinner: React.FC = () => (
  <div className="loading"><div className="spinner" /> Loading…</div>
);

// ─── Modal ────────────────────────────────────────────────────
interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
}
export const Modal: React.FC<ModalProps> = ({ title, onClose, children, footer }) => (
  <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
    <div className="modal">
      <div className="modal-header">
        <h2 className="modal-title">{title}</h2>
        <button className="btn btn-ghost btn-sm btn-icon" onClick={onClose}>✕</button>
      </div>
      <div className="modal-body">{children}</div>
      {footer && <div className="modal-footer">{footer}</div>}
    </div>
  </div>
);

// ─── Confirm Dialog ───────────────────────────────────────────
interface ConfirmProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}
export const ConfirmDialog: React.FC<ConfirmProps> = ({ message, onConfirm, onCancel }) => (
  <Modal
    title="Confirm Action"
    onClose={onCancel}
    footer={
      <>
        <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-danger" onClick={onConfirm}>Delete</button>
      </>
    }
  >
    <p style={{ color: 'var(--white-dim)' }}>{message}</p>
  </Modal>
);

// ─── Empty State ──────────────────────────────────────────────
interface EmptyProps { icon?: string; message: string; }
export const EmptyState: React.FC<EmptyProps> = ({ icon = '📭', message }) => (
  <div className="empty-state">
    <div className="empty-state-icon">{icon}</div>
    <p>{message}</p>
  </div>
);
