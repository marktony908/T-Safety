// Weather service built on Open-Meteo (https://open-meteo.com).
// No API key is required, so nothing secret ships in the frontend bundle.
// Open-Meteo's free tier is for non-commercial use; if T-Safety is a paid
// product, review their commercial terms or switch provider (only this file changes).

const BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const CACHE_TTL_MS = 10 * 60 * 1000; // weather doesn't change by the second
const REQUEST_TIMEOUT_MS = 8000;

const cache = new Map();

// WMO weather interpretation codes -> label + emoji
const WEATHER_CODES = {
  0: ['Clear sky', '☀️'],
  1: ['Mainly clear', '🌤️'],
  2: ['Partly cloudy', '⛅'],
  3: ['Overcast', '☁️'],
  45: ['Fog', '🌫️'],
  48: ['Freezing fog', '🌫️'],
  51: ['Light drizzle', '🌦️'],
  53: ['Drizzle', '🌦️'],
  55: ['Heavy drizzle', '🌧️'],
  56: ['Freezing drizzle', '🌧️'],
  57: ['Heavy freezing drizzle', '🌧️'],
  61: ['Light rain', '🌦️'],
  63: ['Rain', '🌧️'],
  65: ['Heavy rain', '🌧️'],
  66: ['Freezing rain', '🌧️'],
  67: ['Heavy freezing rain', '🌧️'],
  71: ['Light snow', '🌨️'],
  73: ['Snow', '🌨️'],
  75: ['Heavy snow', '❄️'],
  77: ['Snow grains', '🌨️'],
  80: ['Light showers', '🌦️'],
  81: ['Showers', '🌧️'],
  82: ['Violent showers', '⛈️'],
  85: ['Snow showers', '🌨️'],
  86: ['Heavy snow showers', '❄️'],
  95: ['Thunderstorm', '⛈️'],
  96: ['Thunderstorm with hail', '⛈️'],
  99: ['Severe thunderstorm with hail', '⛈️'],
};

export const describeWeatherCode = (code) => {
  const [label, icon] = WEATHER_CODES[code] || ['Unknown', '🌡️'];
  return { label, icon };
};

/**
 * Turn raw weather values into safety alerts.
 * severity: 'danger' | 'warning' | 'info'
 */
export const getSafetyAlerts = (current, today) => {
  const alerts = [];
  const code = current.weatherCode;

  if ([95, 96, 99].includes(code)) {
    alerts.push({
      severity: 'danger',
      title: 'Thunderstorm',
      message: 'Stay indoors and away from open areas, tall trees and water.',
    });
  }
  if ([65, 67, 82].includes(code) || (today?.precipitationSum ?? 0) >= 50) {
    alerts.push({
      severity: 'warning',
      title: 'Heavy rain',
      message: 'Flooding and slippery roads are possible. Take extra care when travelling.',
    });
  }
  if ([45, 48].includes(code)) {
    alerts.push({
      severity: 'warning',
      title: 'Low visibility',
      message: 'Fog reduces visibility. Drive slowly and use low-beam headlights.',
    });
  }
  if (current.windSpeed >= 50 || current.windGusts >= 70) {
    alerts.push({
      severity: 'danger',
      title: 'Strong winds',
      message: 'Secure loose items and avoid travel if possible.',
    });
  } else if (current.windSpeed >= 30) {
    alerts.push({
      severity: 'warning',
      title: 'Windy conditions',
      message: 'Gusty conditions may affect travel, especially for motorbikes.',
    });
  }
  if (current.apparentTemperature >= 38) {
    alerts.push({
      severity: 'danger',
      title: 'Extreme heat',
      message: 'Avoid prolonged sun exposure and drink plenty of water.',
    });
  } else if (current.apparentTemperature >= 33) {
    alerts.push({
      severity: 'warning',
      title: 'Hot weather',
      message: 'Stay hydrated and limit time in direct sun.',
    });
  }
  if (current.temperature <= 0) {
    alerts.push({
      severity: 'warning',
      title: 'Freezing temperatures',
      message: 'Watch for ice on roads and dress warmly.',
    });
  }
  if ((today?.uvIndexMax ?? 0) >= 8) {
    alerts.push({
      severity: 'warning',
      title: 'High UV index',
      message: `UV index up to ${Math.round(today.uvIndexMax)} today. Use sun protection.`,
    });
  }

  return alerts;
};

const fetchWithTimeout = async (url) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Fetch current weather + 5-day forecast for a coordinate.
 * Returns a normalised object so components never touch the raw API shape.
 */
export const fetchWeather = async (lat, lng) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error('Invalid coordinates');
  }

  // Round to ~1km so tiny GPS movements reuse the cache
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < CACHE_TTL_MS) return hit.data;

  const params = new URLSearchParams({
    latitude: lat,
    longitude: lng,
    current:
      'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,is_day',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max',
    timezone: 'auto', // times come back in the location's local time
    forecast_days: '5',
    wind_speed_unit: 'kmh',
  });

  let res;
  try {
    res = await fetchWithTimeout(`${BASE_URL}?${params}`);
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Weather request timed out');
    throw new Error('Could not reach the weather service');
  }
  if (!res.ok) throw new Error(`Weather service error (${res.status})`);

  const raw = await res.json();
  if (!raw.current || !raw.daily) throw new Error('Unexpected weather response');

  const current = {
    temperature: raw.current.temperature_2m,
    apparentTemperature: raw.current.apparent_temperature,
    humidity: raw.current.relative_humidity_2m,
    weatherCode: raw.current.weather_code,
    windSpeed: raw.current.wind_speed_10m,
    windGusts: raw.current.wind_gusts_10m,
    isDay: raw.current.is_day === 1,
    ...describeWeatherCode(raw.current.weather_code),
  };

  const daily = raw.daily.time.map((date, i) => ({
    date,
    weatherCode: raw.daily.weather_code[i],
    max: raw.daily.temperature_2m_max[i],
    min: raw.daily.temperature_2m_min[i],
    precipitationSum: raw.daily.precipitation_sum[i],
    precipitationChance: raw.daily.precipitation_probability_max[i],
    uvIndexMax: raw.daily.uv_index_max[i],
    ...describeWeatherCode(raw.daily.weather_code[i]),
  }));

  const data = {
    current,
    daily,
    alerts: getSafetyAlerts(current, daily[0]),
    units: { temperature: '°C', wind: 'km/h' },
    fetchedAt: new Date().toISOString(),
  };

  cache.set(key, { time: Date.now(), data });
  return data;
};
