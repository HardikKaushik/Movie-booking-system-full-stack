const seatsService = require('../services/seats.service');
const { validationResult } = require('express-validator');

class SeatsController {
  async blockSeats(req, res, next) {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { showId, seatNumbers } = req.body;
      const userId = req.user.id; // From auth middleware

      const result = await seatsService.blockSeats(showId, seatNumbers, userId);

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          seats: result.seats,
          ttl: result.ttl
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async confirmBooking(req, res, next) {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { showId, seatNumbers } = req.body;
      const userId = req.user.id; // From auth middleware

      const result = await seatsService.confirmBooking(userId, showId, seatNumbers);

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          booking: result.booking
        }
      });
    } catch (error) {
      next(error);
    }
  }

  async releaseSeats(req, res, next) {
    try {
      // Check for validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { showId, seatNumbers } = req.body;
      const userId = req.user.id; // From auth middleware

      const result = await seatsService.releaseSeats(showId, seatNumbers, userId);

      res.status(200).json({
        success: true,
        message: result.message,
        data: {
          seats: result.seats
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SeatsController();

