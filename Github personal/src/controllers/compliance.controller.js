const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
  try {
    const { type, status } = req.query;
    let query = `SELECT * FROM compliance WHERE property_id = ? AND deleted_at IS NULL`;
    const params = [req.params.propertyId];
    if (type) { query += ' AND compliance_type = ?'; params.push(type); }
    if (status) { query += ' AND compliance_status = ?'; params.push(status); }
    query += ' ORDER BY expiry_date ASC';
    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const [[row]] = await pool.query(
      `SELECT * FROM compliance WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Compliance record not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { compliance_type, compliance_status, certificate_number, issue_date, expiry_date, document_url, issued_by, remarks } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO compliance (id, property_id, compliance_type, compliance_status, certificate_number, issue_date, expiry_date, document_url, issued_by, remarks)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.propertyId, compliance_type, compliance_status || 'Pending',
       certificate_number || null, issue_date || null, expiry_date || null,
       document_url || null, issued_by || null, remarks || null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { compliance_type, compliance_status, certificate_number, issue_date, expiry_date, document_url, issued_by, remarks } = req.body;
    await pool.query(
      `UPDATE compliance SET
        compliance_type = COALESCE(?, compliance_type), compliance_status = COALESCE(?, compliance_status),
        certificate_number = COALESCE(?, certificate_number), issue_date = COALESCE(?, issue_date),
        expiry_date = COALESCE(?, expiry_date), document_url = COALESCE(?, document_url),
        issued_by = COALESCE(?, issued_by), remarks = COALESCE(?, remarks)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [compliance_type, compliance_status, certificate_number, issue_date, expiry_date,
       document_url, issued_by, remarks, req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Compliance record updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE compliance SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Compliance record deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
