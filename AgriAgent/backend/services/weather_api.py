import os,requests
OW='https://api.openweathermap.org/data/2.5/weather'; FC='https://api.openweathermap.org/data/2.5/forecast'; NASA='https://power.larc.nasa.gov/api/temporal/daily/point'
def _key():
    k=os.getenv('OPENWEATHER_API_KEY')
    if not k: raise RuntimeError('OPENWEATHER_API_KEY is missing in .env')
    return k
def _p(city=None,lat=None,lon=None):
    p={'appid':_key(),'units':'metric'}
    if lat is not None and lon is not None:p.update(lat=lat,lon=lon)
    elif city:p['q']=city
    else: raise ValueError('Provide city or lat/lon')
    return p
def openweather_current(city=None,lat=None,lon=None):
    r=requests.get(OW,params=_p(city,lat,lon),timeout=15); r.raise_for_status(); d=r.json()
    return {'location':d.get('name'),'country':d.get('sys',{}).get('country'),'latitude':d.get('coord',{}).get('lat'),'longitude':d.get('coord',{}).get('lon'),'temperature_c':d.get('main',{}).get('temp'),'feels_like_c':d.get('main',{}).get('feels_like'),'humidity_percent':d.get('main',{}).get('humidity'),'pressure_hpa':d.get('main',{}).get('pressure'),'wind_speed_mps':d.get('wind',{}).get('speed'),'cloud_percent':d.get('clouds',{}).get('all'),'rain_last_1h_mm':d.get('rain',{}).get('1h',0),'weather':d.get('weather',[{}])[0].get('description')}
def openweather_forecast(city=None,lat=None,lon=None):
    r=requests.get(FC,params=_p(city,lat,lon),timeout=15); r.raise_for_status(); d=r.json(); out=[]
    for x in d.get('list',[])[:8]: out.append({'datetime':x.get('dt_txt'),'temperature_c':x.get('main',{}).get('temp'),'humidity_percent':x.get('main',{}).get('humidity'),'rain_probability':round((x.get('pop',0) or 0)*100),'weather':x.get('weather',[{}])[0].get('description')})
    return out
def nasa_power_weather(lat,lon):
    p={'latitude':lat,'longitude':lon,'start':'20260920','end':'20260924','community':'AG','parameters':'T2M,T2M_MAX,T2M_MIN,RH2M,PRECTOTCORR,WS10M','format':'JSON'}
    r=requests.get(NASA,params=p,timeout=20); r.raise_for_status(); v=r.json()['properties']['parameter']
    def latest(n):
        s=v.get(n,{}); return s[sorted(s)[-1]] if s else None
    return {'latitude':lat,'longitude':lon,'temperature_c':latest('T2M'),'temperature_max_c':latest('T2M_MAX'),'temperature_min_c':latest('T2M_MIN'),'humidity_percent':latest('RH2M'),'precipitation_mm':latest('PRECTOTCORR'),'wind_speed_mps':latest('WS10M')}
