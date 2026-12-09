import test from 'node:test';
import assert from 'node:assert/strict';
import { dayLabel, describeWeather, getForecast, locationLabel, searchLocations } from './weather.js';

test('describes weather codes, including night and unknown conditions', () => {
  assert.deepEqual(describeWeather(0, false), { label: 'Clear sky', icon: '☾' });
  assert.equal(describeWeather(95).label, 'Thunderstorms');
  assert.equal(describeWeather(123).label, 'Conditions unavailable');
});

test('formats locations and calendar days without local timezone shifts', () => {
  assert.equal(locationLabel({ name: 'London', admin1: 'England', country: 'United Kingdom' }), 'London, England, United Kingdom');
  assert.equal(locationLabel({ name: 'Singapore', country: 'Singapore' }), 'Singapore');
  assert.equal(dayLabel('2026-12-09', 0), 'Today');
  assert.equal(dayLabel('2026-12-11', 2), 'Friday');
});

test('search encodes the query and returns matches or an empty list', async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async (url) => {
    assert.equal(url.searchParams.get('name'), 'São Paulo');
    return { ok: true, json: async () => ({}) };
  };
  assert.deepEqual(await searchLocations('São Paulo'), []);
});

test('forecast requests appropriate units and handles service errors', async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  globalThis.fetch = async (url) => {
    assert.equal(url.searchParams.get('temperature_unit'), 'fahrenheit');
    assert.equal(url.searchParams.get('wind_speed_unit'), 'mph');
    assert.equal(url.searchParams.get('timezone'), 'auto');
    return { ok: true, json: async () => ({ current: {}, daily: { time: [] } }) };
  };
  await getForecast({ latitude: 1, longitude: 2 }, 'fahrenheit');
  globalThis.fetch = async () => ({ ok: false, status: 503 });
  await assert.rejects(getForecast({ latitude: 1, longitude: 2 }, 'celsius'), /503/);
  globalThis.fetch = async () => ({ ok: true, json: async () => ({}) });
  await assert.rejects(getForecast({ latitude: 1, longitude: 2 }, 'celsius'), /Incomplete/);
});
