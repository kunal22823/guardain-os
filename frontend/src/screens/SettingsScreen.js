import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Alert,
  StatusBar,
} from 'react-native';
import authService from '../services/authService';
import userService from '../services/userService';

const HEALTH_OPTIONS = [
  { value: 'normal', label: 'Normal', desc: 'Standard AQI alerts', emoji: '🙂' },
  { value: 'sensitive', label: 'Sensitive', desc: 'Stricter alerts (AQI > 80)', emoji: '😶' },
  { value: 'asthma', label: 'Asthma', desc: 'Maximum protection (AQI > 50)', emoji: '🫁' },
];

const THRESHOLD_OPTIONS = [50, 80, 100, 150, 200];

const SettingsScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [healthCondition, setHealthCondition] = useState('normal');
  const [alertThreshold, setAlertThreshold] = useState(100);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    const u = await authService.getUser();
    if (u) {
      setUser(u);
      setHealthCondition(u.healthCondition || 'normal');
      setAlertThreshold(u.alertThreshold || 100);
      setNotificationsEnabled(u.notificationsEnabled !== false);
    }
  };

  const saveSettings = async () => {
    try {
      setSaving(true);
      const updated = await userService.updateSettings({
        healthCondition,
        alertThreshold,
        notificationsEnabled,
      });
      await authService.updateStoredUser(updated);
      setUser(updated);
      Alert.alert('Saved', 'Settings updated successfully.');
    } catch (e) {
      Alert.alert('Error', 'Could not save settings. Check connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await authService.logout();
          navigation.replace('Login');
        },
      },
    ]);
  };

  if (!user) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator color="#4fc3f7" size={18} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#0d2137" />

      {/* ── Header ── */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>⚙️ Settings</Text>
      </View>

      {/* ── Profile Card ── */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user.name ? user.name.charAt(0).toUpperCase() : 'K'}
          </Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.profileName}>{user.name}</Text>
          <Text style={styles.profileEmail}>{user.email}</Text>
          <Text style={styles.profileAge}>Age: {user.age}</Text>
        </View>
      </View>

      {/* ── Health Profile ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🏥 Health Profile</Text>
        {HEALTH_OPTIONS.map(opt => (
          <TouchableOpacity
            key={opt.value}
            style={[
              styles.healthOption,
              healthCondition === opt.value && styles.healthOptionActive,
            ]}
            onPress={() => setHealthCondition(opt.value)}>
            <Text style={styles.healthEmoji}>{opt.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={[styles.healthLabel, healthCondition === opt.value && { color: '#0d2137', fontWeight: '700' }]}>
                {opt.label}
              </Text>
              <Text style={styles.healthDesc}>{opt.desc}</Text>
            </View>
            {healthCondition === opt.value && (
              <View style={styles.checkCircle}>
                <Text style={styles.checkMark}>✓</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Alert Threshold ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔔 Alert Threshold</Text>
        <View style={styles.thresholdRow}>
          {THRESHOLD_OPTIONS.map(t => (
            <TouchableOpacity
              key={t}
              style={[styles.thresholdBtn, alertThreshold === t && styles.thresholdBtnActive]}
              onPress={() => setAlertThreshold(t)}>
              <Text style={[styles.thresholdText, alertThreshold === t && styles.thresholdTextActive]}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* ── Notifications ── */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📱 Notifications</Text>
        <View style={styles.notifRow}>
          <View>
            <Text style={styles.notifLabel}>Enable AQI Alerts</Text>
            <Text style={styles.notifDesc}>Receive alerts when threshold is crossed</Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            trackColor={{ false: '#767577', true: '#0d2137' }}
            thumbColor={notificationsEnabled ? '#4fc3f7' : '#f4f3f4'}
          />
        </View>
      </View>

      {/* ── Emergency Contact ── */}
      {user.emergencyContact?.name ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🆘 Emergency Contact</Text>
          <View style={styles.emergencyRow}>
            <Text style={styles.emergencyName}>{user.emergencyContact.name}</Text>
            {user.emergencyContact.phone ? (
              <Text style={styles.emergencyPhone}>{user.emergencyContact.phone}</Text>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* ── Location ── */}
      {user.location?.city ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Current Location</Text>
          <Text style={styles.locationText}>
            {user.location.city}
            {user.location.lat ? `\n${user.location.lat.toFixed(4)}°N, ${user.location.lon.toFixed(4)}°E` : ''}
          </Text>
        </View>
      ) : null}

      {/* ── Save Button ── */}
      <TouchableOpacity
        style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
        onPress={saveSettings}
        disabled={saving}>
        {saving ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.saveBtnText}>Save Settings</Text>
        )}
      </TouchableOpacity>

      {/* ── Logout ── */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f0f4f8' },
  loader: { flex: 1, backgroundColor: '#f0f4f8', alignItems: 'center', justifyContent: 'center' },
  header: {
    backgroundColor: '#ffffff',
    paddingTop: 50,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e5e5',
  },
  headerTitle: { fontSize: 22, fontWeight: '700', color: '#0d2137' },
  // Profile
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0d7095',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#fff', fontSize: 24, fontWeight: '700' },
  profileName: { fontSize: 17, fontWeight: '700', color: '#0d2137' },
  profileEmail: { fontSize: 13, color: '#666', marginTop: 2 },
  profileAge: { fontSize: 13, color: '#4fc3f7', fontWeight: '600', marginTop: 2 },
  // Sections
  section: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 14,
    borderRadius: 16,
    padding: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: '#0d2137', marginBottom: 12 },
  // Health
  healthOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e8e8e8',
    marginBottom: 8,
    backgroundColor: '#f8fafc',
    gap: 10,
  },
  healthOptionActive: {
    borderColor: '#0d2137',
    backgroundColor: '#e8f4fd',
  },
  healthEmoji: { fontSize: 22 },
  healthLabel: { fontSize: 14, color: '#444', fontWeight: '600' },
  healthDesc: { fontSize: 12, color: '#888', marginTop: 2 },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#0d2137',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkMark: { color: '#fff', fontSize: 14, fontWeight: '700' },
  // Threshold
  thresholdRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  thresholdBtn: {
    flex: 1,
    minWidth: 48,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#dde3ea',
    alignItems: 'center',
  },
  thresholdBtnActive: { borderColor: '#0d2137', backgroundColor: '#0d2137' },
  thresholdText: { color: '#555', fontSize: 14, fontWeight: '600' },
  thresholdTextActive: { color: '#fff' },
  // Notifications
  notifRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifLabel: { fontSize: 14, fontWeight: '600', color: '#333' },
  notifDesc: { fontSize: 12, color: '#888', marginTop: 2, maxWidth: 220 },
  // Emergency
  emergencyRow: {},
  emergencyName: { fontSize: 15, fontWeight: '600', color: '#333' },
  emergencyPhone: { fontSize: 13, color: '#666', marginTop: 4 },
  // Location
  locationText: { fontSize: 13, color: '#555', lineHeight: 20 },
  // Buttons
  saveBtn: {
    backgroundColor: '#0d2137',
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  logoutBtn: {
    marginHorizontal: 16,
    borderRadius: 14,
    padding: 15,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#ff4444',
  },
  logoutText: { color: '#ff4444', fontSize: 15, fontWeight: '700' },
});

export default SettingsScreen;
