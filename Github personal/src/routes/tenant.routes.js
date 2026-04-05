
const express = require('express');
const router = express.Router();
const tenantCtrl = require('../controllers/tenant.controller');
const tenantNotesCtrl = require('../controllers/tenantNotes.controller');

// ─── Tenant Notes ─────────────────────────────────────────────
router.get('/tenants/:id/notes', tenantNotesCtrl.getAllNotes);
router.post('/tenants/:id/notes', tenantNotesCtrl.addNote);
router.put('/tenants/:tenantId/notes/:noteId', tenantNotesCtrl.updateNote);
router.delete('/tenants/:tenantId/notes/:noteId', tenantNotesCtrl.deleteNote);

// ─── Tenants CRUD ────────────────────────────────────────────
router.get('/tenants', tenantCtrl.getAll);
router.get('/tenants/:id', tenantCtrl.getOne);
router.post('/tenants', tenantCtrl.create);
router.put('/tenants/:id', tenantCtrl.update);
router.delete('/tenants/:id', tenantCtrl.remove);

// ─── Tenant Addresses ────────────────────────────────────────
router.post('/tenants/:id/address', tenantCtrl.addAddress);

// ─── Tenant Checks ───────────────────────────────────────────
router.post('/tenants/:id/checks', tenantCtrl.addCheck);
router.put('/tenants/:tenantId/checks/:checkId', tenantCtrl.updateCheck);

// ─── Tenant Bank Details ─────────────────────────────────────
router.post('/tenants/:id/bank-details', tenantCtrl.addBankDetails);

// ─── Tenant Tenancy Links ────────────────────────────────────
router.post('/tenants/:id/tenancies', tenantCtrl.linkToTenancy);

module.exports = router;