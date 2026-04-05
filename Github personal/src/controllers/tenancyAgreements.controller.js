const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM property_tenancy_agreements
       WHERE property_id = ? AND deleted_at IS NULL
       ORDER BY start_date DESC, created_at DESC`,
      [req.params.propertyId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const [[row]] = await pool.query(
      `SELECT * FROM property_tenancy_agreements
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Tenancy agreement not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { agreement_name, tenant_names, start_date, end_date, document_url, notes } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO property_tenancy_agreements
        (id, property_id, agreement_name, tenant_names, start_date, end_date, document_url, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        req.params.propertyId,
        agreement_name || null,
        tenant_names || null,
        start_date || null,
        end_date || null,
        document_url || null,
        notes || null,
      ]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { agreement_name, tenant_names, start_date, end_date, document_url, notes } = req.body;
    await pool.query(
      `UPDATE property_tenancy_agreements SET
        agreement_name = COALESCE(?, agreement_name),
        tenant_names = COALESCE(?, tenant_names),
        start_date = COALESCE(?, start_date),
        end_date = COALESCE(?, end_date),
        document_url = COALESCE(?, document_url),
        notes = COALESCE(?, notes)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [
        agreement_name,
        tenant_names,
        start_date,
        end_date,
        document_url,
        notes,
        req.params.id,
        req.params.propertyId,
      ]
    );
    res.json({ success: true, message: 'Tenancy agreement updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE property_tenancy_agreements SET deleted_at = NOW()
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Tenancy agreement deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
