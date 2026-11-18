
const API_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI1MjRiNmU4OThlMTg2MTQyYmMzYjMwMGFlOTM3ZGExNSIsIm5iZiI6MTc5NDUwNTMyNS45ODUsInN1YiI6IjZhZjVmYTZkMDJiMWRmMThlOTRmZGRmYiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.QC9GYao-iScuBFJ2Tj6LicLLAcQ3-0WrWma6jSU6WHQ';


const BASE_URL = 'https://api.themoviedb.org/3';

export const IMAGE_URL = 'https://image.tmdb.org/t/p/w500';
export const PROFILE_IMAGE_URL = 'https://image.tmdb.org/t/p/w185';
export const BACKDROP_IMAGE_URL = 'https://image.tmdb.org/t/p/original';

export type Movie = {
  id: number;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  release_date: string;
};

const tmdbFetch = async (endpoint: string) => {
  if (!API_TOKEN) {
    throw new Error(
      'TMDB token is missing. Add EXPO_PUBLIC_TMDB_ACCESS_TOKEN to your .env file.'
    );
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: {
      accept: 'application/json',
      Authorization: `Bearer ${API_TOKEN}`,
    },
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `TMDB API Error ${response.status}: ${responseText}`
    );
  }

  try {
    return JSON.parse(responseText);
  } catch {
    throw new Error('TMDB returned an invalid response.');
  }
};

// Popular movies
export const getPopularMovies = async (): Promise<Movie[]> => {
  const data = await tmdbFetch('/movie/popular');
  return data.results || [];
};

// Search movies
export const searchMovies = async (
  query: string
): Promise<Movie[]> => {
  const data = await tmdbFetch(
    `/search/movie?query=${encodeURIComponent(query)}`
  );

  return data.results || [];
};

// Complete movie details with separate requests
export const getMovieDetails = async (movieId: number) => {
  if (!movieId || !Number.isFinite(movieId)) {
    throw new Error('Invalid movie ID.');
  }

  // Fetch main movie information first
  const movie = await tmdbFetch(`/movie/${movieId}`);

  // Fetch all additional information independently
  const results = await Promise.allSettled([
    tmdbFetch(`/movie/${movieId}/credits`),
    tmdbFetch(`/movie/${movieId}/videos`),
    tmdbFetch(`/movie/${movieId}/images`),
    tmdbFetch(`/movie/${movieId}/recommendations`),
    tmdbFetch(`/movie/${movieId}/similar`),
  ]);

  const getResult = (index: number, fallback: any) => {
    const result = results[index];

    if (result.status === 'fulfilled') {
      return result.value;
    }

    console.warn(
      `TMDB additional request ${index + 1} failed:`,
      result.reason
    );

    return fallback;
  };

  return {
    ...movie,

    credits: getResult(0, {
      cast: [],
      crew: [],
    }),

    videos: getResult(1, {
      results: [],
    }),

    images: getResult(2, {
      backdrops: [],
      posters: [],
      logos: [],
    }),

    recommendations: getResult(3, {
      results: [],
    }),

    similar: getResult(4, {
      results: [],
    }),
  };
};
