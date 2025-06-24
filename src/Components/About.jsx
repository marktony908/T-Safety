import React from 'react';
import { Shield, Target, Users, Zap, CheckCircle, Star, Award, Globe } from 'lucide-react';

const About = () => {
  const stats = [
    { number: '50B+', label: 'Active Users', icon: Users },
    { number: '99.9%', label: 'Uptime', icon: CheckCircle },
    { number: '24/7', label: 'Support', icon: Shield },
    { number: '150+', label: 'Countries', icon: Globe }
  ];

  const values = [
    {
      icon: Target,
      title: 'Precision',
      description: 'Accurate location tracking and real-time monitoring for precise safety information with advanced GPS technology.',
      color: 'from-emerald-400 to-cyan-400'
    },
    {
      icon: Users,
      title: 'Community',
      description: 'Connect with trusted contacts and build a network of safety around you with our intelligent contact management.',
      color: 'from-cyan-400 to-blue-400'
    },
    {
      icon: Zap,
      title: 'Speed',
      description: 'Instant alerts and rapid response times when safety situations arise with our lightning-fast notification system.',
      color: 'from-blue-400 to-purple-400'
    }
  ];

  const features = [
    'Peace of mind for you and your family',
    'Instant emergency response capabilities',
    'Advanced privacy and security controls',
    '24/7 monitoring and support',
    'AI-powered risk assessment',
    'Multi-device synchronization'
  ];

  return (
    <section className="min-h-screen py-20 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-emerald-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-purple-500/5 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/3 rounded-full blur-3xl"></div>
      </div>

      <div className="max-w-6xl mx-auto relative">
        {/* Header */}
        <div className="text-center mb-20">
          <div className="flex items-center justify-center mb-8">
            <div className="relative">
              <Shield className="h-20 w-20 text-emerald-400" />
              <div className="absolute inset-0 bg-emerald-400/20 rounded-full blur-xl"></div>
            </div>
          </div>
          <h1 className="text-5xl md:text-6xl font-bold mb-8">
            <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
              About 
            </span>
            <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
              T Safety
            </span>
          </h1>
          <p className="text-xl text-slate-300 leading-relaxed max-w-4xl mx-auto">
            T Safety is a revolutionary personal security platform designed to keep you and your loved ones safe 
            in an increasingly connected world through cutting-edge technology and intelligent monitoring.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20">
          {stats.map((stat, index) => (
            <div key={index} className="text-center group">
              <div className="bg-slate-800/30 backdrop-blur-lg p-6 rounded-2xl border border-slate-700/50 hover:border-slate-600/50 transition-all duration-300 hover:transform hover:scale-105">
                <stat.icon className="h-8 w-8 text-emerald-400 mx-auto mb-3" />
                <div className="text-3xl font-bold text-white mb-1">{stat.number}</div>
                <div className="text-slate-300 text-sm">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Mission & Benefits */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-20">
          <div>
            <h2 className="text-3xl font-bold text-white mb-6 flex items-center">
              <Award className="h-8 w-8 text-emerald-400 mr-3" />
              Our Mission
            </h2>
            <p className="text-slate-300 leading-relaxed mb-6 text-lg">
              We believe everyone deserves to feel safe and secure, whether they're at home, traveling, or exploring new places. 
              T Safety leverages cutting-edge technology to provide real-time safety monitoring and emergency response capabilities.
            </p>
            <p className="text-slate-300 leading-relaxed text-lg">
              Our platform combines location tracking, identity verification, and intelligent monitoring to create a comprehensive 
              safety net that adapts to your lifestyle and needs.
            </p>
          </div>
          
          <div className="bg-slate-800/30 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50">
            <h3 className="text-2xl font-bold text-white mb-6 flex items-center">
              <Star className="h-6 w-6 text-emerald-400 mr-2" />
              Key Benefits
            </h3>
            <div className="space-y-4">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center group">
                  <div className="w-6 h-6 bg-gradient-to-r from-emerald-400 to-cyan-400 rounded-full flex items-center justify-center mr-4 flex-shrink-0 group-hover:shadow-lg transition-all duration-300">
                    <CheckCircle className="h-3 w-3 text-white" />
                  </div>
                  <span className="text-slate-300 group-hover:text-white transition-colors duration-300">{feature}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Values */}
        <div className="mb-20">
          <h2 className="text-3xl font-bold text-white text-center mb-12">Our Core Values</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((value, index) => (
              <div
                key={index}
                className="group bg-slate-800/30 backdrop-blur-lg p-8 rounded-3xl border border-slate-700/50 hover:border-slate-600/50 transition-all duration-500 hover:transform hover:scale-105 text-center"
              >
                <div className={`w-16 h-16 bg-gradient-to-r ${value.color} rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:shadow-lg transition-all duration-300`}>
                  <value.icon className="h-8 w-8 text-white" />
                </div>
                <h3 className="text-2xl font-bold text-white mb-4 group-hover:text-emerald-300 transition-colors duration-300">
                  {value.title}
                </h3>
                <p className="text-slate-300 leading-relaxed group-hover:text-slate-200 transition-colors duration-300">
                  {value.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-lg p-12 rounded-3xl border border-slate-700/50 text-center">
          <h2 className="text-3xl font-bold text-white mb-6">
            Ready to enhance your safety?
          </h2>
          <p className="text-slate-300 mb-8 text-lg max-w-2xl mx-auto">
            Join Billions of users who trust T Safety to keep them secure every day with our advanced 
            AI-powered protection system and 24/7 monitoring capabilities.
          </p>
          <button className="bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white px-10 py-4 rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-emerald-500/25">
            Start Your Safety Journey
          </button>
        </div>
      </div>
    </section>
  );
};

export default About;