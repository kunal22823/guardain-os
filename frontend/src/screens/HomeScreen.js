import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
  Alert,
} from 'react-native';
import authService from '../services/authService';
import aqiService from '../services/aqiService';
import { getCurrentLocation } from '../utilities/locationHelper';
import {
  getAqiColor,
  getAqiLabel,
  getAqiEmoji,
  getAlertMessage,
  formatTime,
} from '../utilities/aqiHelpers';

const HomeScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [aqiData, setAqiData] = useState(null);
  const [aiData, setAiData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [location, setLocation] = useState(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    init();
    // Auto-refresh every 30 minutes
    intervalRef.current = setInterval(() => {
      if (location) fetchAqi(location, false);
    }, 30 * 60 * 1000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const init = async () => {
    const u = await authService.getUser();
    setUser(u);
    const loc = await getCurrentLocation();
    setLocation(loc);
    await fetchAqi(loc, true);
  };

  const fetchAqi = async (loc, showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const data = await aqiService.fetchCurrentAqi(loc.lat, loc.lon);
      setAqiData(data);

      console.log(data);
      // Fetch AI prediction
      const history = await aqiService.fetchHistory();
      console.log(history);
      const historyValues = history.slice(0, 24).map(h => h.aqi).reverse();
      const u = await authService.getUser();

      const ai = await aqiService.getPrediction(
        historyValues,
        data.aqi,
        u?.healthCondition || 'normal',
        u?.age || 30
      );
      setAiData(ai);
    } catch (err) {
      console.warn('Fetch error:', err.message);
      if (showLoader) Alert.alert('Connection Error', 'Could not fetch AQI data. Check server connection.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    const loc = location || await getCurrentLocation();
    await fetchAqi(loc, false);
  }, [location]);

  const handleLogout = async () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout', style: 'destructive', onPress: async () => {
          await authService.logout();
          navigation.replace('Login');
        }
      }
    ]);
  };

  if (loading) {
    return (
      <View style={styles.loaderContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0d2137" />
        <ActivityIndicator size={18} color="#4fc3f7" />
        <Text style={styles.loaderText}>Fetching live AQI data...</Text>
      </View>
    );
  }

  const aqi = aqiData?.aqi ?? 0;
  const aqiColor = getAqiColor(aqi);
  const aqiLabel = getAqiLabel(aqi);
  const aqiEmoji = getAqiEmoji(aqi);
  const alertMsg = getAlertMessage(aqi, user?.healthCondition);
  const weather = aqiData?.weather || {};
  const pollutants = aqiData?.pollutants || {};
  const recommendations = aiData?.recommendations || [];
  const riskScore = aiData?.risk_score;
  const riskLevel = aiData?.risk_level;
  const trend = aiData?.trend || 'stable';
  const predictions = aiData?.predictions || [];

  const trendEmoji = trend === 'rising' ? '📈' : trend === 'falling' ? '📉' : '➡️';

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4fc3f7" />}
      showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#0d2137" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0] || 'User'} 👋</Text>
          <Text style={styles.location}>
            📍 {aqiData?.station || user?.location?.city || 'Mumbai, Maharashtra'}
          </Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
          <Text style={styles.logoutIcon}>↩</Text>
        </TouchableOpacity>
      </View>

      {/* ── AQI Gauge Card ── */}
      <View style={[styles.gaugeCard, { backgroundColor: `${aqiColor}18` }]}>
        {/* Concentric circles */}
        <View style={[styles.circle3, { borderColor: `${aqiColor}20` }]}>
          <View style={[styles.circle2, { borderColor: `${aqiColor}40` }]}>
            <View style={[styles.circle1, { borderColor: `${aqiColor}80` }]}>
              <Text style={styles.circleEmoji}>{aqiEmoji}</Text>
              <Text style={[styles.aqiNumber, { color: aqiColor }]}>{aqi}</Text>
              <Text style={styles.aqiText}>AQI</Text>
              <View style={[styles.aqiBadge, { backgroundColor: aqiColor }]}>
                <Text style={styles.aqiBadgeText}>{aqiLabel}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Weather row */}
        <View style={styles.weatherRow}>
          <View style={styles.weatherItem}>
            <Text style={styles.weatherIcon}>🌡️</Text>
            <Text style={styles.weatherValue}>{weather.temp ?? '--'}°C</Text>
          </View>
          <View style={styles.weatherItem}>
            <Text style={styles.weatherIcon}>💧</Text>
            <Text style={styles.weatherValue}>{weather.humidity ?? '--'}%</Text>
          </View>
          <View style={styles.weatherItem}>
            <Text style={styles.weatherIcon}>💨</Text>
            <Text style={styles.weatherValue}>{weather.windSpeed ?? '--'} m/s</Text>
          </View>
        </View>
        {/* <Text style={styles.lastUpdated}>Last updated: {formatTime(aqiData?.time)}</Text> */}
      </View>

      {/* ── Alert Banner ── */}
      <View style={[styles.alertBanner, { borderColor: aqiColor }]}>
        <Text style={[styles.alertText, { color: aqiColor }]}>⚠️ {alertMsg}</Text>
      </View>

      {/* ── AI Risk Score ── */}
      {riskScore !== undefined && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🤖 AI Risk Analysis</Text>
          <View style={styles.riskRow}>
            <View style={styles.riskScoreBox}>
              <Text style={styles.riskScoreNum}>{riskScore}</Text>
              <Text style={styles.riskScoreLabel}>Risk Score</Text>
            </View>
            <View style={styles.riskDetails}>
              <Text style={styles.riskLevel}>Level: <Text style={{ color: aqiColor, fontWeight: '700' }}>{riskLevel}</Text></Text>
              <Text style={styles.riskTrend}>Trend: {trendEmoji} {trend.charAt(0).toUpperCase() + trend.slice(1)}</Text>
              {predictions.length > 0 && (
                <Text style={styles.riskPrediction}>
                  Next hour: ~{predictions[0]} AQI
                </Text>
              )}
            </View>
          </View>
        </View>
      )}

      {/* ── Recommendations ── */}
      {recommendations.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💡 Recommendations</Text>
          {recommendations.map((rec, i) => {
            const icons = ['🚶', '💊', '📝', '🌿', '🏠', '📞'];
            return (
              <View key={i} style={styles.recRow}>
                <Text style={styles.recIcon}>{icons[i % icons.length]}</Text>
                <Text style={styles.recText}>{rec}</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* ── 6-Hour Prediction ── */}
      {predictions.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 6-Hour AQI Forecast</Text>
          <View style={styles.predictionRow}>
            {predictions.map((val, i) => {
              const pColor = getAqiColor(val);
              return (
                <View key={i} style={styles.predItem}>
                  <Text style={[styles.predVal, { color: pColor }]}>{Math.round(val)}</Text>
                  <View style={[styles.predBar, { height: Math.max(8, (val / 500) * 60), backgroundColor: pColor }]} />
                  <Text style={styles.predHour}>+{i + 1}h</Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* ── Pollutant Breakdown ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🧪 Pollutant Breakdown</Text>
        <View style={styles.pollutantGrid}>
          {[
            { label: 'PM2.5', value: pollutants.pm25, unit: 'µg/m³' },
            { label: 'PM10', value: pollutants.pm10, unit: 'µg/m³' },
            // { label: 'O₃', value: pollutants.o3, unit: 'ppb' },
            { label: 'NO₂', value: pollutants.no2, unit: 'ppb' },
            // { label: 'CO', value: pollutants.co, unit: 'ppm' },
            { label: 'SO₂', value: pollutants.so2, unit: 'ppb' },
          ].map((p, i) => (
            <View key={i} style={styles.pollItem}>
              <Text style={styles.pollLabel}>{p.label}</Text>
              <Text style={styles.pollValue}>
                {p.value != null ? p.value.toFixed(1) : '--'}
              </Text>
              <Text style={styles.pollUnit}>{p.unit}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ height: 30 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0d2137',
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: '#0d2137',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loaderText: {
    color: '#4fc3f7',
    marginTop: 16,
    fontSize: 14,
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 16,
  },
  greeting: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
  },
  location: {
    color: '#aac4d8',
    fontSize: 13,
    marginTop: 4,
  },
  logoutBtn: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutIcon: { color: '#fff', fontSize: 18 },
  // Gauge
  gaugeCard: {
    margin: 16,
    borderRadius: 20,
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
  },
  circle3: {
    width: 200,
    height: 200,
    borderRadius: 100,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle2: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle1: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  circleEmoji: { fontSize: 28, marginBottom: 4 },
  aqiNumber: { fontSize: 44, fontWeight: '800', lineHeight: 48 },
  aqiText: { color: '#ccc', fontSize: 13, fontWeight: '600' },
  aqiBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 6,
  },
  aqiBadgeText: { color: '#000000', fontSize: 11, fontWeight: '700' },
  weatherRow: {
    flexDirection: 'row',
    marginTop: 20,
    gap: 20,
  },
  weatherItem: { alignItems: 'center' },
  weatherIcon: { fontSize: 20 },
  weatherValue: { color: '#fff', fontSize: 14, fontWeight: '600', marginTop: 4 },
  lastUpdated: { color: '#aac4d8', fontSize: 12, marginTop: 10 },
  // Alert
  alertBanner: {
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1.5,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  alertText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  // Sections
  section: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 16,
    padding: 16,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 12,
  },
  // Risk
  riskRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  riskScoreBox: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    minWidth: 80,
  },
  riskScoreNum: { color: '#fff', fontSize: 32, fontWeight: '800' },
  riskScoreLabel: { color: '#aac4d8', fontSize: 11, marginTop: 4 },
  riskDetails: { flex: 1 },
  riskLevel: { color: '#ccc', fontSize: 14, marginBottom: 4 },
  riskTrend: { color: '#ccc', fontSize: 13, marginBottom: 4 },
  riskPrediction: { color: '#aac4d8', fontSize: 12 },
  // Recommendations
  recRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 10 },
  recIcon: { fontSize: 18, marginRight: 10, marginTop: 1 },
  recText: { color: '#ccc', fontSize: 13, flex: 1, lineHeight: 19 },
  // Predictions
  predictionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 80,
    paddingHorizontal: 4,
  },
  predItem: { alignItems: 'center', flex: 1, justifyContent: 'flex-end' },
  predVal: { fontSize: 11, fontWeight: '700', marginBottom: 4 },
  predBar: { width: 20, borderRadius: 4, marginBottom: 4 },
  predHour: { color: '#aac4d8', fontSize: 10 },
  // Pollutants
  pollutantGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pollItem: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    width: '30%',
  },
  pollLabel: { color: '#4fc3f7', fontSize: 12, fontWeight: '700' },
  pollValue: { color: '#fff', fontSize: 16, fontWeight: '700', marginTop: 4 },
  pollUnit: { color: '#aac4d8', fontSize: 9, marginTop: 2 },
});

export default HomeScreen;
