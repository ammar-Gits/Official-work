const express = require('express');
const router = express.Router();
const contactCtrl = require('../controllers/contact.controller');

// ─── Contacts CRUD ────────────────────────────────────────────
router.get('/contacts', contactCtrl.getAll);
router.get('/contacts/:id', contactCtrl.getOne);
router.post('/contacts', contactCtrl.create);
router.put('/contacts/:id', contactCtrl.update);
router.delete('/contacts/:id', contactCtrl.remove);

// ─── Contact Notes ────────────────────────────────────────────
router.post('/contacts/:id/notes', contactCtrl.addNote);

// ─── Contact Documents ────────────────────────────────────────
router.post('/contacts/:id/documents', contactCtrl.addDocument);

// ─── Contact Communications ───────────────────────────────────
router.post('/contacts/:id/communications', contactCtrl.addCommunication);

// ─── Link Contact to Property ────────────────────────────────
router.post('/contacts/:id/properties', contactCtrl.linkToProperty);

module.exports = router;