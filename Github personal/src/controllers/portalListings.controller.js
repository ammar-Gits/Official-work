const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
  try {
    const { listing_status } = req.query;
    let query = `SELECT * FROM portal_listings WHERE property_id = ? AND deleted_at IS NULL`;
    const params = [req.params.propertyId];
    if (listing_status) { query += ' AND listing_status = ?'; params.push(listing_status); }
    query += ' ORDER BY listed_at DESC';
    const [rows] = await pool.query(query, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getOne = async (req, res) => {
  try {
    const [[row]] = await pool.query(
      `SELECT * FROM portal_listings WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Portal listing not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { portal_name, external_listing_id, listing_url, listing_status, listed_at, delisted_at, last_synced_at } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO portal_listings (id, property_id, portal_name, external_listing_id, listing_url, listing_status, listed_at, delisted_at, last_synced_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.propertyId, portal_name, external_listing_id || null, listing_url || null,
       listing_status || 'Draft', listed_at || null, delisted_at || null, last_synced_at || null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { portal_name, external_listing_id, listing_url, listing_status, listed_at, delisted_at, last_synced_at } = req.body;
    await pool.query(
      `UPDATE portal_listings SET
        portal_name = COALESCE(?, portal_name), external_listing_id = COALESCE(?, external_listing_id),
        listing_url = COALESCE(?, listing_url), listing_status = COALESCE(?, listing_status),
        listed_at = COALESCE(?, listed_at), delisted_at = COALESCE(?, delisted_at),
        last_synced_at = COALESCE(?, last_synced_at)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [portal_name, external_listing_id, listing_url, listing_status, listed_at, delisted_at,
       last_synced_at, req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Portal listing updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE portal_listings SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Portal listing deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
