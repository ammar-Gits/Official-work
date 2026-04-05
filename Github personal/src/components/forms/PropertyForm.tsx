import React, { useEffect, useState } from 'react';
import { Modal } from '../ui';
import type { Contact, Property } from '../../types';
import { contactsApi } from '../../services/api';

interface Props {
  initial?: Partial<Property>;
  onSave: (data: Partial<Property>) => Promise<void>;
  onClose: () => void;
}

const RESIDENTIAL_TYPES = [
  'Detached',
  'End of Terrace',
  'Flat',
  'Ground Flat',
  'House of Multiple Occupation',
  'House Share',
  'Maisonette',
  'Semi-Detached',
  'Studio Flat',
  'Terraced',
] as const;

const COMMERCIAL_TYPES = [
  'Factory',
  'Garage',
  'Land',
  'Office',
  'Shop',
  'Takeaway',
  'Warehouse',
  'Workshop & Retail Space',
] as const;

const LEGACY_TYPES = ['House', 'Apartment', 'Studio', 'Villa'] as const;

const ALL_LISTED_TYPES: readonly string[] = [...RESIDENTIAL_TYPES, ...COMMERCIAL_TYPES, ...LEGACY_TYPES];

const PROPERTY_STATUSES: { value: string; label: string }[] = [
  { value: 'Available', label: 'Available' },
  { value: 'Completed', label: 'Completed' },
  { value: 'FallenThrough', label: 'Fallen through' },
  { value: 'LetOffMarket', label: 'Let (off market)' },
  { value: 'LetAgreed', label: 'Let agreed' },
  { value: 'UnderOffer', label: 'Under offer (legacy)' },
  { value: 'Sold', label: 'Sold (legacy)' },
  { value: 'Let', label: 'Let (legacy)' },
];

const PRICE_LABELS = ['PCM', 'Weekly', 'Quarterly', 'Annually', 'None'] as const;
const LETTING_TYPES: { value: string; label: string }[] = [
  { value: 'Managed', label: 'Managed' },
  { value: 'LetOnly', label: 'Let only' },
];
const LET_FEE_TYPES: { value: string; label: string }[] = [
  { value: 'percentage', label: 'Percentage' },
  { value: 'fixed_fee', label: 'Fixed fee' },
];
const KEYS_OPTIONS: { value: string; label: string }[] = [
  { value: 'Agent', label: 'Keys with Agent' },
  { value: 'Landlord', label: 'Keys with Landlord' },
  { value: 'Tenant', label: 'Keys with Tenant' },
];

const generateReference = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 5).toUpperCase();
  return `PROP-${timestamp}-${random}`;
};

const asBool = (v: unknown) => v === true || v === 1 || v === '1';

const defaultForm = (initial: Partial<Property>): Partial<Property> => {
  const ref = initial.property_reference || generateReference();
  return {
    property_category: 'Letting',
    property_type: 'Flat',
    tenure: 'Tenancy',
    bedrooms: 0,
    bathrooms: 0,
    receptions: 0,
    status: 'Available',
    country: 'United Kingdom',
    price_rent_label: 'PCM',
    ...initial,
    property_reference: ref,
    check_meter_location: asBool(initial.check_meter_location),
    check_epc: asBool(initial.check_epc),
    check_shutters: asBool(initial.check_shutters),
    check_electrical: asBool(initial.check_electrical),
  };
};

const inlineInputStyle: React.CSSProperties = {
  width: 'auto',
  display: 'inline',
  flexShrink: 0,
  margin: 0,
};

export const PropertyForm: React.FC<Props> = ({ initial = {}, onSave, onClose }) => {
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

  const [form, setForm] = useState<Partial<Property>>(() => {
    const f = defaultForm(initial);
    // Ensure available_from is always YYYY-MM-DD for input
    return {
      ...f,
      available_from: toDateInputValue(f.available_from),
    };
  });
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [contactsLoading, setContactsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setContactsLoading(true);
    contactsApi
      .getAll()
      .then((r) => setContacts(r.data || []))
      .catch(() => setContacts([]))
      .finally(() => setContactsLoading(false));
  }, []);

  const set =
    (k: keyof Property) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      let value: any = e.target.value;
      // For available_from, always keep as YYYY-MM-DD
      if (k === 'available_from') {
        value = toDateInputValue(value);
      }
      setForm((f) => ({ ...f, [k]: value }));
    };

  const setNum = (k: keyof Property) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v === '' ? undefined : Number(v) }));
  };

  const setCheck =
    (k: 'check_meter_location' | 'check_epc' | 'check_shutters' | 'check_electrical') =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [k]: e.target.checked }));

  const handleSubmit = async () => {
    const missing: string[] = [];
    if (!form.owner_id) missing.push('Owner');
    if (!form.title?.trim()) missing.push('Property name');
    if (!form.property_type) missing.push('Property type');
    if (!form.status) missing.push('Property status');
    if (!form.available_from) missing.push('Date available');
    if (!form.line1?.trim()) missing.push('Address line 1');
    if (!form.city?.trim()) missing.push('City');
    if (!form.landlord_requirements?.trim()) missing.push('Landlord requirements');
    if (form.listed_price == null || Number.isNaN(form.listed_price)) missing.push('Price / rent');
    if (!form.price_rent_label) missing.push('Price / rent label');
    if (!form.short_description?.trim()) missing.push('Short description');
    if (!(form.property_feature_1 as string | undefined)?.trim()) {
      missing.push('Property feature 1');
    }

    if (missing.length) {
      setError(`Please complete: ${missing.join(', ')}.`);
      return;
    }

    // Ensure available_from is always YYYY-MM-DD before sending
    const payload: Partial<Property> = {
      ...form,
      available_from: toDateInputValue(form.available_from),
      title: (form.title || '').trim(),
      short_description: form.short_description?.trim(),
    };

    setSaving(true);
    setError('');
    try {
      await onSave(payload);
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const sectionTitle = (emoji: string, text: string) => (
    <div
      style={{
        fontSize: '0.75rem',
        textTransform: 'uppercase',
        letterSpacing: '0.15em',
        color: 'var(--gold)',
        marginBottom: '16px',
        fontWeight: '600',
      }}
    >
      {emoji} {text}
    </div>
  );

  return (
    <Modal
      title={initial.id ? 'Edit Property' : 'New Property'}
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="btn btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Saving…' : 'Save Property'}
          </button>
        </>
      }
    >
      {error && <div className="alert alert-error mb-4">{error}</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        {/* Property & letting */}
        <div>
          {sectionTitle('📋', 'Property & letting')}
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Select Owner *</label>
              <select
                value={form.owner_id || ''}
                onChange={(e) => setForm((f) => ({ ...f, owner_id: e.target.value }))}
                disabled={contactsLoading}
              >
                <option value="">{contactsLoading ? 'Loading contacts…' : '— Choose a contact —'}</option>
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Reference</label>
              <input
                value={form.property_reference || ''}
                readOnly
                style={{ background: 'var(--bg-2)', color: 'var(--muted-2)', cursor: 'default' }}
              />
            </div>
            <div className="form-group form-full">
              <label>Property name *</label>
              <input
                value={form.title || ''}
                onChange={set('title')}
                placeholder="e.g. 12 Baker Street — 2 bed flat"
              />
            </div>
            <div className="form-group">
              <label>Select Property Category</label>
              <select value={form.property_category || 'Letting'} onChange={set('property_category')}>
                <option value="Letting">Letting</option>
              </select>
            </div>
            <div className="form-group form-full">
              <label>Select Property Type *</label>
              <select value={form.property_type || ''} onChange={set('property_type')}>
                <option value="">— Select —</option>
                {form.property_type && !ALL_LISTED_TYPES.includes(form.property_type) ? (
                  <option value={form.property_type}>{form.property_type} (saved)</option>
                ) : null}
                <optgroup label="Residential">
                  {RESIDENTIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Commercial">
                  {COMMERCIAL_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Other (legacy)">
                  {LEGACY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
            <div className="form-group">
              <label>Select Property Status *</label>
              <select value={form.status || ''} onChange={set('status')}>
                {PROPERTY_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Date available (dd/mm/yyyy) *</label>
              <input type="date" value={form.available_from || ''} onChange={set('available_from')} />
            </div>
          </div>
        </div>

        {/* Address */}
        <div>
          {sectionTitle('📍', 'Address')}
          <div className="form-grid">
            <div className="form-group">
              <label>Company / Flat</label>
              <input value={form.company_or_flat || ''} onChange={set('company_or_flat')} placeholder="e.g. Flat 2" />
            </div>
            <div className="form-group">
              <label>Door number</label>
              <input value={form.door_number || ''} onChange={set('door_number')} placeholder="e.g. 12" />
            </div>
            <div className="form-group form-full">
              <label>Address line 1 *</label>
              <input value={form.line1 || ''} onChange={set('line1')} placeholder="Street name" />
            </div>
            <div className="form-group form-full">
              <label>Address line 2</label>
              <input value={form.line2 || ''} onChange={set('line2')} />
            </div>
            <div className="form-group">
              <label>Area name</label>
              <input value={form.area_name || ''} onChange={set('area_name')} />
            </div>
            <div className="form-group">
              <label>City *</label>
              <input value={form.city || ''} onChange={set('city')} />
            </div>
            <div className="form-group">
              <label>Postcode</label>
              <input value={form.postcode || ''} onChange={set('postcode')} />
            </div>
            <div className="form-group">
              <label>County</label>
              <input value={form.county || ''} onChange={set('county')} />
            </div>
            <div className="form-group">
              <label>Country</label>
              <input value={form.country || 'United Kingdom'} onChange={set('country')} />
            </div>
          </div>
        </div>

        {/* Details & pricing */}
        <div>
          {sectionTitle('💷', 'Details & pricing')}
          <div className="form-grid">
            <div className="form-group">
              <label>Bathrooms</label>
              <input type="number" min={0} value={form.bathrooms ?? 0} onChange={setNum('bathrooms')} />
            </div>
            <div className="form-group form-full">
              <label>Size / area</label>
              <input value={form.size_area || ''} onChange={set('size_area')} placeholder="e.g. 850 sq ft" />
            </div>
            <div className="form-group form-full">
              <label>Landlord requirements *</label>
              <textarea
                value={form.landlord_requirements || ''}
                onChange={set('landlord_requirements')}
                rows={3}
                placeholder="What the landlord expects from tenants…"
              />
            </div>
            <div className="form-group">
              <label>Price / rent (agree with owner) *</label>
              <input type="number" min={0} step="0.01" value={form.listed_price ?? ''} onChange={setNum('listed_price')} />
            </div>
            <div className="form-group">
              <label>Select price / rent label *</label>
              <select value={form.price_rent_label || ''} onChange={set('price_rent_label')}>
                <option value="">— Select —</option>
                {PRICE_LABELS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Select letting type</label>
              <select
                value={form.letting_type || ''}
                onChange={(e) => setForm((f) => ({ ...f, letting_type: e.target.value || undefined }))}
              >
                <option value="">— Optional —</option>
                {LETTING_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Let fee type</label>
              <select
                value={form.let_fee_type || ''}
                onChange={(e) => setForm((f) => ({ ...f, let_fee_type: e.target.value || undefined }))}
              >
                <option value="">— Optional —</option>
                {LET_FEE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Let fee (plus VAT)</label>
              <input type="number" min={0} step="0.01" value={form.let_fee_plus_vat ?? ''} onChange={setNum('let_fee_plus_vat')} />
            </div>
          </div>
        </div>

        {/* Keys */}
        <div>
          {sectionTitle('🔑', 'Keys')}
          <div className="form-group form-full">
            <label style={{ display: 'block', marginBottom: 8 }}>Property keys</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
              {KEYS_OPTIONS.map((o) => (
                <label key={o.value} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="radio"
                    name="property_keys"
                    value={o.value}
                    checked={form.property_keys === o.value}
                    onChange={() => setForm((f) => ({ ...f, property_keys: o.value }))}
                    style={inlineInputStyle}
                  />
                  {o.label}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Property checks */}
        <div>
          {sectionTitle('✓', 'Property checks')}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!form.check_meter_location}
                onChange={setCheck('check_meter_location')}
                style={inlineInputStyle}
              />
              Meter location
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!form.check_epc}
                onChange={setCheck('check_epc')}
                style={inlineInputStyle}
              />
              EPC
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!form.check_shutters}
                onChange={setCheck('check_shutters')}
                style={inlineInputStyle}
              />
              Shutters
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={!!form.check_electrical}
                onChange={setCheck('check_electrical')}
                style={inlineInputStyle}
              />
              Electrical
            </label>
          </div>
        </div>

        {/* Property features */}
        <div>
          {sectionTitle('✨', 'Property features')}
          <div className="form-grid">
            {Array.from({ length: 10 }, (_, i) => {
              const n = i + 1;
              const k = `property_feature_${n}` as keyof Property;
              return (
                <div key={n} className="form-group form-full">
                  <label>Property feature {n}{n === 1 ? ' *' : ''}</label>
                  <input value={(form[k] as string) || ''} onChange={set(k)} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Descriptions */}
        <div>
          {sectionTitle('📝', 'Descriptions')}
          <div className="form-grid">
            <div className="form-group form-full">
              <label>Meter location</label>
              <textarea value={form.meter_location || ''} onChange={set('meter_location')} rows={2} />
            </div>
            <div className="form-group form-full">
              <label>Short description *</label>
              <input value={form.short_description || ''} onChange={set('short_description')} placeholder="Headline for listings" />
            </div>
            <div className="form-group form-full">
              <label>Description</label>
              <textarea value={form.description || ''} onChange={set('description')} rows={4} />
            </div>
            <div className="form-group form-full">
              <label>Internal notes</label>
              <textarea value={form.notes || ''} onChange={set('notes')} rows={2} placeholder="Not shown on public listings" />
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};