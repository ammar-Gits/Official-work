const contactService = require('../services/contact.service');

// POST /api/contacts
exports.create = async (req, res) => {
  try {
    const { full_name, contact_type, email, phone, address_line1, address_line2, city, county, postcode, country, organization_name, landlord_id_check, proof_of_address, passport, landlord_agreement } = req.body;

    if (!full_name || !contact_type) {
      return res.status(400).json({ success: false, message: 'full_name and contact_type are required' });
    }

    const verificationPassed =
      req.body.landlord_id_check == true ||
      req.body.proof_of_address == true ||
      req.body.passport == true ||
      req.body.landlord_agreement == true;

    if (!verificationPassed) {
      return res.status(400).json({
        success: false,
        message: 'At least one owner verification check is required',
      });
    }

    const contact = await contactService.create(req.body);
    res.status(201).json({ success: true, data: contact });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ success: false, message: 'Email already exists' });
    } else {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

// GET /api/contacts
exports.getAll = async (req, res) => {
  try {
    const { contact_type, search } = req.query;
    const contacts = await contactService.getAll({ contact_type, search });
    res.json({ success: true, data: contacts });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/contacts/:id
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    const contact = await contactService.getById(id);
    if (!contact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    res.json({ success: true, data: contact });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/contacts/:id
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { landlord_id_check, proof_of_address, passport, landlord_agreement } = req.body;

    const verificationPassed =
      req.body.landlord_id_check == true ||
      req.body.proof_of_address == true ||
      req.body.passport == true ||
      req.body.landlord_agreement == true;

    if (!verificationPassed) {
      return res.status(400).json({
        success: false,
        message: 'At least one owner verification check is required',
      });
    }

    const updatedContact = await contactService.update(id, req.body);
    if (!updatedContact) {
      return res.status(404).json({ success: false, message: 'Contact not found' });
    }
    res.json({ success: true, data: updatedContact });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ success: false, message: 'Email already exists' });
    } else {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

// DELETE /api/contacts/:id
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    await contactService.delete(id);
    res.json({ success: true, message: 'Contact deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/contacts/:id/notes
exports.addNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { note_text, created_by } = req.body;

    if (!note_text) {
      return res.status(400).json({ success: false, message: 'note_text is required' });
    }

    const note = await contactService.addNote(id, req.body);
    res.status(201).json({ success: true, data: note });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/contacts/:id/documents
exports.addDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const { document_name, document_url, document_type } = req.body;

    if (!document_name || !document_url) {
      return res.status(400).json({ success: false, message: 'document_name and document_url are required' });
    }

    const document = await contactService.addDocument(id, req.body);
    res.status(201).json({ success: true, data: document });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/contacts/:id/communications
exports.addCommunication = async (req, res) => {
  try {
    const { id } = req.params;
    const { type, date_time } = req.body;

    if (!type || !date_time) {
      return res.status(400).json({ success: false, message: 'type and date_time are required' });
    }

    const communication = await contactService.addCommunication(id, req.body);
    res.status(201).json({ success: true, data: communication });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/contacts/:id/properties
exports.linkToProperty = async (req, res) => {
  try {
    const { id } = req.params;
    const { property_id, role } = req.body;

    if (!property_id || !role) {
      return res.status(400).json({ success: false, message: 'property_id and role are required' });
    }

    const link = await contactService.linkToProperty(id, req.body);
    res.status(201).json({ success: true, data: link });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};