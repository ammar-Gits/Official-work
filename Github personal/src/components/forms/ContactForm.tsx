import React, { useState } from 'react';
import { Modal } from '../ui';
import type { Contact } from '../../types';

interface Props {
  initial?: Partial<Contact>;
  onSave: (data: Partial<Contact>) => Promise<void>;
  onClose: () => void;
}

const CONTACT_TYPES = ['Vendor', 'Buyer', 'Landlord', 'Solicitor'];
const LANDLORD_TYPES = ['Landlord'];
const VENDOR_BUYER_SOLICITOR_TYPES = ['Vendor', 'Buyer', 'Solicitor'];

export const ContactForm: React.FC<Props> = ({ initial = {}, onSave, onClose }) => {
  const [form, setForm] = useState<Partial<Contact>>({
    full_name: '',
    email: '',
    phone: '',
    contact_type: 'Buyer',
    address_line1: '',
    address_line2: '',
    city: '',
    county: '',
    postcode: '',
    country: 'United Kingdom',
    organization_name: '',
    account_holder_name: '',
    bank_name: '',
    sort_code: '',
    account_number: '',
    special_instruction1: '',
    special_instruction2: '',
    landlord_id_check: false,
    proof_of_address: false,
    passport: false,
    landlord_agreement: false,
    ...initial,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof Contact) => (e: React.ChangeEvent<any>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const isLandlordType = LANDLORD_TYPES.includes(form.contact_type || '');
  const isVendorBuyerOrSolicitor = VENDOR_BUYER_SOLICITOR_TYPES.includes(form.contact_type || '');

  const handleSubmit = async () => {
    if (!form.full_name?.trim() || !form.contact_type) {
      setError('Please fill in required fields: Full Name and Contact Type.');
      return;
    }
    if (isLandlordType && !form.organization_name?.trim()) {
      setError('Organization Name is required for Landlord contacts.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave(form);
    } catch (err: any) {
      setError(err?.message || 'Failed to save contact.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={initial?.full_name ? 'Edit Contact' : 'Add Contact'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Contact'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* Contact Details */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            👤 Contact Details
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Full Name *</label>
              <input value={form.full_name || ''} onChange={set('full_name')} placeholder="e.g. John Smith" />
            </div>
            <div className="form-group">
              <label>Email</label>
              <input type="email" value={form.email || ''} onChange={set('email')} placeholder="john@example.com" />
            </div>
            <div className="form-group">
              <label>Phone</label>
              <input value={form.phone || ''} onChange={set('phone')} placeholder="+44 7700 900001" />
            </div>
            <div className="form-group">
              <label>Contact Type *</label>
              <select value={form.contact_type} onChange={set('contact_type')}>
                {CONTACT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* Owner Account */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            🏢 Owner Account{' '}
            {!isLandlordType && (
              <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal', color: 'var(--muted-2)', fontSize: '0.7rem' }}>
                (Optional)
              </span>
            )}
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Organization Name {isLandlordType ? '*' : ''}</label>
              <input value={form.organization_name || ''} onChange={set('organization_name')} placeholder="e.g. S K First Group Ltd" />
            </div>
          </div>
        </div>

        {/* Address */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            📍 Address{' '}
            <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal', color: 'var(--muted-2)', fontSize: '0.7rem' }}>
              (Optional)
            </span>
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Address Line 1</label>
              <input value={form.address_line1 || ''} onChange={set('address_line1')} placeholder="123 Main Street" />
            </div>
            <div className="form-group form-full">
              <label>Address Line 2</label>
              <input value={form.address_line2 || ''} onChange={set('address_line2')} placeholder="Apt 4B" />
            </div>
            <div className="form-group">
              <label>City</label>
              <input value={form.city || ''} onChange={set('city')} placeholder="London" />
            </div>
            <div className="form-group">
              <label>County</label>
              <input value={form.county || ''} onChange={set('county')} placeholder="Greater London" />
            </div>
            <div className="form-group">
              <label>Postcode</label>
              <input value={form.postcode || ''} onChange={set('postcode')} placeholder="SW1A 1AA" />
            </div>
            <div className="form-group">
              <label>Country</label>
              <input value={form.country || ''} onChange={set('country')} placeholder="United Kingdom" />
            </div>
          </div>
        </div>

        {/* Bank Details */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            🏦 Bank Details{' '}
            <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal', color: 'var(--muted-2)', fontSize: '0.7rem' }}>
              (Optional)
            </span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Account Holder Name</label>
              <input value={form.account_holder_name || ''} onChange={set('account_holder_name')} placeholder="Account holder name" />
            </div>
            <div className="form-group">
              <label>Bank Name</label>
              <input value={form.bank_name || ''} onChange={set('bank_name')} placeholder="Bank name" />
            </div>
            <div className="form-group">
              <label>Sort Code</label>
              <input value={form.sort_code || ''} onChange={set('sort_code')} placeholder="00-00-00" />
            </div>
            <div className="form-group">
              <label>Account Number</label>
              <input value={form.account_number || ''} onChange={set('account_number')} placeholder="12345678" />
            </div>
          </div>
        </div>

        {/* Special Instructions */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            📝 Special Instructions{' '}
            <span style={{ fontWeight: 400, textTransform: 'none', letterSpacing: 'normal', color: 'var(--muted-2)', fontSize: '0.7rem' }}>
              (Optional)
            </span>
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Special Instruction 1</label>
              <input value={form.special_instruction1 || ''} onChange={set('special_instruction1')} placeholder="e.g. prefer monthly payouts" />
            </div>
            <div className="form-group form-full">
              <label>Special Instruction 2</label>
              <input value={form.special_instruction2 || ''} onChange={set('special_instruction2')} placeholder="e.g. contact via app only" />
            </div>
          </div>
        </div>

        {/* Verification Checks */}
        {(isLandlordType || isVendorBuyerOrSolicitor) && (
          <div>
            <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
              ✅ Verification Checks
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
              {isLandlordType && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!form.landlord_id_check}
                    onChange={e => setForm(f => ({ ...f, landlord_id_check: e.target.checked }))}
                    style={{ width: '16px', height: '16px', flexShrink: 0 }}
                  />
                  <span>Landlord ID check</span>
                </label>
              )}
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!form.proof_of_address}
                  onChange={e => setForm(f => ({ ...f, proof_of_address: e.target.checked }))}
                  style={{ width: '16px', height: '16px', flexShrink: 0 }}
                />
                <span>Proof of address (within last 3 months)</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={!!form.passport}
                  onChange={e => setForm(f => ({ ...f, passport: e.target.checked }))}
                  style={{ width: '16px', height: '16px', flexShrink: 0 }}
                />
                <span>Passport</span>
              </label>
              {isLandlordType && (
                <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={!!form.landlord_agreement}
                    onChange={e => setForm(f => ({ ...f, landlord_agreement: e.target.checked }))}
                    style={{ width: '16px', height: '16px', flexShrink: 0 }}
                  />
                  <span>Landlord agreement / permission to rent</span>
                </label>
              )}
            </div>
          </div>
        )}

      </div>
    </Modal>
  );
};