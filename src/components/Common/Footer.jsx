import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Facebook, Twitter, Instagram, Linkedin, Send, ChevronUp } from 'lucide-react';

const Footer = () => {
  const [email, setEmail] = useState('');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);
  const currentYear = new Date().getFullYear();

  const footerSections = [
    {
      title: "Services",
      links: [
        { name: "Gyroscooter Rental", href: "/catalog?type=gyroscooter" },
        { name: "eBike Sharing", href: "/catalog?type=ebike" },
        { name: "Segway Tours", href: "/catalog?type=segway" },
        { name: "Corporate Plans", href: "/corporate" },
        { name: "Fleet Management", href: "/fleet" }
      ]
    },
    {
      title: "Support",
      links: [
        { name: "Help Center", href: "/help" },
        { name: "Safety Guide", href: "/safety" },
        { name: "Contact Us", href: "/contact" },
        { name: "Report Issue", href: "/report" },
        { name: "Live Chat", href: "#chat" }
      ]
    },
    {
      title: "Company",
      links: [
        { name: "About Us", href: "/about" },
        { name: "Careers", href: "/careers" },
        { name: "Press", href: "/press" },
        { name: "Investors", href: "/investors" },
        { name: "Blog", href: "/blog" }
      ]
    },
    {
      title: "Legal",
      links: [
        { name: "Privacy Policy", href: "/privacy" },
        { name: "Terms of Service", href: "/terms" },
        { name: "Cookie Policy", href: "/cookies" },
        { name: "Accessibility", href: "/accessibility" },
        { name: "Refund Policy", href: "/refunds" }
      ]
    }
  ];

  const socialLinks = [
    { 
      name: "Facebook", 
      icon: Facebook, 
      href: "https://facebook.com/dalscooter",
      color: "hover:text-blue-400"
    },
    { 
      name: "Twitter", 
      icon: Twitter, 
      href: "https://twitter.com/dalscooter",
      color: "hover:text-sky-400"
    },
    { 
      name: "Instagram", 
      icon: Instagram, 
      href: "https://instagram.com/dalscooter",
      color: "hover:text-pink-400"
    },
    { 
      name: "LinkedIn", 
      icon: Linkedin, 
      href: "https://linkedin.com/company/dalscooter",
      color: "hover:text-blue-500"
    }
  ];

  const contactInfo = [
    { 
      icon: Mail, 
      text: "support@dalscooter.com", 
      href: "mailto:support@dalscooter.com",
      label: "Email Support"
    },
    { 
      icon: Phone, 
      text: "+1 (555) 123-4567", 
      href: "tel:+15551234567",
      label: "24/7 Support"
    },
    { 
      icon: MapPin, 
      text: "Halifax, NS, Canada", 
      href: "https://maps.google.com/?q=Halifax,NS,Canada",
      label: "Headquarters"
    }
  ];

  const quickStats = [
    { value: "10K+", label: "Happy Riders" },
    { value: "50+", label: "Locations" },
    { value: "4.9★", label: "Rating" },
    { value: "24/7", label: "Support" }
  ];

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;

    setIsSubscribing(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      setSubscribed(true);
      setEmail('');
    } catch (error) {
      console.error('Newsletter subscription failed:', error);
    } finally {
      setIsSubscribing(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-900/95 backdrop-blur-sm border-t border-slate-700/50">
      <div className="container mx-auto px-6 lg:px-8">
        {/* Main Footer Content */}
        <div className="py-16">
          <div className="grid lg:grid-cols-6 gap-8">
            {/* Brand Section */}
            <div className="lg:col-span-2">
              <Link to="/" className="flex items-center space-x-3 mb-6 group">
                <div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <span className="text-2xl font-bold text-white">D</span>
                </div>
                <span className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                  DALScooter
                </span>
              </Link>
              
              <p className="text-gray-400 mb-6 leading-relaxed">
                Revolutionizing urban transportation with smart, sustainable mobility solutions. 
                Experience the future of commuting with our premium fleet of electric vehicles.
              </p>
              
              {/* Quick Stats */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                {quickStats.map((stat, index) => (
                  <div key={index} className="text-center p-3 bg-slate-800/30 rounded-lg border border-slate-700/30">
                    <div className="text-lg font-bold text-purple-400">{stat.value}</div>
                    <div className="text-xs text-gray-400">{stat.label}</div>
                  </div>
                ))}
              </div>
              
              {/* Contact Info */}
              <div className="space-y-3">
                {contactInfo.map((contact, index) => (
                  <a
                    key={index}
                    href={contact.href}
                    target={contact.href.startsWith('http') ? '_blank' : '_self'}
                    rel={contact.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                    className="flex items-center space-x-3 text-gray-400 hover:text-purple-400 transition-colors group"
                  >
                    <contact.icon size={18} className="group-hover:scale-110 transition-transform" />
                    <div>
                      <span className="block">{contact.text}</span>
                      <span className="text-xs text-gray-500">{contact.label}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>

            {/* Footer Links */}
            {footerSections.map((section, index) => (
              <div key={index}>
                <h4 className="font-semibold text-white mb-6 text-lg">{section.title}</h4>
                <ul className="space-y-3">
                  {section.links.map((link, linkIndex) => (
                    <li key={linkIndex}>
                      <Link
                        to={link.href}
                        className="text-gray-400 hover:text-purple-400 transition-colors duration-300 text-sm hover:translate-x-1 transform inline-block"
                      >
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Newsletter Section */}
        <div className="py-8 border-t border-slate-700/50">
          <div className="grid lg:grid-cols-2 gap-8 items-center">
            <div>
              <h3 className="text-2xl font-bold text-white mb-2">
                Stay in the Loop
              </h3>
              <p className="text-gray-400">
                Get the latest updates, exclusive offers, and mobility insights delivered to your inbox.
              </p>
            </div>
            
            <div>
              {subscribed ? (
                <div className="flex items-center space-x-3 text-green-400">
                  <div className="w-8 h-8 bg-green-500/20 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <span className="font-medium">Thanks for subscribing!</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-1">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email address"
                      className="w-full px-4 py-3 bg-slate-800/50 border border-slate-600/20 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all duration-300 text-white placeholder-gray-400"
                      required
                    />
                  </div>
                  <button 
                    type="submit"
                    disabled={isSubscribing}
                    className="bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-3 rounded-xl font-semibold hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-105 text-white flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {isSubscribing ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <Send size={18} />
                        <span>Subscribe</span>
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div className="py-8 border-t border-slate-700/50">
          <div className="flex flex-col lg:flex-row justify-between items-center space-y-4 lg:space-y-0">
            {/* Copyright */}
            <div className="text-gray-400 text-center lg:text-left">
              <p>&copy; {currentYear} DALScooter. All rights reserved.</p>
              <p className="text-sm mt-1">
                Built with ❤️ for sustainable mobility • Powered by multi-cloud architecture
              </p>
            </div>

            {/* Social Links */}
            <div className="flex items-center space-x-6">
              <span className="text-gray-400 text-sm">Follow us:</span>
              <div className="flex space-x-4">
                {socialLinks.map((social, index) => (
                  <a
                    key={index}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-10 h-10 bg-slate-800/50 border border-slate-600/20 rounded-lg flex items-center justify-center text-gray-400 ${social.color} hover:border-purple-500/30 transition-all duration-300 hover:scale-110 hover:bg-slate-700/50`}
                    aria-label={social.name}
                  >
                    <social.icon size={18} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Trust Indicators */}
        <div className="py-8 border-t border-slate-700/50">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center group">
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">🔒</div>
              <div className="text-sm font-medium text-white mb-1">Secure Payments</div>
              <div className="text-xs text-gray-400">256-bit SSL Encryption</div>
            </div>
            
            <div className="text-center group">
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">🌱</div>
              <div className="text-sm font-medium text-white mb-1">Eco-Friendly</div>
              <div className="text-xs text-gray-400">100% Electric Fleet</div>
            </div>
            
            <div className="text-center group">
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">📞</div>
              <div className="text-sm font-medium text-white mb-1">24/7 Support</div>
              <div className="text-xs text-gray-400">Always Here to Help</div>
            </div>
            
            <div className="text-center group">
              <div className="text-3xl mb-3 group-hover:scale-110 transition-transform">⚡</div>
              <div className="text-sm font-medium text-white mb-1">Instant Access</div>
              <div className="text-xs text-gray-400">Ready in Seconds</div>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="py-6 border-t border-slate-700/50">
          <div className="text-center">
            <p className="text-xs text-gray-500 mb-4">
              DALScooter is committed to providing safe, sustainable, and accessible transportation solutions. 
              Our vehicles are regularly maintained and sanitized for your safety and comfort.
            </p>
            <div className="flex flex-wrap justify-center items-center space-x-6 text-xs text-gray-500">
              <span>ISO 27001 Certified</span>
              <span>•</span>
              <span>GDPR Compliant</span>
              <span>•</span>
              <span>Carbon Neutral</span>
              <span>•</span>
              <span>Accessibility AAA</span>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll to Top Button */}
      <button
        onClick={scrollToTop}
        className="fixed bottom-8 right-8 w-12 h-12 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full flex items-center justify-center text-white hover:from-purple-700 hover:to-pink-700 transition-all duration-300 transform hover:scale-110 shadow-xl z-40 group"
        aria-label="Scroll to top"
      >
        <ChevronUp size={24} className="group-hover:-translate-y-1 transition-transform" />
      </button>

      {/* Floating Action Button for Mobile */}
      <div className="fixed bottom-24 right-8 md:hidden">
        <Link to="/catalog">
          <button className="w-14 h-14 bg-gradient-to-r from-green-500 to-teal-500 rounded-full flex items-center justify-center text-white shadow-xl hover:shadow-2xl transition-all duration-300 transform hover:scale-110">
            <span className="text-2xl">🚲</span>
          </button>
        </Link>
      </div>

      {/* Background Pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none">
        <div className="absolute top-10 left-10 w-32 h-32 bg-purple-500 rounded-full mix-blend-multiply filter blur-xl"></div>
        <div className="absolute bottom-10 right-10 w-32 h-32 bg-pink-500 rounded-full mix-blend-multiply filter blur-xl"></div>
      </div>
    </footer>
  );
};

export default Footer;