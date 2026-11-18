
import { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';

import { ActivityIndicator } from 'react-native-paper';
import { useRouter } from 'expo-router';

import { auth, db } from '../../firebase/firebaseConfig';

import {
  collection,
  onSnapshot,
  deleteDoc,
  doc,
} from 'firebase/firestore';

import {
  IMAGE_URL,
  type Movie,
} from '../../services/movieApi';

export default function WatchlistScreen() {
  const router = useRouter();

  const [movies, setMovies] = useState<Movie[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const user = auth.currentUser;

    if (!user) {
      setMovies([]);
      setLoading(false);
      return;
    }

    const watchlistRef = collection(
      db,
      'users',
      user.uid,
      'watchlist'
    );

    const unsubscribe = onSnapshot(
      watchlistRef,
      (snapshot) => {
        const savedMovies = snapshot.docs.map((item) => ({
          ...item.data(),
        })) as Movie[];

        setMovies(savedMovies);
        setLoading(false);
      },
      (error) => {
        console.error('Watchlist error:', error);
        setLoading(false);
        Alert.alert('Error', 'Unable to load your watchlist.');
      }
    );

    return unsubscribe;
  }, []);

  const removeMovie = async (movieId: number) => {
    const user = auth.currentUser;

    if (!user) {
      Alert.alert('Login required', 'Please log in first.');
      return;
    }

    try {
      await deleteDoc(
        doc(
          db,
          'users',
          user.uid,
          'watchlist',
          String(movieId)
        )
      );
    } catch (error) {
      console.error('Remove movie error:', error);
      Alert.alert('Error', 'Could not remove this movie.');
    }
  };

  const openMovie = (movieId: number) => {
    router.push({
      pathname: '/movieDetails',
      params: {
        movieId: String(movieId),
      },
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.heading}>My Watchlist</Text>
      <Text style={styles.subtitle}>
        Movies you have saved
      </Text>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#E50914"
          style={styles.loader}
        />
      ) : movies.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyTitle}>
            Your watchlist is empty
          </Text>

          <Text style={styles.emptyText}>
            Add movies you want to watch later.
          </Text>

          <TouchableOpacity
            style={styles.exploreButton}
            onPress={() => router.push('/home')}
          >
            <Text style={styles.buttonText}>
              Explore Movies
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        movies.map((movie) => (
          <View key={movie.id} style={styles.movieCard}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => openMovie(movie.id)}
            >
              {movie.poster_path ? (
                <Image
                  source={{
                    uri: `${IMAGE_URL}${movie.poster_path}`,
                  }}
                  style={styles.poster}
                />
              ) : (
                <View style={[styles.poster, styles.noPoster]}>
                  <Text style={styles.noPosterText}>No Image</Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.movieInfo}>
              <TouchableOpacity
                onPress={() => openMovie(movie.id)}
              >
                <Text style={styles.movieTitle} numberOfLines={2}>
                  {movie.title}
                </Text>
              </TouchableOpacity>

              <Text style={styles.rating}>
                ⭐ {Number(movie.vote_average || 0).toFixed(1)} / 10
              </Text>

              <Text style={styles.release}>
                {movie.release_date || 'Release date unavailable'}
              </Text>

              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removeMovie(movie.id)}
              >
                <Text style={styles.removeText}>
                  Remove from Watchlist
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 35,
  },
  heading: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#AAAAAA',
    fontSize: 14,
    marginTop: 7,
    marginBottom: 25,
  },
  loader: {
    marginTop: 60,
  },
  emptyContainer: {
    alignItems: 'center',
    marginTop: 90,
  },
  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: 'bold',
  },
  emptyText: {
    color: '#AAAAAA',
    marginTop: 10,
    textAlign: 'center',
  },
  exploreButton: {
    backgroundColor: '#E50914',
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: 8,
    marginTop: 25,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  movieCard: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  poster: {
    width: 110,
    height: 160,
    borderRadius: 8,
    backgroundColor: '#252525',
  },
  noPoster: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  noPosterText: {
    color: '#FFFFFF',
  },
  movieInfo: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  movieTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },
  rating: {
    color: '#F5C518',
    marginTop: 9,
  },
  release: {
    color: '#AAAAAA',
    marginTop: 7,
    fontSize: 12,
  },
  removeButton: {
    backgroundColor: '#3A2020',
    padding: 10,
    borderRadius: 7,
    marginTop: 15,
    alignSelf: 'flex-start',
  },
  removeText: {
    color: '#FF7777',
    fontSize: 12,
    fontWeight: 'bold',
  },
});
