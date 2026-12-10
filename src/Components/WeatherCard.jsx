import React, { useEffect, useState, useCallback, useRef } from 'react';
import { CloudSun, Droplets, Wind, Thermometer, RefreshCw, AlertTriangle, AlertCircle, MapPin } from 'lucide-react';
import { fetchWeather } from '../utils/weatherService';

const REFRESH_MS = 15 * 60 * 1000;

const severityStyles = {
  danger: 'bg-red-500/10 border-red-500/30 text-red-300',
  warning: 'bg-orange-500/10 border-orange-500/30 text-orange-300',
  info: 'bg-blue-500/10 border-blue-500/30 text-blue-300',
};

const parseLocation = (location) => {
  if (!location) return null;
  const [lat, lng] = location.split(',').map(Number);
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;
};

const dayLabel = (isoDate, index) => {
  if (index === 0) return 'Today';
  // Parse as local date parts to avoid UTC off-by-one issues
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: 'short' });
};

/**
 * Props:
 *  - location: "lat,lng" string (same format Dashboard already uses)
 *  - onWeatherLoaded(weather): optional, lets the parent react (e.g. log alerts)
 */
const WeatherCard = ({ location, onWeatherLoaded }) => {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Keep the latest callback in a ref so a new function identity from the
  // parent never retriggers fetching.
  const onLoadedRef = useRef(onWeatherLoaded);
  useEffect(() => {
    onLoadedRef.current = onWeatherLoaded;
  }, [onWeatherLoaded]);

  const coords = parseLocation(location);
  const lat = coords?.lat;
  const lng = coords?.lng;

  const load = useCallback(async () => {
    if (lat === undefined || lng === undefined) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchWeather(lat, lng);
      setWeather(data);
      onLoadedRef.current?.(data);
    } catch (err) {
      setError(err.message || 'Failed to load weather');
    } finally {
      setLoading(false);
    }
  }, [lat, lng]);

  useEffect(() => {
    load();
    const id = setInterval(load, REFRESH_MS);
    return () => clearInterval(id);
  }, [load]);

  return (
    <div className="bg-slate-800/30 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-white flex items-center">
          <CloudSun className="h-7 w-7 mr-3 text-emerald-400" />
          Weather
        </h2>
        {coords && (
          <button
            onClick={load}
            disabled={loading}
            aria-label="Refresh weather"
            className="text-slate-400 hover:text-emerald-400 p-2 rounded-lg hover:bg-slate-600/30 transition-all duration-200 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        )}
      </div>

      {!coords && (
        <div className="text-center py-8">
          <MapPin className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <p className="text-slate-400 text-sm">
            Allow location access to see weather conditions where you are.
          </p>
        </div>
      )}

      {coords && loading && !weather && (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-400"></div>
        </div>
      )}

      {coords && error && (
        <div className="flex items-start p-4 rounded-xl bg-red-500/10 border border-red-500/20">
          <AlertCircle className="h-5 w-5 text-red-400 mr-3 mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-red-300 text-sm font-medium">{error}</p>
            <button onClick={load} className="text-slate-300 hover:text-white text-xs underline mt-1">
              Try again
            </button>
          </div>
        </div>
      )}

      {coords && weather && (
        <>
          {/* Current conditions */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <span className="text-5xl mr-4" aria-hidden="true">{weather.current.icon}</span>
              <div>
                <p className="text-white text-4xl font-bold">
                  {Math.round(weather.current.temperature)}{weather.units.temperature}
                </p>
                <p className="text-slate-300 text-sm">{weather.current.label}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-6">
            <div className="p-3 bg-slate-700/20 rounded-xl text-center">
              <Thermometer className="h-4 w-4 text-orange-400 mx-auto mb-1" />
              <p className="text-white text-sm font-medium">
                {Math.round(weather.current.apparentTemperature)}{weather.units.temperature}
              </p>
              <p className="text-slate-400 text-xs">Feels like</p>
            </div>
            <div className="p-3 bg-slate-700/20 rounded-xl text-center">
              <Droplets className="h-4 w-4 text-cyan-400 mx-auto mb-1" />
              <p className="text-white text-sm font-medium">{weather.current.humidity}%</p>
              <p className="text-slate-400 text-xs">Humidity</p>
            </div>
            <div className="p-3 bg-slate-700/20 rounded-xl text-center">
              <Wind className="h-4 w-4 text-emerald-400 mx-auto mb-1" />
              <p className="text-white text-sm font-medium">
                {Math.round(weather.current.windSpeed)} {weather.units.wind}
              </p>
              <p className="text-slate-400 text-xs">Wind</p>
            </div>
          </div>

          {/* Safety alerts */}
          {weather.alerts.length > 0 ? (
            <div className="space-y-2 mb-6">
              {weather.alerts.map((alert) => (
                <div
                  key={alert.title}
                  className={`flex items-start p-3 rounded-xl border ${severityStyles[alert.severity]}`}
                >
                  <AlertTriangle className="h-4 w-4 mr-3 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-semibold">{alert.title}</p>
                    <p className="text-xs opacity-90">{alert.message}</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mb-6 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <p className="text-emerald-300 text-sm">No weather hazards right now.</p>
            </div>
          )}

          {/* 5-day forecast */}
          <div className="grid grid-cols-5 gap-2">
            {weather.daily.map((day, i) => (
              <div key={day.date} className="p-2 bg-slate-700/20 rounded-xl text-center">
                <p className="text-slate-400 text-xs mb-1">{dayLabel(day.date, i)}</p>
                <p className="text-xl" aria-hidden="true" title={day.label}>{day.icon}</p>
                <p className="text-white text-xs font-medium mt-1">{Math.round(day.max)}°</p>
                <p className="text-slate-500 text-xs">{Math.round(day.min)}°</p>
                {day.precipitationChance > 0 && (
                  <p className="text-cyan-400 text-[10px] mt-1">{day.precipitationChance}%</p>
                )}
              </div>
            ))}
          </div>

          <p className="text-slate-500 text-[10px] mt-4 text-right">
            Data by{' '}
            <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline hover:text-slate-300">
              Open-Meteo
            </a>
          </p>
        </>
      )}
    </div>
  );
};

export default React.memo(WeatherCard);
