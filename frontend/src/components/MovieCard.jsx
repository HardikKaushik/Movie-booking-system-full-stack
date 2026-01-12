function MovieCard({ movie, onSelectShow }) {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <img
        src={movie.posterUrl}
        alt={movie.name}
        className="w-full h-64 object-cover"
        onError={(e) => {
          e.target.src = 'https://via.placeholder.com/400x600?text=No+Image';
        }}
      />
      <div className="p-4">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{movie.name}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">{movie.description}</p>
        <button
          onClick={() => onSelectShow(movie)}
          className="w-full bg-indigo-600 text-white py-2 px-4 rounded-md hover:bg-indigo-700 transition-colors"
        >
          View Shows
        </button>
      </div>
    </div>
  );
}

export default MovieCard;

