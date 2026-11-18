
import { useEffect, useState, useRef } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

import {
  Stack,
  useRouter,
  usePathname,
} from 'expo-router';

import {
  onAuthStateChanged,
  type User,
} from 'firebase/auth';

import { auth } from '../../firebase/firebaseConfig';

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const splashStartTime = useRef(Date.now());

  // FIREBASE AUTHENTICATION
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);

      const elapsed = Date.now() - splashStartTime.current;
      const remaining = Math.max(0, 5000 - elapsed);

      setTimeout(() => {
        setLoading(false);
      }, remaining);
    });

    return unsubscribe;
  }, []);

  // AUTHENTICATION NAVIGATION
  useEffect(() => {
    if (loading) return;

    const protectedRoutes = [
      '/home',
      '/watchlist',
      '/profile',
    ];

    if (user && (pathname === '/' || pathname === '/register')) {
      router.replace('/home');
    } else if (!user && protectedRoutes.includes(pathname)) {
      router.replace('/');
    }
  }, [user, loading, pathname, router]);

  // SPLASH SCREEN
  if (loading) {
    return (
      <View style={styles.splashContainer}>
        <View style={styles.logoBox}>
          <Text style={styles.logoIcon}>▶</Text>
        </View>

        <Text style={styles.logoTitle}>
          MOVIE<Text style={styles.logoHighlight}>EXPLORER</Text>
        </Text>

        <Text style={styles.tagline}>
          DISCOVER • EXPLORE • WATCH
        </Text>

        <ActivityIndicator
          size="large"
          color="#E50914"
          style={styles.loader}
        />

        <Text style={styles.loadingText}>
          Preparing your movie experience...
        </Text>

        <Text style={styles.version}>
          YOUR CINEMA WORLD
        </Text>
      </View>
    );
  }

  // SHOW BOTTOM TABS ONLY ON MAIN SCREENS
  const showTabs =
    user !== null &&
    ['/home', '/watchlist', '/profile'].includes(pathname);

  const tabs = [
    {
      name: 'Home',
      route: '/home',
      icon: '⌂',
    },
    {
      name: 'Watchlist',
      route: '/watchlist',
      icon: '▣',
    },
    {
      name: 'Profile',
      route: '/profile',
      icon: '●',
    },
  ];

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: false,
        }}
      />

      {showTabs && (
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const active = pathname === tab.route;

            return (
              <TouchableOpacity
                key={tab.route}
                style={styles.tab}
                onPress={() => router.replace(tab.route as any)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.tabIcon,
                    active && styles.activeIcon,
                  ]}
                >
                  {tab.icon}
                </Text>

                <Text
                  style={[
                    styles.tabText,
                    active && styles.activeText,
                  ]}
                >
                  {tab.name}
                </Text>

                {active && (
                  <View style={styles.activeIndicator} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },

  // SPLASH SCREEN
  splashContainer: {
    flex: 1,
    backgroundColor: '#090909',
    justifyContent: 'center',
    alignItems: 'center',
  },

  logoBox: {
    width: 95,
    height: 95,
    backgroundColor: '#E50914',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
    elevation: 12,
    shadowColor: '#E50914',
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: {
      width: 0,
      height: 0,
    },
  },

  logoIcon: {
    color: '#FFFFFF',
    fontSize: 48,
    fontWeight: 'bold',
    marginLeft: 5,
  },

  logoTitle: {
    color: '#FFFFFF',
    fontSize: 29,
    fontWeight: 'bold',
    letterSpacing: 2,
  },

  logoHighlight: {
    color: '#E50914',
  },

  tagline: {
    color: '#AAAAAA',
    fontSize: 11,
    letterSpacing: 3,
    marginTop: 12,
  },

  loader: {
    marginTop: 55,
  },

  loadingText: {
    color: '#888888',
    fontSize: 12,
    marginTop: 15,
  },

  version: {
    position: 'absolute',
    bottom: 35,
    color: '#555555',
    fontSize: 10,
    letterSpacing: 3,
  },

  // BOTTOM TAB BAR
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#1E1E1E',
    borderTopWidth: 1,
    borderTopColor: '#333333',
    paddingTop: 10,
    paddingBottom: 12,
    height: 70,
    justifyContent: 'space-around',
    alignItems: 'center',
  },

  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
  },

  tabIcon: {
    fontSize: 23,
    color: '#888888',
    marginBottom: 3,
  },

  activeIcon: {
    color: '#E50914',
  },

  tabText: {
    fontSize: 12,
    color: '#888888',
    fontWeight: '500',
  },

  activeText: {
    color: '#E50914',
    fontWeight: 'bold',
  },

  activeIndicator: {
    position: 'absolute',
    bottom: -9,
    width: 25,
    height: 3,
    backgroundColor: '#E50914',
    borderRadius: 5,
  },
});
