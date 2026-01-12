const { PrismaClient } = require('@prisma/client');
const redisService = require('./redis.service');

const prisma = new PrismaClient();

const SEAT_LOCK_TTL = 180; // 3 minutes

class SeatsService {
  /**
   * Get all seats for a show
   * @param {string} showId - Show ID
   * @returns {Promise<Array>} Array of seats with their current status
   */
  async getSeatsByShowId(showId) {
    try {
      // Verify show exists
      const show = await prisma.show.findUnique({
        where: { id: showId }
      });

      if (!show) {
        throw new Error('Show not found');
      }

      // Get seats from database
      const seats = await prisma.seat.findMany({
        where: { showId },
        orderBy: {
          seatNumber: 'asc'
        }
      });

      // Check Redis locks to update status in real-time
      const seatsWithLockStatus = await Promise.all(
        seats.map(async (seat) => {
          // If seat is already BOOKED in DB, return as is
          if (seat.status === 'BOOKED') {
            return seat;
          }

          // Check if seat is locked in Redis
          const lockInfo = await redisService.isSeatLocked(showId, seat.seatNumber);
          
          if (lockInfo.isLocked) {
            return {
              ...seat,
              status: 'BLOCKED'
            };
          }

          // If not locked and not booked, it's available
          return {
            ...seat,
            status: 'AVAILABLE'
          };
        })
      );

      return seatsWithLockStatus;
    } catch (error) {
      if (error.message === 'Show not found') {
        throw error;
      }
      throw new Error(`Failed to fetch seats: ${error.message}`);
    }
  }

  /**
   * Block seats temporarily using Redis locks
   * @param {string} showId - Show ID
   * @param {string[]} seatNumbers - Array of seat numbers to block
   * @param {string} userId - User ID who is blocking the seats
   * @returns {Promise<Object>} Success status and locked seats
   * @throws {Error} If any seat cannot be locked
   */
  async blockSeats(showId, seatNumbers, userId) {
    if (!seatNumbers || seatNumbers.length === 0) {
      throw new Error('No seats provided');
    }

    // Verify show exists
    const show = await prisma.show.findUnique({
      where: { id: showId }
    });

    if (!show) {
      throw new Error('Show not found');
    }

    const lockedSeats = [];
    const failedSeats = [];

    try {
      // Try to lock each seat atomically
      for (const seatNumber of seatNumbers) {
        // First, check if seat exists and is available in DB
        const seat = await prisma.seat.findUnique({
          where: {
            showId_seatNumber: {
              showId,
              seatNumber
            }
          }
        });

        if (!seat) {
          failedSeats.push({ seatNumber, reason: 'Seat not found' });
          continue;
        }

        if (seat.status === 'BOOKED') {
          failedSeats.push({ seatNumber, reason: 'Seat already booked' });
          continue;
        }

        // Try to acquire lock in Redis
        const lockAcquired = await redisService.lockSeat(
          showId,
          seatNumber,
          userId,
          SEAT_LOCK_TTL
        );

        if (lockAcquired) {
          lockedSeats.push(seatNumber);
        } else {
          // Check who has the lock
          const lockInfo = await redisService.isSeatLocked(showId, seatNumber);
          failedSeats.push({
            seatNumber,
            reason: lockInfo.isLocked ? 'Seat already blocked by another user' : 'Failed to lock seat'
          });
        }
      }

      // If any seat failed to lock, rollback all locks
      if (failedSeats.length > 0) {
        // Unlock all successfully locked seats
        if (lockedSeats.length > 0) {
          await redisService.unlockMultipleSeats(showId, lockedSeats);
        }

        throw new Error(
          `Failed to block seats: ${failedSeats.map(f => `${f.seatNumber} (${f.reason})`).join(', ')}`
        );
      }

      return {
        success: true,
        message: `Successfully blocked ${lockedSeats.length} seat(s)`,
        seats: lockedSeats,
        ttl: SEAT_LOCK_TTL
      };
    } catch (error) {
      // If error was thrown by us, rethrow it
      if (error.message.includes('Failed to block seats')) {
        throw error;
      }
      // Otherwise, unlock any seats that were locked and throw
      if (lockedSeats.length > 0) {
        await redisService.unlockMultipleSeats(showId, lockedSeats);
      }
      throw new Error(`Failed to block seats: ${error.message}`);
    }
  }

  /**
   * Confirm booking - convert blocked seats to booked
   * @param {string} userId - User ID
   * @param {string} showId - Show ID
   * @param {string[]} seatNumbers - Array of seat numbers to confirm
   * @returns {Promise<Object>} Booking object
   * @throws {Error} If seats are not locked by user or booking fails
   */
  async confirmBooking(userId, showId, seatNumbers) {
    if (!seatNumbers || seatNumbers.length === 0) {
      throw new Error('No seats provided');
    }

    try {
      // Verify all seats are locked by this user in Redis
      const lockVerification = await redisService.verifySeatLocks(
        showId,
        seatNumbers,
        userId
      );

      if (!lockVerification.allLocked) {
        const unlockedSeats = lockVerification.details
          .filter(d => !d.isLocked)
          .map(d => d.seatNumber);
        throw new Error(
          `Seats are not locked: ${unlockedSeats.join(', ')}`
        );
      }

      if (!lockVerification.lockedByUser) {
        const wrongUserSeats = lockVerification.details
          .filter(d => d.lockedBy !== userId)
          .map(d => d.seatNumber);
        throw new Error(
          `Seats are locked by another user: ${wrongUserSeats.join(', ')}`
        );
      }

      // Verify show exists
      const show = await prisma.show.findUnique({
        where: { id: showId }
      });

      if (!show) {
        throw new Error('Show not found');
      }

      // Use transaction to ensure atomicity
      const booking = await prisma.$transaction(async (tx) => {
        // Verify all seats exist and are available/booked
        const seats = await Promise.all(
          seatNumbers.map(seatNumber =>
            tx.seat.findUnique({
              where: {
                showId_seatNumber: {
                  showId,
                  seatNumber
                }
              }
            })
          )
        );

        // Check if any seat is missing or already booked
        for (let i = 0; i < seats.length; i++) {
          if (!seats[i]) {
            throw new Error(`Seat ${seatNumbers[i]} not found`);
          }
          if (seats[i].status === 'BOOKED') {
            throw new Error(`Seat ${seatNumbers[i]} is already booked`);
          }
        }

        // Create booking
        const newBooking = await tx.booking.create({
          data: {
            userId,
            showId,
            seats: seatNumbers,
            status: 'CONFIRMED'
          }
        });

        // Update all seats to BOOKED
        await Promise.all(
          seatNumbers.map(seatNumber =>
            tx.seat.update({
              where: {
                showId_seatNumber: {
                  showId,
                  seatNumber
                }
              },
              data: {
                status: 'BOOKED'
              }
            })
          )
        );

        return newBooking;
      });

      // Delete Redis locks after successful booking
      await redisService.unlockMultipleSeats(showId, seatNumbers);

      return {
        success: true,
        message: 'Booking confirmed successfully',
        booking
      };
    } catch (error) {
      throw new Error(`Failed to confirm booking: ${error.message}`);
    }
  }

  /**
   * Release blocked seats (manual release)
   * @param {string} showId - Show ID
   * @param {string[]} seatNumbers - Array of seat numbers to release
   * @param {string} userId - User ID (must match lock owner)
   * @returns {Promise<Object>} Success status
   */
  async releaseSeats(showId, seatNumbers, userId) {
    if (!seatNumbers || seatNumbers.length === 0) {
      throw new Error('No seats provided');
    }

    try {
      // Verify all seats are locked by this user
      const lockVerification = await redisService.verifySeatLocks(
        showId,
        seatNumbers,
        userId
      );

      if (!lockVerification.lockedByUser) {
        throw new Error('Cannot release seats: Some seats are not locked by you');
      }

      // Unlock seats
      const unlockedCount = await redisService.unlockMultipleSeats(showId, seatNumbers);

      return {
        success: true,
        message: `Released ${unlockedCount} seat(s)`,
        seats: seatNumbers
      };
    } catch (error) {
      throw new Error(`Failed to release seats: ${error.message}`);
    }
  }
}

module.exports = new SeatsService();

