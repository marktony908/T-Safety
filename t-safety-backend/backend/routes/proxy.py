import requests
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from config import Config

proxy_bp = Blueprint('proxy', __name__)

@proxy_bp.route('/mapbox/<path:path>', methods=['GET'])
@jwt_required()
def proxy_mapbox(path):
    access_token = Config.MAPBOX_ACCESS_TOKEN
    query_params = request.args.to_dict()
    query_params['access_token'] = access_token
    
    url = f"https://api.mapbox.com/{path}"
    
    try:
        response = requests.get(url, params=query_params)
        response.raise_for_status()
        return response.content, response.status_code, response.headers.items()
    except requests.exceptions.RequestException as e:
        return jsonify({'error': 'Failed to fetch Mapbox data', 'details': str(e)}), 502
