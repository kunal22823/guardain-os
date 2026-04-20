import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from '../config/api';

const BASE = API_CONFIG.BACKEND_URL;

const authAxios = axios.create({ baseURL: BASE, timeout: 15000 });

export const authService = {
  async register(userData) {
    const response = await authAxios.post('/api/auth/register', userData);
    const { token, user } = response.data;
    await AsyncStorage.setItem('auth_token', token);
    await AsyncStorage.setItem('user_data', JSON.stringify(user));
    return { token, user };
  },

  async login(email, password) {
    const response = await authAxios.post('/api/auth/login', { email, password });
    const { token, user } = response.data;
    await AsyncStorage.setItem('auth_token', token);
    await AsyncStorage.setItem('user_data', JSON.stringify(user));
    return { token, user };
  },

  async logout() {
    await AsyncStorage.removeItem('auth_token');
    await AsyncStorage.removeItem('user_data');
  },

  async getToken() {
    return AsyncStorage.getItem('auth_token');
  },

  async getUser() {
    const raw = await AsyncStorage.getItem('user_data');
    return raw ? JSON.parse(raw) : null;
  },

  async isLoggedIn() {
    const token = await AsyncStorage.getItem('auth_token');
    return !!token;
  },

  async updateStoredUser(updatedUser) {
    await AsyncStorage.setItem('user_data', JSON.stringify(updatedUser));
  }
};

export default authService;
