const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `SELECT * FROM maintenance WHERE property_id = ? AND deleted_at IS NULL`;
    const params = [req.params.propertyId];
    if (status) { query += ' AND status = ?'; params.push(status); }
    query += ' ORDER BY reported_date DESC';
    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const [[row]] = await pool.query(
      `SELECT * FROM maintenance WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Maintenance record not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { issue_title, issue_description, reported_date, assigned_vendor, cost, status, completed_date } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO maintenance (id, property_id, issue_title, issue_description, reported_date, assigned_vendor, cost, status, completed_date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.propertyId, issue_title, issue_description || null, reported_date,
       assigned_vendor || null, cost || null, status || 'Open', completed_date || null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { issue_title, issue_description, reported_date, assigned_vendor, cost, status, completed_date } = req.body;
    await pool.query(
      `UPDATE maintenance SET
        issue_title = COALESCE(?, issue_title), issue_description = COALESCE(?, issue_description),
        reported_date = COALESCE(?, reported_date), assigned_vendor = COALESCE(?, assigned_vendor),
        cost = COALESCE(?, cost), status = COALESCE(?, status), completed_date = COALESCE(?, completed_date)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [issue_title, issue_description, reported_date, assigned_vendor, cost, status, completed_date,
       req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Maintenance record updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE maintenance SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Maintenance record deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
