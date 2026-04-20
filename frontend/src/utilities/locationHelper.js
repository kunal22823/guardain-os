import * as Location from 'expo-location';

export async function getCurrentLocation() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.warn('Location permission denied, using Mumbai fallback');
      return { lat: 19.076, lon: 72.8777 };
    }
    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      lat: loc.coords.latitude,
      lon: loc.coords.longitude,
    };
  } catch (error) {
    console.warn('Geolocation error:', error);
    return { lat: 19.076, lon: 72.8777 };
  }
}

export function watchLocation(callback, errorCallback) {
  let subscription;
  Location.watchPositionAsync(
    { accuracy: Location.Accuracy.Balanced, distanceInterval: 100 },
    (loc) => callback({ lat: loc.coords.latitude, lon: loc.coords.longitude })
  ).then((sub) => { subscription = sub; })
   .catch((err) => { if (errorCallback) errorCallback(err); });
  return { remove: () => { if (subscription) subscription.remove(); } };
}

export function clearWatch(watchObj) {
  if (watchObj && watchObj.remove) watchObj.remove();
}