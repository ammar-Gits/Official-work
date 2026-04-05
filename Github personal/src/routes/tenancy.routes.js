const express = require('express');
const router = express.Router();
const tenancyCtrl = require('../controllers/tenancy.controller');

// ─── Tenancies CRUD ───────────────────────────────────────────
router.get('/tenancies',     tenancyCtrl.getAll);
router.get('/tenancies/:id', tenancyCtrl.getOne);
router.post('/tenancies',    tenancyCtrl.create);
router.put('/tenancies/:id', tenancyCtrl.update);
router.delete('/tenancies/:id', tenancyCtrl.remove);

// ─── Notes ────────────────────────────────────────────────────
router.get('/tenancies/:id/notes',             tenancyCtrl.getNotes);
router.post('/tenancies/:id/notes',            tenancyCtrl.addNote);
router.put('/tenancies/:id/notes/:noteId',     tenancyCtrl.updateNote);
router.delete('/tenancies/:id/notes/:noteId',  tenancyCtrl.removeNote);

// ─── Documents ────────────────────────────────────────────────
router.get('/tenancies/:id/documents',           tenancyCtrl.getDocuments);
router.post('/tenancies/:id/documents',          tenancyCtrl.addDocument);
router.delete('/tenancies/:id/documents/:docId', tenancyCtrl.removeDocument);

// ─── Certificates ─────────────────────────────────────────────
router.get('/tenancies/:id/certificates',             tenancyCtrl.getCertificates);
router.post('/tenancies/:id/certificates',            tenancyCtrl.addCertificate);
router.delete('/tenancies/:id/certificates/:certId',  tenancyCtrl.removeCertificate);

// ─── Communications ───────────────────────────────────────────
router.get('/tenancies/:id/communications',             tenancyCtrl.getCommunications);
router.post('/tenancies/:id/communications',            tenancyCtrl.addCommunication);
router.delete('/tenancies/:id/communications/:commId',  tenancyCtrl.removeCommunication);

module.exports = router;
