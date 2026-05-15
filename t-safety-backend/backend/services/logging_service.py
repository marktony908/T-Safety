import logging
import os
from datetime import datetime

# Configure security logger
security_logger = logging.getLogger('security')
security_logger.setLevel(logging.INFO)

log_dir = 'logs'
if not os.path.exists(log_dir):
    os.makedirs(log_dir)

file_handler = logging.FileHandler(os.path.join(log_dir, 'security.log'))
formatter = logging.Formatter('%(asctime)s - %(levelname)s - %(message)s')
file_handler.setFormatter(formatter)
security_logger.addHandler(file_handler)

def log_security_event(event_type, user_id, message, severity='INFO'):
    """
    Log a security-related event.
    event_type: 'LOGIN_FAILURE', 'MFA_FAILURE', 'RATE_LIMIT', etc.
    """
    log_msg = f"[{event_type}] User: {user_id} - {message}"
    if severity == 'INFO':
        security_logger.info(log_msg)
    elif severity == 'WARNING':
        security_logger.warning(log_msg)
    elif severity == 'ERROR':
        security_logger.error(log_msg)
    elif severity == 'CRITICAL':
        security_logger.critical(log_msg)
