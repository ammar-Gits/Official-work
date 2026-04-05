const tenantPool = require('../db/tenantDB');
const { v4: uuidv4 } = require('uuid');

class TenantNotesService {
  // Get all notes for a tenant
  async getAll(tenantId) {
    const [rows] = await tenantPool.query(
      `SELECT * FROM tenant_notes WHERE tenant_id = ? ORDER BY created_at DESC`,
      [tenantId]
    );
    return rows;
  }

  // Add a note to a tenant
  async add(tenantId, { note, created_by }) {
    const id = uuidv4();
    await tenantPool.query(
      `INSERT INTO tenant_notes (id, tenant_id, note, created_by) VALUES (?, ?, ?, ?)` ,
      [id, tenantId, note, created_by]
    );
    return { id };
  }

  // Update a note
  async update(tenantId, noteId, { note }) {
    await tenantPool.query(
      `UPDATE tenant_notes SET note = ?, updated_at = NOW() WHERE id = ? AND tenant_id = ?`,
      [note, noteId, tenantId]
    );
    return { success: true };
  }

  // Delete a note
  async remove(tenantId, noteId) {
    await tenantPool.query(
      `DELETE FROM tenant_notes WHERE id = ? AND tenant_id = ?`,
      [noteId, tenantId]
    );
    return { success: true };
  }
}

module.exports = new TenantNotesService();
