const express = require('express');
const { body } = require('express-validator');
const seatsController = require('../controllers/seats.controller');
const authenticate = require('../middlewares/auth.middleware');

const router = express.Router();

// Validation rules
const seatOperationValidation = [
  body('showId')
    .notEmpty()
    .withMessage('Show ID is required'),
  body('seatNumbers')
    .isArray({ min: 1 })
    .withMessage('At least one seat number is required')
    .custom((value) => {
      if (!Array.isArray(value) || value.length === 0) {
        throw new Error('seatNumbers must be a non-empty array');
      }
      if (!value.every(seat => typeof seat === 'string' && seat.trim().length > 0)) {
        throw new Error('All seat numbers must be non-empty strings');
      }
      return true;
    })
];

// Routes (all protected)
router.post('/block', authenticate, seatOperationValidation, seatsController.blockSeats);
router.post('/confirm', authenticate, seatOperationValidation, seatsController.confirmBooking);
router.post('/release', authenticate, seatOperationValidation, seatsController.releaseSeats);

module.exports = router;

