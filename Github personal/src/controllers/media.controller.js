const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

// GET /properties/:propertyId/media
exports.getAll = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM media WHERE property_id = ? AND deleted_at IS NULL ORDER BY display_order ASC`,
      [req.params.propertyId]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /properties/:propertyId/media/:id
exports.getOne = async (req, res) => {
  try {
    const [[row]] = await pool.query(
      `SELECT * FROM media WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Media not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /properties/:propertyId/media
exports.create = async (req, res) => {
  try {
    const { media_type, file_name, file_url, mime_type, file_size_bytes, is_primary, display_order, uploaded_by } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO media (id, property_id, media_type, file_name, file_url, mime_type, file_size_bytes, is_primary, display_order, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.propertyId, media_type, file_name, file_url, mime_type || null,
       file_size_bytes || null, is_primary || false, display_order || 0, uploaded_by || null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /properties/:propertyId/media/:id
exports.update = async (req, res) => {
  try {
    const { media_type, file_name, file_url, mime_type, file_size_bytes, is_primary, display_order } = req.body;
    await pool.query(
      `UPDATE media SET
        media_type = COALESCE(?, media_type), file_name = COALESCE(?, file_name),
        file_url = COALESCE(?, file_url), mime_type = COALESCE(?, mime_type),
        file_size_bytes = COALESCE(?, file_size_bytes), is_primary = COALESCE(?, is_primary),
        display_order = COALESCE(?, display_order)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [media_type, file_name, file_url, mime_type, file_size_bytes, is_primary, display_order,
       req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Media updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /properties/:propertyId/media/:id
exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE media SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Media deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
