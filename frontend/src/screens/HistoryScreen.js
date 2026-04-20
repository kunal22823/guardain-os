import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from 'react-native';
import aqiService from '../services/aqiService';
import userService from '../services/userService';
import { getAqiColor, getAqiLabel, formatTime } from '../utilities/aqiHelpers';

const HistoryScreen = () => {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState([]);
  const [travelSuggestion, setTravelSuggestion] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [h, s, travel] = await Promise.all([
        aqiService.fetchHistory(),
        aqiService.fetchStats(),
        userService.getBestTravelTime()
      ]);
      setHistory(h);
      setStats(s);
      setTravelSuggestion(travel?.suggestion || '');
    } catch (e) {
      console.warn('History fetch error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size={18} color="#4fc3f7" />
        <Text style={styles.loaderText}>Loading history...</Text>
      </View>
    );
  }

  const maxAqi = Math.max(...history.map(h => h.aqi), 1);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4fc3f7" />}>
      <StatusBar barStyle="light-content" backgroundColor="#0d2137" />

      <View style={styles.headerSection}>
        <Text style={styles.title}>📜 AQI History</Text>
        <Text style={styles.sub}>Last 7 days • Pull to refresh</Text>
      </View>

      {/* Travel Suggestion */}
      {travelSuggestion ? (
        <View style={styles.suggestionCard}>
          <Text style={styles.suggestionTitle}>🧭 Smart Travel Suggestion</Text>
          <Text style={styles.suggestionText}>{travelSuggestion}</Text>
        </View>
      ) : null}

      {/* Daily Stats */}
      {stats.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📅 Daily Averages</Text>
          {stats.map((s, i) => {
            const avg = Math.round(s.avgAqi);
            const color = getAqiColor(avg);
            return (
              <View key={i} style={styles.statRow}>
                <Text style={styles.statDate}>
                  {s._id.day}/{s._id.month}
                </Text>
                <View style={styles.statBarBg}>
                  <View style={[styles.statBarFill, { width: `${Math.min(100, (avg / 300) * 100)}%`, backgroundColor: color }]} />
                </View>
                <Text style={[styles.statValue, { color }]}>{avg}</Text>
                <Text style={styles.statLabel}>{getAqiLabel(avg).split(' ')[0]}</Text>
              </View>
            );
          })}
        </View>
      )}

      {/* Recent Logs */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🕐 Recent Readings</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>No history yet. Data will appear after the first refresh.</Text>
        ) : (
          history.slice(0, 30).map((h, i) => {
            const color = getAqiColor(h.aqi);
            return (
              <View key={i} style={styles.logRow}>
                <View style={[styles.logDot, { backgroundColor: color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.logTime}>{formatTime(h.timestamp)}</Text>
                  {h.station ? <Text style={styles.logStation}>{h.station}</Text> : null}
                </View>
                <Text style={[styles.logAqi, { color }]}>{h.aqi}</Text>
                <Text style={styles.logCategory}>{getAqiLabel(h.aqi).split(' ')[0]}</Text>
              </View>
            );
          })
        )}
      </View>

      {/* Mini bar chart */}
      {history.length > 1 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 AQI Timeline</Text>
          <View style={styles.chartContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.chart}>
                {history.slice(0, 48).reverse().map((h, i) => {
                  const barHeight = Math.max(4, (h.aqi / maxAqi) * 80);
                  const color = getAqiColor(h.aqi);
                  return (
                    <View key={i} style={styles.barWrapper}>
                      <Text style={[styles.barLabel, { color }]}>{h.aqi}</Text>
                      <View style={[styles.bar, { height: barHeight, backgroundColor: color }]} />
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d2137' },
  loader: { flex: 1, backgroundColor: '#0d2137', alignItems: 'center', justifyContent: 'center' },
  loaderText: { color: '#4fc3f7', marginTop: 12 },
  headerSection: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16 },
  title: { color: '#fff', fontSize: 24, fontWeight: '700' },
  sub: { color: '#aac4d8', fontSize: 13, marginTop: 4 },
  suggestionCard: {
    margin: 16,
    backgroundColor: 'rgba(79,195,247,0.12)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(79,195,247,0.3)',
    padding: 14,
  },
  suggestionTitle: { color: '#4fc3f7', fontSize: 13, fontWeight: '700', marginBottom: 6 },
  suggestionText: { color: '#ccc', fontSize: 13, lineHeight: 18 },
  section: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    padding: 16,
  },
  sectionTitle: { color: '#fff', fontSize: 15, fontWeight: '700', marginBottom: 12 },
  statRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 8 },
  statDate: { color: '#aac4d8', fontSize: 12, width: 36 },
  statBarBg: { flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 4, height: 10, overflow: 'hidden' },
  statBarFill: { height: 10, borderRadius: 4 },
  statValue: { fontSize: 13, fontWeight: '700', width: 34, textAlign: 'right' },
  statLabel: { color: '#aac4d8', fontSize: 11, width: 50 },
  logRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', gap: 10 },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logTime: { color: '#ccc', fontSize: 13 },
  logStation: { color: '#888', fontSize: 11, marginTop: 2 },
  logAqi: { fontSize: 16, fontWeight: '700' },
  logCategory: { color: '#888', fontSize: 11, width: 50, textAlign: 'right' },
  emptyText: { color: '#aac4d8', fontSize: 13, textAlign: 'center', paddingVertical: 20 },
  chartContainer: { height: 110 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingBottom: 4 },
  barWrapper: { alignItems: 'center' },
  barLabel: { fontSize: 8, marginBottom: 2 },
  bar: { width: 14, borderRadius: 3 },
});

export default HistoryScreen;
