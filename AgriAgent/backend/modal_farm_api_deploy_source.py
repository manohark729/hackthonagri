from flask import Flask, request, jsonify
from agents.weather_agent import get_weather
from agents.market_agent import get_market
app=Flask(__name__)
@app.get('/')
def home(): return jsonify({'service':'Crop Weather + Market Agents','status':'running','endpoints':['/weather','/market','/health']})
@app.get('/health')
def health(): return jsonify({'status':'ok'})
@app.get('/weather')
def weather():
    city=request.args.get('city'); lat=request.args.get('lat',type=float); lon=request.args.get('lon',type=float)
    if not city and (lat is None or lon is None): return jsonify({'error':'Provide city OR both lat and lon'}),400
    try: return jsonify(get_weather(city,lat,lon))
    except Exception as e: return jsonify({'error':str(e)}),502
@app.get('/market')
def market():
    commodity=request.args.get('commodity')
    if not commodity: return jsonify({'error':'commodity is required'}),400
    try: return jsonify(get_market(commodity,request.args.get('state'),request.args.get('district'),request.args.get('market')))
    except Exception as e: return jsonify({'error':str(e)}),502
if __name__=='__main__': app.run(host='0.0.0.0',port=5001,debug=True)
