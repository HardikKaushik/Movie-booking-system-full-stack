const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Starting seed...');

  // Clear existing data (optional - comment out if you want to keep existing data)
  console.log('Clearing existing data...');
  await prisma.booking.deleteMany();
  await prisma.seat.deleteMany();
  await prisma.show.deleteMany();
  await prisma.movie.deleteMany();
  // Note: We don't delete users to preserve registered accounts

  // Create movies
  console.log('Creating movies...');
  const movies = [
    {
      name: 'The Matrix',
      posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400',
      description: 'A computer hacker learns about the true nature of reality and his role in the war against its controllers.'
    },
    {
      name: 'Inception',
      posterUrl: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=400',
      description: 'A skilled thief is given a chance at redemption if he can pull off an impossible heist: inception.'
    },
    {
      name: 'Interstellar',
      posterUrl: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=400',
      description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.'
    },
    {
      name: 'The Dark Knight',
      posterUrl: 'https://images.unsplash.com/photo-1534809027769-b00d750a6bac?w=400',
      description: 'Batman faces the Joker, a criminal mastermind who seeks to undermine Batman and create chaos.'
    },
    {
      name: 'Pulp Fiction',
      posterUrl: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=400',
      description: 'The lives of two mob hitmen, a boxer, a gangster and his wife intertwine in four tales of violence and redemption.'
    }
  ];

  const createdMovies = [];
  for (const movieData of movies) {
    const movie = await prisma.movie.create({
      data: movieData
    });
    createdMovies.push(movie);
    console.log(`Created movie: ${movie.name}`);
  }

  // Create shows for each movie (2-3 shows per movie)
  console.log('Creating shows...');
  const shows = [];
  
  for (const movie of createdMovies) {
    // Create 2-3 shows per movie at different times
    const showTimes = [
      new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      new Date(Date.now() + 25 * 60 * 60 * 1000), // Tomorrow + 1 hour
      new Date(Date.now() + 26 * 60 * 60 * 1000)  // Tomorrow + 2 hours
    ];

    for (let i = 0; i < 3; i++) {
      const show = await prisma.show.create({
        data: {
          movieId: movie.id,
          showTime: showTimes[i]
        }
      });
      shows.push(show);
      console.log(`Created show for ${movie.name} at ${show.showTime.toISOString()}`);
    }
  }

  // Create seats for each show (5x5 grid = 25 seats)
  console.log('Creating seats...');
  const rows = ['A', 'B', 'C', 'D', 'E'];
  const cols = [1, 2, 3, 4, 5];
  let totalSeats = 0;

  for (const show of shows) {
    for (const row of rows) {
      for (const col of cols) {
        const seatNumber = `${row}${col}`;
        await prisma.seat.create({
          data: {
            showId: show.id,
            seatNumber: seatNumber,
            status: 'AVAILABLE'
          }
        });
        totalSeats++;
      }
    }
    console.log(`Created 25 seats for show ${show.id}`);
  }

  console.log(`\n✓ Seed completed successfully!`);
  console.log(`  - Movies: ${createdMovies.length}`);
  console.log(`  - Shows: ${shows.length}`);
  console.log(`  - Seats: ${totalSeats}`);
}

main()
  .catch((e) => {
    console.error('Error during seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

