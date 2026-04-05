import React, { useState } from 'react';
import { Modal } from '../ui';
import type { Contractor } from '../../types';

interface Props {
  initial?: Partial<Contractor>;
  onSave: (data: Partial<Contractor>) => Promise<void>;
  onClose: () => void;
}

export const ContractorForm: React.FC<Props> = ({ initial = {}, onSave, onClose }) => {
  const [form, setForm] = useState<Partial<Contractor>>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    organization_name: '',
    description: '',
    address_line1: '',
    address_line2: '',
    city: '',
    county: '',
    postcode: '',
    country: 'United Kingdom',
    account_holder_name: '',
    bank_name: '',
    sort_code: '',
    account_number: '',
    ...initial,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof Contractor) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f: Partial<Contractor>) => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async () => {
    if (!form.first_name?.trim() || !form.last_name?.trim()) {
      setError('Please fill in required fields: First Name and Last Name.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(form);
      onClose();
    } catch (e: any) {
      setError(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={initial.id ? 'Edit Contractor' : 'New Contractor'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Contractor'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            👤 Contractor Details
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>First Name *</label>
              <input value={form.first_name || ''} onChange={set('first_name')} placeholder="e.g. John" />
            </div>
            <div className="form-group">
              <label>Last Name *</label>
              <input value={form.last_name || ''} onChange={set('last_name')} placeholder="e.g. Smith" />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email || ''} onChange={set('email')} placeholder="john@example.com" />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone || ''} onChange={set('phone')} placeholder="+44 7700 900001" />
            </div>
            <div className="form-group form-full">
              <label>Company</label>
              <input value={form.organization_name || ''} onChange={set('organization_name')} placeholder="e.g. BuildRight Ltd" />
            </div>
            <div className="form-group form-full">
              <label>Description</label>
              <textarea
                value={form.description || ''}
                onChange={set('description')}
                placeholder="Skills, specialisms, or general notes about the contractor"
                rows={3}
              />
            </div>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            📍 Address
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Address Line 1</label>
              <input value={form.address_line1 || ''} onChange={set('address_line1')} placeholder="e.g. 12 Victoria Road" />
            </div>
            <div className="form-group form-full">
              <label>Address Line 2</label>
              <input value={form.address_line2 || ''} onChange={set('address_line2')} placeholder="e.g. BuildRight Ltd" />
            </div>
            <div className="form-group">
              <label>City</label>
              <input value={form.city || ''} onChange={set('city')} placeholder="e.g. Leeds" />
            </div>
            <div className="form-group">
              <label>County</label>
              <input value={form.county || ''} onChange={set('county')} placeholder="e.g. West Yorkshire" />
            </div>
            <div className="form-group">
              <label>Postcode</label>
              <input value={form.postcode || ''} onChange={set('postcode')} placeholder="e.g. LS1 4AP" />
            </div>
            <div className="form-group">
              <label>Country</label>
              <input value={form.country || ''} onChange={set('country')} placeholder="e.g. United Kingdom" />
            </div>
          </div>
        </div>

        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            🏦 Bank Details
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Account Holder Name</label>
              <input value={form.account_holder_name || ''} onChange={set('account_holder_name')} placeholder="e.g. John Smith" />
            </div>
            <div className="form-group">
              <label>Bank Name</label>
              <input value={form.bank_name || ''} onChange={set('bank_name')} placeholder="e.g. Barclays Bank" />
            </div>
            <div className="form-group">
              <label>Sort Code</label>
              <input value={form.sort_code || ''} onChange={set('sort_code')} placeholder="e.g. 20-00-00" />
            </div>
            <div className="form-group">
              <label>Account Number</label>
              <input value={form.account_number || ''} onChange={set('account_number')} placeholder="e.g. 12345678" />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};