# Afterglow

A small, playful weather app for checking the sky somewhere else. Search for a city, choose the right match, and see current conditions plus a five-day forecast.

[Open Afterglow](https://shinncor3.github.io/weather-app/)

## Run locally

The app is static HTML, CSS, and JavaScript. No API key or build step is required.

With Node.js 18 or newer installed, run `npm start` and open the local URL it prints. On Windows, use `npm.cmd start` if PowerShell blocks npm scripts. Alternatively, serve the folder with `python -m http.server 8000` and visit `http://localhost:8000`. An internet connection is needed for weather data and the optional web fonts.

Run the focused tests with `npm test` (Node.js 18 or newer).

## Learn from the code

- `weather.js` builds URLs, fetches JSON from Open-Meteo's geocoding and forecast APIs, and translates weather codes.
- `app.js` connects the interface to the API, renders location choices and forecasts, and handles empty, loading, and error states.
- `AbortController` prevents an older request from replacing a newer search or unit selection.
- Data is inserted as text rather than HTML, so location names are not interpreted as markup.

The weather service is provided by [Open-Meteo](https://open-meteo.com/). Forecasts depend on its availability and can change. Searches and forecast requests are sent directly from your browser to Open-Meteo; no account or API key is needed for non-commercial use. The current conditions are model-based and are not necessarily a live observation.

Built with help from GitHub Copilot.
