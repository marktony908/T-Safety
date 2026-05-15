import os
from datetime import timedelta

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'dev-secret-key'
    SQLALCHEMY_DATABASE_URI = os.environ.get('DATABASE_URL') or 'sqlite:///tsafety.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY') or 'jwt-secret-string'
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(days=30)
    
    # Daraja API
    DARAJA_CONSUMER_KEY = os.environ.get('DARAJA_CONSUMER_KEY')
    DARAJA_CONSUMER_SECRET = os.environ.get('DARAJA_CONSUMER_SECRET')
    DARAJA_PASSKEY = os.environ.get('DARAJA_PASSKEY')
    DARAJA_SHORTCODE = os.environ.get('DARAJA_SHORTCODE', '174379')
    
    # Email
    MAIL_SERVER = os.environ.get('MAIL_SERVER', 'smtp.gmail.com')
    MAIL_PORT = int(os.environ.get('MAIL_PORT', '587'))
    MAIL_USE_TLS = os.environ.get('MAIL_USE_TLS', 'true').lower() in ['true', 'on', '1']
    MAIL_USERNAME = os.environ.get('MAIL_USERNAME')
    MAIL_PASSWORD = os.environ.get('MAIL_PASSWORD')
    
    # Safety APIs
    OPENWEATHER_API_KEY = os.environ.get('OPENWEATHER_API_KEY')
    MAPBOX_ACCESS_TOKEN = os.environ.get('MAPBOX_ACCESS_TOKEN')
    
    # Security Configurations
    RATELIMIT_DEFAULT = "200 per day;50 per hour"
    RATELIMIT_STRATEGY = 'fixed-window'
    WTF_CSRF_ENABLED = True
    WTF_CSRF_SECRET_KEY = os.environ.get('CSRF_SECRET_KEY') or 'csrf-secret-key'
    
    # Talisman CSP (very restrictive, will be tuned later)
    # Allows self, and required third-party CDNs/APIs
    TALISMAN_CSP = {
        'default-src': ["'self'"],
        'script-src': ["'self'", "'unsafe-inline'", 'https://api.mapbox.com', 'https://cdnjs.cloudflare.com'],
        'style-src': ["'self'", "'unsafe-inline'", 'https://api.mapbox.com', 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:', 'https://api.mapbox.com', 'https://*.tile.openstreetmap.org'],
        'connect-src': ["'self'", 'https://api.mapbox.com', 'https://api.openweathermap.org', 'https://events.mapbox.com']
    }

class DevelopmentConfig(Config):
    DEBUG = True

class ProductionConfig(Config):
    DEBUG = False

config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'default': DevelopmentConfig
}