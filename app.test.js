import test from 'node:test';
import assert from 'node:assert/strict';

class Element {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.dataset = {};
    this.attributes = {};
    this.hidden = false;
    this.classList = { toggle() {} };
  }
  addEventListener(type, callback) { this.listeners[type] = callback; }
  dispatch(type) { this.listeners[type]({ preventDefault() {} }); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  setAttribute(name, value) { this.attributes[name] = value; }
  querySelector(selector) { return this[selector]; }
}

test('search, location selection, forecast, units, empty and error states', async () => {
  const ids = ['search-form', 'search', 'status', 'results', 'forecast', 'location-list', 'place-name', 'place-detail', 'temperature', 'condition', 'feels-like', 'weather-art', 'humidity', 'wind', 'local-time', 'daily-list'];
  const elements = Object.fromEntries(ids.map((id) => [`#${id}`, new Element()]));
  elements['#status'].h2 = new Element();
  elements['#status'].p = new Element();
  elements['#forecast'].hidden = true;
  const celsius = new Element();
  celsius.dataset.unit = 'celsius';
  const fahrenheit = new Element();
  fahrenheit.dataset.unit = 'fahrenheit';
  globalThis.document = {
    querySelector: (selector) => elements[selector],
    querySelectorAll: (selector) => selector === '[data-unit]' ? [celsius, fahrenheit] : [],
    createElement: () => new Element()
  };
  const place = { name: 'London', admin1: 'England', country: 'UK', latitude: 51.5, longitude: -0.1 };
  let mode = 'normal';
  globalThis.fetch = async (url) => {
    if (mode === 'error') throw new Error('offline');
    if (url.hostname.startsWith('geocoding')) return { ok: true, json: async () => mode === 'empty' ? {} : { results: [place] } };
    const fahrenheit = url.searchParams.get('temperature_unit') === 'fahrenheit';
    return { ok: true, json: async () => ({
      current: { temperature_2m: fahrenheit ? 68 : 20, apparent_temperature: fahrenheit ? 66 : 19, relative_humidity_2m: 50, wind_speed_10m: 10, time: '2026-12-09T12:00', is_day: 1, weather_code: 0 },
      current_units: { temperature_2m: fahrenheit ? '°F' : '°C', wind_speed_10m: fahrenheit ? 'mph' : 'km/h' },
      timezone_abbreviation: 'GMT',
      daily: { time: ['2026-12-09'], weather_code: [0], temperature_2m_max: [20], temperature_2m_min: [10] }
    }) };
  };
  await import('./app.js');
  const settle = () => new Promise((resolve) => setImmediate(resolve));
  elements['#search'].value = 'London';
  elements['#search-form'].dispatch('submit');
  assert.equal(elements['#status'].h2.textContent, 'Finding your place…');
  await settle();
  assert.equal(elements['#results'].hidden, false);
  assert.equal(elements['#location-list'].children[0].children[0].textContent, 'London, England, UK');
  elements['#location-list'].children[0].dispatch('click');
  await settle();
  assert.equal(elements['#forecast'].hidden, false);
  assert.equal(elements['#temperature'].textContent, '20°');
  assert.equal(elements['#daily-list'].children.length, 1);
  fahrenheit.dispatch('click');
  await settle();
  assert.equal(elements['#temperature'].textContent, '68°');
  assert.equal(fahrenheit.attributes['aria-pressed'], 'true');
  mode = 'empty';
  elements['#search-form'].dispatch('submit');
  await settle();
  assert.equal(elements['#status'].h2.textContent, 'No places found.');
  mode = 'error';
  const originalError = console.error;
  console.error = () => {};
  try {
    elements['#search-form'].dispatch('submit');
    await settle();
    assert.equal(elements['#status'].h2.textContent, 'Couldn’t find that place.');
  } finally {
    console.error = originalError;
  }
});
