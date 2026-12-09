import { dayLabel, describeWeather, getForecast, locationLabel, searchLocations } from './weather.js';

const $ = (selector) => document.querySelector(selector);
const form = $('#search-form');
const input = $('#search');
const status = $('#status');
const results = $('#results');
const forecast = $('#forecast');
let unit = 'celsius';
let selectedPlace = null;
let controller;
let forecastLoading = false;

function beginRequest() {
  if (controller) controller.abort();
  controller = new AbortController();
  return controller;
}

function showStatus(kind, title, message) {
  results.hidden = true;
  forecast.hidden = true;
  status.hidden = false;
  status.className = `status ${kind}`;
  status.querySelector('h2').textContent = title;
  status.querySelector('p').textContent = message;
}

async function search(query) {
  forecastLoading = false;
  query = query.trim();
  if (query.length < 2) {
    beginRequest();
    showStatus('empty', 'A little more to go.', 'Enter at least two characters to search for a place.');
    return;
  }
  const request = beginRequest();
  showStatus('loading', 'Finding your place…', 'Looking up locations, one moment.');
  try {
    const places = await searchLocations(query, request.signal);
    if (request.signal.aborted) return;
    if (!places.length) {
      showStatus('empty', 'No places found.', 'Try another spelling or search for a nearby city.');
      return;
    }
    const list = $('#location-list');
    list.replaceChildren();
    places.forEach((place) => {
      const button = document.createElement('button');
      button.type = 'button';
      const name = document.createElement('span');
      name.textContent = locationLabel(place);
      const arrow = document.createElement('span');
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      button.append(name, arrow);
      button.addEventListener('click', () => loadForecast(place));
      list.append(button);
    });
    status.hidden = true;
    results.hidden = false;
  } catch (error) {
    if (request.signal.aborted) return;
    console.error('Location search failed:', error);
    showStatus('error', 'Couldn’t find that place.', 'The location service is unavailable. Check your connection and try again.');
  }
}

async function loadForecast(place) {
  selectedPlace = place;
  forecastLoading = true;
  const request = beginRequest();
  showStatus('loading', 'Checking the skies…', `Getting the forecast for ${locationLabel(place)}.`);
  try {
    const data = await getForecast(place, unit, request.signal);
    if (request.signal.aborted) return;
    renderForecast(place, data);
    forecastLoading = false;
    status.hidden = true;
    forecast.hidden = false;
  } catch (error) {
    if (request.signal.aborted) return;
    forecastLoading = false;
    console.error('Forecast request failed:', error);
    showStatus('error', 'The forecast didn’t come through.', 'Check your connection and search again to retry.');
  }
}

function renderForecast(place, data) {
  const current = data.current;
  const daily = data.daily;
  const weather = describeWeather(current.weather_code, current.is_day === 1);
  const degrees = data.current_units.temperature_2m;
  $('#place-name').textContent = place.name;
  $('#place-detail').textContent = [place.admin1, place.country].filter(Boolean).join(', ');
  $('#temperature').textContent = `${Math.round(current.temperature_2m)}°`;
  $('#condition').textContent = weather.label;
  $('#feels-like').textContent = `Feels like ${Math.round(current.apparent_temperature)}${degrees}`;
  $('#weather-art').textContent = weather.icon;
  $('#humidity').textContent = `${current.relative_humidity_2m}%`;
  $('#wind').textContent = `${Math.round(current.wind_speed_10m)} ${data.current_units.wind_speed_10m}`;
  $('#local-time').textContent = `${current.time.slice(11, 16)} · ${data.timezone_abbreviation}`;
  const list = $('#daily-list');
  list.replaceChildren();
  daily.time.forEach((date, index) => {
    const weather = describeWeather(daily.weather_code[index]);
    const row = document.createElement('div');
    row.className = 'day-row';
    const day = document.createElement('strong');
    day.textContent = dayLabel(date, index);
    const icon = document.createElement('span');
    icon.className = 'day-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = weather.icon;
    const condition = document.createElement('span');
    condition.className = 'day-condition';
    condition.textContent = weather.label;
    const temperatures = document.createElement('span');
    const high = document.createElement('strong');
    high.textContent = `${Math.round(daily.temperature_2m_max[index])}°`;
    const low = document.createElement('span');
    low.className = 'low';
    low.textContent = `${Math.round(daily.temperature_2m_min[index])}°`;
    temperatures.append(high, low);
    row.append(day, icon, condition, temperatures);
    list.append(row);
  });
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  search(input.value);
});
document.querySelectorAll('[data-place]').forEach((button) => button.addEventListener('click', () => {
  input.value = button.dataset.place;
  search(input.value);
}));
document.querySelectorAll('[data-unit]').forEach((button) => button.addEventListener('click', () => {
  if (unit === button.dataset.unit) return;
  unit = button.dataset.unit;
  document.querySelectorAll('[data-unit]').forEach((item) => {
    const active = item.dataset.unit === unit;
    item.classList.toggle('active', active);
    item.setAttribute('aria-pressed', String(active));
  });
  if (selectedPlace && (!forecast.hidden || forecastLoading)) loadForecast(selectedPlace);
}));
