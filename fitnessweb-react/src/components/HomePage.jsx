"use client"

import { useState } from "react"
import AuthModal from "./AuthModal"
import Navigation from "./Navigation"

export default function HomePage({
  onShowAuth,
  onNavigate,
  user,
  onLogout,
  onShowProfile,
  onShowWorkoutCalendar,
  onShowUserDashboard,
  onShowCommunity,
  onShowTrainerDashboard,
  onShowAdminDashboard,
  onShowHome,
}) {
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authMode, setAuthMode] = useState("login") // 'login' or 'signup'

  const features = [
    {
      icon: "📊",
      title: "Smart Calorie Tracking",
      description: "Track your daily calorie intake with our comprehensive food database and smart recommendations.",
    },
    {
      icon: "🎯",
      title: "Personalized Workouts",
      description: "Get customized workout plans based on your fitness goals and current fitness level.",
    },
    {
      icon: "📈",
      title: "Progress Analytics",
      description: "Visualize your progress with detailed charts and insights to stay motivated.",
    },
    {
      icon: "👥",
      title: "Community Support",
      description: "Connect with like-minded individuals and share your fitness journey.",
    },
  ]

  const testimonials = [
    {
      name: "Sarah Johnson",
      role: "Fitness Enthusiast",
      content:
        "FitTracker has completely transformed how I approach my fitness goals. The calorie tracking is so accurate!",
      rating: 5,
    },
    {
      name: "Mike Chen",
      role: "Personal Trainer",
      content: "I recommend FitTracker to all my clients. The workout plans are comprehensive and easy to follow.",
      rating: 5,
    },
    {
      name: "Emily Davis",
      role: "Nutritionist",
      content: "The nutrition tracking features are outstanding. My clients love the detailed macro breakdowns.",
      rating: 5,
    },
  ]

  const handleLogin = (userData) => {
    onShowAuth(userData)
    setShowAuthModal(false)
  }

  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <Navigation
        user={user}
        onLogout={onLogout}
        onShowProfile={onShowProfile}
        onShowAuth={onShowAuth}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        onShowWorkoutCalendar={onShowWorkoutCalendar}
        onShowUserDashboard={onShowUserDashboard}
        onShowCommunity={onShowCommunity}
        onShowTrainerDashboard={onShowTrainerDashboard}
        onShowAdminDashboard={onShowAdminDashboard}
        onShowHome={onShowHome}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        mode={authMode}
        onLogin={handleLogin}
        onSwitchMode={(mode) => setAuthMode(mode)}
      />

      {/* Hero Section */}
      <section id="home" className="hero-section relative min-h-screen flex items-center justify-center pt-16">
        <div className="hero-background"></div>
        <div className="hero-overlay"></div>

        <div className="relative z-10 container mx-auto px-6 text-center text-white">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">Transform Your Fitness Journey</h1>
          <p className="text-xl md:text-2xl mb-8 max-w-3xl mx-auto leading-relaxed opacity-90">
            Track your workouts, monitor your nutrition, and achieve your fitness goals with our comprehensive fitness
            application.
          </p>
          <button
            onClick={() => {
              if (user) {
                const element = document.getElementById("features")
                if (element) {
                  const offsetTop = element.offsetTop - 80
                  window.scrollTo({ top: offsetTop, behavior: "smooth" })
                }
              } else {
                setAuthMode("signup")
                setShowAuthModal(true)
              }
            }}
            className="cta-button"
          >
            {user ? "Explore Features" : "Get Started Today"}
          </button>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">Why Choose FitTracker?</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Our comprehensive platform provides everything you need to achieve your fitness goals
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-white p-8 rounded-xl shadow-lg hover:shadow-xl transition-shadow duration-300 text-center group hover:transform hover:scale-105"
              >
                <div className="text-purple-600 mb-4 flex justify-center group-hover:scale-110 transition-transform text-4xl">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{feature.title}</h3>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-gradient-to-r from-purple-600 to-blue-600 text-white">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold mb-2">50K+</div>
              <div className="text-purple-200">Active Users</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">1M+</div>
              <div className="text-purple-200">Workouts Tracked</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">500K+</div>
              <div className="text-purple-200">Meals Logged</div>
            </div>
            <div>
              <div className="text-4xl font-bold mb-2">98%</div>
              <div className="text-purple-200">User Satisfaction</div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-xl text-gray-600">Get started in just 3 simple steps</p>
          </div>

          <div className="grid md:grid-cols-3 gap-12">
            <div className="text-center">
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-purple-600">1</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Create Your Profile</h3>
              <p className="text-gray-600">Set up your personal profile with your fitness goals and preferences</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-purple-600">2</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Track Your Progress</h3>
              <p className="text-gray-600">Log your workouts, meals, and monitor your daily activities</p>
            </div>
            <div className="text-center">
              <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-2xl font-bold text-purple-600">3</span>
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-3">Achieve Your Goals</h3>
              <p className="text-gray-600">Watch your progress and celebrate as you reach your fitness milestones</p>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section id="about" className="py-20 bg-gray-50">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">About FitTracker</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              We're passionate about helping people achieve their fitness goals through technology and community
              support.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-12 items-center mb-16">
            <div>
              <h3 className="text-3xl font-bold text-gray-900 mb-6">Our Mission</h3>
              <p className="text-lg text-gray-600 mb-6">
                At FitTracker, we believe that everyone deserves access to the tools and support they need to live a
                healthier life. Our mission is to make fitness tracking simple, effective, and enjoyable for people of
                all fitness levels.
              </p>
              <p className="text-lg text-gray-600">
                We combine cutting-edge technology with proven fitness science to deliver personalized experiences that
                help you reach your goals faster and maintain long-term healthy habits.
              </p>
            </div>
            <div className="bg-white p-8 rounded-xl shadow-lg">
              <div className="grid grid-cols-2 gap-6">
                <div className="text-center">
                  <div className="text-4xl text-purple-600 mx-auto mb-3">🏆</div>
                  <h4 className="font-semibold text-gray-900">Award Winning</h4>
                  <p className="text-sm text-gray-600">Best Fitness App 2024</p>
                </div>
                <div className="text-center">
                  <div className="text-4xl text-purple-600 mx-auto mb-3">🔒</div>
                  <h4 className="font-semibold text-gray-900">Secure & Private</h4>
                  <p className="text-sm text-gray-600">Your data is protected</p>
                </div>
                <div className="text-center">
                  <div className="text-4xl text-purple-600 mx-auto mb-3">⏰</div>
                  <h4 className="font-semibold text-gray-900">24/7 Support</h4>
                  <p className="text-sm text-gray-600">Always here to help</p>
                </div>
                <div className="text-center">
                  <div className="text-4xl text-purple-600 mx-auto mb-3">👥</div>
                  <h4 className="font-semibold text-gray-900">Community</h4>
                  <p className="text-sm text-gray-600">Join 50K+ users</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-8">
            <h3 className="text-2xl font-bold text-gray-900 mb-6 text-center">Our Story</h3>
            <div className="grid md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-lg font-bold text-purple-600">2020</span>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Founded</h4>
                <p className="text-gray-600 text-sm">Started with a simple idea to make fitness tracking easier</p>
              </div>
              <div className="text-center">
                <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-lg font-bold text-purple-600">2022</span>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Growth</h4>
                <p className="text-gray-600 text-sm">Reached 10,000 active users and launched mobile app</p>
              </div>
              <div className="text-center">
                <div className="bg-purple-100 w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-lg font-bold text-purple-600">2024</span>
                </div>
                <h4 className="font-semibold text-gray-900 mb-2">Today</h4>
                <p className="text-gray-600 text-sm">50K+ users and expanding globally with new features</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">What Our Users Say</h2>
            <p className="text-xl text-gray-600">Join thousands of satisfied users who transformed their lives</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="bg-gray-50 p-8 rounded-xl shadow-lg">
                <div className="flex mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i} className="text-yellow-400 text-xl">
                      ⭐
                    </span>
                  ))}
                </div>
                <p className="text-gray-600 mb-6 italic">"{testimonial.content}"</p>
                <div>
                  <div className="font-semibold text-gray-900">{testimonial.name}</div>
                  <div className="text-sm text-gray-500">{testimonial.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-purple-600 to-blue-600 text-white">
        <div className="container mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold mb-4">Ready to Start Your Fitness Journey?</h2>
          <p className="text-xl mb-8 opacity-90">Join thousands of users who are already transforming their lives</p>
          <button
            onClick={() => {
              if (user) {
                const element = document.getElementById("features")
                if (element) {
                  const offsetTop = element.offsetTop - 80
                  window.scrollTo({ top: offsetTop, behavior: "smooth" })
                }
              } else {
                setAuthMode("signup")
                setShowAuthModal(true)
              }
            }}
            className="bg-white text-purple-600 px-8 py-4 rounded-lg text-lg font-semibold hover:bg-gray-100 transform hover:scale-105 transition-all duration-300 shadow-2xl inline-flex items-center"
          >
            {user ? "Explore Features" : "Start Free Trial"}
            <span className="ml-2">→</span>
          </button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center space-x-2 mb-4">
                <span className="text-2xl">📊</span>
                <span className="text-2xl font-bold">FitTracker</span>
              </div>
              <p className="text-gray-400">Transform your fitness journey with our comprehensive tracking platform.</p>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Features</h3>
              <ul className="space-y-2 text-gray-400">
                <li>Calorie Tracking</li>
                <li>Workout Plans</li>
                <li>Progress Analytics</li>
                <li>Nutrition Monitoring</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li>Help Center</li>
                <li>Contact Us</li>
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
              </ul>
            </div>
            <div>
              <h3 className="text-lg font-semibold mb-4">Connect</h3>
              <ul className="space-y-2 text-gray-400">
                <li>Facebook</li>
                <li>Twitter</li>
                <li>Instagram</li>
                <li>YouTube</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-8 pt-8 text-center text-gray-400">
            <p>&copy; 2024 FitTracker. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
