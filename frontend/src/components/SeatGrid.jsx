function SeatGrid({ seats, selectedSeats, onSeatClick, disabled }) {
  // Group seats by row
  const seatsByRow = {};
  seats.forEach((seat) => {
    const row = seat.seatNumber[0];
    if (!seatsByRow[row]) {
      seatsByRow[row] = [];
    }
    seatsByRow[row].push(seat);
  });

  const getSeatColor = (seat) => {
    if (seat.status === 'BOOKED') {
      return 'bg-red-500 cursor-not-allowed';
    }
    if (seat.status === 'BLOCKED') {
      return 'bg-yellow-500 cursor-not-allowed';
    }
    if (selectedSeats.includes(seat.seatNumber)) {
      return 'bg-indigo-600 hover:bg-indigo-700';
    }
    return 'bg-green-500 hover:bg-green-600';
  };

  const isSeatDisabled = (seat) => {
    return seat.status === 'BOOKED' || seat.status === 'BLOCKED' || disabled;
  };

  return (
    <div className="space-y-4">
      {/* Screen */}
      <div className="text-center mb-8">
        <div className="bg-gray-800 text-white py-2 px-8 rounded-lg inline-block">
          SCREEN
        </div>
      </div>

      {/* Seat Grid */}
      <div className="space-y-2">
        {Object.keys(seatsByRow)
          .sort()
          .map((row) => (
            <div key={row} className="flex items-center justify-center gap-2">
              <span className="w-8 text-center font-semibold text-gray-700">{row}</span>
              <div className="flex gap-1">
                {seatsByRow[row]
                  .sort((a, b) => {
                    const numA = parseInt(a.seatNumber.substring(1));
                    const numB = parseInt(b.seatNumber.substring(1));
                    return numA - numB;
                  })
                  .map((seat) => (
                    <button
                      key={seat.id}
                      onClick={() => !isSeatDisabled(seat) && onSeatClick(seat.seatNumber)}
                      disabled={isSeatDisabled(seat)}
                      className={`
                        w-10 h-10 rounded-md text-white text-xs font-semibold
                        transition-colors
                        ${getSeatColor(seat)}
                        ${isSeatDisabled(seat) ? 'opacity-60' : ''}
                        ${!isSeatDisabled(seat) ? 'cursor-pointer' : ''}
                      `}
                      title={`Seat ${seat.seatNumber} - ${seat.status}`}
                    >
                      {seat.seatNumber.substring(1)}
                    </button>
                  ))}
              </div>
            </div>
          ))}
      </div>

      {/* Legend */}
      <div className="flex justify-center gap-6 mt-8">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-green-500 rounded"></div>
          <span className="text-sm text-gray-700">Available</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-yellow-500 rounded"></div>
          <span className="text-sm text-gray-700">Blocked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-red-500 rounded"></div>
          <span className="text-sm text-gray-700">Booked</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-indigo-600 rounded"></div>
          <span className="text-sm text-gray-700">Selected</span>
        </div>
      </div>
    </div>
  );
}

export default SeatGrid;

