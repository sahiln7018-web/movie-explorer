
const API_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiI1MjRiNmU4OThlMTg2MTQyYmMzYjMwMGFlOTM3ZGExNSIsIm5iZiI6MTc5NDUwNTMyNS45ODUsInN1YiI6IjZhZjVmYTZkMDJiMWRmMThlOTRmZGRmYiIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.QC9GYao-iScuBFJ2Tj6LicLLAcQ3-0WrWma6jSU6WHQ';


const BASE_URL = 'https://api.themoviedb.org/3';

const headers = {
  accept: 'application/json',
  Authorization: `Bearer ${API_TOKEN}`,
};

export async function getPopularMovies() {
  const response = await fetch(`${BASE_URL}/movie/popular`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Movie API Error: ${response.status}`);
  }

  return await response.json();
}

export async function searchMovies(query: string) {
  const response = await fetch(
    `${BASE_URL}/search/movie?query=${encodeURIComponent(query)}`,
    { method: 'GET', headers }
  );

  if (!response.ok) {
    throw new Error(`Search API Error: ${response.status}`);
  }

  return await response.json();
}

export async function getMovieDetails(movieId: number) {
  const response = await fetch(`${BASE_URL}/movie/${movieId}`, {
    method: 'GET',
    headers,
  });

  if (!response.ok) {
    throw new Error(`Details API Error: ${response.status}`);
  }

  return await response.json();
}
