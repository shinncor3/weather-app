export function describeWeather(code, isDay = true) {
  if (code === 0) return { label: 'Clear sky', icon: isDay ? '☀' : '☾' };
  if ([1, 2, 3].includes(code)) return { label: ['Mostly clear', 'Partly cloudy', 'Overcast'][code - 1], icon: '☁' };
  if ([45, 48].includes(code)) return { label: 'Foggy', icon: '≋' };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Drizzle', icon: '☂' };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Rain', icon: '☂' };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', icon: '❄' };
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorms', icon: 'ϟ' };
  return { label: 'Conditions unavailable', icon: '✳' };
}

export function locationLabel(place) {
  return [place.name, place.admin1, place.country].filter(Boolean).filter((part, index, parts) => parts.indexOf(part) === index).join(', ');
}

export function dayLabel(date, index) {
  if (index === 0) return 'Today';
  if (index === 1) return 'Tomorrow';
  return new Intl.DateTimeFormat('en', { weekday: 'long', timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}

async function getJSON(url, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`Weather service returned ${response.status}`);
  return response.json();
}

export async function searchLocations(query, signal) {
  const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
  url.search = new URLSearchParams({ name: query, count: '6', language: 'en', format: 'json' });
  const data = await getJSON(url, signal);
  return data.results || [];
}

export async function getForecast(place, unit, signal) {
  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: place.latitude, longitude: place.longitude, timezone: 'auto', forecast_days: '5',
    temperature_unit: unit, wind_speed_unit: unit === 'fahrenheit' ? 'mph' : 'kmh',
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min'
  });
  const data = await getJSON(url, signal);
  if (!data.current || !data.daily || !Array.isArray(data.daily.time)) throw new Error('Incomplete forecast');
  return data;
}
