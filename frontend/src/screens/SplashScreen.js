import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import authService from '../services/authService';

const SplashScreen = ({ navigation }) => {
  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      await new Promise(res => setTimeout(res, 1500)); // splash delay
      const loggedIn = await authService.isLoggedIn();
      if (loggedIn) {
        navigation.replace('Main');
      } else {
        navigation.replace('Login');
      }
    } catch (e) {
      navigation.replace('Login');
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0d2137" />
      <Text style={styles.emoji}>🌍</Text>
      <Text style={styles.title}>AI Environmental</Text>
      <Text style={styles.subtitle}>Guardian</Text>
      <ActivityIndicator color="#4fc3f7" size={18} style={{ marginTop: 40 }} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d2137',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emoji: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: 1,
  },
  subtitle: {
    color: '#4fc3f7',
    fontSize: 22,
    fontWeight: '600',
    letterSpacing: 2,
    marginTop: 4,
  },
});

export default SplashScreen;
