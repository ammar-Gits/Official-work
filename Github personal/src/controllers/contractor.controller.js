const contractorService = require('../services/contractor.service');

// POST /api/contractors
exports.create = async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      email,
      phone,
      organization_name,
      description,
      address_line1,
      address_line2,
      city,
      county,
      postcode,
      country,
      account_holder_name,
      bank_name,
      sort_code,
      account_number,
    } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({
        success: false,
        message: 'first_name and last_name are required'
      });
    }

    const contractor = await contractorService.create(req.body);
    res.status(201).json({ success: true, data: contractor });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ success: false, message: 'Email already exists' });
    } else {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

// GET /api/contractors
exports.getAll = async (req, res) => {
  try {
    const { search } = req.query;
    const contractors = await contractorService.getAll({ search });
    res.json({ success: true, data: contractors });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/contractors/:id
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    const contractor = await contractorService.getById(id);
    if (!contractor) {
      return res.status(404).json({ success: false, message: 'Contractor not found' });
    }
    res.json({ success: true, data: contractor });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/contractors/:id
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const updatedContractor = await contractorService.update(id, req.body);
    if (!updatedContractor) {
      return res.status(404).json({ success: false, message: 'Contractor not found' });
    }
    res.json({ success: true, data: updatedContractor });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ success: false, message: 'Email already exists' });
    } else {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

// DELETE /api/contractors/:id
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    await contractorService.delete(id);
    res.json({ success: true, message: 'Contractor deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};