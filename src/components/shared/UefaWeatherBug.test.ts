import assert from 'node:assert/strict';
import test from 'node:test';
import {
  celsiusToFahrenheit,
  formatLocalKickoffLabel,
  getWeekdayFromIsoDate,
  inferUefaWeatherIcon,
} from './UefaWeatherBug';

test('celsiusToFahrenheit converts standard UEFA matchday temperatures accurately', () => {
  assert.equal(celsiusToFahrenheit(17), 63);
  assert.equal(celsiusToFahrenheit(0), 32);
  assert.equal(celsiusToFahrenheit(20), 68);
});

test('getWeekdayFromIsoDate derives deterministic UTC weekday labels', () => {
  assert.equal(getWeekdayFromIsoDate('2026-09-26'), 'Saturday');
  assert.equal(getWeekdayFromIsoDate('2026-09-24'), 'Thursday');
});

test('formatLocalKickoffLabel maps UTC kickoffs to European country local time', () => {
  assert.equal(formatLocalKickoffLabel('19:45', 'England'), '7:45 P.M. LOCAL');
  assert.equal(formatLocalKickoffLabel('19:45', 'Germany'), '8:45 P.M. LOCAL');
  assert.equal(formatLocalKickoffLabel('19:45', 'Ukraine'), '9:45 P.M. LOCAL');
  assert.equal(formatLocalKickoffLabel('17:45', 'Ukraine'), '7:45 P.M. LOCAL');
});

test('inferUefaWeatherIcon resolves broadcast weather conditions cleanly', () => {
  assert.equal(inferUefaWeatherIcon('Partly Cloudy'), 'partly-cloudy');
  assert.equal(inferUefaWeatherIcon('Heavy Rain'), 'rain');
  assert.equal(inferUefaWeatherIcon('Light Snow / Sleet'), 'snow');
  assert.equal(inferUefaWeatherIcon('Dense Fog'), 'fog');
  assert.equal(inferUefaWeatherIcon('Strong Gusts'), 'wind');
  assert.equal(inferUefaWeatherIcon('Thunderstorm'), 'storm');
});
