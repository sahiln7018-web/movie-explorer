
import { useEffect, useState } from 'react';

import {
  View,
  ScrollView,
  Image,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  ActivityIndicator,
} from 'react-native';

import { Text } from 'react-native-paper';

import {
  useLocalSearchParams,
  useRouter,
} from 'expo-router';

import {
  doc,
  setDoc,
  getDoc,
  deleteDoc,
} from 'firebase/firestore';

import { auth, db } from '../../firebase/firebaseConfig';

import {
  getMovieDetails,
  IMAGE_URL,
  PROFILE_IMAGE_URL,
  BACKDROP_IMAGE_URL,
} from '../../services/movieApi';

type Person = {
  id: number;
  name: string;
  character?: string;
  job?: string;
  profile_path: string | null;
};

type MovieItem = {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  release_date: string;
  overview?: string;
};

type MovieData = {
  id: number;
  title: string;
  original_title?: string;
  overview: string;
  tagline?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  release_date: string;
  runtime?: number;
  original_language?: string;
  status?: string;
  budget?: number;
  revenue?: number;
  popularity?: number;
  adult?: boolean;
  genres?: { id: number; name: string }[];
  production_countries?: { name: string }[];
  spoken_languages?: { english_name: string; name: string }[];
  production_companies?: { id: number; name: string }[];
  homepage?: string;

  credits?: {
    cast: Person[];
    crew: Person[];
  };

  videos?: {
    results: {
      id: string;
      key: string;
      name: string;
      site: string;
      type: string;
      official?: boolean;
    }[];
  };

  images?: {
    backdrops: { file_path: string }[];
    posters: { file_path: string }[];
  };

  similar?: {
    results: MovieItem[];
  };

  recommendations?: {
    results: MovieItem[];
  };

  release_dates?: {
    results: {
      iso_3166_1: string;
      release_dates: {
        certification: string;
        type: number;
      }[];
    }[];
  };
};

const formatMoney = (amount?: number) => {
  if (!amount || amount <= 0) return 'Not available';

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
};

const formatRuntime = (minutes?: number) => {
  if (!minutes) return 'Not available';

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  if (hours === 0) return `${remainingMinutes} minutes`;

  return `${hours}h ${remainingMinutes}m`;
};

const formatDate = (date?: string) => {
  if (!date) return 'Not available';

  const parsed = new Date(`${date}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return date;

  return parsed.toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

const getCertification = (movie?: MovieData) => {
  if (!movie?.release_dates?.results) return 'Not available';

  const countries = movie.release_dates.results;

  const preferred =
    countries.find((item) => item.iso_3166_1 === 'US') ||
    countries.find((item) => item.iso_3166_1 === 'IN') ||
    countries[0];

  if (!preferred) return 'Not available';

  const dates = preferred.release_dates || [];

  const certified = dates.find(
    (item) => item.certification?.trim()
  );

  return certified?.certification || 'Not available';
};

function SectionTitle({ children }: { children: string }) {
  return (
    <Text style={styles.sectionTitle}>
      {children}
    </Text>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value?: string | number | null;
}) {
  const displayValue =
    value === undefined || value === null || value === ''
      ? 'Not available'
      : String(value);

  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{displayValue}</Text>
    </View>
  );
}

function PersonCard({
  person,
  subtitle,
}: {
  person: Person;
  subtitle?: string;
}) {
  return (
    <View style={styles.personCard}>
      <Image
        source={
          person.profile_path
            ? { uri: `${PROFILE_IMAGE_URL}${person.profile_path}` }
            : require('../../assets/images/icon.png')
        }
        style={styles.personImage}
      />

      <Text style={styles.personName} numberOfLines={2}>
        {person.name}
      </Text>

      {!!subtitle && (
        <Text style={styles.personSubtitle} numberOfLines={2}>
          {subtitle}
        </Text>
      )}
    </View>
  );
}

export default function MovieDetailsScreen() {
  const { movieId } = useLocalSearchParams<{
    movieId: string;
  }>();

  const router = useRouter();

  const [movie, setMovie] = useState<MovieData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadMovie();
  }, [movieId]);

  const loadMovie = async () => {
    try {
      setLoading(true);

      const id = Number(movieId);

      if (!id || !Number.isFinite(id)) {
        throw new Error('Invalid movie ID.');
      }

      const data = await getMovieDetails(id);

      setMovie(data);

      const user = auth.currentUser;

      if (user) {
        const savedRef = doc(
          db,
          'users',
          user.uid,
          'watchlist',
          String(id)
        );

        const savedSnapshot = await getDoc(savedRef);

        setIsSaved(savedSnapshot.exists());
      } else {
        setIsSaved(false);
      }
    } catch (error: any) {
      console.error('Movie details error:', error);

      Alert.alert(
        'Error',
        error?.message || 'Unable to load movie details.'
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleWatchlist = async () => {
    const user = auth.currentUser;

    if (!user) {
      Alert.alert(
        'Login required',
        'Please log in to use your watchlist.'
      );
      return;
    }

    if (!movie || saving) return;

    try {
      setSaving(true);

      const movieRef = doc(
        db,
        'users',
        user.uid,
        'watchlist',
        String(movie.id)
      );

      if (isSaved) {
        await deleteDoc(movieRef);
        setIsSaved(false);

        Alert.alert(
          'Removed',
          'Movie removed from your watchlist.'
        );
      } else {
        await setDoc(movieRef, {
          id: movie.id,
          title: movie.title,
          overview: movie.overview || '',
          poster_path: movie.poster_path || null,
          backdrop_path: movie.backdrop_path || null,
          vote_average: movie.vote_average || 0,
          release_date: movie.release_date || '',
          addedAt: new Date().toISOString(),
        });

        setIsSaved(true);

        Alert.alert(
          'Added',
          'Movie added to your watchlist.'
        );
      }
    } catch (error: any) {
      console.error('Watchlist error:', error);

      Alert.alert(
        'Error',
        error?.message || 'Unable to update watchlist.'
      );
    } finally {
      setSaving(false);
    }
  };

  const openTrailer = async (key: string) => {
    const url = `https://www.youtube.com/watch?v=${key}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert('Error', 'Unable to open trailer.');
    }
  };

  const openMovie = (id: number) => {
    router.push({
      pathname: '/movieDetails',
      params: { movieId: String(id) },
    });
  };

  const openHomepage = async () => {
    if (!movie?.homepage) return;

    try {
      await Linking.openURL(movie.homepage);
    } catch {
      Alert.alert('Error', 'Unable to open movie website.');
    }
  };

  const renderMovieCards = (
    heading: string,
    movies: MovieItem[]
  ) => {
    if (!movies?.length) return null;

    return (
      <View style={styles.section}>
        <SectionTitle>{heading}</SectionTitle>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {movies.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.movieCard}
              onPress={() => openMovie(item.id)}
            >
              <Image
                source={
                  item.poster_path
                    ? { uri: `${IMAGE_URL}${item.poster_path}` }
                    : require('../../assets/images/icon.png')
                }
                style={styles.moviePoster}
              />

              <Text style={styles.movieCardTitle} numberOfLines={2}>
                {item.title}
              </Text>

              <Text style={styles.movieCardRating}>
                ★ {item.vote_average?.toFixed(1) || 'N/A'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#E50914" />
        <Text style={styles.loadingText}>
          Loading movie details...
        </Text>
      </View>
    );
  }

  if (!movie) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>
          Movie details unavailable.
        </Text>

        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.buttonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const crew = movie.credits?.crew || [];
  const cast = movie.credits?.cast || [];

  const directors = crew.filter(
    (person) => person.job === 'Director'
  );

  const writers = crew.filter((person) =>
    [
      'Writer',
      'Screenplay',
      'Story',
      'Novel',
      'Teleplay',
      'Comic Book',
    ].includes(person.job || '')
  );

  const composers = crew.filter((person) =>
    [
      'Original Music Composer',
      'Music',
      'Composer',
    ].includes(person.job || '')
  );

  const producers = crew.filter(
    (person) =>
      person.job === 'Producer' ||
      person.job === 'Executive Producer'
  );

  const videos = movie.videos?.results || [];

  const trailers = videos.filter(
    (video) =>
      video.site === 'YouTube' &&
      ['Trailer', 'Teaser'].includes(video.type)
  );

  const backdrops = movie.images?.backdrops || [];
  const posters = movie.images?.posters || [];

  const similarMovies = movie.similar?.results || [];
  const recommendedMovies =
    movie.recommendations?.results || [];

  const certification = getCertification(movie);

  const profit =
    movie.revenue && movie.budget
      ? movie.revenue - movie.budget
      : null;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* BACKDROP */}
        <View style={styles.hero}>
          <Image
            source={
              movie.backdrop_path
                ? {
                    uri: `${BACKDROP_IMAGE_URL}${movie.backdrop_path}`,
                  }
                : require('../../assets/images/icon.png')
            }
            style={styles.backdrop}
          />

          <View style={styles.heroOverlay} />

          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Text style={styles.backButtonText}>‹ Back</Text>
          </TouchableOpacity>
        </View>

        {/* MAIN MOVIE DETAILS */}
        <View style={styles.mainContent}>
          <View style={styles.movieHeader}>
            <Image
              source={
                movie.poster_path
                  ? { uri: `${IMAGE_URL}${movie.poster_path}` }
                  : require('../../assets/images/icon.png')
              }
              style={styles.mainPoster}
            />

            <View style={styles.headerDetails}>
              <Text style={styles.movieTitle}>
                {movie.title}
              </Text>

              {!!movie.tagline && (
                <Text style={styles.tagline}>
                  "{movie.tagline}"
                </Text>
              )}

              <Text style={styles.rating}>
                ★ {movie.vote_average?.toFixed(1) || 'N/A'} / 10
              </Text>

              <Text style={styles.smallText}>
                {movie.vote_count || 0} votes
              </Text>

              <Text style={styles.smallText}>
                {formatDate(movie.release_date)}
              </Text>

              <Text style={styles.smallText}>
                {formatRuntime(movie.runtime)}
              </Text>

              <Text style={styles.smallText}>
                {certification} • {movie.status || 'Unknown'}
              </Text>
            </View>
          </View>

          {/* WATCHLIST */}
          <TouchableOpacity
            style={[
              styles.watchlistButton,
              isSaved && styles.savedButton,
            ]}
            onPress={toggleWatchlist}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.watchlistText}>
                {isSaved
                  ? '✓ Remove from Watchlist'
                  : '+ Add to Watchlist'}
              </Text>
            )}
          </TouchableOpacity>

          {/* GENRES */}
          <View style={styles.section}>
            <SectionTitle>Genres</SectionTitle>

            <View style={styles.genreContainer}>
              {movie.genres?.length ? (
                movie.genres.map((genre) => (
                  <View key={genre.id} style={styles.genreBadge}>
                    <Text style={styles.genreText}>
                      {genre.name}
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={styles.bodyText}>
                  Genres unavailable.
                </Text>
              )}
            </View>
          </View>

          {/* STORYLINE */}
          <View style={styles.section}>
            <SectionTitle>Storyline / Overview</SectionTitle>

            <Text style={styles.bodyText}>
              {movie.overview || 'Storyline unavailable.'}
            </Text>
          </View>

          {/* DIRECTOR */}
          <View style={styles.section}>
            <SectionTitle>Director</SectionTitle>

            {directors.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {directors.map((person) => (
                  <PersonCard
                    key={person.id}
                    person={person}
                    subtitle="Director"
                  />
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.bodyText}>
                Director information unavailable.
              </Text>
            )}
          </View>

          {/* WRITERS */}
          <View style={styles.section}>
            <SectionTitle>Writers</SectionTitle>

            {writers.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {writers.map((person) => (
                  <PersonCard
                    key={`${person.id}-${person.job}`}
                    person={person}
                    subtitle={person.job}
                  />
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.bodyText}>
                Writer information unavailable.
              </Text>
            )}
          </View>

          {/* COMPOSERS */}
          <View style={styles.section}>
            <SectionTitle>Music Director / Composer</SectionTitle>

            {composers.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {composers.map((person) => (
                  <PersonCard
                    key={`${person.id}-${person.job}`}
                    person={person}
                    subtitle={person.job}
                  />
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.bodyText}>
                Composer information unavailable.
              </Text>
            )}
          </View>

          {/* PRODUCERS */}
          <View style={styles.section}>
            <SectionTitle>Producers</SectionTitle>

            {producers.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {producers.map((person) => (
                  <PersonCard
                    key={`${person.id}-${person.job}`}
                    person={person}
                    subtitle={person.job}
                  />
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.bodyText}>
                Producer information unavailable.
              </Text>
            )}
          </View>

          {/* CAST */}
          <View style={styles.section}>
            <SectionTitle>
              Main Cast ({cast.length})
            </SectionTitle>

            <Text style={styles.sectionDescription}>
              Actors and characters appearing in this movie.
            </Text>

            {cast.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {cast.map((person) => (
                  <PersonCard
                    key={person.id}
                    person={person}
                    subtitle={
                      person.character || 'Character unavailable'
                    }
                  />
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.bodyText}>
                Cast information unavailable.
              </Text>
            )}
          </View>

          {/* MOVIE INFORMATION */}
          <View style={styles.section}>
            <SectionTitle>Detailed Movie Information</SectionTitle>

            <InfoRow
              label="Release Date"
              value={formatDate(movie.release_date)}
            />

            <InfoRow
              label="Runtime"
              value={formatRuntime(movie.runtime)}
            />

            <InfoRow
              label="Original Title"
              value={movie.original_title}
            />

            <InfoRow
              label="Original Language"
              value={movie.original_language?.toUpperCase()}
            />

            <InfoRow
              label="Age Certification"
              value={certification}
            />

            <InfoRow
              label="Movie Status"
              value={movie.status}
            />

            <InfoRow
              label="Budget"
              value={formatMoney(movie.budget)}
            />

            <InfoRow
              label="Box Office Revenue"
              value={formatMoney(movie.revenue)}
            />

            <InfoRow
              label="Estimated Revenue Minus Budget"
              value={profit !== null ? formatMoney(profit) : 'Not available'}
            />

            <InfoRow
              label="Popularity"
              value={movie.popularity?.toFixed(2)}
            />

            <InfoRow
              label="Vote Average"
              value={
                movie.vote_average
                  ? `${movie.vote_average.toFixed(1)} / 10`
                  : 'Not available'
              }
            />

            <InfoRow
              label="Vote Count"
              value={movie.vote_count}
            />

            <InfoRow
              label="Adult Content"
              value={movie.adult ? 'Yes' : 'No'}
            />

            <InfoRow
              label="Production Countries"
              value={
                movie.production_countries
                  ?.map((country) => country.name)
                  .join(', ')
              }
            />

            <InfoRow
              label="Spoken Languages"
              value={
                movie.spoken_languages
                  ?.map((language) => language.english_name)
                  .filter(Boolean)
                  .join(', ')
              }
            />

            <InfoRow
              label="Production Companies"
              value={
                movie.production_companies
                  ?.map((company) => company.name)
                  .join(', ')
              }
            />
          </View>

          {/* HOMEPAGE */}
          {!!movie.homepage && (
            <TouchableOpacity
              style={styles.homepageButton}
              onPress={openHomepage}
            >
              <Text style={styles.watchlistText}>
                Visit Official Movie Website ↗
              </Text>
            </TouchableOpacity>
          )}

          {/* GALLERY */}
          <View style={styles.section}>
            <SectionTitle>Movie Gallery</SectionTitle>

            {backdrops.length ? (
              <>
                <Text style={styles.galleryHeading}>
                  Backdrops
                </Text>

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {backdrops.map((image, index) => (
                    <Image
                      key={`backdrop-${index}`}
                      source={{
                        uri: `${BACKDROP_IMAGE_URL}${image.file_path}`,
                      }}
                      style={styles.galleryBackdrop}
                    />
                  ))}
                </ScrollView>
              </>
            ) : (
              <Text style={styles.bodyText}>
                No backdrop images available.
              </Text>
            )}

            {posters.length > 0 && (
              <>
                <Text style={styles.galleryHeading}>
                  Posters
                </Text>

                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {posters.map((image, index) => (
                    <Image
                      key={`poster-${index}`}
                      source={{
                        uri: `${IMAGE_URL}${image.file_path}`,
                      }}
                      style={styles.galleryPoster}
                    />
                  ))}
                </ScrollView>
              </>
            )}
          </View>

          {/* TRAILERS */}
          <View style={styles.section}>
            <SectionTitle>Trailers and Videos</SectionTitle>

            {trailers.length ? (
              trailers.map((video) => (
                <TouchableOpacity
                  key={video.id}
                  style={styles.videoCard}
                  onPress={() => openTrailer(video.key)}
                >
                  <View style={styles.playCircle}>
                    <Text style={styles.playIcon}>▶</Text>
                  </View>

                  <View style={styles.videoDetails}>
                    <Text style={styles.videoTitle}>
                      {video.name}
                    </Text>

                    <Text style={styles.videoSubtitle}>
                      {video.type}
                      {video.official ? ' • Official' : ''}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.bodyText}>
                No trailers available.
              </Text>
            )}
          </View>

          {/* SIMILAR MOVIES */}
          {renderMovieCards(
            'Similar Movies',
            similarMovies
          )}

          {/* RECOMMENDED MOVIES */}
          {renderMovieCards(
            'Recommended Movies',
            recommendedMovies
          )}

          <TouchableOpacity
            style={styles.bottomBackButton}
            onPress={() => router.replace('/home')}
          >
            <Text style={styles.watchlistText}>
              Back to Home
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#101010',
  },

  center: {
    flex: 1,
    backgroundColor: '#101010',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },

  loadingText: {
    color: '#FFFFFF',
    marginTop: 15,
    fontSize: 15,
  },

  errorText: {
    color: '#FFFFFF',
    fontSize: 17,
  },

  hero: {
    height: 250,
    position: 'relative',
  },

  backdrop: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },

  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.40)',
  },

  backButton: {
    position: 'absolute',
    top: 45,
    left: 18,
    backgroundColor: 'rgba(0,0,0,0.75)',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    zIndex: 5,
  },

  backButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },

  mainContent: {
    padding: 16,
  },

  movieHeader: {
    flexDirection: 'row',
    marginTop: -95,
    alignItems: 'flex-end',
  },

  mainPoster: {
    width: 125,
    height: 185,
    borderRadius: 10,
    backgroundColor: '#292929',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  headerDetails: {
    flex: 1,
    marginLeft: 14,
    paddingBottom: 5,
  },

  movieTitle: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
    marginBottom: 7,
  },

  tagline: {
    color: '#BBBBBB',
    fontSize: 12,
    fontStyle: 'italic',
    marginBottom: 8,
  },

  rating: {
    color: '#FFC107',
    fontWeight: 'bold',
    fontSize: 17,
    marginBottom: 5,
  },

  smallText: {
    color: '#CCCCCC',
    fontSize: 12,
    marginTop: 4,
  },

  watchlistButton: {
    backgroundColor: '#E50914',
    padding: 15,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 22,
  },

  savedButton: {
    backgroundColor: '#333333',
    borderWidth: 1,
    borderColor: '#E50914',
  },

  watchlistText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 15,
  },

  section: {
    marginTop: 28,
  },

  sectionTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 13,
  },

  sectionDescription: {
    color: '#AAAAAA',
    fontSize: 13,
    marginBottom: 14,
  },

  bodyText: {
    color: '#CCCCCC',
    fontSize: 14,
    lineHeight: 23,
  },

  genreContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  genreBadge: {
    backgroundColor: '#292929',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#444444',
  },

  genreText: {
    color: '#FFFFFF',
    fontSize: 12,
  },

  personCard: {
    width: 115,
    marginRight: 13,
    alignItems: 'center',
  },

  personImage: {
    width: 105,
    height: 125,
    borderRadius: 9,
    backgroundColor: '#292929',
  },

  personName: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 8,
  },

  personSubtitle: {
    color: '#AAAAAA',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },

  infoRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#303030',
  },

  infoLabel: {
    color: '#999999',
    fontSize: 12,
    marginBottom: 5,
  },

  infoValue: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },

  homepageButton: {
    backgroundColor: '#292929',
    borderWidth: 1,
    borderColor: '#555555',
    padding: 15,
    alignItems: 'center',
    borderRadius: 9,
    marginTop: 25,
  },

  galleryHeading: {
    color: '#DDDDDD',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 10,
    marginBottom: 12,
  },

  galleryBackdrop: {
    width: 260,
    height: 150,
    borderRadius: 9,
    marginRight: 12,
    backgroundColor: '#292929',
  },

  galleryPoster: {
    width: 110,
    height: 165,
    borderRadius: 8,
    marginRight: 12,
    backgroundColor: '#292929',
  },

  videoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#202020',
    padding: 13,
    borderRadius: 9,
    marginBottom: 10,
  },

  playCircle: {
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#E50914',
    alignItems: 'center',
    justifyContent: 'center',
  },

  playIcon: {
    color: '#FFFFFF',
    fontSize: 17,
  },

  videoDetails: {
    flex: 1,
    marginLeft: 13,
  },

  videoTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  videoSubtitle: {
    color: '#AAAAAA',
    fontSize: 11,
    marginTop: 5,
  },

  movieCard: {
    width: 125,
    marginRight: 13,
  },

  moviePoster: {
    width: 125,
    height: 180,
    borderRadius: 9,
    backgroundColor: '#292929',
  },

  movieCardTitle: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 12,
    marginTop: 8,
  },

  movieCardRating: {
    color: '#FFC107',
    fontSize: 12,
    marginTop: 5,
  },

  bottomBackButton: {
    backgroundColor: '#E50914',
    alignItems: 'center',
    padding: 15,
    borderRadius: 9,
    marginTop: 30,
  },
});
