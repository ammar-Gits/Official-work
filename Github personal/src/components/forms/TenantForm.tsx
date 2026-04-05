import React, { useState } from 'react';
import { Modal } from '../ui';
import type { Tenant, TenantAddress, TenantBankDetails } from '../../types';

interface Props {
  initial?: Partial<Tenant>;
  onSave: (data: Partial<Tenant>) => Promise<void>;
  onClose: () => void;
}

const TENANT_TYPES = ['Private', 'Organization'];
const TITLES = ['Mr', 'Mrs', 'Dr', 'Miss', 'Ms'];

const ALL_CHECK_TYPES = [
  { key: 'ID_CHECK', label: 'ID Check' },
  { key: 'PROOF_OF_ADDRESS', label: 'Proof of Address' },
  { key: 'PASSPORT', label: 'Passport' },
  { key: 'PROOF_OF_INCOME', label: 'Proof of Income' },
  { key: 'BANK_STATEMENT', label: 'Bank Statement' },
  { key: 'REFERENCES', label: 'References' },
  { key: 'CREDIT_CHECK', label: 'Credit Check' },
];

export const TenantForm: React.FC<Props> = ({ initial = {}, onSave, onClose }) => {
  function toDateInputValue(date: string | undefined): string {
    if (!date) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
    const d = new Date(date);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
    return '';
  }

  const [form, setForm] = useState<{
    tenant_type: string;
    title?: string;
    contact_name?: string;
    username: string;
    email?: string;
    email_2?: string;
    email_3?: string;
    email_4?: string;
    phone?: string;
    date_of_birth?: string;
    ni_number?: string;
    special_instruction_1?: string;
    special_instruction_2?: string;
    address?: Partial<TenantAddress>;
    bank_details?: Partial<TenantBankDetails>;
  }>(() => ({
    tenant_type: initial.tenant_type || 'Private',
    title: initial.title,
    contact_name: initial.contact_name || '',
    username: initial.username || '',
    email: initial.email,
    email_2: initial.email_2,
    email_3: initial.email_3,
    email_4: initial.email_4,
    phone: initial.phone,
    date_of_birth: toDateInputValue(initial.date_of_birth),
    ni_number: initial.ni_number,
    special_instruction_1: initial.special_instruction_1,
    special_instruction_2: initial.special_instruction_2,
    address: {
      company_or_flat: '',
      door_number: '',
      address_line1: '',
      address_line2: '',
      area_name: '',
      city: '',
      postcode: '',
      ...(initial.addresses?.[0] || {}),
    },
    bank_details: {
      account_holder_name: '',
      bank_name: '',
      sort_code: '',
      account_number: '',
      ...(initial.bank_details?.[0] || {}),
    },
  }));

  const [checks, setChecks] = useState<Record<string, boolean>>(() => {
    const initialChecks: Record<string, boolean> = {};
    ALL_CHECK_TYPES.forEach(({ key }) => {
      initialChecks[key] = false;
    });
    if (Array.isArray(initial.checks)) {
      initial.checks.forEach(check => {
        if (check?.check_type && initialChecks.hasOwnProperty(check.check_type)) {
          initialChecks[check.check_type] = true;
        }
      });
    }
    return initialChecks;
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const set = (k: string, section?: 'address' | 'bank_details') => (e: React.ChangeEvent<any>) => {
    let value = e.target.value;
    if (!section && k === 'date_of_birth') {
      value = toDateInputValue(value);
    }
    if (section) {
      setForm(f => ({ ...f, [section]: { ...(f[section] || {}), [k]: value } }));
    } else {
      setForm(f => ({ ...f, [k]: value }));
    }
  };

  const handleCheckboxChange = (key: string) => {
    setChecks(c => ({ ...c, [key]: !c[key] }));
  };

  const handleSubmit = async () => {
    if (!form.username || !form.tenant_type || !form.email) {
      setError('Please fill in required fields: Username, Tenant Type, and Primary Email.');
      return;
    }

    const hasChecks = Object.values(checks).some(v => v);
    if (!hasChecks) {
      setError('Please check at least one tenant verification item before saving.');
      return;
    }

    const payload: any = {
      ...form,
      date_of_birth: toDateInputValue(form.date_of_birth),
      contact_name: form.contact_name,
      checks: Object.entries(checks)
        .filter(([, checked]) => checked)
        .map(([check_type]) => ({ check_type, status: 'Pending' })),
    };

    setSaving(true);
    setError('');
    try {
      await onSave(payload);
      onClose();
    } catch (e: any) {
      setError(e.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={initial.id ? 'Edit Tenant' : 'New Tenant'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Tenant'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* Basic Information */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            👤 Basic Information
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Tenant Type *</label>
              <select value={form.tenant_type} onChange={set('tenant_type')}>
                {TENANT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Title</label>
              <select value={form.title || ''} onChange={set('title')}>
                <option value="">—</option>
                {TITLES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Contact Name</label>
              <input value={form.contact_name || ''} onChange={set('contact_name')} placeholder="e.g. John Doe" />
            </div>
            <div className="form-group form-full">
              <label>Username *</label>
              <input value={form.username || ''} onChange={set('username')} placeholder="e.g. john_doe" />
            </div>
            <div className="form-group">
              <label>Primary Email *</label>
              <input type="email" value={form.email || ''} onChange={set('email')} placeholder="john@example.com" />
            </div>
            <div className="form-group">
              <label>Contact Number</label>
              <input value={form.phone || ''} onChange={set('phone')} placeholder="e.g. +44 7700 900001" />
            </div>
            <div className="form-group">
              <label>Date of Birth (Optional)</label>
              <input type="date" value={form.date_of_birth || ''} onChange={set('date_of_birth')} />
            </div>
            <div className="form-group">
              <label>NI Number</label>
              <input value={form.ni_number || ''} onChange={set('ni_number')} placeholder="e.g. AB123456C" />
            </div>
          </div>
        </div>

        {/* Address */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            📍 Address (Optional)
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Company or Flat</label>
              <input value={form.address?.company_or_flat || ''} onChange={set('company_or_flat', 'address')} placeholder="e.g. Apt 4B or Company Name" />
            </div>
            <div className="form-group">
              <label>Door Number</label>
              <input value={form.address?.door_number || ''} onChange={set('door_number', 'address')} placeholder="e.g. 123" />
            </div>
            <div className="form-group form-full">
              <label>Address Line 1</label>
              <input value={form.address?.address_line1 || ''} onChange={set('address_line1', 'address')} placeholder="123 Main Street" />
            </div>
            <div className="form-group form-full">
              <label>Address Line 2</label>
              <input value={form.address?.address_line2 || ''} onChange={set('address_line2', 'address')} placeholder="Additional address info" />
            </div>
            <div className="form-group">
              <label>Area Name</label>
              <input value={form.address?.area_name || ''} onChange={set('area_name', 'address')} placeholder="e.g. Central London" />
            </div>
            <div className="form-group">
              <label>City</label>
              <input value={form.address?.city || ''} onChange={set('city', 'address')} placeholder="London" />
            </div>
            <div className="form-group">
              <label>Postcode</label>
              <input value={form.address?.postcode || ''} onChange={set('postcode', 'address')} placeholder="SW1A 1AA" />
            </div>
          </div>
        </div>

        {/* Bank Details */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            🏦 Bank Details (Optional)
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Account Holder Name</label>
              <input value={form.bank_details?.account_holder_name || ''} onChange={set('account_holder_name', 'bank_details')} placeholder="Account holder name" />
            </div>
            <div className="form-group">
              <label>Bank Name</label>
              <input value={form.bank_details?.bank_name || ''} onChange={set('bank_name', 'bank_details')} placeholder="Bank name" />
            </div>
            <div className="form-group">
              <label>Sort Code</label>
              <input value={form.bank_details?.sort_code || ''} onChange={set('sort_code', 'bank_details')} placeholder="00-00-00" />
            </div>
            <div className="form-group">
              <label>Account Number</label>
              <input value={form.bank_details?.account_number || ''} onChange={set('account_number', 'bank_details')} placeholder="12345678" />
            </div>
          </div>
        </div>

        {/* Additional Emails */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            📧 Additional Emails (Optional)
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label>Secondary Email 1</label>
              <input type="email" value={form.email_2 || ''} onChange={set('email_2')} placeholder="secondary@example.com" />
            </div>
            <div className="form-group">
              <label>Secondary Email 2</label>
              <input type="email" value={form.email_3 || ''} onChange={set('email_3')} placeholder="secondary2@example.com" />
            </div>
            <div className="form-group">
              <label>Secondary Email 3</label>
              <input type="email" value={form.email_4 || ''} onChange={set('email_4')} placeholder="secondary3@example.com" />
            </div>
          </div>
        </div>

        {/* Special Instructions */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            📝 Special Instructions (Optional)
          </div>
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Special Instruction 1</label>
              <input value={form.special_instruction_1 || ''} onChange={set('special_instruction_1')} placeholder="e.g. prefers evening viewings" />
            </div>
            <div className="form-group form-full">
              <label>Special Instruction 2</label>
              <input value={form.special_instruction_2 || ''} onChange={set('special_instruction_2')} placeholder="e.g. has a pet" />
            </div>
          </div>
        </div>

        {/* Verification Checks */}
        <div>
          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.15em', color: 'var(--gold)', marginBottom: '16px', fontWeight: '600' }}>
            ✅ Tenant Verification Checks
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
            {ALL_CHECK_TYPES.map(({ key, label }) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checks[key]}
                  onChange={() => handleCheckboxChange(key)}
                  style={{ width: '16px', height: '16px', flexShrink: 0 }}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </div>

      </div>
    </Modal>
  );
};