const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getAll = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM viewings WHERE property_id = ? AND deleted_at IS NULL ORDER BY scheduled_at DESC`,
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
      `SELECT * FROM viewings WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    if (!row) return res.status(404).json({ success: false, message: 'Viewing not found' });
    res.json({ success: true, data: row });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.create = async (req, res) => {
  try {
    const { scheduled_at, viewed_at, viewer_name, viewer_contact, agent_id, outcome, feedback } = req.body;
    const id = uuidv4();
    await pool.query(
      `INSERT INTO viewings (id, property_id, scheduled_at, viewed_at, viewer_name, viewer_contact, agent_id, outcome, feedback)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, req.params.propertyId, scheduled_at, viewed_at || null, viewer_name,
       viewer_contact || null, agent_id || null, outcome || null, feedback || null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.update = async (req, res) => {
  try {
    const { scheduled_at, viewed_at, viewer_name, viewer_contact, agent_id, outcome, feedback } = req.body;
    await pool.query(
      `UPDATE viewings SET
        scheduled_at = COALESCE(?, scheduled_at), viewed_at = COALESCE(?, viewed_at),
        viewer_name = COALESCE(?, viewer_name), viewer_contact = COALESCE(?, viewer_contact),
        agent_id = COALESCE(?, agent_id), outcome = COALESCE(?, outcome), feedback = COALESCE(?, feedback)
       WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [scheduled_at, viewed_at, viewer_name, viewer_contact, agent_id, outcome, feedback,
       req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Viewing updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.remove = async (req, res) => {
  try {
    await pool.query(
      `UPDATE viewings SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.id, req.params.propertyId]
    );
    res.json({ success: true, message: 'Viewing deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
