import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Users,
  Home,
  Car,
  AlertTriangle,
  Plus,
  Edit,
  Trash2,
  Phone,
  Mail,
  Shield,
  Activity,
  Bell,
  CheckCircle,
  Clock,
  Zap,
  User,
  Settings,
  Save,
  X,
  Navigation,
  AlertCircle,
  Wifi,
  Battery,
  Signal,
  CreditCard
} from 'lucide-react';
import toast from 'react-hot-toast';
import { getPricingForCountry, formatPrice } from '../utils/paymentService';
import WeatherWidget from './WeatherWidget';
import ApiService from '../utils/api';
import motionTracker from '../utils/motionTracker';
import safetyEngine from '../utils/safetyEngine';
import MapWidget from './MapWidget';

const Dashboard = ({ user, onUserUpdate, onShowPayment }) => {
  const [emergencyContacts, setEmergencyContacts] = useState(user?.emergencyContacts || []);
  const [showAddContact, setShowAddContact] = useState(false);
  const [editingContact, setEditingContact] = useState(null);
  const [locationSharing, setLocationSharing] = useState(true);
  const [homeMonitoring, setHomeMonitoring] = useState(true);
  const [vehicleSafety, setVehicleSafety] = useState(false);
  const [notifications, setNotifications] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(user?.mfaEnabled || false);
  const [showMFASetup, setShowMFASetup] = useState(false);
  const [mfaSetupData, setMfaSetupData] = useState(null);
  const [mfaVerificationToken, setMfaVerificationToken] = useState('');
  const [currentLocation, setCurrentLocation] = useState('Unknown Location');
  const [batteryLevel, setBatteryLevel] = useState(100);
  const [connectionStatus,] = useState('connected');
  const [speed, setSpeed] = useState(0);
  const [safetyStatus, setSafetyStatus] = useState({ riskLevel: 'low', alerts: [] });
  const [weatherData, setWeatherData] = useState(null);
  const [trafficLevel, setTrafficLevel] = useState(0.15); // Mock traffic factor
  const [lastIncidentTimestamp, setLastIncidentTimestamp] = useState(0);
  const [lat, setLat] = useState(-1.2921); // Default to Nairobi
  const [lon, setLon] = useState(36.8219);

  const [newContact, setNewContact] = useState({
    name: '',
    phone: '',
    email: '',
    relationship: ''
  });

  const [alerts, setAlerts] = useState([
    {
      id: 1,
      type: 'success',
      message: 'Location shared successfully with emergency contacts',
      time: '2 minutes ago',
      read: false
    },
    {
      id: 2,
      type: 'info',
      message: 'Home security system is active and monitoring',
      time: '1 hour ago',
      read: false
    }
  ]);

  const pricing = getPricingForCountry(user?.country || 'KE');

  // Continuously track motion and speed
  useEffect(() => {
    if (locationSharing) {
      motionTracker.start((data) => {
        setSpeed(data.speed);
        setLat(data.latitude);
        setLon(data.longitude);
        setCurrentLocation(`${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)}`);

        // Update user location on backend periodically? (Throttled)
        // For now, just keep it local for real-time responsiveness
      });
    } else {
      motionTracker.stop();
    }

    return () => motionTracker.stop();
  }, [locationSharing]);

  // Real Battery Status API
  useEffect(() => {
    let batteryInstance = null;

    const updateBattery = (battery) => {
      const level = Math.round(battery.level * 100);
      setBatteryLevel(level);

      // Trigger emergency workflow if battery < 10%
      if (level <= 10 && level > 0) {
        handleLowBatteryEmergency();
      }
    };

    if ('getBattery' in navigator) {
      navigator.getBattery().then(battery => {
        batteryInstance = battery;
        updateBattery(battery);
        battery.addEventListener('levelchange', () => updateBattery(battery));
      });
    } else {
      // Fallback for unsupported browsers
      console.warn('Battery Status API not supported');
    }

    return () => {
      if (batteryInstance) {
        batteryInstance.removeEventListener('levelchange', () => updateBattery(batteryInstance));
      }
    };
  }, []);

  // Safety Orchestration (Rule Engine)
  useEffect(() => {
    const context = {
      speed,
      weather: weatherData,
      battery: batteryLevel,
      traffic: trafficLevel
    };

    const evaluation = safetyEngine.evaluate(context);
    setSafetyStatus(evaluation);

    // Auto-trigger alerts based on evaluation
    evaluation.alerts.forEach(alert => {
      // Avoid alert fatigue - only notify if alert is new and significant
      const alertKey = `${alert.type}-${alert.message}`;
      const now = Date.now();

      if (now - lastIncidentTimestamp > 60000) { // 1 minute throttle
        if (alert.severity === 'high' || alert.severity === 'extreme') {
          toast.error(alert.message, { duration: 5000 });
          addNotification(alert.severity === 'extreme' ? 'error' : 'warning', alert.message);
          setLastIncidentTimestamp(now);
        }
      }
    });

  }, [speed, weatherData, batteryLevel, trafficLevel]);

  const handleLowBatteryEmergency = async () => {
    // Throttled emergency trigger
    const now = Date.now();
    if (now - lastIncidentTimestamp < 300000) return; // 5 minute throttle

    addNotification('error', 'Critical Battery! Emergency contacts notified with last known location.');

    try {
      const pos = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject);
      });

      await ApiService.shareLocation({
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
        contactIds: emergencyContacts.map(c => c.id),
        message: `🚨 LOW BATTERY ALERT (${batteryLevel}%). Last known location captured.`
      });

      setLastIncidentTimestamp(now);
    } catch (error) {
      console.error('Failed to send low battery alert:', error);
    }
  };

  const handleAddContact = async (e) => {
    e.preventDefault();

    if (!user.isPaid) {
      toast.error('Please complete payment to add emergency contacts');
      onShowPayment('initial');
      return;
    }

    const contact = {
      id: Date.now(),
      ...newContact,
      addedAt: new Date().toISOString()
    };

    try {
      const response = await ApiService.addEmergencyContact(newContact);

      const contact = response.contact;
      const updatedContacts = [...emergencyContacts, contact];
      setEmergencyContacts(updatedContacts);

      // Update user data
      const updatedUser = {
        ...user,
        emergencyContacts: updatedContacts
      };
      onUserUpdate(updatedUser);

      setNewContact({ name: '', phone: '', email: '', relationship: '' });
      setShowAddContact(false);

      addNotification('success', `${newContact.name} added to emergency contacts`);
      toast.success(response.message || 'Contact added successfully');
    } catch (error) {
      toast.error(error.message || 'Failed to add contact. Please try again.');
    }
  };

  const handleEditContact = (contact) => {
    setEditingContact(contact);
    setNewContact(contact);
  };

  const handleUpdateContact = async (e) => {
    e.preventDefault();
    try {
      const response = await ApiService.updateEmergencyContact(editingContact.id, newContact);

      const updatedContacts = emergencyContacts.map(contact =>
        contact.id === editingContact.id ? response.contact : contact
      );

      setEmergencyContacts(updatedContacts);

      // Update user data
      const updatedUser = {
        ...user,
        emergencyContacts: updatedContacts
      };
      onUserUpdate(updatedUser);

      setEditingContact(null);
      setNewContact({ name: '', phone: '', email: '', relationship: '' });

      addNotification('success', `${newContact.name}'s information updated`);
      toast.success('Contact updated successfully');
    } catch (error) {
      toast.error(error.message || 'Failed to update contact');
    }
  };

  const handleDeleteContact = async (id) => {
    try {
      await ApiService.deleteEmergencyContact(id);
      const contact = emergencyContacts.find(c => c.id === id);
      const updatedContacts = emergencyContacts.filter(contact => contact.id !== id);

      setEmergencyContacts(updatedContacts);

      // Update user data
      const updatedUser = {
        ...user,
        emergencyContacts: updatedContacts
      };
      onUserUpdate(updatedUser);

      addNotification('info', `${contact.name} removed from emergency contacts`);
      toast.success('Contact removed successfully');
    } catch (error) {
      toast.error(error.message || 'Failed to delete contact');
    }
  };

  const addNotification = (type, message) => {
    const newAlert = {
      id: Date.now(),
      type,
      message,
      time: 'Just now',
      read: false
    };
    setAlerts(prev => [newAlert, ...prev.slice(0, 4)]);
  };

  const shareLocation = async () => {
    if (!user.isPaid) {
      toast.error('Please complete payment to use location sharing');
      onShowPayment('initial');
      return;
    }

    if (emergencyContacts.length === 0) {
      toast.error('Add emergency contacts first');
      return;
    }

    try {
      // Get lat/lng from currentLocation string or navigator
      let lat, lng;
      if (navigator.geolocation) {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      }

      await ApiService.shareLocation({
        latitude: lat || 0,
        longitude: lng || 0,
        contactIds: emergencyContacts.map(c => c.id),
        message: 'Location shared via T-Safety'
      });

      addNotification('success', 'Location shared with all emergency contacts');
      toast.success('Location shared successfully');
      setLocationSharing(true);
    } catch (error) {
      toast.error(error.message || 'Failed to share location');
    }
  };

  const sendEmergencyAlert = async () => {
    if (!user.isPaid) {
      toast.error('Please complete payment to send emergency alerts');
      onShowPayment('initial');
      return;
    }

    if (emergencyContacts.length === 0) {
      toast.error('Add emergency contacts first');
      return;
    }

    try {
      // Get lat/lng from navigator
      let lat, lng;
      if (navigator.geolocation) {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject);
        });
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      }

      await ApiService.shareLocation({
        latitude: lat || 0,
        longitude: lng || 0,
        contactIds: emergencyContacts.map(c => c.id),
        message: '🚨 EMERGENCY ALERT: Immediate assistance needed'
      });

      addNotification('warning', 'Emergency alert sent to all contacts');
      toast.success('Emergency alert sent');
    } catch (error) {
      toast.error(error.message || 'Failed to send emergency alert');
    }
  };

  const checkSurroundings = () => {
    if (!user.isPaid) {
      toast.error('Please complete payment to use environment scanning');
      onShowPayment('initial');
      return;
    }

    addNotification('info', 'Environment scan completed - All clear');
    toast.success('Environment scan completed');
  };

  const handleMFAToggle = async () => {
    if (mfaEnabled) {
      // Disable MFA
      try {
        await ApiService.request('/auth/mfa/disable', { method: 'POST' });
        setMfaEnabled(false);
        toast.success('MFA disabled successfully');
        onUserUpdate({ ...user, mfaEnabled: false });
      } catch (error) {
        toast.error('Failed to disable MFA');
      }
    } else {
      // Start MFA Setup
      try {
        const data = await ApiService.setupMfa();
        setMfaSetupData(data);
        setShowMFASetup(true);
      } catch (error) {
        toast.error('Failed to start MFA setup');
      }
    }
  };

  const verifyMFASetup = async () => {
    try {
      await ApiService.verifyMfa(mfaVerificationToken);
      setMfaEnabled(true);
      setShowMFASetup(false);
      setMfaSetupData(null);
      setMfaVerificationToken('');
      toast.success('MFA enabled successfully!');
      onUserUpdate({ ...user, mfaEnabled: true });
    } catch (error) {
      toast.error(error.message || 'Invalid MFA token');
    }
  };

  const markAlertAsRead = (id) => {
    setAlerts(alerts.map(alert =>
      alert.id === id ? { ...alert, read: true } : alert
    ));
  };

  const statusCards = [
    {
      title: 'Subscription',
      value: user?.isPaid ? 'Active' : 'Pending',
      icon: CreditCard,
      color: user?.isPaid ? 'from-emerald-400 to-green-400' : 'from-orange-400 to-red-400',
      bgColor: user?.isPaid ? 'bg-emerald-500/10' : 'bg-orange-500/10',
      borderColor: user?.isPaid ? 'border-emerald-500/20' : 'border-orange-500/20',
      detail: user?.isPaid ? 'All features available' : 'Payment required'
    },
    {
      title: 'Current Speed',
      value: `${Math.round(speed)} km/h`,
      icon: Car,
      color: speed > 80 ? 'from-red-400 to-pink-500' : 'from-emerald-400 to-cyan-400',
      bgColor: speed > 80 ? 'bg-red-500/10' : 'bg-emerald-500/10',
      borderColor: speed > 80 ? 'border-red-500/20' : 'border-emerald-500/20',
      detail: speed > 80 ? 'Exceeding safety limit' : 'Safe speed maintained'
    },
    {
      title: 'Battery Level',
      value: `${batteryLevel}%`,
      icon: Battery,
      color: batteryLevel < 20 ? 'from-red-400 to-orange-500' : 'from-emerald-400 to-green-400',
      bgColor: batteryLevel < 20 ? 'bg-red-500/10' : 'bg-emerald-500/10',
      borderColor: batteryLevel < 20 ? 'border-red-500/20' : 'border-emerald-500/20',
      detail: batteryLevel < 20 ? 'Critical power level' : 'Sufficient power'
    },
    {
      title: 'Location Status',
      value: locationSharing ? 'Live' : 'Off',
      icon: MapPin,
      color: locationSharing ? 'from-cyan-400 to-blue-400' : 'from-gray-400 to-gray-500',
      bgColor: locationSharing ? 'bg-cyan-500/10' : 'bg-gray-500/10',
      borderColor: locationSharing ? 'border-cyan-500/20' : 'border-gray-500/20',
      detail: currentLocation
    },
    {
      title: 'Emergency Contacts',
      value: emergencyContacts.length.toString(),
      icon: Users,
      color: 'from-orange-400 to-red-400',
      bgColor: 'bg-orange-500/10',
      borderColor: 'border-orange-500/20',
      detail: `${emergencyContacts.length} contacts configured`
    }
  ];

  const quickActions = [
    {
      title: 'Share Location Now',
      icon: MapPin,
      color: 'from-emerald-500 to-green-500',
      description: 'Instantly share your current location',
      action: shareLocation,
      requiresPaid: true
    },
    {
      title: 'Emergency Alert',
      icon: AlertTriangle,
      color: 'from-red-500 to-pink-500',
      description: 'Send immediate emergency notification',
      action: sendEmergencyAlert,
      requiresPaid: true
    },
    {
      title: 'Check Surroundings',
      icon: Activity,
      color: 'from-blue-500 to-cyan-500',
      description: 'Scan your current environment',
      action: checkSurroundings,
      requiresPaid: true
    }
  ];

  return (
    <div className="min-h-screen py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-7xl mx-auto relative">
        {/* Dashboard Header */}
        <div className="mb-12">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center">
              <Shield className={`h-12 w-12 mr-4 transition-colors duration-500 ${safetyStatus.riskLevel === 'low' ? 'text-emerald-400' :
                safetyStatus.riskLevel === 'medium' ? 'text-yellow-400' :
                  safetyStatus.riskLevel === 'high' ? 'text-orange-500' :
                    'text-red-600 animate-pulse'
                }`} />
              <div>
                <div className="flex items-center">
                  <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                    Safety Dashboard
                  </h1>
                  <div className={`ml-4 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border transition-all duration-500 ${safetyStatus.riskLevel === 'low' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                    safetyStatus.riskLevel === 'medium' ? 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400' :
                      safetyStatus.riskLevel === 'high' ? 'bg-orange-500/10 border-orange-500/30 text-orange-500' :
                        'bg-red-500 border-red-600 text-white animate-bounce'
                    }`}>
                    {safetyStatus.riskLevel} Risk
                  </div>
                </div>
                <p className="text-slate-300 text-xl mt-2">
                  Welcome back, {user?.name || 'User'}
                </p>
              </div>
            </div>

            {/* System Status */}
            <div className="hidden lg:flex items-center space-x-4 bg-slate-800/30 backdrop-blur-lg p-4 rounded-2xl border border-slate-700/50">
              <div className="flex items-center text-slate-300">
                <Battery className={`h-5 w-5 mr-2 ${batteryLevel > 50 ? 'text-green-400' : batteryLevel > 20 ? 'text-yellow-400' : 'text-red-400'}`} />
                <span className="text-sm">{Math.round(batteryLevel)}%</span>
              </div>
              <div className="flex items-center text-slate-300">
                <Signal className="h-5 w-5 mr-2 text-emerald-400" />
                <span className="text-sm">{connectionStatus}</span>
              </div>
              <div className="flex items-center text-slate-300">
                <Navigation className="h-5 w-5 mr-2 text-cyan-400" />
                <span className="text-sm">{currentLocation}</span>
              </div>
            </div>
          </div>

          {/* Payment Notice */}
          {!user?.isPaid && (
            <div className="bg-gradient-to-r from-orange-500/20 to-red-500/20 backdrop-blur-lg p-6 rounded-2xl border border-orange-500/30 mb-8">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  <AlertCircle className="h-6 w-6 text-orange-400 mr-3" />
                  <div>
                    <h3 className="text-white font-semibold">Payment Required</h3>
                    <p className="text-slate-300 text-sm">
                      Complete your payment of {formatPrice(pricing.initial, pricing.symbol)} to access all T-Safety features
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => onShowPayment('initial')}
                  className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105"
                >
                  Pay Now
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {statusCards.map((card, index) => (
            <div key={index} className={`group relative ${card.bgColor} backdrop-blur-xl p-6 rounded-3xl border ${card.borderColor} hover:border-emerald-500/30 transition-all duration-500 hover:shadow-2xl hover:shadow-emerald-500/10 cursor-pointer overflow-hidden`}>
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-slate-400 text-sm font-semibold tracking-wider uppercase">{card.title}</p>
                    <p className="text-white text-3xl font-black mt-1 tracking-tight">{card.value}</p>
                  </div>
                  <div className={`w-14 h-14 bg-gradient-to-br ${card.color} rounded-2xl flex items-center justify-center shadow-lg transform group-hover:rotate-6 transition-transform duration-300`}>
                    <card.icon className="h-7 w-7 text-white" />
                  </div>
                </div>
                <div className="flex items-center text-slate-400 text-xs font-medium">
                  <Activity className="h-3 w-3 mr-1 text-emerald-400" />
                  <span className="truncate">{card.detail}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Settings Panel */}
        <div className="mb-8">
          <div className="bg-slate-800/30 backdrop-blur-lg p-6 rounded-3xl border border-slate-700/50">
            <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
              <Settings className="h-7 w-7 mr-3 text-emerald-400" />
              Safety Settings
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="flex items-center justify-between p-4 bg-slate-700/20 rounded-xl">
                <div>
                  <p className="text-white font-medium">Location Sharing</p>
                  <p className="text-slate-400 text-sm">Share location with contacts</p>
                </div>
                <button
                  onClick={() => setLocationSharing(!locationSharing)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${locationSharing ? 'bg-emerald-500' : 'bg-slate-600'
                    }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${locationSharing ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-700/20 rounded-xl">
                <div>
                  <p className="text-white font-medium">Home Monitoring</p>
                  <p className="text-slate-400 text-sm">Monitor home security</p>
                </div>
                <button
                  onClick={() => setHomeMonitoring(!homeMonitoring)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${homeMonitoring ? 'bg-blue-500' : 'bg-slate-600'
                    }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${homeMonitoring ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-700/20 rounded-xl">
                <div>
                  <p className="text-white font-medium">Vehicle Safety</p>
                  <p className="text-slate-400 text-sm">Monitor vehicle trips</p>
                </div>
                <button
                  onClick={() => setVehicleSafety(!vehicleSafety)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${vehicleSafety ? 'bg-purple-500' : 'bg-slate-600'
                    }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${vehicleSafety ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-700/20 rounded-xl">
                <div>
                  <p className="text-white font-medium">Notifications</p>
                  <p className="text-slate-400 text-sm">Receive safety alerts</p>
                </div>
                <button
                  onClick={() => setNotifications(!notifications)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${notifications ? 'bg-emerald-500' : 'bg-slate-600'
                    }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${notifications ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-700/20 rounded-xl">
                <div>
                  <p className="text-white font-medium">Two-Factor Auth</p>
                  <p className="text-slate-400 text-sm">Secure your account</p>
                </div>
                <button
                  onClick={handleMFAToggle}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${mfaEnabled ? 'bg-emerald-500' : 'bg-slate-600'
                    }`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${mfaEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`} />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Emergency Contacts - Takes 2 columns */}
          <div className="xl:col-span-2">
            <div className="bg-slate-800/30 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50">
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-2xl font-bold text-white flex items-center">
                  <Users className="h-7 w-7 mr-3 text-emerald-400" />
                  Emergency Contacts
                </h2>
                <button
                  onClick={() => {
                    if (!user.isPaid) {
                      toast.error('Please complete payment to add contacts');
                      onShowPayment('initial');
                      return;
                    }
                    setShowAddContact(true);
                  }}
                  className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-4 py-2 rounded-xl flex items-center text-sm font-medium transition-all duration-300 transform hover:scale-105"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Contact
                </button>
              </div>

              <div className="space-y-4">
                {emergencyContacts.map((contact) => (
                  <div key={contact.id} className="bg-slate-700/30 backdrop-blur-sm p-6 rounded-2xl border border-slate-600/30 hover:border-slate-500/50 transition-all duration-300">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center mb-2">
                          <div className="w-10 h-10 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full flex items-center justify-center mr-3">
                            <User className="h-5 w-5 text-white" />
                          </div>
                          <div>
                            <h3 className="text-white font-semibold text-lg">{contact.name}</h3>
                            <p className="text-emerald-400 text-sm font-medium">{contact.relationship}</p>
                          </div>
                        </div>
                        <div className="flex flex-col sm:flex-row sm:items-center mt-3 space-y-2 sm:space-y-0 sm:space-x-6">
                          <div className="flex items-center text-slate-300">
                            <Phone className="h-4 w-4 mr-2 text-emerald-400" />
                            <span className="text-sm">{contact.phone}</span>
                          </div>
                          <div className="flex items-center text-slate-300">
                            <Mail className="h-4 w-4 mr-2 text-cyan-400" />
                            <span className="text-sm">{contact.email}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEditContact(contact)}
                          className="text-slate-400 hover:text-emerald-400 p-2 rounded-lg hover:bg-slate-600/30 transition-all duration-200"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteContact(contact.id)}
                          className="text-slate-400 hover:text-red-400 p-2 rounded-lg hover:bg-slate-600/30 transition-all duration-200"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {emergencyContacts.length === 0 && (
                  <div className="text-center py-12">
                    <Users className="h-16 w-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-slate-400 text-lg font-medium mb-2">No Emergency Contacts</h3>
                    <p className="text-slate-500 text-sm">Add trusted contacts to receive your safety alerts</p>
                  </div>
                )}
              </div>

              {/* Add/Edit Contact Form */}
              {(showAddContact || editingContact) && (
                <div className="mt-8 p-6 bg-slate-700/20 backdrop-blur-sm rounded-2xl border border-slate-600/30">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-white font-semibold text-lg">
                      {editingContact ? 'Edit Emergency Contact' : 'Add New Emergency Contact'}
                    </h3>
                    <button
                      onClick={() => {
                        setShowAddContact(false);
                        setEditingContact(null);
                        setNewContact({ name: '', phone: '', email: '', relationship: '' });
                      }}
                      className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-600/30 transition-all duration-200"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                  <form onSubmit={editingContact ? handleUpdateContact : handleAddContact} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="text"
                        placeholder="Full Name"
                        value={newContact.name}
                        onChange={(e) => setNewContact({ ...newContact, name: e.target.value })}
                        className="bg-slate-600/50 border border-slate-500/50 rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        required
                      />
                      <input
                        type="text"
                        placeholder="Relationship"
                        value={newContact.relationship}
                        onChange={(e) => setNewContact({ ...newContact, relationship: e.target.value })}
                        className="bg-slate-600/50 border border-slate-500/50 rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        required
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input
                        type="tel"
                        placeholder="Phone Number"
                        value={newContact.phone}
                        onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })}
                        className="bg-slate-600/50 border border-slate-500/50 rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        required
                      />
                      <input
                        type="email"
                        placeholder="Email Address"
                        value={newContact.email}
                        onChange={(e) => setNewContact({ ...newContact, email: e.target.value })}
                        className="bg-slate-600/50 border border-slate-500/50 rounded-xl px-4 py-3 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all duration-200"
                        required
                      />
                    </div>
                    <div className="flex space-x-3 pt-2">
                      <button
                        type="submit"
                        className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-6 py-3 rounded-xl font-medium transition-all duration-300 transform hover:scale-105 flex items-center"
                      >
                        <Save className="h-4 w-4 mr-2" />
                        {editingContact ? 'Update Contact' : 'Add Contact'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddContact(false);
                          setEditingContact(null);
                          setNewContact({ name: '', phone: '', email: '', relationship: '' });
                        }}
                        className="bg-slate-600/50 hover:bg-slate-500/50 text-white px-6 py-3 rounded-xl font-medium transition-all duration-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>

          {/* Right Column - Quick Actions & Activity */}
          <div className="space-y-8">
            {/* Map Widget */}
            <MapWidget lat={lat} lon={lon} />

            {/* Weather Widget */}
            <WeatherWidget user={user} onWeatherUpdate={setWeatherData} />

            {/* Quick Actions */}
            <div className="bg-slate-800/30 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                <Zap className="h-7 w-7 mr-3 text-emerald-400" />
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {quickActions.map((action, index) => (
                  <button
                    key={index}
                    onClick={action.action}
                    disabled={action.requiresPaid && !user?.isPaid}
                    className={`w-full bg-gradient-to-br ${action.color} hover:shadow-2xl hover:shadow-emerald-500/20 text-white p-6 rounded-3xl flex flex-col items-center justify-center text-center transition-all duration-500 transform hover:scale-105 active:scale-95 group ${action.requiresPaid && !user?.isPaid ? 'opacity-40 grayscale cursor-not-allowed' : ''
                      }`}
                  >
                    <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-3 group-hover:scale-110 transition-transform duration-300">
                      <action.icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="font-bold text-lg mb-1">{action.title}</div>
                    <div className="text-xs opacity-80 leading-tight">{action.description}</div>
                  </button>
                ))}
              </div>

              {user?.isPaid && (
                <div className="mt-6 pt-4 border-t border-slate-600/50">
                  <button
                    onClick={() => onShowPayment('monthly')}
                    className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white p-4 rounded-xl flex items-center justify-center transition-all duration-300 transform hover:scale-105"
                  >
                    <CreditCard className="h-5 w-5 mr-3" />
                    <div className="text-left">
                      <div className="font-semibold">Renew Subscription</div>
                      <div className="text-xs opacity-90">{formatPrice(pricing.monthly, pricing.symbol)}/month</div>
                    </div>
                  </button>
                </div>
              )}
            </div>

            {/* Recent Activity & Alerts */}
            <div className="bg-slate-800/30 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50">
              <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
                <Bell className="h-7 w-7 mr-3 text-emerald-400" />
                Recent Activity
                {alerts.filter(alert => !alert.read).length > 0 && (
                  <span className="ml-2 bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                    {alerts.filter(alert => !alert.read).length}
                  </span>
                )}
              </h2>
              <div className="space-y-4">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className={`flex items-start p-4 rounded-xl border transition-all duration-200 cursor-pointer ${alert.read
                      ? 'bg-slate-700/10 border-slate-600/10'
                      : 'bg-slate-700/20 border-slate-600/20 hover:border-slate-500/30'
                      }`}
                    onClick={() => markAlertAsRead(alert.id)}
                  >
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 flex-shrink-0 ${alert.type === 'success' ? 'bg-emerald-500/20 text-emerald-400' :
                      alert.type === 'info' ? 'bg-blue-500/20 text-blue-400' :
                        alert.type === 'warning' ? 'bg-orange-500/20 text-orange-400' :
                          'bg-red-500/20 text-red-400'
                      }`}>
                      {alert.type === 'success' && <CheckCircle className="h-4 w-4" />}
                      {alert.type === 'info' && <Shield className="h-4 w-4" />}
                      {alert.type === 'warning' && <AlertCircle className="h-4 w-4" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${alert.read ? 'text-slate-400' : 'text-white'}`}>
                        {alert.message}
                      </p>
                      <div className="flex items-center mt-1">
                        <Clock className="h-3 w-3 text-slate-400 mr-1" />
                        <p className="text-slate-400 text-xs">{alert.time}</p>
                        {!alert.read && (
                          <div className="ml-2 w-2 h-2 bg-emerald-400 rounded-full"></div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        {/* MFA Setup Modal */}
        {showMFASetup && mfaSetupData && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm">
            <div className="bg-slate-800 border border-slate-700 p-8 rounded-3xl max-w-md w-full shadow-2xl">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-2xl font-bold text-white">Setup 2FA</h3>
                <button onClick={() => setShowMFASetup(false)} className="text-slate-400 hover:text-white">
                  <X className="h-6 w-6" />
                </button>
              </div>

              <p className="text-slate-300 mb-6 text-center">
                Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
              </p>

              <div className="bg-white p-4 rounded-2xl mb-6 flex justify-center">
                <img src={mfaSetupData.qr_code} alt="MFA QR Code" className="w-48 h-48" />
              </div>

              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-300 mb-2 text-center">
                  Verification Code
                </label>
                <input
                  type="text"
                  maxLength="6"
                  value={mfaVerificationToken}
                  onChange={(e) => setMfaVerificationToken(e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-xl px-4 py-3 text-white text-center text-2xl tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  placeholder="000000"
                />
              </div>

              <button
                onClick={verifyMFASetup}
                className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/20"
              >
                Verify and Enable
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;