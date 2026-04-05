const tenantService = require('../services/tenant.service');

// GET /tenants — list all tenants with optional filters
exports.getAll = async (req, res) => {
  try {
    const { tenant_type, username } = req.query;
    const tenants = await tenantService.getAll({ tenant_type, username });
    res.json({ success: true, data: tenants });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /tenants/:id — single tenant with nested data
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant = await tenantService.getOne(id);
    if (!tenant) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }
    res.json({ success: true, data: tenant });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tenants — create tenant with optional nested data
exports.create = async (req, res) => {
  try {
    const {
      tenant_type,
      title,
      date_of_birth,
      ni_number,
      username,
      special_instruction_1,
      special_instruction_2,
      address,
      bank_details,
      checks,
      tenancy_links,
    } = req.body;

    // Basic validation
    if (!username || !req.body.email) {
      return res.status(400).json({ success: false, message: 'username and primary email are required' });
    }

    // Validate ENUMs
    const validTenantTypes = ['Private', 'Organization'];
    const validTitles = ['Mr', 'Mrs', 'Dr', 'Miss', 'Ms'];
    const validCheckTypes = ['ID_CHECK', 'PROOF_OF_ADDRESS', 'PASSPORT', 'PROOF_OF_INCOME', 'BANK_STATEMENT', 'REFERENCES', 'CREDIT_CHECK'];
    const validStatuses = ['Pending', 'Verified', 'Rejected'];

    if (tenant_type && !validTenantTypes.includes(tenant_type)) {
      return res.status(400).json({ success: false, message: 'Invalid tenant_type' });
    }
    if (title && !validTitles.includes(title)) {
      return res.status(400).json({ success: false, message: 'Invalid title' });
    }
    if (checks) {
      for (const check of checks) {
        if (!validCheckTypes.includes(check.check_type)) {
          return res.status(400).json({ success: false, message: 'Invalid check_type' });
        }
        if (check.status && !validStatuses.includes(check.status)) {
          return res.status(400).json({ success: false, message: 'Invalid check status' });
        }
      }
    }

    const result = await tenantService.create(req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ success: false, message: 'Username already exists' });
    } else {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

// PUT /tenants/:id — update tenant
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await tenantService.update(id, req.body);
    res.json({ success: true, message: 'Tenant updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /tenants/:id — soft delete tenant
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    await tenantService.remove(id);
    res.json({ success: true, message: 'Tenant deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tenants/:id/address — add address
exports.addAddress = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await tenantService.addAddress(id, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tenants/:id/checks — add check
exports.addCheck = async (req, res) => {
  try {
    const { id } = req.params;
    const { check_type, status, verified_at, notes } = req.body;

    // Validate
    const validCheckTypes = ['ID_CHECK', 'PROOF_OF_ADDRESS', 'PASSPORT', 'PROOF_OF_INCOME', 'BANK_STATEMENT', 'REFERENCES', 'CREDIT_CHECK'];
    const validStatuses = ['Pending', 'Verified', 'Rejected'];

    if (!validCheckTypes.includes(check_type)) {
      return res.status(400).json({ success: false, message: 'Invalid check_type' });
    }
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const result = await tenantService.addCheck(id, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /tenants/:tenantId/checks/:checkId — update check
exports.updateCheck = async (req, res) => {
  try {
    const { tenantId, checkId } = req.params;
    const { status, verified_at, notes } = req.body;

    // Validate
    const validStatuses = ['Pending', 'Verified', 'Rejected'];
    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status' });
    }

    const result = await tenantService.updateCheck(tenantId, checkId, req.body);
    res.json({ success: true, message: 'Check updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tenants/:id/bank-details — add bank details
exports.addBankDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await tenantService.addBankDetails(id, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /tenants/:id/tenancies — link to tenancy
exports.linkToTenancy = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await tenantService.linkToTenancy(id, req.body);
    res.status(201).json({ success: true, data: result });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};