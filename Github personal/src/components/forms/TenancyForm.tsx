import React, { useState } from 'react';
import { Modal } from '../ui';

// ─── Option Sets ──────────────────────────────────────────────────────────────

const TENANCY_TYPES = ['Managed', 'Let Only'] as const;
const TENANCY_STATUSES = ['Active', 'Pending', 'Terminated'] as const;
const RENT_FREQUENCIES = ['PCM', 'Weekly', 'Quarterly', 'Annually'] as const;
const FEE_TYPES = ['fixed', 'percentage'] as const;
const TERM_MONTHS = [3, 6, 12, 24, 36, 48, 60] as const;

const NOTIFIED_GAS_OPTIONS = ['Yes', 'No', 'Included', 'No gas supply'] as const;
const NOTIFIED_UTILITY_OPTIONS = ['Yes', 'No', 'Included'] as const;
const YES_NO_OPTIONS = ['Yes', 'No'] as const;
const GAS_CERT_OPTIONS = ['Yes', 'No', 'No gas supply'] as const;
const METER_OPTIONS = ['Yes', 'No', 'Bills included'] as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TenancyFormData {
  tenancy_type: string;
  status: string;
  property_id: string;
  tenant_1_id: string;
  tenant_2_id?: string;
  tenant_3_id?: string;
  tenant_4_id?: string;
  rent: string;
  rent_frequency: string;
  management_fee?: string;
  management_fee_type?: string;
  management_fee_exclude_vat: boolean;
  let_fee?: string;
  let_fee_type?: string;
  deposit?: string;
  deposit_held_by?: string;
  deposit_reference?: string;
  agreement_date: string;
  start_date: string;
  term_months: string;
  end_date: string;
  rent_due_date: string;
  notified_gas: string;
  notified_electric: string;
  notified_water: string;
  notified_council: string;
  how_to_rent_guide: string;
  gas_certificate: string;
  electric_certificate: string;
  epc_certificate: string;
  gas_meter: string;
  electric_meter: string;
  water_meter: string;
  description?: string;
}

interface PropertyOption {
  id: string;
  label: string;
}

interface TenantOption {
  id: string;
  label: string;
}

interface Props {
  initial?: Partial<TenancyFormData>;
  properties: PropertyOption[];
  tenants: TenantOption[];
  onSave: (data: TenancyFormData) => Promise<void>;
  onClose: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const EMPTY: TenancyFormData = {
  tenancy_type: 'Managed',
  status: 'Pending',
  property_id: '',
  tenant_1_id: '',
  tenant_2_id: '',
  tenant_3_id: '',
  tenant_4_id: '',
  rent: '',
  rent_frequency: 'PCM',
  management_fee: '',
  management_fee_type: 'percentage',
  management_fee_exclude_vat: false,
  let_fee: '',
  let_fee_type: 'percentage',
  deposit: '',
  deposit_held_by: '',
  deposit_reference: '',
  agreement_date: '',
  start_date: '',
  term_months: '12',
  end_date: '',
  rent_due_date: '1',
  notified_gas: 'No',
  notified_electric: 'No',
  notified_water: 'No',
  notified_council: 'No',
  how_to_rent_guide: 'No',
  gas_certificate: 'No',
  electric_certificate: 'No',
  epc_certificate: 'No',
  gas_meter: 'No',
  electric_meter: 'No',
  water_meter: 'No',
  description: '',
};

/** Auto-calculate end date from start_date + term_months */
function calcEndDate(startDate: string, termMonths: number): string {
  if (!startDate || !termMonths) return '';
  const d = new Date(startDate);
  d.setMonth(d.getMonth() + termMonths);
  return d.toISOString().split('T')[0];
}

// ─── Section Header ───────────────────────────────────────────────────────────

const SectionHeader: React.FC<{ icon: string; label: string }> = ({ icon, label }) => (
  <div style={{
    fontSize: '0.75rem',
    textTransform: 'uppercase',
    letterSpacing: '0.15em',
    color: 'var(--gold)',
    marginBottom: '16px',
    fontWeight: '600',
  }}>
    {icon} {label}
  </div>
);

// ─── Component ────────────────────────────────────────────────────────────────

export const TenancyForm: React.FC<Props> = ({
  initial = {},
  properties,
  tenants,
  onSave,
  onClose,
}) => {
  // Helper to ensure date is always YYYY-MM-DD
  function toDateInputValue(date: string | undefined): string {
    if (!date) return '';
    // If already YYYY-MM-DD, return as is
    if (/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
    // If ISO string, extract date part
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      return d.toISOString().slice(0, 10);
    }
    return '';
  }

  const [form, setForm] = useState<TenancyFormData>(() => {
    const f = { ...EMPTY, ...initial };
    // Ensure all date fields are always YYYY-MM-DD for input
    return {
      ...f,
      agreement_date: toDateInputValue(f.agreement_date),
      start_date: toDateInputValue(f.start_date),
      end_date: toDateInputValue(f.end_date),
    };
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Generic field setter
  const set = (key: keyof TenancyFormData) => (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => {
    let value: any = e.target.value;
    // For date fields, always keep as YYYY-MM-DD
    if (['agreement_date', 'start_date', 'end_date'].includes(key)) {
      value = toDateInputValue(value);
    }
    setForm(f => ({ ...f, [key]: value }));
  };

  // Handle start_date or term_months change and auto-update end_date
  const handleStartDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const start = toDateInputValue(e.target.value);
    const end = calcEndDate(start, Number(form.term_months));
    setForm(f => ({ ...f, start_date: start, end_date: end }));
  };

  const handleTermChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const term = e.target.value;
    const end = calcEndDate(form.start_date, Number(term));
    setForm(f => ({ ...f, term_months: term, end_date: end }));
  };

  const handleSubmit = async () => {
    if (!form.property_id) { setError('Please select a property.'); return; }
    if (!form.tenant_1_id) { setError('Please select the primary tenant.'); return; }
    if (!form.rent) { setError('Rent is required.'); return; }
    if (!form.agreement_date) { setError('Agreement date is required.'); return; }
    if (!form.start_date) { setError('Start date is required.'); return; }
    if (!form.end_date) { setError('End date is required.'); return; }
    if (!form.rent_due_date) { setError('Rent due date is required.'); return; }

    // Ensure all date fields are always YYYY-MM-DD before sending
    const payload: TenancyFormData = {
      ...form,
      agreement_date: toDateInputValue(form.agreement_date),
      start_date: toDateInputValue(form.start_date),
      end_date: toDateInputValue(form.end_date),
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
      title={(initial as any).id ? 'Edit Tenancy' : 'New Tenancy'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Tenancy'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

        {/* ── Agreement Overview ─────────────────────────────────── */}
        <div>
          <SectionHeader icon="📋" label="Agreement Overview" />
          <div className="form-grid">
            <div className="form-group">
              <label>Tenancy Type</label>
              <select value={form.tenancy_type} onChange={set('tenancy_type')}>
                {TENANCY_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Agreement Status *</label>
              <select value={form.status} onChange={set('status')}>
                {TENANCY_STATUSES.map(s => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div className="form-group form-full">
              <label>Property *</label>
              <select value={form.property_id} onChange={set('property_id')}>
                <option value="">— Select property —</option>
                {properties.map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── Tenants ────────────────────────────────────────────── */}
        <div>
          <SectionHeader icon="👥" label="Tenants" />
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Primary Tenant *</label>
              <select value={form.tenant_1_id} onChange={set('tenant_1_id')}>
                <option value="">— Select tenant —</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>2nd Tenant</label>
              <select value={form.tenant_2_id || ''} onChange={set('tenant_2_id')}>
                <option value="">— None —</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>3rd Tenant</label>
              <select value={form.tenant_3_id || ''} onChange={set('tenant_3_id')}>
                <option value="">— None —</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>4th Tenant</label>
              <select value={form.tenant_4_id || ''} onChange={set('tenant_4_id')}>
                <option value="">— None —</option>
                {tenants.map(t => (
                  <option key={t.id} value={t.id}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── Financial Details ──────────────────────────────────── */}
        <div>
          <SectionHeader icon="💷" label="Financial Details" />
          <div className="form-grid">
            <div className="form-group">
              <label>Rent *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.rent}
                onChange={set('rent')}
                placeholder="e.g. 1200.00"
              />
            </div>
            <div className="form-group">
              <label>Rent Frequency *</label>
              <select value={form.rent_frequency} onChange={set('rent_frequency')}>
                {RENT_FREQUENCIES.map(f => <option key={f}>{f}</option>)}
              </select>
            </div>

            {/* Management Fee */}
            <div className="form-group">
              <label>Management Fee *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.management_fee || ''}
                onChange={set('management_fee')}
                placeholder="e.g. 10 or 150.00"
              />
            </div>
            <div className="form-group">
              <label>Management Fee Type *</label>
              <select value={form.management_fee_type || ''} onChange={set('management_fee_type')}>
                <option value="">— Select —</option>
                {FEE_TYPES.map(t => (
                  <option key={t} value={t}>{t === 'fixed' ? 'Fixed (£)' : 'Percentage (%)'}</option>
                ))}
              </select>
            </div>
            <div className="form-group form-full">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={form.management_fee_exclude_vat}
                  onChange={e => setForm(f => ({ ...f, management_fee_exclude_vat: e.target.checked }))}
                />
                Exclude VAT from Management Fee
              </label>
            </div>

            {/* Let Fee */}
            <div className="form-group">
              <label>Let Fee *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.let_fee || ''}
                onChange={set('let_fee')}
                placeholder="e.g. 10 or 500.00"
              />
            </div>
            <div className="form-group">
              <label>Let Fee Type *</label>
              <select value={form.let_fee_type || ''} onChange={set('let_fee_type')}>
                <option value="">— Select —</option>
                {FEE_TYPES.map(t => (
                  <option key={t} value={t}>{t === 'fixed' ? 'Fixed (£)' : 'Percentage (%)'}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* ── Deposit ────────────────────────────────────────────── */}
        <div>
          <SectionHeader icon="🔒" label="Deposit" />
          <div className="form-grid">
            <div className="form-group">
              <label>Deposit Amount *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.deposit || ''}
                onChange={set('deposit')}
                placeholder="e.g. 2400.00"
              />
            </div>
            <div className="form-group">
              <label>Deposit Held By *</label>
              <input
                value={form.deposit_held_by || ''}
                onChange={set('deposit_held_by')}
                placeholder="e.g. Agent, DPS, mydeposits"
              />
            </div>
            <div className="form-group">
              <label>Deposit Reference</label>
              <input
                value={form.deposit_reference || ''}
                onChange={set('deposit_reference')}
                placeholder="e.g. DPS-123456"
              />
            </div>
          </div>
        </div>

        {/* ── Agreement Dates ────────────────────────────────────── */}
        <div>
          <SectionHeader icon="📅" label="Agreement Dates" />
          <div className="form-grid">
            <div className="form-group">
              <label>Agreement Date *</label>
              <input type="date" value={form.agreement_date} onChange={set('agreement_date')} />
            </div>
            <div className="form-group">
              <label>Start Date *</label>
              <input type="date" value={form.start_date} onChange={handleStartDateChange} />
            </div>
            <div className="form-group">
              <label>Term *</label>
              <select value={form.term_months} onChange={handleTermChange}>
                {TERM_MONTHS.map(m => (
                  <option key={m} value={m}>{m} months</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>End Date *</label>
              <input
                type="date"
                value={form.end_date}
                onChange={set('end_date')}
                placeholder="Auto-calculated"
              />
            </div>
            <div className="form-group">
              <label>Rent Due Date *</label>
              <input
                type="number"
                min="1"
                max="28"
                value={form.rent_due_date}
                onChange={set('rent_due_date')}
                placeholder="Day of month (1–28)"
              />
            </div>
          </div>
        </div>

        {/* ── Notifying Utilities ────────────────────────────────── */}
        <div>
          <SectionHeader icon="🔔" label="Notifying Utilities" />
          <div className="form-grid">
            <div className="form-group">
              <label>Notified Gas *</label>
              <select value={form.notified_gas} onChange={set('notified_gas')}>
                {NOTIFIED_GAS_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notified Electric *</label>
              <select value={form.notified_electric} onChange={set('notified_electric')}>
                {NOTIFIED_UTILITY_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notified Water *</label>
              <select value={form.notified_water} onChange={set('notified_water')}>
                {NOTIFIED_UTILITY_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Notified Council *</label>
              <select value={form.notified_council} onChange={set('notified_council')}>
                {NOTIFIED_UTILITY_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ── Utility Certificates ───────────────────────────────── */}
        <div>
          <SectionHeader icon="📄" label="Utilities / Certificates" />
          <div className="form-grid">
            <div className="form-group">
              <label>How to Rent Guide (signed by tenant) *</label>
              <select value={form.how_to_rent_guide} onChange={set('how_to_rent_guide')}>
                {YES_NO_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Gas Certificate received by tenant *</label>
              <select value={form.gas_certificate} onChange={set('gas_certificate')}>
                {GAS_CERT_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Electric Certificate received by tenant *</label>
              <select value={form.electric_certificate} onChange={set('electric_certificate')}>
                {YES_NO_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>EPC Certificate received by tenant *</label>
              <select value={form.epc_certificate} onChange={set('epc_certificate')}>
                {YES_NO_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ── Meter Readings ─────────────────────────────────────── */}
        <div>
          <SectionHeader icon="🔢" label="Meter Readings" />
          <div className="form-grid">
            <div className="form-group">
              <label>Gas Meter Available *</label>
              <select value={form.gas_meter} onChange={set('gas_meter')}>
                {METER_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Electric Meter Available *</label>
              <select value={form.electric_meter} onChange={set('electric_meter')}>
                {METER_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label>Water Meter Available *</label>
              <select value={form.water_meter} onChange={set('water_meter')}>
                {METER_OPTIONS.map(o => <option key={o}>{o}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* ── Description ────────────────────────────────────────── */}
        <div>
          <SectionHeader icon="📝" label="Description" />
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Notes / Description</label>
              <textarea
                value={form.description || ''}
                onChange={set('description')}
                placeholder="Any additional notes about this tenancy…"
                rows={4}
              />
            </div>
          </div>
        </div>

      </div>
    </Modal>
  );
};
