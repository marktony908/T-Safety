import React, { useState, useEffect } from 'react';
import { Cloud, Sun, CloudRain, Wind, AlertTriangle, CloudLightning, CloudSnow } from 'lucide-react';
import ApiService from '../utils/api';

const WeatherWidget = ({ user, onWeatherUpdate }) => {
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchWeather = async () => {
            try {
                if (!navigator.geolocation) {
                    throw new Error('Geolocation is not supported');
                }

                navigator.geolocation.getCurrentPosition(
                    async (position) => {
                        try {
                            const { latitude, longitude } = position.coords;
                            const data = await ApiService.getWeather(latitude, longitude);
                            setWeather(data.current_weather);
                            if (onWeatherUpdate) onWeatherUpdate(data.current_weather);
                        } catch (err) {
                            console.error('Error fetching weather:', err);
                            setError('Failed to load weather');
                        } finally {
                            setLoading(false);
                        }
                    },
                    (err) => {
                        console.error('Geolocation error:', err);
                        setError('Location access denied');
                        setLoading(false);
                    }
                );
            } catch (err) {
                setError(err.message);
                setLoading(false);
            }
        };

        fetchWeather();
        // Refresh every 30 mins
        const interval = setInterval(fetchWeather, 30 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="bg-slate-800/30 backdrop-blur-lg p-4 rounded-3xl border border-slate-700/50 animate-pulse h-32">
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-slate-800/30 backdrop-blur-lg p-4 rounded-3xl border border-red-500/20 text-red-400 text-sm">
                {error}
            </div>
        );
    }

    if (!weather) return null;

    // Determine icon and alert level based on weather code
    const getWeatherConfig = (code) => {
        if (code <= 3) return { icon: <Sun className="h-6 w-6 text-yellow-400" />, level: 'safe', label: 'Clear' };
        if (code <= 48) return { icon: <Cloud className="h-6 w-6 text-slate-400" />, level: 'info', label: 'Foggy' };
        if (code <= 55) return { icon: <CloudRain className="h-6 w-6 text-blue-400" />, level: 'info', label: 'Drizzle' };
        if (code <= 69) return { icon: <CloudRain className="h-6 w-6 text-blue-500" />, level: 'warning', label: 'Rainy' };
        if (code <= 79) return { icon: <CloudSnow className="h-6 w-6 text-cyan-200" />, level: 'warning', label: 'Snowy' };
        if (code <= 82) return { icon: <CloudRain className="h-6 w-6 text-blue-600" />, level: 'warning', label: 'Heavy Rain' };
        if (code <= 99) return { icon: <CloudLightning className="h-6 w-6 text-purple-400" />, level: 'danger', label: 'Storm' };
        return { icon: <Cloud className="h-6 w-6 text-gray-400" />, level: 'info', label: 'Cloudy' };
    };

    const config = getWeatherConfig(weather.weathercode);
    const isCritical = config.level === 'warning' || config.level === 'danger';

    return (
        <div className={`p-4 rounded-3xl border transition-all duration-500 ${isCritical
            ? 'bg-red-500/10 border-red-500/30 shadow-lg shadow-red-500/5'
            : 'bg-slate-800/30 border-slate-700/50'
            }`}>
            <div className="flex items-center justify-between mb-3">
                <div className="flex items-center space-x-2">
                    {config.icon}
                    <span className="text-white font-bold tracking-tight">{weather.temperature}°C</span>
                </div>
                {isCritical && (
                    <div className="bg-red-500 text-white text-[10px] px-2 py-0.5 rounded-full font-black animate-pulse uppercase">
                        Alert
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between">
                <div>
                    <div className="text-xs text-slate-400 font-medium uppercase tracking-wider">{config.label}</div>
                    <div className="flex items-center text-[10px] text-slate-500 mt-0.5">
                        <Wind className="h-2.5 w-2.5 mr-1" />
                        {weather.windspeed} km/h
                    </div>
                </div>
                {isCritical ? (
                    <AlertTriangle className="h-4 w-4 text-red-400" />
                ) : (
                    <div className="text-[10px] text-emerald-400 font-bold">OPTIMAL</div>
                )}
            </div>
        </div>
    );
};

export default WeatherWidget;
