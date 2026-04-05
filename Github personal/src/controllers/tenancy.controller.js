// ─── PUT /tenancies/:id/notes/:noteId ───────────────────────
exports.updateNote = async (req, res) => {
  try {
    const { note_type, title, note_text, created_by } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });
    if (!note_text) return res.status(400).json({ success: false, message: 'note_text is required' });
    await tenancyService.updateNote(req.params.id, req.params.noteId, { note_type, title, note_text, created_by });
    res.json({ success: true, message: 'Note updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
const tenancyService = require('../services/tenancy.service');
const {
  VALID_TENANCY_TYPES,
  VALID_STATUSES,
  VALID_RENT_FREQUENCIES,
  VALID_FEE_TYPES,
  VALID_TERM_MONTHS,
  VALID_NOTIFIED_GAS,
  VALID_NOTIFIED_UTILITY,
  VALID_YES_NO,
  VALID_GAS_CERT,
  VALID_METER,
} = require('../services/tenancy.service');

// ─── GET /tenancies ────────────────────────────────────────────
exports.getAll = async (req, res) => {
  try {
    const { status, tenancy_type, property_id, tenant_id, search } = req.query;
    const tenancies = await tenancyService.getAll({ status, tenancy_type, property_id, tenant_id, search });
    res.json({ success: true, data: tenancies });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── GET /tenancies/:id ────────────────────────────────────────
exports.getOne = async (req, res) => {
  try {
    const tenancy = await tenancyService.getOne(req.params.id);
    if (!tenancy) {
      return res.status(404).json({ success: false, message: 'Tenancy not found' });
    }
    res.json({ success: true, data: tenancy });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── POST /tenancies ───────────────────────────────────────────
exports.create = async (req, res) => {
  try {
    const {
      tenancy_type,
      status,
      property_id,
      tenant_1_id,
      rent,
      rent_frequency,
      management_fee_type,
      let_fee_type,
      term_months,
      agreement_date,
      start_date,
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
    } = req.body;

    // Required fields
    if (!property_id)   return res.status(400).json({ success: false, message: 'property_id is required' });
    if (!tenant_1_id)   return res.status(400).json({ success: false, message: 'tenant_1_id is required' });
    if (!rent)          return res.status(400).json({ success: false, message: 'rent is required' });
    if (!agreement_date) return res.status(400).json({ success: false, message: 'agreement_date is required' });
    if (!start_date)    return res.status(400).json({ success: false, message: 'start_date is required' });
    if (!end_date)      return res.status(400).json({ success: false, message: 'end_date is required' });
    if (!rent_due_date) return res.status(400).json({ success: false, message: 'rent_due_date is required' });
    if (!term_months)   return res.status(400).json({ success: false, message: 'term_months is required' });

    // Enum validation
    if (tenancy_type && !VALID_TENANCY_TYPES.includes(tenancy_type))
      return res.status(400).json({ success: false, message: `Invalid tenancy_type. Must be one of: ${VALID_TENANCY_TYPES.join(', ')}` });

    if (status && !VALID_STATUSES.includes(status))
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });

    if (rent_frequency && !VALID_RENT_FREQUENCIES.includes(rent_frequency))
      return res.status(400).json({ success: false, message: `Invalid rent_frequency. Must be one of: ${VALID_RENT_FREQUENCIES.join(', ')}` });

    if (management_fee_type && !VALID_FEE_TYPES.includes(management_fee_type))
      return res.status(400).json({ success: false, message: `Invalid management_fee_type. Must be one of: ${VALID_FEE_TYPES.join(', ')}` });

    if (let_fee_type && !VALID_FEE_TYPES.includes(let_fee_type))
      return res.status(400).json({ success: false, message: `Invalid let_fee_type. Must be one of: ${VALID_FEE_TYPES.join(', ')}` });

    if (term_months && !VALID_TERM_MONTHS.includes(Number(term_months)))
      return res.status(400).json({ success: false, message: `Invalid term_months. Must be one of: ${VALID_TERM_MONTHS.join(', ')}` });

    if (notified_gas && !VALID_NOTIFIED_GAS.includes(notified_gas))
      return res.status(400).json({ success: false, message: `Invalid notified_gas. Must be one of: ${VALID_NOTIFIED_GAS.join(', ')}` });

    if (notified_electric && !VALID_NOTIFIED_UTILITY.includes(notified_electric))
      return res.status(400).json({ success: false, message: `Invalid notified_electric. Must be one of: ${VALID_NOTIFIED_UTILITY.join(', ')}` });

    if (notified_water && !VALID_NOTIFIED_UTILITY.includes(notified_water))
      return res.status(400).json({ success: false, message: `Invalid notified_water. Must be one of: ${VALID_NOTIFIED_UTILITY.join(', ')}` });

    if (notified_council && !VALID_NOTIFIED_UTILITY.includes(notified_council))
      return res.status(400).json({ success: false, message: `Invalid notified_council. Must be one of: ${VALID_NOTIFIED_UTILITY.join(', ')}` });

    if (how_to_rent_guide && !VALID_YES_NO.includes(how_to_rent_guide))
      return res.status(400).json({ success: false, message: `Invalid how_to_rent_guide. Must be one of: ${VALID_YES_NO.join(', ')}` });

    if (gas_certificate && !VALID_GAS_CERT.includes(gas_certificate))
      return res.status(400).json({ success: false, message: `Invalid gas_certificate. Must be one of: ${VALID_GAS_CERT.join(', ')}` });

    if (electric_certificate && !VALID_YES_NO.includes(electric_certificate))
      return res.status(400).json({ success: false, message: `Invalid electric_certificate. Must be one of: ${VALID_YES_NO.join(', ')}` });

    if (epc_certificate && !VALID_YES_NO.includes(epc_certificate))
      return res.status(400).json({ success: false, message: `Invalid epc_certificate. Must be one of: ${VALID_YES_NO.join(', ')}` });

    if (gas_meter && !VALID_METER.includes(gas_meter))
      return res.status(400).json({ success: false, message: `Invalid gas_meter. Must be one of: ${VALID_METER.join(', ')}` });

    if (electric_meter && !VALID_METER.includes(electric_meter))
      return res.status(400).json({ success: false, message: `Invalid electric_meter. Must be one of: ${VALID_METER.join(', ')}` });

    if (water_meter && !VALID_METER.includes(water_meter))
      return res.status(400).json({ success: false, message: `Invalid water_meter. Must be one of: ${VALID_METER.join(', ')}` });

    const result = await tenancyService.create(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PUT /tenancies/:id ────────────────────────────────────────
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      tenancy_type,
      status,
      rent_frequency,
      management_fee_type,
      let_fee_type,
      term_months,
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
    } = req.body;

    // Enum validation — only validate values that are actually provided
    if (tenancy_type && !VALID_TENANCY_TYPES.includes(tenancy_type))
      return res.status(400).json({ success: false, message: `Invalid tenancy_type` });

    if (status && !VALID_STATUSES.includes(status))
      return res.status(400).json({ success: false, message: `Invalid status` });

    if (rent_frequency && !VALID_RENT_FREQUENCIES.includes(rent_frequency))
      return res.status(400).json({ success: false, message: `Invalid rent_frequency` });

    if (management_fee_type && !VALID_FEE_TYPES.includes(management_fee_type))
      return res.status(400).json({ success: false, message: `Invalid management_fee_type` });

    if (let_fee_type && !VALID_FEE_TYPES.includes(let_fee_type))
      return res.status(400).json({ success: false, message: `Invalid let_fee_type` });

    if (term_months && !VALID_TERM_MONTHS.includes(Number(term_months)))
      return res.status(400).json({ success: false, message: `Invalid term_months` });

    if (notified_gas && !VALID_NOTIFIED_GAS.includes(notified_gas))
      return res.status(400).json({ success: false, message: `Invalid notified_gas` });

    if (notified_electric && !VALID_NOTIFIED_UTILITY.includes(notified_electric))
      return res.status(400).json({ success: false, message: `Invalid notified_electric` });

    if (notified_water && !VALID_NOTIFIED_UTILITY.includes(notified_water))
      return res.status(400).json({ success: false, message: `Invalid notified_water` });

    if (notified_council && !VALID_NOTIFIED_UTILITY.includes(notified_council))
      return res.status(400).json({ success: false, message: `Invalid notified_council` });

    if (how_to_rent_guide && !VALID_YES_NO.includes(how_to_rent_guide))
      return res.status(400).json({ success: false, message: `Invalid how_to_rent_guide` });

    if (gas_certificate && !VALID_GAS_CERT.includes(gas_certificate))
      return res.status(400).json({ success: false, message: `Invalid gas_certificate` });

    if (electric_certificate && !VALID_YES_NO.includes(electric_certificate))
      return res.status(400).json({ success: false, message: `Invalid electric_certificate` });

    if (epc_certificate && !VALID_YES_NO.includes(epc_certificate))
      return res.status(400).json({ success: false, message: `Invalid epc_certificate` });

    if (gas_meter && !VALID_METER.includes(gas_meter))
      return res.status(400).json({ success: false, message: `Invalid gas_meter` });

    if (electric_meter && !VALID_METER.includes(electric_meter))
      return res.status(400).json({ success: false, message: `Invalid electric_meter` });

    if (water_meter && !VALID_METER.includes(water_meter))
      return res.status(400).json({ success: false, message: `Invalid water_meter` });

    await tenancyService.update(id, req.body);
    res.json({ success: true, message: 'Tenancy updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── DELETE /tenancies/:id ─────────────────────────────────────
exports.remove = async (req, res) => {
  try {
    await tenancyService.remove(req.params.id);
    res.json({ success: true, message: 'Tenancy deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── NOTES ────────────────────────────────────────────────────
exports.getNotes = async (req, res) => {
  try {
    const notes = await tenancyService.getNotes(req.params.id);
    res.json({ success: true, data: notes });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.addNote = async (req, res) => {
  try {
    const { note_type, title, note_text, created_by } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });
    if (!note_text) return res.status(400).json({ success: false, message: 'note_text is required' });
    const result = await tenancyService.addNote(req.params.id, { note_type, title, note_text, created_by });
    res.status(201).json({ success: true, data: result });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.removeNote = async (req, res) => {
  try {
    await tenancyService.removeNote(req.params.id, req.params.noteId);
    res.json({ success: true, message: 'Note deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ─── DOCUMENTS ────────────────────────────────────────────────
exports.getDocuments = async (req, res) => {
  try {
    const docs = await tenancyService.getDocuments(req.params.id);
    res.json({ success: true, data: docs });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.addDocument = async (req, res) => {
  try {
    const { document_name, document_url, document_type } = req.body;
    if (!document_name || !document_url) return res.status(400).json({ success: false, message: 'document_name and document_url are required' });
    const result = await tenancyService.addDocument(req.params.id, { document_name, document_url, document_type });
    res.status(201).json({ success: true, data: result });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.removeDocument = async (req, res) => {
  try {
    await tenancyService.removeDocument(req.params.id, req.params.docId);
    res.json({ success: true, message: 'Document deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ─── CERTIFICATES ─────────────────────────────────────────────
exports.getCertificates = async (req, res) => {
  try {
    const certs = await tenancyService.getCertificates(req.params.id);
    res.json({ success: true, data: certs });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.addCertificate = async (req, res) => {
  try {
    const { cert_name, cert_type, cert_url, issue_date, expiry_date } = req.body;
    if (!cert_name) return res.status(400).json({ success: false, message: 'cert_name is required' });
    const result = await tenancyService.addCertificate(req.params.id, { cert_name, cert_type, cert_url, issue_date, expiry_date });
    res.status(201).json({ success: true, data: result });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.removeCertificate = async (req, res) => {
  try {
    await tenancyService.removeCertificate(req.params.id, req.params.certId);
    res.json({ success: true, message: 'Certificate deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// ─── COMMUNICATIONS ───────────────────────────────────────────
exports.getCommunications = async (req, res) => {
  try {
    const comms = await tenancyService.getCommunications(req.params.id);
    res.json({ success: true, data: comms });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.addCommunication = async (req, res) => {
  try {
    const { from_name, to_name, subject, message, date_time } = req.body;
    if (!from_name || !message || !date_time) return res.status(400).json({ success: false, message: 'from_name, message and date_time are required' });
    const result = await tenancyService.addCommunication(req.params.id, { from_name, to_name, subject, message, date_time });
    res.status(201).json({ success: true, data: result });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.removeCommunication = async (req, res) => {
  try {
    await tenancyService.removeCommunication(req.params.id, req.params.commId);
    res.json({ success: true, message: 'Communication deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
