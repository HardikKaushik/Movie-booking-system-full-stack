import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { showsAPI, seatsAPI } from '../services/api';
import { isAuthenticated } from '../utils/auth';
import SeatGrid from '../components/SeatGrid';
import BookingModal from '../components/BookingModal';

function Booking() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [blocking, setBlocking] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [blockedSeats, setBlockedSeats] = useState([]);

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate('/login');
      return;
    }
    fetchSeats();
    // Poll for seat updates every 5 seconds
    const interval = setInterval(fetchSeats, 5000);
    return () => clearInterval(interval);
  }, [showId, navigate]);

  const fetchSeats = async () => {
    try {
      const response = await showsAPI.getSeats(showId);
      if (response.data.success) {
        setSeats(response.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load seats');
    } finally {
      setLoading(false);
    }
  };

  const handleSeatClick = (seatNumber) => {
    if (selectedSeats.includes(seatNumber)) {
      setSelectedSeats(selectedSeats.filter((s) => s !== seatNumber));
    } else {
      setSelectedSeats([...selectedSeats, seatNumber]);
    }
  };

  const handleBlockSeats = async () => {
    if (selectedSeats.length === 0) {
      setError('Please select at least one seat');
      return;
    }

    setError('');
    setBlocking(true);

    try {
      const response = await seatsAPI.block({
        showId,
        seatNumbers: selectedSeats
      });

      if (response.data.success) {
        setBlockedSeats(selectedSeats);
        setSuccess(`Seats blocked for 3 minutes. Please confirm your booking.`);
        setShowModal(true);
        // Refresh seats to show blocked status
        fetchSeats();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to block seats. They may be unavailable.');
      // If blocking failed, clear selection
      setSelectedSeats([]);
    } finally {
      setBlocking(false);
    }
  };

  const handleConfirmBooking = async () => {
    setError('');
    setConfirming(true);

    try {
      const response = await seatsAPI.confirm({
        showId,
        seatNumbers: blockedSeats.length > 0 ? blockedSeats : selectedSeats
      });

      if (response.data.success) {
        setSuccess('Booking confirmed successfully!');
        setShowModal(false);
        // Redirect to movies after 2 seconds
        setTimeout(() => {
          navigate('/movies');
        }, 2000);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm booking');
      setShowModal(false);
    } finally {
      setConfirming(false);
    }
  };

  const handleCancelBooking = async () => {
    if (blockedSeats.length > 0) {
      try {
        await seatsAPI.release({
          showId,
          seatNumbers: blockedSeats
        });
      } catch (err) {
        console.error('Failed to release seats:', err);
      }
    }
    setShowModal(false);
    setBlockedSeats([]);
    setSelectedSeats([]);
    setSuccess('');
    fetchSeats();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading seats...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate('/movies')}
          className="mb-4 text-indigo-600 hover:text-indigo-800"
        >
          ← Back to Movies
        </button>

        <h2 className="text-3xl font-bold text-gray-900 mb-6">Select Your Seats</h2>

        {error && (
          <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        {success && (
          <div className="bg-green-50 border border-green-400 text-green-700 px-4 py-3 rounded mb-4">
            {success}
          </div>
        )}

        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <SeatGrid
            seats={seats}
            selectedSeats={selectedSeats}
            onSeatClick={handleSeatClick}
            disabled={blocking || confirming || blockedSeats.length > 0}
          />
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-gray-700">
                Selected Seats: <span className="font-semibold">{selectedSeats.length}</span>
              </p>
              {blockedSeats.length > 0 && (
                <p className="text-sm text-yellow-600 mt-1">
                  Seats blocked. Please confirm within 3 minutes.
                </p>
              )}
            </div>
            <div className="flex gap-3">
              {blockedSeats.length === 0 ? (
                <button
                  onClick={handleBlockSeats}
                  disabled={blocking || selectedSeats.length === 0}
                  className="bg-indigo-600 text-white py-2 px-6 rounded-md hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {blocking ? 'Blocking...' : 'Block Seats'}
                </button>
              ) : (
                <button
                  onClick={() => setShowModal(true)}
                  disabled={confirming}
                  className="bg-green-600 text-white py-2 px-6 rounded-md hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  Confirm Booking
                </button>
              )}
            </div>
          </div>
        </div>

        {showModal && (
          <BookingModal
            selectedSeats={blockedSeats.length > 0 ? blockedSeats : selectedSeats}
            onConfirm={handleConfirmBooking}
            onCancel={handleCancelBooking}
            loading={confirming}
          />
        )}
      </div>
    </div>
  );
}

export default Booking;

