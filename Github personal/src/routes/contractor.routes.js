const express = require('express');
const router = express.Router();
const contractorCtrl = require('../controllers/contractor.controller');

// ─── Contractors CRUD ─────────────────────────────────────────
router.get('/contractors', contractorCtrl.getAll);
router.get('/contractors/:id', contractorCtrl.getOne);
router.post('/contractors', contractorCtrl.create);
router.put('/contractors/:id', contractorCtrl.update);
router.delete('/contractors/:id', contractorCtrl.remove);

module.exports = router;