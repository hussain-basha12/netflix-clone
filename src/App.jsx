
import { useEffect, useState } from "react";
import "./App.css";

const API_KEY = import.meta.env.VITE_TMDB_API_KEY;
const BASE_URL = "https://api.themoviedb.org/3";
const IMG = "https://image.tmdb.org/t/p/";
const LANGUAGES = [
  { name: "Telugu", code: "te" },
  { name: "Hindi", code: "hi" },
  { name: "Tamil", code: "ta" },
  { name: "Malayalam", code: "ml" },
  { name: "Kannada", code: "kn" },
  { name: "English", code: "en" },
  { name: "Korean", code: "ko" },
  { name: "Japanese", code: "ja" },
];

const getTitle = (movie) => movie.title || movie.name || "Untitled";

async function api(path, params = {}) {
  if (!API_KEY) throw new Error("TMDB API key is missing. Check your .env file.");

  const query = new URLSearchParams({
    api_key: API_KEY,
    language: "en-US",
    ...params,
  });

  const response = await fetch(`${BASE_URL}${path}?${query}`);

  if (!response.ok) {
    throw new Error(`TMDB request failed: ${response.status}`);
  }

  return response.json();
}

const sectionConfig = [
  {
    id: "world",
    title: "Trending Worldwide",
    path: "/trending/movie/week",
    type: "movie",
  },
  {
    id: "india",
    title: "Trending in India",
    path: "/discover/movie",
    params: { region: "IN", sort_by: "popularity.desc" },
    type: "movie",
  },
  ...LANGUAGES.map((lang) => ({
    id: lang.code,
    title: `Popular ${lang.name} Movies`,
    path: "/discover/movie",
    params: {
      with_original_language: lang.code,
      sort_by: "popularity.desc",
      ...(lang.code !== "en" ? { region: "IN" } : {}),
    },
    type: "movie",
  })),
  {
    id: "latest",
    title: "Latest English Movies",
    path: "/discover/movie",
    params: {
      with_original_language: "en",
      sort_by: "release_date.desc",
      "release_date.lte": new Date().toISOString().slice(0, 10),
    },
    type: "movie",
  },
  {
    id: "tv",
    title: "Popular Web Series",
    path: "/tv/popular",
    type: "tv",
  },
  {
    id: "rated",
    title: "Top Rated Movies",
    path: "/movie/top_rated",
    type: "movie",
  },
  {
    id: "upcoming",
    title: "Upcoming Movies",
    path: "/movie/upcoming",
    type: "movie",
  },
];

function MovieCard({ movie, onOpen, saved, onToggle }) {
  const title = getTitle(movie);

  return (
    <article className="movie-card">
      <div className="poster-wrap" onClick={() => onOpen(movie)}>
        <img
          src={
            movie.poster_path
              ? IMG + "w500" + movie.poster_path
              : "https://placehold.co/300x450/202020/ffffff?text=No+Poster"
          }
          alt={title}
          loading="lazy"
        />

        <span className="rating">
          ★ {movie.vote_average?.toFixed(1) || "N/A"}
        </span>

        <button
          className={`save-btn ${saved ? "saved" : ""}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(movie);
          }}
          aria-label="Toggle watchlist"
        >
          {saved ? "♥" : "+"}
        </button>

        <div className="card-overlay">
          <button onClick={() => onOpen(movie)}>View Details</button>
        </div>
      </div>

      <h3>{title}</h3>
      <p>
        {movie.release_date?.slice(0, 4) ||
          movie.first_air_date?.slice(0, 4) ||
          "Release date unavailable"}
        {" · "}
        {movie.media_type === "tv" ? "TV Show" : "Movie"}
      </p>
    </article>
  );
}

function MovieRow({
  title,
  movies,
  onOpen,
  watchlist,
  onToggle,
}) {
  if (!movies?.length) return null;

  return (
    <section className="movie-section">
      <div className="section-heading">
        <h2>{title}</h2>
        <span>{movies.length} titles</span>
      </div>

      <div className="movie-row">
        {movies.map((movie) => (
          <MovieCard
            key={`${movie.media_type}-${movie.id}`}
            movie={movie}
            onOpen={onOpen}
            saved={watchlist.some(
              (item) =>
                item.id === movie.id &&
                item.media_type === movie.media_type
            )}
            onToggle={onToggle}
          />
        ))}
      </div>
    </section>
  );
}

function MovieDetails({ movie, onClose, onToggle, saved }) {
  const [details, setDetails] = useState(null);
  const [cast, setCast] = useState([]);
  const [trailer, setTrailer] = useState("");

  useEffect(() => {
    if (!movie) return;

    let active = true;
    const type = movie.media_type === "tv" ? "tv" : "movie";

    Promise.all([
      api(`/${type}/${movie.id}`),
      api(`/${type}/${movie.id}/credits`),
      api(`/${type}/${movie.id}/videos`),
    ])
      .then(([info, credits, videos]) => {
        if (!active) return;

        setDetails(info);
        setCast(credits.cast?.slice(0, 12) || []);

        const video = videos.results?.find(
          (item) =>
            item.site === "YouTube" &&
            item.type === "Trailer" &&
            item.official
        ) || videos.results?.find(
          (item) => item.site === "YouTube" && item.type === "Trailer"
        );

        setTrailer(video?.key || "");
      })
      .catch(console.error);

    return () => {
      active = false;
    };
  }, [movie]);

  if (!movie) return null;

  const title = getTitle(details || movie);
  const isTV = movie.media_type === "tv";

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="details-modal" onClick={(e) => e.stopPropagation()}>
        <button className="close-btn" onClick={onClose}>×</button>

        <div
          className="detail-hero"
          style={{
            backgroundImage: `linear-gradient(to top, #111 5%, transparent 100%), linear-gradient(to right, #111, transparent), url(${IMG}original${details?.backdrop_path || movie.backdrop_path || ""})`,
          }}
        >
          <div className="detail-info">
            <span className="featured-label">MOVIE INFORMATION</span>
            <h1>{title}</h1>

            <div className="detail-meta">
              <span>★ {details?.vote_average?.toFixed(1) || "N/A"}</span>
              <span>
                {details?.release_date?.slice(0, 4) ||
                  details?.first_air_date?.slice(0, 4) ||
                  "N/A"}
              </span>
              <span>{isTV ? "TV Show" : "Movie"}</span>
            </div>

            <p>{details?.overview || movie.overview || "No overview available."}</p>

            <div className="detail-actions">
              {trailer && (
                <button
                  className="primary-btn"
                  onClick={() =>
                    window.open(
                      `https://www.youtube.com/watch?v=${trailer}`,
                      "_blank",
                      "noopener,noreferrer"
                    )
                  }
                >
                  ▶ Watch Trailer
                </button>
              )}

              <button
                className="secondary-btn"
                onClick={() => onToggle(movie)}
              >
                {saved ? "♥ Added to My List" : "+ Add to My List"}
              </button>
            </div>
          </div>
        </div>

        <div className="modal-content">
          <h2>Cast & Crew</h2>

          <div className="cast-row">
            {cast.map((person) => (
              <div className="cast-card" key={person.id}>
                <img
                  src={
                    person.profile_path
                      ? IMG + "w185" + person.profile_path
                      : "https://placehold.co/130x150/252525/ffffff?text=No+Photo"
                  }
                  alt={person.name}
                  loading="lazy"
                />
                <strong>{person.name}</strong>
                <span>{person.character || "Cast Member"}</span>
              </div>
            ))}
          </div>

          <h2>About this title</h2>
          <p className="about-text">
            Original language: {details?.original_language?.toUpperCase() || "N/A"}
          </p>
          <p className="about-text">
            Genres: {details?.genres?.map((g) => g.name).join(", ") || "N/A"}
          </p>
          <p className="about-text">
            Runtime: {details?.runtime ? `${details.runtime} minutes` : details?.episode_run_time?.[0] ? `${details.episode_run_time[0]} minutes per episode` : "N/A"}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [sections, setSections] = useState({});
  const [hero, setHero] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeNav, setActiveNav] = useState("Home");
  const [language, setLanguage] = useState("");
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [watchlist, setWatchlist] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("netflix-watchlist")) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let active = true;

    async function loadMovies() {
      try {
        setLoading(true);
        setError("");

        const results = await Promise.all(
          sectionConfig.map(async (section) => {
            const data = await api(section.path, section.params || {});
            const movies = (data.results || [])
              .filter((item) => item.poster_path)
              .map((item) => ({
                ...item,
                media_type: section.type,
              }));

            return [section.id, movies];
          })
        );

        if (!active) return;

        const sectionData = Object.fromEntries(results);
        setSections(sectionData);
        setHero(sectionData.world?.[0] || sectionData.india?.[0] || null);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadMovies();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    localStorage.setItem("netflix-watchlist", JSON.stringify(watchlist));
  }, [watchlist]);

  useEffect(() => {
    if (!search.trim()) {
      setSearchResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await api("/search/multi", {
          query: search.trim(),
          include_adult: "false",
        });

        setSearchResults(
          (data.results || [])
            .filter(
              (item) =>
                item.poster_path &&
                ["movie", "tv"].includes(item.media_type)
            )
            .map((item) => item)
        );
      } catch (err) {
        console.error(err);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  function toggleWatchlist(movie) {
    setWatchlist((previous) => {
      const exists = previous.some(
        (item) =>
          item.id === movie.id &&
          item.media_type === movie.media_type
      );

      if (exists) {
        return previous.filter(
          (item) =>
            !(
              item.id === movie.id &&
              item.media_type === movie.media_type
            )
        );
      }

      return [...previous, movie];
    });
  }

  const isSaved = (movie) =>
    watchlist.some(
      (item) =>
        item.id === movie.id &&
        item.media_type === movie.media_type
    );

  function openNav(nav) {
    setActiveNav(nav);
    setLanguage("");
    setSearch("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function selectLanguage(lang) {
    setLanguage(lang.code);
    setActiveNav("Language");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const movieSections = sectionConfig
    .filter((s) => sections[s.id]?.length)
    .map((s) => ({
      ...s,
      movies: sections[s.id],
    }));

  let visibleSections = movieSections;

  if (activeNav === "Movies") {
    visibleSections = movieSections.filter(
      (s) => s.type === "movie"
    );
  } else if (activeNav === "TV Shows" || activeNav === "Web Series") {
    visibleSections = movieSections.filter((s) => s.type === "tv");
  } else if (activeNav === "Indian Cinema") {
    visibleSections = movieSections.filter(
      (s) => ["india", "te", "hi", "ta", "ml", "kn"].includes(s.id)
    );
  } else if (activeNav === "My List") {
    visibleSections = [];
  } else if (activeNav === "Language") {
    visibleSections = movieSections.filter(
      (s) => s.id === language
    );
  }

  return (
    <div className="app">
      <header className="navbar">
        <div className="logo" onClick={() => openNav("Home")}>
          NETFLIX<span>.</span>
        </div>

        <nav>
          {["Home", "Movies", "TV Shows", "Indian Cinema", "Web Series", "My List"].map(
            (nav) => (
              <button
                key={nav}
                className={activeNav === nav ? "active" : ""}
                onClick={() => openNav(nav)}
              >
                {nav}
              </button>
            )
          )}
        </nav>

        <div className="nav-right">
          <input
            className="search-input"
            placeholder="Search movies and shows..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="profile">HB</div>
        </div>
      </header>

      {loading && (
        <div className="loading-screen">
          <div className="loader"></div>
          <h2>Loading your entertainment...</h2>
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
          <p>Check your TMDB API key and internet connection.</p>
        </div>
      )}

      {!loading && !error && (
        <>
          {!search && activeNav === "Home" && hero && (
            <section
              className="hero"
              style={{
                backgroundImage: `linear-gradient(90deg, #090909 0%, rgba(0,0,0,.65) 42%, transparent 100%), linear-gradient(0deg, #090909, transparent 50%), url(${IMG}original${hero.backdrop_path})`,
              }}
            >
              <div className="hero-content">
                <span className="featured-label">✦ FEATURED TITLE</span>
                <h1>{getTitle(hero)}</h1>
                <div className="hero-meta">
                  <span>★ {hero.vote_average?.toFixed(1)}</span>
                  <span>{hero.release_date?.slice(0, 4)}</span>
                  <span>HD</span>
                </div>
                <p>{hero.overview}</p>
                <div className="hero-buttons">
                  <button
                    className="primary-btn"
                    onClick={() => setSelectedMovie(hero)}
                  >
                    ▶ Explore Title
                  </button>
                  <button
                    className="secondary-btn"
                    onClick={() => toggleWatchlist(hero)}
                  >
                    {isSaved(hero) ? "♥ My List" : "+ My List"}
                  </button>
                </div>
              </div>
            </section>
          )}

          <main className="main-content">
            {!search && (
              <section className="language-area">
                <span className="featured-label">DISCOVER YOUR NEXT FAVORITE</span>
                <h2>Explore Everything</h2>

                <div className="language-list">
                  <button
                    className={!language ? "selected" : ""}
                    onClick={() => openNav("Home")}
                  >
                    All
                  </button>
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      className={language === lang.code ? "selected" : ""}
                      onClick={() => selectLanguage(lang)}
                    >
                      {lang.name}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {search ? (
              <>
                <h2 className="page-title">
                  Search results for "{search}"
                </h2>
                <div className="movie-grid">
                  {searchResults.map((movie) => (
                    <MovieCard
                      key={`${movie.media_type}-${movie.id}`}
                      movie={movie}
                      onOpen={setSelectedMovie}
                      saved={isSaved(movie)}
                      onToggle={toggleWatchlist}
                    />
                  ))}
                </div>
                {searchResults.length === 0 && (
                  <p className="empty-message">
                    No matching titles found. Try another search.
                  </p>
                )}
              </>
            ) : activeNav === "My List" ? (
              <>
                <h1 className="page-title">My Watchlist</h1>
                <p className="page-subtitle">
                  Your favourite movies and shows in one place.
                </p>
                {watchlist.length ? (
                  <div className="movie-grid">
                    {watchlist.map((movie) => (
                      <MovieCard
                        key={`${movie.media_type}-${movie.id}`}
                        movie={movie}
                        onOpen={setSelectedMovie}
                        saved={true}
                        onToggle={toggleWatchlist}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="empty-message">
                    Your watchlist is empty. Add movies using the + button.
                  </p>
                )}
              </>
            ) : (
              <>
                <h1 className="page-title">
                  {activeNav === "Home"
                    ? "Discover Movies & Shows"
                    : activeNav === "Language"
                    ? `${LANGUAGES.find((l) => l.code === language)?.name} Movies`
                    : activeNav}
                </h1>

                {activeNav !== "Language" && (
                  <div className="nav-language-shortcut">
                    {LANGUAGES.map((lang) => (
                      <button
                        key={lang.code}
                        onClick={() => selectLanguage(lang)}
                      >
                        {lang.name}
                      </button>
                    ))}
                  </div>
                )}

                {visibleSections.map((section) => (
                  <MovieRow
                    key={section.id}
                    title={section.title}
                    movies={section.movies}
                    onOpen={setSelectedMovie}
                    watchlist={watchlist}
                    onToggle={toggleWatchlist}
                  />
                ))}

                {activeNav !== "Home" &&
                  activeNav !== "Indian Cinema" &&
                  activeNav !== "Movies" &&
                  activeNav !== "TV Shows" &&
                  activeNav !== "Web Series" &&
                  activeNav !== "Language" && null}

                {activeNav !== "Home" &&
                  visibleSections.length === 0 && (
                    <p className="empty-message">
                      No titles available in this section yet.
                    </p>
                  )}
              </>
            )}
          </main>
        </>
      )}

      <footer className="footer">
        <div className="logo">NETFLIX<span>.</span></div>
        <p>Movie discovery made for entertainment lovers.</p>
        <p>Movie data and images powered by TMDB.</p>
        <p className="footer-credit">
          This product uses the TMDB API but is not endorsed or certified by TMDB.
        </p>
      </footer>

      {selectedMovie && (
        <MovieDetails
          movie={selectedMovie}
          onClose={() => setSelectedMovie(null)}
          onToggle={toggleWatchlist}
          saved={isSaved(selectedMovie)}
        />
      )}
    </div>
  );
}
