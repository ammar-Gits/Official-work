const pool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

exports.getPropertyNotes = async (propertyId) => {
  const [rows] = await pool.query(
    'SELECT * FROM property_notes WHERE property_id = ? AND deleted_at IS NULL ORDER BY created_at DESC',
    [propertyId]
  );
  return rows;
};

exports.addPropertyNote = async (propertyId, { note_type, title, note_text, created_by }) => {
  const id = uuidv4();
  await pool.query(
    'INSERT INTO property_notes (id, property_id, note_type, title, note_text, created_by) VALUES (?, ?, ?, ?, ?, ?)',
    [id, propertyId, note_type ?? 'General', title ?? '', note_text, created_by ?? null]
  );
  return id;
};

exports.updatePropertyNote = async (propertyId, noteId, { note_type, title, note_text, created_by }) => {
  await pool.query(
    'UPDATE property_notes SET note_type = ?, title = ?, note_text = ?, created_by = ?, updated_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL',
    [note_type ?? 'General', title ?? '', note_text, created_by ?? null, noteId, propertyId]
  );
};

exports.removePropertyNote = async (propertyId, noteId) => {
  await pool.query(
    'UPDATE property_notes SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL',
    [noteId, propertyId]
  );
};
