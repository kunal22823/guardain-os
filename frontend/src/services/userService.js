import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from '../config/api';

const BASE = API_CONFIG.BACKEND_URL;

async function getAuthHeaders() {
  const token = await AsyncStorage.getItem('auth_token');
  return { Authorization: `Bearer ${token}` };
}

export const userService = {
  async getProfile() {
    const headers = await getAuthHeaders();
    const response = await axios.get(`${BASE}/api/user/profile`, { headers, timeout: 10000 });
    return response.data;
  },

  async updateProfile(updates) {
    const headers = await getAuthHeaders();
    const response = await axios.put(`${BASE}/api/user/profile`, updates, { headers, timeout: 10000 });
    return response.data;
  },

  async updateSettings(settings) {
    const headers = await getAuthHeaders();
    const response = await axios.put(`${BASE}/api/user/settings`, settings, { headers, timeout: 10000 });
    await AsyncStorage.setItem('user_data', JSON.stringify(response.data));
    return response.data;
  },

  async saveRoute(routeData) {
    const headers = await getAuthHeaders();
    const response = await axios.post(`${BASE}/api/user/route`, routeData, { headers, timeout: 10000 });
    return response.data;
  },

  async getRoutes() {
    const headers = await getAuthHeaders();
    const response = await axios.get(`${BASE}/api/user/routes`, { headers, timeout: 10000 });
    return response.data;
  },

  async getBestTravelTime() {
    const headers = await getAuthHeaders();
    const response = await axios.get(`${BASE}/api/user/routes/compare`, { headers, timeout: 10000 });
    return response.data;
  }
};

export default userService;
