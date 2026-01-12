const { createClient } = require('redis');

class RedisService {
  constructor() {
    this.client = null;
  }

  async connect() {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      this.client = createClient({ url: redisUrl });
      
      this.client.on('error', (err) => {
        console.error('Redis Client Error:', err);
      });

      this.client.on('connect', () => {
        console.log('Redis Client Connected');
      });

      await this.client.connect();
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  async disconnect() {
    if (this.client) {
      await this.client.quit();
    }
  }

  /**
   * Lock a seat atomically using Redis SET NX EX
   * @param {string} showId - Show ID
   * @param {string} seatNumber - Seat number (e.g., "A1")
   * @param {string} userId - User ID who is locking the seat
   * @param {number} ttl - Time to live in seconds (default: 180)
   * @returns {Promise<boolean>} - true if lock acquired, false if already locked
   */
  async lockSeat(showId, seatNumber, userId, ttl = 180) {
    try {
      const key = `seat_lock:${showId}:${seatNumber}`;
      // SET key value NX EX ttl
      // NX: Only set if key doesn't exist
      // EX: Set expiration in seconds
      const result = await this.client.set(key, userId, {
        NX: true,
        EX: ttl
      });
      
      return result === 'OK';
    } catch (error) {
      console.error(`Error locking seat ${seatNumber} for show ${showId}:`, error);
      throw error;
    }
  }

  /**
   * Unlock a seat by deleting the lock key
   * @param {string} showId - Show ID
   * @param {string} seatNumber - Seat number
   * @returns {Promise<boolean>} - true if unlocked, false if lock didn't exist
   */
  async unlockSeat(showId, seatNumber) {
    try {
      const key = `seat_lock:${showId}:${seatNumber}`;
      const result = await this.client.del(key);
      return result > 0;
    } catch (error) {
      console.error(`Error unlocking seat ${seatNumber} for show ${showId}:`, error);
      throw error;
    }
  }

  /**
   * Check if a seat is currently locked
   * @param {string} showId - Show ID
   * @param {string} seatNumber - Seat number
   * @returns {Promise<{isLocked: boolean, userId: string|null}>}
   */
  async isSeatLocked(showId, seatNumber) {
    try {
      const key = `seat_lock:${showId}:${seatNumber}`;
      const userId = await this.client.get(key);
      return {
        isLocked: userId !== null,
        userId: userId
      };
    } catch (error) {
      console.error(`Error checking lock for seat ${seatNumber} for show ${showId}:`, error);
      throw error;
    }
  }

  /**
   * Unlock multiple seats at once
   * @param {string} showId - Show ID
   * @param {string[]} seatNumbers - Array of seat numbers
   * @returns {Promise<number>} - Number of seats unlocked
   */
  async unlockMultipleSeats(showId, seatNumbers) {
    try {
      if (!seatNumbers || seatNumbers.length === 0) {
        return 0;
      }

      const keys = seatNumbers.map(seatNumber => `seat_lock:${showId}:${seatNumber}`);
      const result = await this.client.del(keys);
      return result;
    } catch (error) {
      console.error(`Error unlocking multiple seats for show ${showId}:`, error);
      throw error;
    }
  }

  /**
   * Check if multiple seats are locked by a specific user
   * @param {string} showId - Show ID
   * @param {string[]} seatNumbers - Array of seat numbers
   * @param {string} userId - User ID to verify
   * @returns {Promise<{allLocked: boolean, lockedByUser: boolean, details: Array}>}
   */
  async verifySeatLocks(showId, seatNumbers, userId) {
    try {
      const keys = seatNumbers.map(seatNumber => `seat_lock:${showId}:${seatNumber}`);
      const values = await this.client.mGet(keys);
      
      const details = seatNumbers.map((seatNumber, index) => ({
        seatNumber,
        isLocked: values[index] !== null,
        lockedBy: values[index]
      }));

      const allLocked = details.every(detail => detail.isLocked);
      const lockedByUser = details.every(detail => detail.lockedBy === userId);

      return {
        allLocked,
        lockedByUser,
        details
      };
    } catch (error) {
      console.error(`Error verifying seat locks for show ${showId}:`, error);
      throw error;
    }
  }

  /**
   * Set a cache value
   * @param {string} key - Cache key
   * @param {any} value - Value to cache (will be JSON stringified)
   * @param {number} ttl - Time to live in seconds
   */
  async setCache(key, value, ttl = 3600) {
    try {
      const stringValue = JSON.stringify(value);
      await this.client.setEx(key, ttl, stringValue);
    } catch (error) {
      console.error(`Error setting cache for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Get a cache value
   * @param {string} key - Cache key
   * @returns {Promise<any|null>} - Cached value or null
   */
  async getCache(key) {
    try {
      const value = await this.client.get(key);
      if (value === null) {
        return null;
      }
      return JSON.parse(value);
    } catch (error) {
      console.error(`Error getting cache for key ${key}:`, error);
      return null;
    }
  }

  /**
   * Delete a cache key
   * @param {string} key - Cache key
   */
  async deleteCache(key) {
    try {
      await this.client.del(key);
    } catch (error) {
      console.error(`Error deleting cache for key ${key}:`, error);
      throw error;
    }
  }
}

// Export singleton instance
const redisService = new RedisService();

module.exports = redisService;

