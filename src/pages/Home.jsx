import React, { useState, useEffect } from 'react';
import { ChevronRight, Play, Star, Users, Zap, Shield, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const Home = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  const scooterTypes = [
    {
      name: "Gyroscooter",
      image: "🛴",
      price: "$15/hour",
      features: ["Self-balancing", "LED lights", "30km range"],
      color: "from-purple-500 to-pink-500"
    },
    {
      name: "eBike",
      image: "🚲",
      price: "$12/hour",
      features: ["Electric motor", "GPS tracking", "45km range"],
      color: "from-blue-500 to-cyan-500"
    },
    {
      name: "Segway",
      image: "🛹",
      price: "$20/hour",
      features: ["Premium comfort", "App control", "25km range"],
      color: "from-green-500 to-teal-500"
    }
  ];

  const stats = [
    { icon: Users, value: "10K+", label: "Happy Riders" },
    { icon: MapPin, value: "50+", label: "Locations" },
    { icon: Star, value: "4.9", label: "Rating" },
    { icon: Zap, value: "24/7", label: "Support" }
  ];

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Daily Commuter",
      avatar: "👩‍💼",
      rating: 5,
      text: "DALScooter transformed my daily commute. Fast, reliable, and eco-friendly!"
    },
    {
      name: "Mike Chen",
      role: "Tourist",
      avatar: "👨‍🎓",
      rating: 5,
      text: "Perfect way to explore the city. The app is intuitive and scooters are well-maintained."
    },
    {
      name: "Emma Wilson",
      role: "Student",
      avatar: "👩‍🎓",
      rating: 5,
      text: "Affordable and convenient. The virtual assistant helped me book my first ride easily."
    }
  ];

  useEffect(() => {
    setIsVisible(true);
    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % scooterTypes.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="text-white overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-blue-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute top-40 left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
      </div>

      {/* Hero Section */}
      <div className="relative z-10 container mx-auto px-6 lg:px-8 pt-32 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div className={`transform transition-all duration-1000 ${isVisible ? 'translate-x-0 opacity-100' : '-translate-x-10 opacity-0'}`}>
            <h1 className="text-5xl lg:text-7xl font-bold leading-tight mb-6">
              <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-cyan-400 bg-clip-text text-transparent">
                Smart Mobility
              </span>
              <br />
              <span className="text-white">Redefined</span>
            </h1>
            
            <p className="text-xl text-gray-300 mb-8 leading-relaxed">
              Experience the future of urban transportation with our premium fleet of 
              gyroscooters, eBikes, and Segways. Powered by AI, secured by multi-cloud architecture.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link to="/register">
                <button className="group bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-4 rounded-full text-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 hover:shadow-xl">
                  Start Your Journey
                  <ChevronRight className="inline ml-2 group-hover:translate-x-1 transition-transform" size={20} />
                </button>
              </Link>
              
              <button className="group flex items-center px-8 py-4 rounded-full border border-purple-400 hover:bg-purple-400/10 transition-all duration-300">
                <Play className="mr-2 group-hover:scale-110 transition-transform" size={20} />
                Watch Demo
              </button>
            </div>
          </div>
          
          {/* Hero Animation */}
          <div className={`relative transform transition-all duration-1000 delay-300 ${isVisible ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0'}`}>
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/30 to-pink-500/30 rounded-3xl blur-3xl"></div>
              <div className="relative bg-gradient-to-r from-purple-500/10 to-pink-500/10 backdrop-blur-sm rounded-3xl p-8 border border-purple-500/20">
                <div className="grid grid-cols-3 gap-4">
                  {scooterTypes.map((scooter, index) => (
                    <div
                      key={index}
                      className={`transform transition-all duration-500 ${
                        currentSlide === index ? 'scale-110 z-10' : 'scale-90 opacity-70'
                      }`}
                    >
                      <div className={`bg-gradient-to-r ${scooter.color} p-6 rounded-2xl shadow-2xl`}>
                        <div className="text-4xl mb-2">{scooter.image}</div>
                        <h3 className="font-bold text-lg">{scooter.name}</h3>
                        <p className="text-sm opacity-90">{scooter.price}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="relative z-10 container mx-auto px-6 lg:px-8 py-20">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="text-center transform hover:scale-105 transition-all duration-300"
            >
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-2xl p-6 border border-purple-500/20">
                <stat.icon className="w-8 h-8 mx-auto mb-4 text-purple-400" />
                <div className="text-3xl font-bold mb-2">{stat.value}</div>
                <div className="text-gray-400">{stat.label}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Features Section */}
      <div id="features" className="relative z-10 container mx-auto px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              Why Choose DALScooter?
            </span>
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Advanced technology meets sustainable transportation in our premium mobility platform
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {scooterTypes.map((scooter, index) => (
            <div
              key={index}
              className="group bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-3xl p-8 border border-slate-600/20 hover:border-purple-500/30 transition-all duration-500 hover:transform hover:scale-105"
            >
              <div className={`w-16 h-16 bg-gradient-to-r ${scooter.color} rounded-2xl flex items-center justify-center text-2xl mb-6 group-hover:scale-110 transition-transform duration-300`}>
                {scooter.image}
              </div>
              
              <h3 className="text-2xl font-bold mb-4">{scooter.name}</h3>
              <p className="text-3xl font-bold text-purple-400 mb-6">{scooter.price}</p>
              
              <ul className="space-y-3">
                {scooter.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center text-gray-300">
                    <div className="w-2 h-2 bg-purple-400 rounded-full mr-3"></div>
                    {feature}
                  </li>
                ))}
              </ul>
              
              <Link to="/catalog">
                <button className="w-full mt-8 bg-gradient-to-r from-purple-600 to-pink-600 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105">
                  Book Now
                </button>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {/* Testimonials Section */}
      <div className="relative z-10 container mx-auto px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              What Our Riders Say
            </span>
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Join thousands of satisfied customers who've revolutionized their daily commute
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <div
              key={index}
              className="bg-gradient-to-r from-slate-800/50 to-slate-700/50 backdrop-blur-sm rounded-2xl p-8 border border-slate-600/20 hover:border-purple-500/30 transition-all duration-300"
            >
              <div className="flex items-center mb-6">
                <div className="text-3xl mr-4">{testimonial.avatar}</div>
                <div>
                  <h4 className="font-bold text-lg">{testimonial.name}</h4>
                  <p className="text-gray-400">{testimonial.role}</p>
                </div>
              </div>
              
              <div className="flex mb-4">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 text-yellow-400 fill-current" />
                ))}
              </div>
              
              <p className="text-gray-300 italic">"{testimonial.text}"</p>
            </div>
          ))}
        </div>
      </div>

      {/* How It Works Section */}
      <div className="relative z-10 container mx-auto px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              How It Works
            </span>
          </h2>
          <p className="text-xl text-gray-300 max-w-3xl mx-auto">
            Get started in just a few simple steps
          </p>
        </div>

        <div className="grid lg:grid-cols-4 gap-8">
          {[
            { step: "1", title: "Sign Up", description: "Create your account with secure multi-factor authentication", icon: "📱" },
            { step: "2", title: "Find Scooter", description: "Use our app to locate available scooters near you", icon: "📍" },
            { step: "3", title: "Unlock & Ride", description: "Scan QR code or use access code to unlock and start riding", icon: "🔓" },
            { step: "4", title: "Park & Pay", description: "Park safely and payment is processed automatically", icon: "💳" }
          ].map((item, index) => (
            <div key={index} className="text-center">
              <div className="bg-gradient-to-r from-purple-500/20 to-pink-500/20 backdrop-blur-sm rounded-2xl p-8 border border-purple-500/20 mb-6">
                <div className="text-4xl mb-4">{item.icon}</div>
                <div className="text-6xl font-bold text-purple-400 mb-4">{item.step}</div>
                <h3 className="text-xl font-bold mb-4">{item.title}</h3>
                <p className="text-gray-300">{item.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Section */}
      <div className="relative z-10 container mx-auto px-6 lg:px-8 py-20">
        <div className="bg-gradient-to-r from-purple-600/20 to-pink-600/20 backdrop-blur-sm rounded-3xl p-12 border border-purple-500/20 text-center">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            Ready to <span className="bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">Ride?</span>
          </h2>
          <p className="text-xl text-gray-300 mb-8 max-w-2xl mx-auto">
            Join thousands of satisfied riders and experience the future of urban mobility today.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register">
              <button className="bg-gradient-to-r from-purple-600 to-pink-600 px-12 py-4 rounded-full text-lg font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 hover:shadow-2xl">
                Get Started Now
              </button>
            </Link>
            <Link to="/catalog">
              <button className="border border-purple-400 px-12 py-4 rounded-full text-lg font-semibold hover:bg-purple-400/10 transition-all duration-300">
                Browse Scooters
              </button>
            </Link>
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>
    </div>
  );
};

export default Home;