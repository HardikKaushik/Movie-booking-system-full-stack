const { PrismaClient } = require('@prisma/client');
const redisService = require('./redis.service');

const prisma = new PrismaClient();

const MOVIES_CACHE_KEY = 'movies:list';
const CACHE_TTL = 3600; // 1 hour

class MoviesService {
  /**
   * Get all movies with Redis caching
   * @returns {Promise<Array>} Array of movies
   */
  async getAllMovies() {
    try {
      // Try to get from cache first
      const cachedMovies = await redisService.getCache(MOVIES_CACHE_KEY);
      
      if (cachedMovies) {
        console.log('Movies retrieved from cache');
        return cachedMovies;
      }

      // Cache miss - fetch from database
      const movies = await prisma.movie.findMany({
        orderBy: {
          createdAt: 'desc'
        }
      });

      // Store in cache
      await redisService.setCache(MOVIES_CACHE_KEY, movies, CACHE_TTL);
      console.log('Movies cached for 1 hour');

      return movies;
    } catch (error) {
      console.error('Error fetching movies:', error);
      throw new Error(`Failed to fetch movies: ${error.message}`);
    }
  }

  /**
   * Get a movie by ID
   * @param {string} movieId - Movie ID
   * @returns {Promise<Object>} Movie object
   */
  async getMovieById(movieId) {
    try {
      const movie = await prisma.movie.findUnique({
        where: { id: movieId }
      });

      if (!movie) {
        throw new Error('Movie not found');
      }

      return movie;
    } catch (error) {
      if (error.message === 'Movie not found') {
        throw error;
      }
      throw new Error(`Failed to fetch movie: ${error.message}`);
    }
  }

  /**
   * Get shows for a specific movie
   * @param {string} movieId - Movie ID
   * @returns {Promise<Array>} Array of shows
   */
  async getShowsByMovieId(movieId) {
    try {
      // Verify movie exists
      await this.getMovieById(movieId);

      const shows = await prisma.show.findMany({
        where: {
          movieId: movieId,
          showTime: {
            gte: new Date() // Only future shows
          }
        },
        orderBy: {
          showTime: 'asc'
        }
      });

      return shows;
    } catch (error) {
      throw new Error(`Failed to fetch shows: ${error.message}`);
    }
  }

  /**
   * Invalidate movies cache
   * Call this when movies are added/updated/deleted
   */
  async invalidateCache() {
    try {
      await redisService.deleteCache(MOVIES_CACHE_KEY);
      console.log('Movies cache invalidated');
    } catch (error) {
      console.error('Error invalidating cache:', error);
    }
  }
}

module.exports = new MoviesService();

