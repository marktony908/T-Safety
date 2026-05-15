const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiService {
  constructor() {
    // Token is now handled by HttpOnly cookies
    this.csrfToken = null;
  }

  setToken(token) {
    // No longer needed with cookies
  }

  removeToken() {
    // Logout handles cookie removal
  }

  async fetchCsrfToken() {
    const response = await this.request('/csrf-token');
    this.csrfToken = response.csrf_token;
    return this.csrfToken;
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;

    // Add CSRF token for non-GET requests
    const method = options.method || 'GET';
    const headers = { ...options.headers };
    if (method !== 'GET' && this.csrfToken) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const config = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);

      // Handle cases where response is not JSON
      let data;
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = { message: await response.text() };
      }

      if (!response.ok) {
        const error = new Error(data.error || data.message || `HTTP ${response.status}: ${response.statusText}`);
        // Attach additional data to error object
        Object.assign(error, data);
        throw error;
      }

      return data;
    } catch (error) {
      if (error instanceof TypeError) {
        // TypeError indicates network error, CORS error, or SW error
        console.error('Network or CORS error detected:', error);
        throw new Error('Network error: Could not reach the server. This may be due to a CORS issue or the server being offline.');
      }

      if (error.requireVerification) {
        // Log but let the component handle this specific structured error
        console.warn('Verification required for request:', url);
      } else {
        console.error('API request failed:', error);
      }
      throw error;
    }
  }

  // Auth endpoints
  async register(userData) {
    // Validate required fields before sending
    const requiredFields = ['name', 'email', 'password', 'phone', 'country', 'countryName'];
    const missingFields = requiredFields.filter(field => !userData[field]);

    if (missingFields.length > 0) {
      throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
    }

    if (userData.password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }

    const response = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: userData.name,
        email: userData.email,
        password: userData.password,
        phone: userData.phone,
        country: userData.country,
        countryName: userData.countryName,
        phonePrefix: userData.phonePrefix,
        currency: userData.currency
      }),
    });

    if (response.token) {
      this.setToken(response.token);
    }

    return response;
  }

  async login(credentials) {
    // Validate required fields before sending
    if (!credentials.email || !credentials.password) {
      throw new Error('Email and password are required');
    }

    const response = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password
      }),
    });

    return response;
  }

  async validateMfa(email, token, password) {
    return this.request('/auth/mfa/validate', {
      method: 'POST',
      body: JSON.stringify({ email, token, password }),
    });
  }

  async logout() {
    return this.request('/auth/logout', { method: 'POST' });
  }

  async setupMfa() {
    return this.request('/auth/mfa/setup', { method: 'POST' });
  }

  async verifyMfa(token) {
    return this.request('/auth/mfa/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
  }

  async verifyEmail(email, otp) {
    return this.request('/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    });
  }

  async resendOtp(email) {
    return this.request('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  // User endpoints
  async getUserProfile() {
    return this.request('/user/profile');
  }

  // Emergency contacts endpoints
  async getEmergencyContacts() {
    return this.request('/emergency-contacts');
  }

  async addEmergencyContact(contactData) {
    return this.request('/emergency-contacts', {
      method: 'POST',
      body: JSON.stringify(contactData),
    });
  }

  async updateEmergencyContact(contactId, contactData) {
    return this.request(`/emergency-contacts/${contactId}`, {
      method: 'PUT',
      body: JSON.stringify(contactData),
    });
  }

  async deleteEmergencyContact(contactId) {
    return this.request(`/emergency-contacts/${contactId}`, {
      method: 'DELETE',
    });
  }

  // Payment endpoints
  async initiatePayment(paymentData) {
    return this.request('/payments/initiate', {
      method: 'POST',
      body: JSON.stringify(paymentData),
    });
  }

  // Location endpoints
  async shareLocation(locationData) {
    return this.request('/location/share', {
      method: 'POST',
      body: JSON.stringify(locationData),
    });
  }

  // Proxy endpoints for security
  async getWeather(lat, lon) {
    return this.request(`/weather?lat=${lat}&lon=${lon}`);
  }

  async getMapData(path, params) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/proxy/mapbox/${path}${query ? '?' + query : ''}`);
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export default new ApiService();