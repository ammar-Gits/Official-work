const express = require('express');
const router = express.Router();

const propertiesCtrl = require('../controllers/properties.controller');
const mediaCtrl = require('../controllers/media.controller');
const complianceCtrl = require('../controllers/compliance.controller');
const viewingsCtrl = require('../controllers/viewings.controller');
const offersCtrl = require('../controllers/offers.controller');
const tenancyAgreementsCtrl = require('../controllers/tenancyAgreements.controller');
const contactRoutes = require('./contact.routes');

// ─── Properties ───────────────────────────────────────────────
router.get('/properties', propertiesCtrl.getAll);
router.get('/properties/:id', propertiesCtrl.getOne);
router.post('/properties', propertiesCtrl.create);
router.put('/properties/:id', propertiesCtrl.update);
router.delete('/properties/:id', propertiesCtrl.remove);

// ─── Property Notes ───────────────────────────────────────────
router.get('/properties/:id/notes', propertiesCtrl.getPropertyNotes);
router.post('/properties/:id/notes', propertiesCtrl.addPropertyNote);
router.put('/properties/:id/notes/:noteId', propertiesCtrl.updatePropertyNote);
router.delete('/properties/:id/notes/:noteId', propertiesCtrl.removePropertyNote);

// ─── Media ────────────────────────────────────────────────────
router.get('/properties/:propertyId/media', mediaCtrl.getAll);
router.get('/properties/:propertyId/media/:id', mediaCtrl.getOne);
router.post('/properties/:propertyId/media', mediaCtrl.create);
router.put('/properties/:propertyId/media/:id', mediaCtrl.update);
router.delete('/properties/:propertyId/media/:id', mediaCtrl.remove);

// ─── Compliance ───────────────────────────────────────────────
router.get('/properties/:propertyId/compliance', complianceCtrl.getAll);
router.get('/properties/:propertyId/compliance/:id', complianceCtrl.getOne);
router.post('/properties/:propertyId/compliance', complianceCtrl.create);
router.put('/properties/:propertyId/compliance/:id', complianceCtrl.update);
router.delete('/properties/:propertyId/compliance/:id', complianceCtrl.remove);

// ─── Viewings ─────────────────────────────────────────────────
router.get('/properties/:propertyId/viewings', viewingsCtrl.getAll);
router.get('/properties/:propertyId/viewings/:id', viewingsCtrl.getOne);
router.post('/properties/:propertyId/viewings', viewingsCtrl.create);
router.put('/properties/:propertyId/viewings/:id', viewingsCtrl.update);
router.delete('/properties/:propertyId/viewings/:id', viewingsCtrl.remove);

// ─── Offers ───────────────────────────────────────────────────
router.get('/properties/:propertyId/offers', offersCtrl.getAll);
router.get('/properties/:propertyId/offers/:id', offersCtrl.getOne);
router.post('/properties/:propertyId/offers', offersCtrl.create);
router.put('/properties/:propertyId/offers/:id', offersCtrl.update);
router.delete('/properties/:propertyId/offers/:id', offersCtrl.remove);

// ─── Tenancy agreements (per property) ───────────────────────
router.get('/properties/:propertyId/tenancy-agreements', tenancyAgreementsCtrl.getAll);
router.get('/properties/:propertyId/tenancy-agreements/:id', tenancyAgreementsCtrl.getOne);
router.post('/properties/:propertyId/tenancy-agreements', tenancyAgreementsCtrl.create);
router.put('/properties/:propertyId/tenancy-agreements/:id', tenancyAgreementsCtrl.update);
router.delete('/properties/:propertyId/tenancy-agreements/:id', tenancyAgreementsCtrl.remove);

// ─── Contacts ────────────────────────────────────────────────
router.use('/', contactRoutes);

// ─── Contractors ──────────────────────────────────────────────
const contractorRoutes = require('./contractor.routes');
router.use('/', contractorRoutes);

// ─── Tenants ──────────────────────────────────────────────────
const tenantRoutes = require('./tenant.routes');
router.use('/', tenantRoutes);

// ─── Tenancies ────────────────────────────────────────────────
const tenancyRoutes = require('./tenancy.routes');
router.use('/', tenancyRoutes);

module.exports = router;
