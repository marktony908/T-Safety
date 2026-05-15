import requests
import time
from flask import current_app

class WeatherService:
    def __init__(self):
        self.cache = {}
        self.cache_ttl = 1800  # 30 minutes in seconds

    def get_weather(self, lat, lon):
        cache_key = f"{round(float(lat), 2)}_{round(float(lon), 2)}"
        
        # Check cache
        if cache_key in self.cache:
            data, timestamp = self.cache[cache_key]
            if time.time() - timestamp < self.cache_ttl:
                current_app.logger.info(f"Returning cached weather for {cache_key}")
                return data, 'cache'

        api_key = current_app.config.get('OPENWEATHER_API_KEY')
        
        if api_key:
            try:
                # OpenWeatherMap API
                url = f"https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={api_key}&units=metric"
                response = requests.get(url, timeout=5)
                if response.status_code == 200:
                    data = response.json()
                    result = {
                        'current_weather': {
                            'temperature': data['main']['temp'],
                            'windspeed': data['wind']['speed'],
                            'weathercode': data['weather'][0]['id'],
                            'condition': data['weather'][0]['main'],
                            'description': data['weather'][0]['description'],
                            'humidity': data['main']['humidity'],
                            'visibility': data.get('visibility', 10000)
                        },
                        'source': 'openweathermap'
                    }
                    self.cache[cache_key] = (result, time.time())
                    return result, 'openweathermap'
            except Exception as e:
                current_app.logger.error(f"OpenWeatherMap error: {e}")

        # Fallback to Open-Meteo
        try:
            url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lon}&current_weather=true"
            response = requests.get(url, timeout=5)
            if response.status_code == 200:
                data = response.json()
                if 'current_weather' in data:
                    # Map Open-Meteo to common format
                    owm_condition = self._map_meteo_code(data['current_weather']['weathercode'])
                    result = {
                        'current_weather': {
                            'temperature': data['current_weather']['temperature'],
                            'windspeed': data['current_weather']['windspeed'],
                            'weathercode': data['current_weather']['weathercode'],
                            'condition': owm_condition,
                            'description': owm_condition.lower(),
                            'humidity': 0, # Not provided by simple current_weather
                            'visibility': 10000
                        },
                        'source': 'open-meteo'
                    }
                    self.cache[cache_key] = (result, time.time())
                    return result, 'open-meteo'
        except Exception as e:
            current_app.logger.error(f"Open-Meteo error: {e}")

        return None, None

    def _map_meteo_code(self, code):
        # Very simple mapping from WMO codes to OWM-like main conditions
        if code == 0: return 'Clear'
        if code <= 3: return 'Clouds'
        if code <= 48: return 'Atmosphere' # Fog
        if code <= 55: return 'Drizzle'
        if code <= 67: return 'Rain'
        if code <= 77: return 'Snow'
        if code <= 82: return 'Rain'
        if code <= 86: return 'Snow'
        if code <= 99: return 'Thunderstorm'
        return 'Clear'

weather_service = WeatherService()
