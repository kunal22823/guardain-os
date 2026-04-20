import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from '../config/api';

const BASE = API_CONFIG.BACKEND_URL;
const FLASK = API_CONFIG.FLASK_URL;

async function getAuthHeaders() {
  const token = await AsyncStorage.getItem('auth_token');
  return { Authorization: `Bearer ${token}` };
}

export const aqiService = {
  async fetchCurrentAqi(lat, lon) {
    const headers = await getAuthHeaders();
    const response = await axios.get(`${BASE}/api/aqi/current`, {
      params: { lat, lon },
      headers,
      timeout: 15000
    });
    return response.data;
  },

  async fetchHistory() {
    const headers = await getAuthHeaders();
    const response = await axios.get(`${BASE}/api/aqi/history`, { headers, timeout: 15000 });
    return response.data;
  },

  async fetchStats() {
    const headers = await getAuthHeaders();
    const response = await axios.get(`${BASE}/api/aqi/stats`, { headers, timeout: 15000 });
    return response.data;
  },

  async getPrediction(historyAqiValues, currentAqi, healthCondition, age) {
    const response = await axios.post(`${FLASK}/predict`, {
      history: historyAqiValues,
      health_condition: healthCondition,
      age,
      current_aqi: currentAqi
    }, { timeout: 10000 });
    return response.data;
  },

  async getRecommendations(aqi, healthCondition, age) {
    const response = await axios.post(`${FLASK}/recommendations`, {
      aqi,
      health_condition: healthCondition,
      age
    }, { timeout: 10000 });
    return response.data;
  }
};

export default aqiService;
