import React from 'react';
import { Shield, MapPin, Home, Car, Users, ArrowRight, Sparkles } from 'lucide-react';

const Hero = ({ onGetStarted }) => {
  return (
    <section className="relative min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/30 via-slate-900/50 to-emerald-900/30"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl animate-pulse delay-500"></div>
      </div>
      
      <div className="relative max-w-6xl mx-auto text-center">
        <div className="mb-12">
          {/* Logo with glow effect */}
          <div className="relative mb-8 flex justify-center">
            <div className="relative">
              <Shield className="h-24 w-24 text-emerald-400 animate-pulse" />
              <div className="absolute inset-0 bg-emerald-400/30 rounded-full blur-xl animate-pulse"></div>
              <Sparkles className="absolute -top-2 -right-2 h-6 w-6 text-cyan-400 animate-bounce" />
            </div>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold mb-8 leading-tight">
            <span className="bg-gradient-to-r from-white via-emerald-200 to-cyan-200 bg-clip-text text-transparent">
              Your Safety, Our
            </span>
            <br />
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent animate-pulse">
              Priority
            </span>
          </h1>
          
          <p className="text-xl md:text-2xl text-slate-300 mb-12 max-w-4xl mx-auto leading-relaxed">
            Revolutionary personal security system that keeps you connected and protected wherever you go. 
            <span className="text-emerald-400 font-semibold"> Share your location</span>, 
            <span className="text-cyan-400 font-semibold"> monitor your surroundings</span>, and 
            <span className="text-purple-400 font-semibold"> stay safe</span> with T Safety.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-16">
          {[
            { icon: MapPin, label: 'Smart Location', color: 'from-emerald-400 to-cyan-400' },
            { icon: Home, label: 'Home Security', color: 'from-cyan-400 to-blue-400' },
            { icon: Car, label: 'Vehicle Safety', color: 'from-blue-400 to-purple-400' },
            { icon: Users, label: 'Emergency Network', color: 'from-purple-400 to-pink-400' }
          ].map((feature, index) => (
            <div 
              key={index}
              className="group bg-slate-800/30 backdrop-blur-lg p-6 rounded-2xl border border-slate-700/50 hover:border-slate-600/50 transition-all duration-300 hover:transform hover:scale-105 hover:shadow-2xl"
            >
              <div className={`w-12 h-12 bg-gradient-to-r ${feature.color} rounded-xl flex items-center justify-center mx-auto mb-4 group-hover:shadow-lg transition-all duration-300`}>
                <feature.icon className="h-6 w-6 text-white" />
              </div>
              <span className="text-sm font-medium text-slate-300 group-hover:text-white transition-colors duration-300">
                {feature.label}
              </span>
            </div>
          ))}
        </div>

        {/* CTA Buttons */}
        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-16">
          <button
            onClick={onGetStarted}
            className="group relative bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-10 py-4 rounded-2xl text-lg font-semibold transition-all duration-300 transform hover:scale-105 shadow-2xl hover:shadow-emerald-500/25 flex items-center"
          >
            Get Started Now
            <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform duration-200" />
            <div className="absolute inset-0 bg-gradient-to-r from-emerald-400/20 to-cyan-400/20 rounded-2xl blur-xl group-hover:blur-2xl transition-all duration-300"></div>
          </button>
          
          <button className="group bg-slate-800/50 backdrop-blur-lg border-2 border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 hover:border-emerald-400 px-10 py-4 rounded-2xl text-lg font-semibold transition-all duration-300 hover:shadow-lg">
            Learn More
            <div className="absolute inset-0 bg-emerald-400/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>
        </div>

        {/* Trust Indicator */}
        <div className="flex items-center justify-center space-x-8 text-slate-400">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span className="text-sm">Trusted by 50K+ users</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse delay-300"></div>
            <span className="text-sm">99.9% Uptime</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-purple-400 rounded-full animate-pulse delay-700"></div>
            <span className="text-sm">24/7 Support</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;