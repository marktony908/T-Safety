from flask import Blueprint, request, jsonify, current_app
from flask_jwt_extended import jwt_required
from flask_wtf.csrf import generate_csrf
from datetime import datetime
from services.weather_service import weather_service

general_bp = Blueprint('general', __name__)

@general_bp.route('/weather', methods=['GET'])
@jwt_required()
def get_weather():
    try:
        lat, lon = request.args.get('lat'), request.args.get('lon')
        if not lat or not lon: 
            return jsonify({'error': 'Latitude and longitude are required'}), 400
        
        data, source = weather_service.get_weather(lat, lon)
        
        if data:
            data['source'] = source
            return jsonify(data), 200
            
        return jsonify({'error': 'Failed to fetch weather data'}), 500
    except Exception as e:
        current_app.logger.error(f"Weather route error: {e}")
        return jsonify({'error': str(e)}), 500

@general_bp.route('/csrf-token', methods=['GET'])
def get_csrf_token():
    return jsonify({'csrf_token': generate_csrf()}), 200

@general_bp.route('/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'version': '1.0.0'
    }), 200
