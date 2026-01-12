const express = require('express');
const moviesController = require('../controllers/movies.controller');

const router = express.Router();

// Routes
router.get('/', moviesController.getAllMovies);
router.get('/:id', moviesController.getMovieById);
router.get('/:id/shows', moviesController.getShowsByMovieId);

module.exports = router;

