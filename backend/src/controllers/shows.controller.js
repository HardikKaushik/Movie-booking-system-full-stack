const seatsService = require('../services/seats.service');

class ShowsController {
  async getSeatsByShowId(req, res, next) {
    try {
      const { showId } = req.params;
      const seats = await seatsService.getSeatsByShowId(showId);

      res.status(200).json({
        success: true,
        data: seats
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ShowsController();

