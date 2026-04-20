import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import authService from '../services/authService';
import { getCurrentLocation } from '../utilities/locationHelper';

const HEALTH_OPTIONS = [
  { value: 'normal', label: 'Normal', desc: 'Standard AQI alerts', emoji: '🙂' },
  { value: 'sensitive', label: 'Sensitive', desc: 'Stricter alerts (AQI > 80)', emoji: '😶' },
  { value: 'asthma', label: 'Asthma', desc: 'Maximum protection (AQI > 50)', emoji: '🫁' },
];

const RegisterScreen = ({ navigation }) => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    age: '',
    healthCondition: 'normal',
    emergencyContactName: '',
    emergencyContactPhone: '',
  });
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [locationFetched, setLocationFetched] = useState(false);
  const [location, setLocation] = useState(null);

  const update = (key, value) => setForm(f => ({ ...f, [key]: value }));

  const handleGetLocation = async () => {
    setLocationLoading(true);
    try {
      const loc = await getCurrentLocation();
      setLocation(loc);
      setLocationFetched(true);
      Alert.alert('Location Fetched', `Lat: ${loc.lat.toFixed(4)}, Lon: ${loc.lon.toFixed(4)}`);
    } catch (e) {
      Alert.alert('Error', 'Could not get location. Mumbai will be used as default.');
      setLocation({ lat: 19.076, lon: 72.8777 });
    } finally {
      setLocationLoading(false);
    }
  };

  const handleRegister = async () => {
    const { name, email, password, confirmPassword, age, healthCondition, emergencyContactName, emergencyContactPhone } = form;
    console.log(form);
    if (!name || !email || !password || !age) {

      Alert.alert('Error', 'Name, email, password, and age are required.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters.');
      return;
    }

    try {
      setLoading(true);
      const loc = location || { lat: 19.076, lon: 72.8777 };
      await authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
        age: Number(age),
        healthCondition,
        emergencyContact: {
          name: emergencyContactName.trim(),
          phone: emergencyContactPhone.trim()
        },
        location: loc
      });
      navigation.replace('Main');
    } catch (err) {
      const msg = err?.response?.data?.message || 'Registration failed.';
      Alert.alert('Registration Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled">
        <StatusBar barStyle="light-content" backgroundColor="#0d2137" />

        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Create Account</Text>
        </View>

        <View style={styles.card}>
          {/* Personal Info */}
          <Text style={styles.sectionTitle}>👤 Personal Information</Text>

          <Text style={styles.label}>Full Name *</Text>
          <TextInput style={styles.input} value={form.name} onChangeText={v => update('name', v)} placeholder="Karan Shinde" placeholderTextColor="#aaa" />

          <Text style={styles.label}>Email *</Text>
          <TextInput style={styles.input} value={form.email} onChangeText={v => update('email', v)} placeholder="karan@example.com" placeholderTextColor="#aaa" keyboardType="email-address" autoCapitalize="none" />

          <Text style={styles.label}>Password *</Text>
          <TextInput style={styles.input} value={form.password} onChangeText={v => update('password', v)} placeholder="Min 6 characters" placeholderTextColor="#aaa" secureTextEntry />

          <Text style={styles.label}>Confirm Password *</Text>
          <TextInput style={styles.input} value={form.confirmPassword} onChangeText={v => update('confirmPassword', v)} placeholder="Repeat password" placeholderTextColor="#aaa" secureTextEntry />

          <Text style={styles.label}>Age *</Text>
          <TextInput style={styles.input} value={form.age} onChangeText={v => update('age', v)} placeholder="27" placeholderTextColor="#aaa" keyboardType="numeric" />

          {/* Health Profile */}
          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>🏥 Health Profile</Text>
          {HEALTH_OPTIONS.map(opt => (
            <TouchableOpacity
              key={opt.value}
              style={[styles.healthOption, form.healthCondition === opt.value && styles.healthOptionActive]}
              onPress={() => update('healthCondition', opt.value)}>
              <Text style={styles.healthEmoji}>{opt.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.healthLabel, form.healthCondition === opt.value && { color: '#0d2137', fontWeight: '700' }]}>{opt.label}</Text>
                <Text style={styles.healthDesc}>{opt.desc}</Text>
              </View>
              {form.healthCondition === opt.value && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>
          ))}

          {/* Emergency Contact */}
          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>🆘 Emergency Contact</Text>
          <Text style={styles.label}>Contact Name</Text>
          <TextInput style={styles.input} value={form.emergencyContactName} onChangeText={v => update('emergencyContactName', v)} placeholder="Rahul Shinde" placeholderTextColor="#aaa" />

          <Text style={styles.label}>Contact Phone</Text>
          <TextInput style={styles.input} value={form.emergencyContactPhone} onChangeText={v => update('emergencyContactPhone', v)} placeholder="+91 9876543210" placeholderTextColor="#aaa" keyboardType="phone-pad" />

          {/* Location */}
          <Text style={[styles.sectionTitle, { marginTop: 20 }]}>📍 Location</Text>
          <TouchableOpacity style={styles.locationBtn} onPress={handleGetLocation} disabled={locationLoading}>
            {locationLoading ? (
              <ActivityIndicator color="#0d2137" />
            ) : (
              <Text style={styles.locationBtnText}>
                {locationFetched ? '✅ Location Captured' : '📡 Get My Location (GPS)'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Register Button */}
          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleRegister}
            disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.btnText}>Create Account</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.linkRow} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.linkText}>
              Already have an account? <Text style={styles.linkHighlight}>Login</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0d2137',
    padding: 20,
    paddingTop: 50,
  },
  headerRow: {
    marginBottom: 20,
  },
  backBtn: {
    marginBottom: 8,
  },
  backText: {
    color: '#4fc3f7',
    fontSize: 15,
    fontWeight: '600',
  },
  title: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 20,
    elevation: 6,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0d2137',
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#555',
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#dde3ea',
    borderRadius: 10,
    padding: 11,
    fontSize: 14,
    color: '#222',
    backgroundColor: '#f8fafc',
  },
  healthOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e5e5',
    marginBottom: 8,
    backgroundColor: '#f8fafc',
  },
  healthOptionActive: {
    borderColor: '#0d2137',
    backgroundColor: '#e8f4fd',
  },
  healthEmoji: { fontSize: 22, marginRight: 10 },
  healthLabel: { fontSize: 14, color: '#444', fontWeight: '600' },
  healthDesc: { fontSize: 12, color: '#888', marginTop: 2 },
  checkmark: { fontSize: 18, color: '#0d2137', fontWeight: '700' },
  locationBtn: {
    borderWidth: 1.5,
    borderColor: '#0d2137',
    borderStyle: 'dashed',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  locationBtnText: {
    color: '#0d2137',
    fontWeight: '600',
    fontSize: 14,
  },
  btn: {
    backgroundColor: '#0d2137',
    borderRadius: 12,
    padding: 15,
    alignItems: 'center',
    marginTop: 24,
  },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  linkRow: { marginTop: 14, alignItems: 'center' },
  linkText: { color: '#666', fontSize: 13 },
  linkHighlight: { color: '#0d2137', fontWeight: '700' },
});

export default RegisterScreen;
