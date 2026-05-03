import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  RefreshControl,
} from "react-native";
import aqiService from "../services/aqiService";
import authService from "../services/authService"; // 🔥 NEW
import { getAqiColor, getAqiLabel, formatTime } from "../utilities/aqiHelpers";

const HistoryScreen = () => {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState([]);
  const [travelSuggestion, setTravelSuggestion] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [aiData, setAiData] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const h = await aqiService.fetchHistory();
      const s = await aqiService.fetchStats();

      setHistory(h);
      setStats(s);

      // 🔥 AI TRAVEL SUGGESTION LOGIC
      const historyValues = h
        .slice(0, 24)
        .map((item) => item.aqi)
        .reverse();

      const user = await authService.getUser();

      const ai = await aqiService.getPrediction(
        historyValues,
        historyValues[historyValues.length - 1] || 0,
        user?.healthCondition || "normal",
        user?.age || 30,
      );
      setAiData(ai);

      setTravelSuggestion(ai?.travel_suggestion || "");
    } catch (e) {
      console.warn("History fetch error:", e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };
const getFilteredHistory = () => {
  const now = new Date();
  const currentHour = now.getHours();

  return history.filter(item => {
    const d = new Date(item.timestamp);

    const diffDays = (now - d) / (1000 * 60 * 60 * 24);

    // Only last 7 days
    if (diffDays > 7) return false;

    // Match same time range (±1 hour)
    return Math.abs(d.getHours() - currentHour) <= 2;
    

  });
};
// 🔹 Comparison data
  const prepareComparisonData = () => {
    const now = new Date();
    const currentHour = now.getHours();

    let today = null;
    let yesterday = null;

    history.forEach(item => {
      const d = new Date(item.timestamp);
      const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));

      if (Math.abs(d.getHours() - currentHour) <= 1) {
        if (diffDays === 0) today = item;
        if (diffDays === 1) yesterday = item;
      }
    });

    const tomorrow = {
      aqi: aiData?.predictions?.[0] || null
    };

    return { today, yesterday, tomorrow };
  };

  const getTrend = (today, yesterday) => {
    if (!today || !yesterday) return "➡️";
    if (today.aqi > yesterday.aqi) return "🔺";
    if (today.aqi < yesterday.aqi) return "🔻";
    return "➡️";
  };

  if (loading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size={18} color="#4fc3f7" />
        <Text style={styles.loaderText}>Loading history...</Text>
      </View>
    );
  }
   const { today, yesterday, tomorrow } = prepareComparisonData();
  const trendArrow = getTrend(today, yesterday);
  // const maxAqi = Math.max(...history.map(h => h.aqi), 1);
const getDayLabel = (date) => {
  const today = new Date();
  const d = new Date(date);

  const diff = Math.floor((today - d) / (1000 * 60 * 60 * 24));

  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";

  return d.toLocaleDateString("en-GB", { weekday: "short" });
};
  const maxAqi = Math.max(...history.map((h) => h.aqi), 1);

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#4fc3f7"
        />
      }
    >
      <StatusBar barStyle="light-content" backgroundColor="#0d2137" />

      <View style={styles.headerSection}>
        <Text style={styles.title}>📜 AQI History</Text>
        <Text style={styles.sub}>Last 7 days • Pull to refresh</Text>
      </View>

      {/* 🔥 SMART TRAVEL SUGGESTION */}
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
                  <View
                    style={[
                      styles.statBarFill,
                      {
                        width: `${Math.min(100, (avg / 300) * 100)}%`,
                        backgroundColor: color,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.statValue, { color }]}>{avg}</Text>
                <Text style={styles.statLabel}>
                  {getAqiLabel(avg).split(" ")[0]}
                </Text>
              </View>
            );
          })}
        </View>
      )}
{/* 📊 Comparison Table */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📊 AQI Comparison {trendArrow}</Text>

        <View style={styles.tableHeaderRow}>
          <Text style={styles.tableHeader}>Day</Text>
          <Text style={styles.tableHeader}>AQI</Text>
          <Text style={styles.tableHeader}>Status</Text>
        </View>

        {[{label:"Yesterday",data:yesterday},{label:"Today",data:today},{label:"Tomorrow",data:tomorrow}].map((row,i)=>(
          <View key={i} style={styles.tableRow}>
            <Text style={styles.tableCell}>{row.label}</Text>
            <Text style={[styles.tableCell,{color:getAqiColor(row.data?.aqi||0)}]}>
              {row.data?.aqi?Math.round(row.data.aqi):"--"}
            </Text>
            <Text style={styles.tableCell}>
              {row.data?.aqi?getAqiLabel(row.data.aqi):"Predicted"}
            </Text>
          </View>
        ))}
      </View>

      {/* Recent Logs */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🕐 Recent Readings</Text>
        {history.length === 0 ? (
          <Text style={styles.emptyText}>No history yet.</Text>
        ) : (
          getFilteredHistory().map((h, i) => {
            const color = getAqiColor(h.aqi);
            return (
              <View key={i} style={styles.logRow}>
                <View style={[styles.logDot, { backgroundColor: color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.logTime}>{formatTime(h.timestamp)}</Text>
                  <Text style={styles.logDate}>
                    {new Date(h.timestamp).toLocaleDateString("en-GB")} {getDayLabel(h.timestamp)}

                  </Text>
                </View>
                <Text style={[styles.logAqi, { color }]}>{h.aqi}</Text>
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
                {history
                  .slice(0, 48)
                  .map((h, i) => {
                    const barHeight = Math.max(4, (h.aqi / maxAqi) * 80);
                    const color = getAqiColor(h.aqi);
                    return (
                      <View key={i} style={styles.barWrapper}>
                        <Text style={[styles.barLabel, { color }]}>
                          {h.aqi}
                        </Text>
                        <View
                          style={[
                            styles.bar,
                            { height: barHeight, backgroundColor: color },
                          ]}
                        />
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
  container: { flex: 1, backgroundColor: "#0d2137" },
  loader: {
    flex: 1,
    backgroundColor: "#0d2137",
    alignItems: "center",
    justifyContent: "center",
  },
  loaderText: { color: "#4fc3f7", marginTop: 12 },
  headerSection: { paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16 },
  title: { color: "#fff", fontSize: 24, fontWeight: "700" },
  sub: { color: "#aac4d8", fontSize: 13, marginTop: 4 },
  suggestionCard: {
    margin: 16,
    backgroundColor: "rgba(79,195,247,0.12)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(79,195,247,0.3)",
    padding: 14,
  },
  logDate: {
    color: "#888",
    fontSize: 11,
    marginTop: 2,
  },
  suggestionTitle: {
    color: "#4fc3f7",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6,
  },
  suggestionText: { color: "#ccc", fontSize: 13, lineHeight: 18 },
  section: {
    backgroundColor: "rgba(255,255,255,0.07)",
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    padding: 16,
  },
  sectionTitle: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    marginBottom: 12,
  },
  statRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  statDate: { color: "#aac4d8", fontSize: 12, width: 36 },
  statBarBg: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 4,
    height: 10,
    overflow: "hidden",
  },
  statBarFill: { height: 10, borderRadius: 4 },
  statValue: { fontSize: 13, fontWeight: "700", width: 34, textAlign: "right" },
  statLabel: { color: "#aac4d8", fontSize: 11, width: 50 },
  logRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.06)",
    gap: 10,
  },
  logDot: { width: 10, height: 10, borderRadius: 5 },
  logTime: { color: "#ccc", fontSize: 13 },
  logStation: { color: "#888", fontSize: 11, marginTop: 2 },
  logAqi: { fontSize: 16, fontWeight: "700" },
  logCategory: { color: "#888", fontSize: 11, width: 50, textAlign: "right" },
  tableHeaderRow:{flexDirection:"row"},
  tableHeader:{flex:1,textAlign:"center",color:"#4fc3f7"},
  tableRow:{flexDirection:"row",paddingVertical:6},
  tableCell:{flex:1,textAlign:"center",color:"#ccc"},
   section:{margin:16,padding:16,backgroundColor:"rgba(255,255,255,0.07)",borderRadius:16},
  sectionTitle:{color:"#fff",fontWeight:"700",marginBottom:10},
  emptyText: {
    color: "#aac4d8",
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 20,
  },
  chartContainer: { height: 110 },
  chart: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 4,
    paddingBottom: 4,
  },
  barWrapper: { alignItems: "center" },
  barLabel: { fontSize: 8, marginBottom: 2 },
  bar: { width: 14, borderRadius: 3 },
});
export default HistoryScreen;
