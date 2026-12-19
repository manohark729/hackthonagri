from services.weather_api import openweather_current,openweather_forecast,nasa_power_weather
def get_weather(city=None,lat=None,lon=None):
    try:
        x=openweather_current(city,lat,lon); x['forecast']=openweather_forecast(city,lat,lon); x['source']='OpenWeather'; return x
    except Exception as e:
        if lat is None or lon is None: raise RuntimeError(f'OpenWeather failed. NASA POWER fallback needs lat and lon. OpenWeather error: {e}')
        x=nasa_power_weather(lat,lon); x['source']='NASA POWER'; x['fallback_reason']=str(e); return x
