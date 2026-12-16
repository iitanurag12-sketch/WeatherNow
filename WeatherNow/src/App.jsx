import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, MapPin, LocateFixed, Wind, Droplets, Thermometer,
  Sunrise, Sunset, Eye, Gauge, CloudSun, Cloud, Sun, CloudRain,
  CloudSnow, CloudLightning, CloudFog, Moon, Clock, X, LoaderCircle
} from 'lucide-react';

const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER = 'https://api.open-meteo.com/v1/forecast';

function weatherInfo(code, isDay = 1) {
  if (code === 0) return { label: 'Clear sky', icon: isDay ? Sun : Moon };
  if ([1, 2].includes(code)) return { label: code === 1 ? 'Mainly clear' : 'Partly cloudy', icon: isDay ? CloudSun : Cloud };
  if (code === 3) return { label: 'Overcast', icon: Cloud };
  if ([45, 48].includes(code)) return { label: 'Foggy', icon: CloudFog };
  if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Drizzle', icon: CloudRain };
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Rain', icon: CloudRain };
  if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Snow', icon: CloudSnow };
  if ([95, 96, 99].includes(code)) return { label: 'Thunderstorm', icon: CloudLightning };
  return { label: 'Weather conditions', icon: CloudSun };
}

const dayName = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' });
const fullDate = date => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

export default function App() {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [place, setPlace] = useState({ name: 'New Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.2090 });
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [unit, setUnit] = useState('C');
  const [recent, setRecent] = useState(() => JSON.parse(localStorage.getItem('weathernow_recent') || '[]'));
  const [now, setNow] = useState(new Date());
  const searchRef = useRef(null);
  const debounceRef = useRef(null);

  const temp = value => value == null ? '--' : Math.round(unit === 'C' ? value : value * 9 / 5 + 32);
  const speed = value => value == null ? '--' : Math.round(value * 10) / 10;

  async function loadWeather(location) {
    setLoading(true); setError(''); setPlace(location);
    try {
      const url = `${WEATHER}?latitude=${location.latitude}&longitude=${location.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m,surface_pressure&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=5`;
      const response = await fetch(url);
      if (!response.ok) throw new Error('Weather service is temporarily unavailable.');
      const data = await response.json();
      setWeather(data);
      const label = location.name;
      const updated = [location, ...JSON.parse(localStorage.getItem('weathernow_recent') || '[]').filter(x => x.name.toLowerCase() !== label.toLowerCase())].slice(0, 5);
      setRecent(updated);
      localStorage.setItem('weathernow_recent', JSON.stringify(updated));
    } catch (e) {
      setError(e.message || 'Unable to load weather. Check your internet connection.');
    } finally { setLoading(false); }
  }

  useEffect(() => { loadWeather(place); }, []);
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) { setSuggestions([]); return; }
    debounceRef.current = setTimeout(async () => {
      setSearching(true);
      try {
        const response = await fetch(`${GEO}?name=${encodeURIComponent(query.trim())}&count=6&language=en&format=json`);
        const data = await response.json();
        setSuggestions(data.results || []);
      } catch { setSuggestions([]); }
      finally { setSearching(false); }
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [query]);

  function chooseLocation(location) {
    const selected = {
      name: location.name,
      admin1: location.admin1 || '',
      country: location.country || '',
      latitude: location.latitude,
      longitude: location.longitude
    };
    setQuery(''); setSuggestions([]); loadWeather(selected);
  }

  function searchSubmit(e) {
    e.preventDefault();
    if (suggestions.length) chooseLocation(suggestions[0]);
    else if (query.trim().length >= 2) setError('City not found. Choose a suggestion or check the spelling.');
  }

  function useLocation() {
    setError('');
    if (!navigator.geolocation) { setError('Location is not supported by this browser.'); return; }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const { latitude, longitude } = pos.coords;
        const response = await fetch(`${GEO}?name=${latitude},${longitude}&count=1&language=en&format=json`);
        const data = await response.json();
        const result = data.results?.[0];
        loadWeather(result ? { name: result.name, admin1: result.admin1 || '', country: result.country || '', latitude, longitude } : { name: 'Your location', admin1: '', country: '', latitude, longitude });
      } catch {
        loadWeather({ name: 'Your location', admin1: '', country: '', latitude: pos.coords.latitude, longitude: pos.coords.longitude });
      }
    }, () => { setLoading(false); setError('Location permission was denied. You can search for a city instead.'); }, { timeout: 10000 });
  }

  const current = weather?.current;
  const daily = weather?.daily;
  const currentInfo = current ? weatherInfo(current.weather_code, current.is_day) : weatherInfo(0);
  const CurrentIcon = currentInfo.icon;
  const localTime = weather?.timezone ? now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: weather.timezone }) : now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const localDate = weather?.timezone ? now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: weather.timezone }) : now.toLocaleDateString();

  const forecast = useMemo(() => daily ? daily.time.map((date, i) => ({ date, code: daily.weather_code[i], max: daily.temperature_2m_max[i], min: daily.temperature_2m_min[i], sunrise: daily.sunrise[i], sunset: daily.sunset[i], uv: daily.uv_index_max[i] })) : [], [daily]);

  return <div className="shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e => e.preventDefault()}><span className="brand-icon"><CloudSun size={22}/></span>Weather<span>Now</span></a>
      <div className="top-meta"><span className="live-dot"></span> LIVE WEATHER <span className="top-divider">/</span> {localTime}</div>
      <button className="unit-toggle" onClick={() => setUnit(unit === 'C' ? 'F' : 'C')} aria-label="Toggle temperature unit">°{unit} <span>↔</span> °{unit === 'C' ? 'F' : 'C'}</button>
    </header>

    <main>
      <section className="intro">
        <div><p className="eyebrow">YOUR WEATHER, AT A GLANCE</p><h1>Forecast for<br/><em>every moment.</em></h1></div>
        <p className="intro-copy">A little clarity for whatever the day brings. Explore current conditions and the days ahead.</p>
      </section>

      <section className="search-area">
        <form className="search-box" onSubmit={searchSubmit}>
          <Search size={20}/><input ref={searchRef} value={query} onChange={e => setQuery(e.target.value)} placeholder="Search city, e.g. Patna, Mumbai, London..." aria-label="Search city"/>
          {searching && <LoaderCircle className="spin" size={18}/>}
          {query && <button type="button" className="clear" onClick={() => {setQuery('');setSuggestions([]);}}><X size={17}/></button>}
          <button className="search-btn" type="submit">Search</button>
          {suggestions.length > 0 && <div className="suggestions">{suggestions.map((s,i)=><button type="button" key={`${s.id || s.name}-${i}`} onClick={() => chooseLocation(s)}><MapPin size={16}/><span><b>{s.name}</b><small>{[s.admin1,s.country].filter(Boolean).join(', ')}</small></span></button>)}</div>}
        </form>
        <button className="location-btn" onClick={useLocation}><LocateFixed size={17}/> Use my location</button>
      </section>

      {error && <div className="error-banner">{error}<button onClick={() => setError('')}>Dismiss</button></div>}

      <section className="weather-layout">
        <div className="current-card">
          <div className="card-top"><div><span className="pill"><span className="live-dot"></span> CURRENT WEATHER</span><h2>{place.name}</h2><p className="place-line">{[place.admin1,place.country].filter(Boolean).join(', ')}</p></div><div className="date-line"><Clock size={14}/>{localDate}</div></div>
          {loading && !current ? <div className="loading"><LoaderCircle className="spin" size={28}/>Loading weather...</div> : current ? <>
            <div className="main-weather"><div className="temperature">{temp(current.temperature_2m)}<sup>°{unit}</sup></div><div className="condition"><CurrentIcon size={64} strokeWidth={1.35}/><span>{currentInfo.label}</span></div></div>
            <p className="feels">Feels like {temp(current.apparent_temperature)}°{unit}</p>
            <div className="current-stats">
              <div><span><Droplets size={17}/> Humidity</span><b>{current.relative_humidity_2m}%</b></div>
              <div><span><Wind size={17}/> Wind speed</span><b>{speed(current.wind_speed_10m)} km/h</b></div>
              <div><span><Thermometer size={17}/> Precipitation</span><b>{current.precipitation} mm</b></div>
              <div><span><Gauge size={17}/> Pressure</span><b>{Math.round(current.surface_pressure)} hPa</b></div>
            </div>
          </> : <div className="loading">Weather data is not available. Try another city.</div>}
          {loading && current && <div className="refreshing">Updating weather…</div>}
        </div>

        <aside className="side-card">
          <div className="side-heading"><div><p className="eyebrow">AT A GLANCE</p><h3>Today's details</h3></div><Eye size={20}/></div>
          {daily && <><div className="sun-row"><div className="sun-icon rise"><Sunrise size={22}/></div><div><small>Sunrise</small><b>{new Date(daily.sunrise[0]).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</b></div><div className="sun-icon set"><Sunset size={22}/></div><div><small>Sunset</small><b>{new Date(daily.sunset[0]).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}</b></div></div><div className="detail-line"><span>UV index</span><b>{daily.uv_index_max[0]} <small>{daily.uv_index_max[0] >= 8 ? 'Very high' : daily.uv_index_max[0] >= 6 ? 'High' : daily.uv_index_max[0] >= 3 ? 'Moderate' : 'Low'}</small></b></div></>}
          <div className="detail-line"><span>Local time</span><b>{localTime}</b></div>
          <div className="detail-line"><span>Coordinates</span><b>{place.latitude.toFixed(2)}°, {place.longitude.toFixed(2)}°</b></div>
          <div className="source-note">Weather data provided by Open-Meteo</div>
        </aside>
      </section>

      <section className="forecast-section">
        <div className="section-heading"><div><p className="eyebrow">PLAN AHEAD</p><h2>5-day forecast</h2></div><span>Next five days</span></div>
        <div className="forecast-grid">
          {forecast.map((day,i)=>{const info=weatherInfo(day.code);const Icon=info.icon;return <article className={`forecast-card ${i===0?'today':''}`} key={day.date}><div className="forecast-day">{i===0?'Today':dayName(day.date)}</div><small>{fullDate(day.date).split(',').slice(1).join(',').trim()}</small><Icon size={34} strokeWidth={1.5}/><span className="forecast-condition">{info.label}</span><div className="forecast-temps"><b>{temp(day.max)}°</b><span>{temp(day.min)}°</span></div></article>;})}
        </div>
      </section>

      {recent.length > 0 && <section className="recent-section"><div className="section-heading"><div><p className="eyebrow">QUICK ACCESS</p><h2>Recent searches</h2></div><button className="clear-history" onClick={()=>{setRecent([]);localStorage.removeItem('weathernow_recent');}}>Clear history</button></div><div className="recent-list">{recent.map((r,i)=><button key={`${r.name}-${i}`} onClick={()=>loadWeather(r)}><MapPin size={15}/>{r.name}<small>{r.country}</small></button>)}</div></section>}
      <footer><span>WeatherNow</span><span>Made for curious minds · Powered by Open-Meteo</span></footer>
    </main>
  </div>;
}
