# WeatherNow — Real-Time Weather & Forecast Web App

A responsive React weather dashboard based on the WeatherNow project listed in your resume.

## Features
- Current weather: temperature, feels-like, humidity, wind speed and conditions
- 5-day forecast
- City search with autocomplete suggestions
- Celsius / Fahrenheit toggle
- Use current location (browser permission required)
- Loading states, invalid-city messages and recent search history (LocalStorage)
- Uses the free Open-Meteo APIs; no API key is required

## Requirements
- Node.js 18 or newer
- VS Code
- Internet connection (weather and geocoding data come from Open-Meteo)

## Run in VS Code
1. Extract `WeatherNow.zip`.
2. Open the extracted `WeatherNow` folder in VS Code.
3. Open Terminal → New Terminal.
4. Run:
   ```bash
   npm install
   npm run dev
   ```
5. Open the local URL printed by Vite (usually http://localhost:5173).

## API information
- Geocoding: https://geocoding-api.open-meteo.com/
- Current and forecast weather: https://api.open-meteo.com/

No backend or database is needed for this frontend-focused project. Recent searches are stored in the browser's LocalStorage.

## Note
This is an educational project. Weather data depends on internet connectivity and the availability of the public API.
