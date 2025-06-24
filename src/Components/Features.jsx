import React from 'react';
import { MapPin, Home, Car, Users, AlertTriangle, Smartphone, Shield, Zap } from 'lucide-react';

const Features = () => {
  const features = [
    {
      icon: MapPin,
      title: 'Smart Location Sharing',
      description: 'Automatically share your location with emergency contacts when you enter unknown or potentially unsafe areas with AI-powered risk assessment.',
      color: 'from-emerald-400 to-cyan-400',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20'
    },
    {
      icon: Home,
      title: 'Home Security Monitoring',
      description: 'Get instant alerts when someone enters your premises with detailed visitor information, facial recognition, and smart notifications.',
      color: 'from-cyan-400 to-blue-400',
      bgColor: 'bg-cyan-500/10',
      borderColor: 'border-cyan-500/20'
    },
    {
      icon: Car,
      title: 'Vehicle Safety Check',
      description: 'Receive comprehensive information about passengers and vehicle details for enhanced travel security with real-time monitoring.',
      color: 'from-blue-400 to-purple-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20'
    },
    {
      icon: Users,
      title: 'Emergency Network',
      description: 'Build and manage your trusted network of emergency contacts who can receive alerts and your location in critical situations.',
      color: 'from-purple-400 to-pink-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/20'
    },
    {
      icon: AlertTriangle,
      title: 'Real-time Alerts',
      description: 'Instant notifications and intelligent alerts to keep you and your loved ones informed about safety situations as they happen.',
      color: 'from-pink-400 to-red-400',
      bgColor: 'bg-pink-500/10',
      borderColor: 'border-pink-500/20'
    },
    {
      icon: Smartphone,
      title: 'Multi-Currency Support',
      description: 'Affordable pricing in your local currency with flexible payment options designed for users worldwide.',
      color: 'from-red-400 to-orange-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20'
    }
  ];

  return (
    <section className="py-24 px-4 sm:px-6 lg:px-8 relative">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-0 w-72 h-72 bg-emerald-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-0 w-72 h-72 bg-purple-500/5 rounded-full blur-3xl"></div>
      </div>
      
      <div className="max-w-7xl mx-auto relative">
        <div className="text-center mb-20">
          <div className="flex items-center justify-center mb-6">
            <Shield className="h-12 w-12 text-emerald-400 mr-4" />
            <h2 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
              Advanced Safety Features
            </h2>
          </div>
          <p className="text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
            Comprehensive security tools powered by cutting-edge technology, designed to keep you safe in every situation
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className={`group relative ${feature.bgColor} backdrop-blur-lg p-8 rounded-3xl border ${feature.borderColor} hover:border-opacity-50 transition-all duration-500 hover:transform hover:scale-105 hover:shadow-2xl`}
            >
              {/* Glow effect */}
              <div className={`absolute inset-0 bg-gradient-to-r ${feature.color} opacity-0 group-hover:opacity-10 rounded-3xl transition-opacity duration-500`}></div>
              
              <div className="relative">
                <div className={`w-16 h-16 bg-gradient-to-r ${feature.color} rounded-2xl flex items-center justify-center mb-6 group-hover:shadow-lg transition-all duration-300`}>
                  <feature.icon className="h-8 w-8 text-white" />
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-emerald-300 transition-colors duration-300">
                  {feature.title}
                </h3>
                
                <p className="text-slate-300 leading-relaxed group-hover:text-slate-200 transition-colors duration-300">
                  {feature.description}
                </p>
                
                {/* Hover indicator */}
                <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                  <Zap className="h-5 w-5 text-emerald-400" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom CTA */}
        <div className="text-center mt-20">
          <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50">
            <h3 className="text-2xl font-bold text-white mb-4">
              Ready to experience next-level safety?
            </h3>
            <p className="text-slate-300 mb-6 max-w-2xl mx-auto">
              Join thousands of users who trust T Safety to keep them secure every day with our advanced AI-powered protection system.
            </p>
            <button className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-8 py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-emerald-500/25">
              Start Your Safety Journey
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Features;