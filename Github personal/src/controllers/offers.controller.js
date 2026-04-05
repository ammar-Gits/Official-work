const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
  try {
    const { status } = req.query;
    let query = `SELECT * FROM offers WHERE property_id = ? AND deleted_at IS NULL`;
    const params = [req.params.propertyId];
    if (status) { query += ' AND status = ?'; params.push(status); }
    query += ' ORDER BY offer_date DESC';
    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const [[row]] = await pool.query(
      `SELECT * FROM offers WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Offer not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { offered_by_name, offered_by_contact, amount, currency_code, offer_date, status, response_date, notes } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO offers (id, property_id, offered_by_name, offered_by_contact, amount, currency_code, offer_date, status, response_date, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.propertyId, offered_by_name, offered_by_contact || null, amount,
       currency_code || 'GBP', offer_date, status || 'Submitted', response_date || null, notes || null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    // Handle the trigger SQLSTATE error gracefully
    if (err.sqlState === '45000') {
      return res.status(409).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { offered_by_name, offered_by_contact, amount, currency_code, offer_date, status, response_date, notes } = req.body;
    await pool.query(
      `UPDATE offers SET
        offered_by_name = COALESCE(?, offered_by_name), offered_by_contact = COALESCE(?, offered_by_contact),
        amount = COALESCE(?, amount), currency_code = COALESCE(?, currency_code),
        offer_date = COALESCE(?, offer_date), status = COALESCE(?, status),
        response_date = COALESCE(?, response_date), notes = COALESCE(?, notes)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [offered_by_name, offered_by_contact, amount, currency_code, offer_date, status,
       response_date, notes, req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Offer updated' });
  } catch (err) {
    if (err.sqlState === '45000') {
      return res.status(409).json({ success: false, message: err.message });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE offers SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Offer deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
