
const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const BASE_URL = "https://api.themoviedb.org/3";

export const IMAGE_URL = "https://image.tmdb.org/t/p/";

export async function tmdbFetch(endpoint, params = {}) {
  if (!API_KEY) {
    throw new Error("TMDB API key is missing. Check your .env file.");
  }

  const url = new URL(`${BASE_URL}${endpoint}`);

  url.searchParams.set("api_key", API_KEY);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, value);
    }
  });

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`TMDB API error: ${response.status}`);
  }

  return response.json();
}

export const tmdb = {
  trending: () => tmdbFetch("/trending/all/week"),

  popularMovies: (page = 1) =>
    tmdbFetch("/movie/popular", { page }),

  topRatedMovies: (page = 1) =>
    tmdbFetch("/movie/top_rated", { page }),

  upcomingMovies: (page = 1) =>
    tmdbFetch("/movie/upcoming", { page }),

  popularTV: (page = 1) =>
    tmdbFetch("/tv/popular", { page }),

  nowPlaying: (page = 1) =>
    tmdbFetch("/movie/now_playing", { page }),

  genres: () =>
    tmdbFetch("/genre/movie/list"),

  moviesByGenre: (genreId, page = 1) =>
    tmdbFetch("/discover/movie", {
      with_genres: genreId,
      sort_by: "popularity.desc",
      page,
    }),

  search: (query, page = 1) =>
    tmdbFetch("/search/multi", {
      query,
      page,
      include_adult: false,
    }),

  movieDetails: (id) =>
    tmdbFetch(`/movie/${id}`, {
      append_to_response: "videos,credits",
    }),

  tvDetails: (id) =>
    tmdbFetch(`/tv/${id}`, {
      append_to_response: "videos,credits",
    }),
};
