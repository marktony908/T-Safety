const API_BASE_URL = 'http://localhost:5000/api';

class ApiService {
  constructor() {
    this.token = localStorage.getItem('tsafety_token');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('tsafety_token', token);
  }

  removeToken() {
    this.token = null;
    localStorage.removeItem('tsafety_token');
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    if (this.token) {
      config.headers.Authorization = `Bearer ${this.token}`;
    }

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
        throw new Error(data.error || data.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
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
    
    if (response.access_token) {
      this.setToken(response.access_token);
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
    
    if (response.access_token) {
      this.setToken(response.access_token);
    }
    
    return response;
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

  async getPaymentStatus(checkoutRequestId) {
    return this.request(`/payments/status/${encodeURIComponent(checkoutRequestId)}`);
  }

  // Location endpoints
  async shareLocation(locationData) {
    return this.request('/location/share', {
      method: 'POST',
      body: JSON.stringify(locationData),
    });
  }

  // Health check
  async healthCheck() {
    return this.request('/health');
  }
}

export default new ApiService();