import os
import logging
from flask import Flask, jsonify
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from flask_migrate import Migrate
from dotenv import load_dotenv

# Import models and db
from models import db

# Security and extensions
from extensions import limiter, csrf, bcrypt, jwt
from flask_talisman import Talisman

# Import routes
from routes.auth import auth_bp
from routes.emergency import emergency_bp
from routes.payments import payments_bp
from routes.location import location_bp
from routes.user import user_bp
from routes.general import general_bp
from routes.proxy import proxy_bp

# Import config
from config import config

load_dotenv()

# Extensions are now in extensions.py

def create_app(config_name='default'):
    app = Flask(__name__)
    
    # Load configuration
    app.config.from_object(config[config_name])
    
    # Initialize extensions
    db.init_app(app)
    Migrate(app, db)
    
    # JWT Configuration for Cookies
    app.config['JWT_TOKEN_LOCATION'] = ['cookies']
    app.config['JWT_ACCESS_COOKIE_PATH'] = '/api/'
    app.config['JWT_REFRESH_COOKIE_PATH'] = '/api/auth/refresh'
    app.config['JWT_COOKIE_SECURE'] = not app.config.get('DEBUG')
    app.config['JWT_COOKIE_CSRF_PROTECT'] = True
    app.config['JWT_CSRF_METHODS'] = ["POST", "PUT", "PATCH", "DELETE"]
    app.config['JWT_CSRF_IN_COOKIES'] = False # We use the custom csrf-token endpoint
    
    jwt.init_app(app)
    limiter.init_app(app)
    csrf.init_app(app)
    bcrypt.init_app(app)
    
    # Initialize Talisman with CSP if not in debug mode
    if not app.config.get('DEBUG'):
        Talisman(app, content_security_policy=app.config.get('TALISMAN_CSP'))
    
    # Configure logging
    logging.basicConfig(level=logging.INFO,
                        format='%(asctime)s %(levelname)s: %(message)s [in %(pathname)s:%(lineno)d]')
    
    # Configure CORS (Restricted)
    allowed_origins = [
        os.environ.get('FRONTEND_URL', 'http://localhost:5173'),
        'http://localhost:3000'
    ]
    CORS(app, resources={r"/api/*": {"origins": allowed_origins}}, supports_credentials=True)
    
    # Register Blueprints
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(emergency_bp, url_prefix='/api/emergency-contacts')
    app.register_blueprint(payments_bp, url_prefix='/api/payments')
    app.register_blueprint(location_bp, url_prefix='/api/location')
    app.register_blueprint(user_bp, url_prefix='/api/user')
    app.register_blueprint(general_bp, url_prefix='/api')
    app.register_blueprint(proxy_bp, url_prefix='/api/proxy')
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        return jsonify({'error': 'Endpoint not found'}), 404

    @app.errorhandler(500)
    def internal_error(error):
        app.logger.error(f"Server Error: {error}")
        db.session.rollback()
        return jsonify({'error': 'Internal server error'}), 500
        
    return app

app = create_app(os.getenv('FLASK_ENV', 'development'))

if __name__ == '__main__':
    with app.app_context():
        db.create_all()
    app.run(debug=app.config['DEBUG'], host='0.0.0.0', port=5000)