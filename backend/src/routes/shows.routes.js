const express = require('express');
const showsController = require('../controllers/shows.controller');
const authenticate = require('../middlewares/auth.middleware');

const router = express.Router();

// Routes (protected)
router.get('/:showId/seats', authenticate, showsController.getSeatsByShowId);

module.exports = router;

