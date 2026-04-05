const tenanciesPool = require('../db/tenanciesPool');
const { v4: uuidv4 } = require('uuid');

// ─── Allowed values (mirrors the schema CHECK constraints) ────

const VALID_TENANCY_TYPES     = ['Managed', 'Let Only'];
const VALID_STATUSES          = ['Active', 'Pending', 'Terminated'];
const VALID_RENT_FREQUENCIES  = ['PCM', 'Weekly', 'Quarterly', 'Annually'];
const VALID_FEE_TYPES         = ['fixed', 'percentage'];
const VALID_TERM_MONTHS       = [3, 6, 12, 24, 36, 48, 60];
const VALID_NOTIFIED_GAS      = ['Yes', 'No', 'Included', 'No gas supply'];
const VALID_NOTIFIED_UTILITY  = ['Yes', 'No', 'Included'];
const VALID_YES_NO            = ['Yes', 'No'];
const VALID_GAS_CERT          = ['Yes', 'No', 'No gas supply'];
const VALID_METER             = ['Yes', 'No', 'Bills included'];

class TenancyService {

  // ── CREATE ─────────────────────────────────────────────────

  async create(data) {
    const id               = uuidv4();
    const tenancy_reference = await this._nextReference();

    const {
      tenancy_type            = 'Managed',
      status                  = 'Pending',
      property_id,
      tenant_1_id,
      tenant_2_id             = null,
      tenant_3_id             = null,
      tenant_4_id             = null,
      rent,
      rent_frequency          = 'PCM',
      management_fee          = null,
      management_fee_type     = null,
      management_fee_exclude_vat = 0,
      let_fee                 = null,
      let_fee_type            = null,
      deposit                 = null,
      deposit_held_by         = null,
      deposit_reference       = null,
      agreement_date,
      start_date,
      term_months,
      end_date,
      rent_due_date,
      notified_gas            = 'No',
      notified_electric       = 'No',
      notified_water          = 'No',
      notified_council        = 'No',
      how_to_rent_guide       = 'No',
      gas_certificate         = 'No',
      electric_certificate    = 'No',
      epc_certificate         = 'No',
      gas_meter               = 'No',
      electric_meter          = 'No',
      water_meter             = 'No',
      description             = null,
    } = data;

    await tenanciesPool.query(
      `INSERT INTO tenancies (
        id, tenancy_reference, tenancy_type, status,
        property_id, tenant_1_id, tenant_2_id, tenant_3_id, tenant_4_id,
        rent, rent_frequency,
        management_fee, management_fee_type, management_fee_exclude_vat,
        let_fee, let_fee_type,
        deposit, deposit_held_by, deposit_reference,
        agreement_date, start_date, term_months, end_date, rent_due_date,
        notified_gas, notified_electric, notified_water, notified_council,
        how_to_rent_guide, gas_certificate, electric_certificate, epc_certificate,
        gas_meter, electric_meter, water_meter,
        description
      ) VALUES (
        ?, ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?,
        ?, ?, ?,
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?
      )`,
      [
        id, tenancy_reference, tenancy_type, status,
        property_id, tenant_1_id, tenant_2_id, tenant_3_id, tenant_4_id,
        rent, rent_frequency,
        management_fee, management_fee_type, management_fee_exclude_vat ? 1 : 0,
        let_fee, let_fee_type,
        deposit, deposit_held_by, deposit_reference,
        agreement_date, start_date, term_months, end_date, rent_due_date,
        notified_gas, notified_electric, notified_water, notified_council,
        how_to_rent_guide, gas_certificate, electric_certificate, epc_certificate,
        gas_meter, electric_meter, water_meter,
        description,
      ]
    );

    return { id, tenancy_reference };
  }

  // ── GET ALL ────────────────────────────────────────────────

  async getAll(filters = {}) {
    const { status, tenancy_type, property_id, tenant_id, search } = filters;
    let query = `SELECT * FROM tenancies WHERE deleted_at IS NULL`;
    const params = [];

    if (status) {
      query += ' AND status = ?';
      params.push(status);
    }
    if (tenancy_type) {
      query += ' AND tenancy_type = ?';
      params.push(tenancy_type);
    }
    if (property_id) {
      query += ' AND property_id = ?';
      params.push(property_id);
    }
    if (tenant_id) {
      query += ' AND (tenant_1_id = ? OR tenant_2_id = ? OR tenant_3_id = ? OR tenant_4_id = ?)';
      params.push(tenant_id, tenant_id, tenant_id, tenant_id);
    }
    if (search) {
      query += ' AND tenancy_reference LIKE ?';
      params.push(`%${search}%`);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await tenanciesPool.query(query, params);
    return rows;
  }

  // ── GET ONE ────────────────────────────────────────────────

  async getOne(id) {
    const [[tenancy]] = await tenanciesPool.query(
      `SELECT * FROM tenancies WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
    return tenancy || null;
  }

  // ── UPDATE ─────────────────────────────────────────────────

  async update(id, data) {
    const {
      tenancy_type,
      status,
      property_id,
      tenant_1_id,
      tenant_2_id,
      tenant_3_id,
      tenant_4_id,
      rent,
      rent_frequency,
      management_fee,
      management_fee_type,
      management_fee_exclude_vat,
      let_fee,
      let_fee_type,
      deposit,
      deposit_held_by,
      deposit_reference,
      agreement_date,
      start_date,
      term_months,
      end_date,
      rent_due_date,
      notified_gas,
      notified_electric,
      notified_water,
      notified_council,
      how_to_rent_guide,
      gas_certificate,
      electric_certificate,
      epc_certificate,
      gas_meter,
      electric_meter,
      water_meter,
      description,
    } = data;

    await tenanciesPool.query(
      `UPDATE tenancies SET
        tenancy_type              = COALESCE(?, tenancy_type),
        status                    = COALESCE(?, status),
        property_id               = COALESCE(?, property_id),
        tenant_1_id               = COALESCE(?, tenant_1_id),
        tenant_2_id               = IF(? IS NOT NULL, ?, tenant_2_id),
        tenant_3_id               = IF(? IS NOT NULL, ?, tenant_3_id),
        tenant_4_id               = IF(? IS NOT NULL, ?, tenant_4_id),
        rent                      = COALESCE(?, rent),
        rent_frequency            = COALESCE(?, rent_frequency),
        management_fee            = IF(? IS NOT NULL, ?, management_fee),
        management_fee_type       = IF(? IS NOT NULL, ?, management_fee_type),
        management_fee_exclude_vat = IF(? IS NOT NULL, ?, management_fee_exclude_vat),
        let_fee                   = IF(? IS NOT NULL, ?, let_fee),
        let_fee_type              = IF(? IS NOT NULL, ?, let_fee_type),
        deposit                   = IF(? IS NOT NULL, ?, deposit),
        deposit_held_by           = IF(? IS NOT NULL, ?, deposit_held_by),
        deposit_reference         = IF(? IS NOT NULL, ?, deposit_reference),
        agreement_date            = COALESCE(?, agreement_date),
        start_date                = COALESCE(?, start_date),
        term_months               = COALESCE(?, term_months),
        end_date                  = COALESCE(?, end_date),
        rent_due_date             = COALESCE(?, rent_due_date),
        notified_gas              = COALESCE(?, notified_gas),
        notified_electric         = COALESCE(?, notified_electric),
        notified_water            = COALESCE(?, notified_water),
        notified_council          = COALESCE(?, notified_council),
        how_to_rent_guide         = COALESCE(?, how_to_rent_guide),
        gas_certificate           = COALESCE(?, gas_certificate),
        electric_certificate      = COALESCE(?, electric_certificate),
        epc_certificate           = COALESCE(?, epc_certificate),
        gas_meter                 = COALESCE(?, gas_meter),
        electric_meter            = COALESCE(?, electric_meter),
        water_meter               = COALESCE(?, water_meter),
        description               = IF(? IS NOT NULL, ?, description),
        updated_at                = NOW()
       WHERE id = ? AND deleted_at IS NULL`,
      [
        tenancy_type   ?? null,
        status         ?? null,
        property_id    ?? null,
        tenant_1_id    ?? null,
        tenant_2_id    ?? null, tenant_2_id    ?? null,
        tenant_3_id    ?? null, tenant_3_id    ?? null,
        tenant_4_id    ?? null, tenant_4_id    ?? null,
        rent           ?? null,
        rent_frequency ?? null,
        management_fee          ?? null, management_fee          ?? null,
        management_fee_type     ?? null, management_fee_type     ?? null,
        management_fee_exclude_vat != null ? (management_fee_exclude_vat ? 1 : 0) : null,
        management_fee_exclude_vat != null ? (management_fee_exclude_vat ? 1 : 0) : null,
        let_fee        ?? null, let_fee        ?? null,
        let_fee_type   ?? null, let_fee_type   ?? null,
        deposit           ?? null, deposit           ?? null,
        deposit_held_by   ?? null, deposit_held_by   ?? null,
        deposit_reference ?? null, deposit_reference ?? null,
        agreement_date    ?? null,
        start_date        ?? null,
        term_months       ?? null,
        end_date          ?? null,
        rent_due_date     ?? null,
        notified_gas      ?? null,
        notified_electric ?? null,
        notified_water    ?? null,
        notified_council  ?? null,
        how_to_rent_guide    ?? null,
        gas_certificate      ?? null,
        electric_certificate ?? null,
        epc_certificate      ?? null,
        gas_meter      ?? null,
        electric_meter ?? null,
        water_meter    ?? null,
        description ?? null, description ?? null,
        id,
      ]
    );
  }

  // ── SOFT DELETE ────────────────────────────────────────────

  async remove(id) {
    await tenanciesPool.query(
      `UPDATE tenancies SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
  }

  // ── NOTES ─────────────────────────────────────────────────

  async getNotes(tenancyId) {
    const [rows] = await tenanciesPool.query(
      `SELECT * FROM tenancy_notes WHERE tenancy_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
      [tenancyId]
    );
    return rows;
  }

  async addNote(tenancyId, { note_type, title, note_text, created_by }) {
    const id = uuidv4();
    await tenanciesPool.query(
      `INSERT INTO tenancy_notes (id, tenancy_id, note_type, title, note_text, created_by) VALUES (?, ?, ?, ?, ?, ?)`,
      [id, tenancyId, note_type ?? 'General', title ?? '', note_text, created_by ?? null]
    );
    return { id };
  }


  async removeNote(tenancyId, noteId) {
    await tenanciesPool.query(
      `UPDATE tenancy_notes SET deleted_at = NOW() WHERE id = ? AND tenancy_id = ? AND deleted_at IS NULL`,
      [noteId, tenancyId]
    );
  }

  async updateNote(tenancyId, noteId, { note_type, title, note_text, created_by }) {
    await tenanciesPool.query(
      `UPDATE tenancy_notes
       SET note_type = ?, title = ?, note_text = ?, created_by = ?
       WHERE id = ? AND tenancy_id = ? AND deleted_at IS NULL`,
      [note_type ?? 'General', title ?? '', note_text, created_by ?? null, noteId, tenancyId]
    );
  }

  // ── DOCUMENTS ─────────────────────────────────────────────

  async getDocuments(tenancyId) {
    const [rows] = await tenanciesPool.query(
      `SELECT * FROM tenancy_documents WHERE tenancy_id = ? AND deleted_at IS NULL ORDER BY uploaded_at DESC`,
      [tenancyId]
    );
    return rows;
  }

  async addDocument(tenancyId, { document_name, document_url, document_type }) {
    const id = uuidv4();
    await tenanciesPool.query(
      `INSERT INTO tenancy_documents (id, tenancy_id, document_name, document_url, document_type) VALUES (?, ?, ?, ?, ?)`,
      [id, tenancyId, document_name, document_url, document_type ?? null]
    );
    return { id };
  }

  async removeDocument(tenancyId, docId) {
    await tenanciesPool.query(
      `UPDATE tenancy_documents SET deleted_at = NOW() WHERE id = ? AND tenancy_id = ? AND deleted_at IS NULL`,
      [docId, tenancyId]
    );
  }

  // ── CERTIFICATES ──────────────────────────────────────────

  async getCertificates(tenancyId) {
    const [rows] = await tenanciesPool.query(
      `SELECT * FROM tenancy_certificates WHERE tenancy_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
      [tenancyId]
    );
    return rows;
  }

  async addCertificate(tenancyId, { cert_name, cert_type, cert_url, issue_date, expiry_date }) {
    const id = uuidv4();
    await tenanciesPool.query(
      `INSERT INTO tenancy_certificates (id, tenancy_id, cert_name, cert_type, cert_url, issue_date, expiry_date)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, tenancyId, cert_name, cert_type ?? null, cert_url ?? null, issue_date ?? null, expiry_date ?? null]
    );
    return { id };
  }

  async removeCertificate(tenancyId, certId) {
    await tenanciesPool.query(
      `UPDATE tenancy_certificates SET deleted_at = NOW() WHERE id = ? AND tenancy_id = ? AND deleted_at IS NULL`,
      [certId, tenancyId]
    );
  }

  // ── COMMUNICATIONS ────────────────────────────────────────

  async getCommunications(tenancyId) {
    const [rows] = await tenanciesPool.query(
      `SELECT * FROM tenancy_communications WHERE tenancy_id = ? AND deleted_at IS NULL ORDER BY date_time DESC`,
      [tenancyId]
    );
    return rows;
  }

  async addCommunication(tenancyId, { from_name, to_name, subject, message, date_time }) {
    const id = uuidv4();
    await tenanciesPool.query(
      `INSERT INTO tenancy_communications (id, tenancy_id, from_name, to_name, subject, message, date_time)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, tenancyId, from_name, to_name ?? null, subject ?? null, message, date_time]
    );
    return { id };
  }

  async removeCommunication(tenancyId, commId) {
    await tenanciesPool.query(
      `UPDATE tenancy_communications SET deleted_at = NOW() WHERE id = ? AND tenancy_id = ? AND deleted_at IS NULL`,
      [commId, tenancyId]
    );
  }

  // ── PRIVATE: auto-generate tenancy reference ───────────────

  async _nextReference() {
    const [[row]] = await tenanciesPool.query(
      `SELECT tenancy_reference FROM tenancies ORDER BY created_at DESC LIMIT 1`
    );
    if (!row) return 'TEN-0001';
    const last = row.tenancy_reference; // e.g. TEN-0042
    const num  = parseInt(last.split('-')[1] || '0', 10);
    return `TEN-${String(num + 1).padStart(4, '0')}`;
  }
}

module.exports = new TenancyService();

// Export constants so the controller can reuse them for validation
module.exports.VALID_TENANCY_TYPES    = VALID_TENANCY_TYPES;
module.exports.VALID_STATUSES         = VALID_STATUSES;
module.exports.VALID_RENT_FREQUENCIES = VALID_RENT_FREQUENCIES;
module.exports.VALID_FEE_TYPES        = VALID_FEE_TYPES;
module.exports.VALID_TERM_MONTHS      = VALID_TERM_MONTHS;
module.exports.VALID_NOTIFIED_GAS     = VALID_NOTIFIED_GAS;
module.exports.VALID_NOTIFIED_UTILITY = VALID_NOTIFIED_UTILITY;
module.exports.VALID_YES_NO           = VALID_YES_NO;
module.exports.VALID_GAS_CERT         = VALID_GAS_CERT;
module.exports.VALID_METER            = VALID_METER;
