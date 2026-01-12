import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { moviesAPI } from '../services/api';
import { logout, isAuthenticated } from '../utils/auth';
import MovieCard from '../components/MovieCard';

function Movies() {
  const navigate = useNavigate();
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [loadingShows, setLoadingShows] = useState(false);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login');
      return;
    }
    fetchMovies();
  }, [navigate]);

  const fetchMovies = async () => {
    try {
      setLoading(true);
      const response = await moviesAPI.getAll();
      if (response.data.success) {
        setMovies(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load movies');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectMovie = async (movie) => {
    try {
      setSelectedMovie(movie);
      setLoadingShows(true);
      const response = await moviesAPI.getShows(movie.id);
      if (response.data.success) {
        setShows(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load shows');
    } finally {
      setLoadingShows(false);
    }
  };

  const handleSelectShow = (show) => {
    navigate(`/booking/${show.id}`);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading movies...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-indigo-600">Movie Booking</h1>
            </div>
            <div className="flex items-center">
              <button
                onClick={handleLogout}
                className="text-gray-700 hover:text-gray-900 px-4 py-2 rounded-md text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {!selectedMovie ? (
          <>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">Available Movies</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {movies.map((movie) => (
                <MovieCard key={movie.id} movie={movie} onSelectShow={handleSelectMovie} />
              ))}
            </div>
          </>
        ) : (
          <div>
            <button
              onClick={() => {
                setSelectedMovie(null);
                setShows([]);
              }}
              className="mb-4 text-indigo-600 hover:text-indigo-800"
            >
              ← Back to Movies
            </button>
            <h2 className="text-3xl font-bold text-gray-900 mb-6">
              Select Show Time for {selectedMovie.name}
            </h2>
            {loadingShows ? (
              <div className="text-center py-8">Loading shows...</div>
            ) : shows.length === 0 ? (
              <div className="text-center py-8 text-gray-500">No shows available</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {shows.map((show) => (
                  <div
                    key={show.id}
                    className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
                  >
                    <div className="text-lg font-semibold text-gray-900 mb-2">
                      {new Date(show.showTime).toLocaleDateString()}
                    </div>
                    <div className="text-gray-600 mb-4">
                      {new Date(show.showTime).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </div>
                    <button
                      onClick={() => handleSelectShow(show)}
                      className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors"
                    >
                      Book Seats
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default Movies;

