// Change this to your machine's IP when testing on device
// For Android emulator: 10.0.2.2
// For iOS simulator: localhost
// For real device: your local IP e.g. 192.168.1.10

const DEV_IP = '10.141.135.169'; // Android emulator default

export const API_CONFIG = {
  BACKEND_URL: `http://${DEV_IP}:5000`,
  FLASK_URL: `http://${DEV_IP}:5001`,
};

export default API_CONFIG;
