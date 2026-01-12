const moviesService = require('../services/movies.service');

class MoviesController {
  async getAllMovies(req, res, next) {
    try {
      const movies = await moviesService.getAllMovies();

      res.status(200).json({
        success: true,
        data: movies
      });
    } catch (error) {
      next(error);
    }
  }

  async getMovieById(req, res, next) {
    try {
      const { id } = req.params;
      const movie = await moviesService.getMovieById(id);

      res.status(200).json({
        success: true,
        data: movie
      });
    } catch (error) {
      next(error);
    }
  }

  async getShowsByMovieId(req, res, next) {
    try {
      const { id } = req.params;
      const shows = await moviesService.getShowsByMovieId(id);

      res.status(200).json({
        success: true,
        data: shows
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new MoviesController();

