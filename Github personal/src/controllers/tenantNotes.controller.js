const tenantNotesService = require('../services/tenantNotes.service');

// GET /tenants/:id/notes — list all notes for a tenant
exports.getAllNotes = async (req, res) => {
  try {
    const { id } = req.params;
    const notes = await tenantNotesService.getAll(id);
    res.json({ success: true, data: notes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tenants/:id/notes — add a note to a tenant
exports.addNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note, created_by } = req.body;
    if (!note) return res.status(400).json({ success: false, message: 'note is required' });
    if (!created_by) return res.status(400).json({ success: false, message: 'created_by is required' });
    const result = await tenantNotesService.add(id, { note, created_by });
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /tenants/:tenantId/notes/:noteId — update a note
exports.updateNote = async (req, res) => {
  try {
    const { tenantId, noteId } = req.params;
    const { note } = req.body;
    if (!note) return res.status(400).json({ success: false, message: 'note is required' });
    const result = await tenantNotesService.update(tenantId, noteId, { note });
    res.json({ success: true, message: 'Note updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /tenants/:tenantId/notes/:noteId — delete a note
exports.deleteNote = async (req, res) => {
  try {
    const { tenantId, noteId } = req.params;
    await tenantNotesService.remove(tenantId, noteId);
    res.json({ success: true, message: 'Note deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
