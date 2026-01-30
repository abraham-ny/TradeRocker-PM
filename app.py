from flask import Flask, jsonify, request
from flask_cors import CORS
import requests
from datetime import datetime
import os
from functools import lru_cache

app = Flask(__name__)
CORS(app)

POLYMARKET_API = 'https://clob.polymarket.com'
GAMMA_API = 'https://gamma-api.polymarket.com'
WHALE_THRESHOLD = 10000  # $10k minimum for whale detection

@lru_cache(maxsize=1000)
def get_user_profile(address):
    """Get user profile with caching"""
    try:
        response = requests.get(f'{GAMMA_API}/profile/{address}', timeout=5)
        if response.status_code == 200:
            return response.json()
    except:
        pass
    return {'username': None}

@lru_cache(maxsize=500)
def get_market_details(condition_id):
    """Get market details with caching"""
    try:
        response = requests.get(f'{GAMMA_API}/markets', 
                              params={'condition_id': condition_id}, 
                              timeout=5)
        if response.status_code == 200:
            markets = response.json()
            return markets[0] if markets else None
    except:
        pass
    return None

@app.route('/api/whale-trades', methods=['GET'])
def get_whale_trades():
    """Fetch recent whale trades"""
    try:
        # Get recent trades
        response = requests.get(f'{POLYMARKET_API}/trades', 
                              params={'limit': 200},
                              timeout=10)
        
        if response.status_code != 200:
            return jsonify({'error': 'Failed to fetch trades'}), 500
        
        trades = response.json()
        whale_trades = []
        
        for trade in trades:
            try:
                trade_value = float(trade.get('price', 0)) * float(trade.get('size', 0))
                
                if trade_value >= WHALE_THRESHOLD:
                    maker_address = trade.get('maker_address', '')
                    asset_id = trade.get('asset_id', '')
                    
                    # Get user profile
                    profile = get_user_profile(maker_address)
                    username = profile.get('username') or f"{maker_address[:6]}...{maker_address[-4:]}"
                    
                    # Get market details
                    market = get_market_details(asset_id)
                    
                    side = trade.get('side', 'BUY')
                    price = float(trade.get('price', 0))
                    size = float(trade.get('size', 0))
                    
                    # Calculate potential win
                    if side == 'BUY':
                        potential_win = size - trade_value
                    else:
                        potential_win = trade_value
                    
                    whale_trade = {
                        'id': trade.get('id'),
                        'timestamp': datetime.fromtimestamp(int(trade.get('timestamp', 0))).isoformat(),
                        'account': {
                            'address': maker_address,
                            'username': username
                        },
                        'moneyMoved': round(trade_value, 2),
                        'market': {
                            'title': market.get('question', 'Unknown Market') if market else 'Unknown Market',
                            'slug': market.get('slug') if market else None,
                            'id': asset_id
                        },
                        'side': side,
                        'outcome': 'YES' if side == 'BUY' else 'NO',
                        'price': round(price, 4),
                        'size': round(size, 2),
                        'potentialWin': round(potential_win, 2),
                        'impliedOdds': f"{round(price * 100, 1)}%"
                    }
                    
                    whale_trades.append(whale_trade)
                    
            except Exception as e:
                print(f"Error processing trade: {e}")
                continue
        
        # Sort by money moved
        whale_trades.sort(key=lambda x: x['moneyMoved'], reverse=True)
        
        return jsonify(whale_trades)
        
    except Exception as e:
        print(f"Error in whale_trades: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/market-stats', methods=['GET'])
def get_market_stats():
    """Get overall market statistics"""
    try:
        response = requests.get(f'{GAMMA_API}/markets', 
                              params={'limit': 20, 'active': True},
                              timeout=10)
        
        if response.status_code != 200:
            return jsonify({'error': 'Failed to fetch markets'}), 500
        
        markets = response.json()
        
        stats = {
            'totalVolume': sum(float(m.get('volume', 0)) for m in markets),
            'activeMarkets': len(markets),
            'topMarkets': [
                {
                    'title': m.get('question', 'Unknown'),
                    'volume': round(float(m.get('volume', 0)), 2),
                    'slug': m.get('slug')
                }
                for m in sorted(markets, key=lambda x: float(x.get('volume', 0)), reverse=True)[:5]
            ]
        }
        
        return jsonify(stats)
        
    except Exception as e:
        print(f"Error in market_stats: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health():
    return jsonify({'status': 'ok'})

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    app.run(host='0.0.0.0', port=port)
