export function getAqiColor(aqi) {
  if (aqi <= 50) return '#00e400';
  if (aqi <= 100) return '#ffff00';
  if (aqi <= 150) return '#ff7e00';
  if (aqi <= 200) return '#ff0000';
  if (aqi <= 300) return '#8f3f97';
  return '#7e0023';
}

export function getAqiLabel(aqi) {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

export function getAqiEmoji(aqi) {
  if (aqi <= 50) return '😊';
  if (aqi <= 100) return '😐';
  if (aqi <= 150) return '😷';
  if (aqi <= 200) return '🤢';
  if (aqi <= 300) return '🤮';
  return '☠️';
}

export function getAlertMessage(aqi, healthCondition) {
  const label = getAqiLabel(aqi);
  if (aqi <= 50) return `${label}: Air quality is satisfactory. Enjoy your day!`;
  if (aqi <= 100) return `${label}: Air quality is acceptable. Sensitive groups should be cautious.`;
  if (aqi <= 150) return `${label}: Sensitive groups should limit outdoor exertion.`;
  if (aqi <= 200) {
    if (healthCondition === 'asthma') return `UNHEALTHY: Limit time outdoors, wear mask if going out`;
    return `UNHEALTHY: Limit time outdoors, wear mask if going out`;
  }
  if (aqi <= 300) return `VERY UNHEALTHY: Avoid outdoor activities. Stay indoors.`;
  return `HAZARDOUS: Do NOT go outdoors. Emergency conditions.`;
}

export function formatTime(isoString) {
  if (!isoString) return '--';
  const d = new Date(isoString);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
