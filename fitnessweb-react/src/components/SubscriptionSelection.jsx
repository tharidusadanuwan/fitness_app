"use client"

import { useState } from "react"
import { Check, Crown, Star, X } from "lucide-react"

export default function SubscriptionSelection({ user, onSubscriptionSuccess, onBack }) {
  const [selectedPlan, setSelectedPlan] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)
  const [showPaymentPopup, setShowPaymentPopup] = useState(false)
  const [paymentData, setPaymentData] = useState({
    cardNumber: "",
    expiryDate: "",
    cvv: "",
    cardholderName: "",
  })

  const plans = [
    {
      id: "free",
      name: "Free Trial",
      price: 0,
      duration: "15 days",
      description: "Perfect for trying out our platform",
      features: ["Basic calorie tracking", "Simple workout logging", "Limited meal database", "Basic progress charts"],
      icon: Star,
      popular: false,
      color: "bg-purple-600",
    },
    {
      id: "monthly",
      name: "Monthly Pro",
      price: 10,
      duration: "30 days",
      description: "Full access with monthly flexibility",
      features: [
        "Advanced calorie tracking",
        "Comprehensive workout plans",
        "Full meal database access",
        "Detailed analytics & reports",
        "Custom goal setting",
        "Priority support",
      ],
      icon: Star,
      popular: true,
      color: "bg-blue-600",
    },
    {
      id: "yearly",
      name: "Yearly Pro",
      price: 90,
      duration: "365 days",
      description: "Best value for serious fitness enthusiasts",
      features: [
        "Everything in Monthly Pro",
        "Advanced meal planning",
        "Personalized workout recommendations",
        "Nutrition coaching insights",
        "Premium analytics dashboard",
        "24/7 priority support",
        "Exclusive content access",
      ],
      icon: Crown,
      popular: false,
      color: "bg-purple-600",
    },
  ]

  const handlePlanSelect = async (planId) => {
    if (planId === "free") {
      // Process free plan immediately
      setSelectedPlan(planId)
      setIsProcessing(true)
      await processSubscription(planId)
    } else {
      // Show payment popup for paid plans
      setSelectedPlan(planId)
      setShowPaymentPopup(true)
    }
  }

  const validatePaymentForm = () => {
    const { cardNumber, expiryDate, cvv, cardholderName } = paymentData
    const isValid =
      cardNumber.replace(/\s/g, "").length >= 13 && // Allow 13+ digits for different card types
      expiryDate.length >= 4 && // Allow MM/YY format
      cvv.length >= 3 &&
      cardholderName.trim().length >= 2 // At least 2 characters for name
    return isValid
  }

  const processSubscription = async (planId) => {
    try {
      const token = localStorage.getItem("authToken")
      const selectedPlanData = plans.find((p) => p.id === planId)

      const response = await fetch("http://localhost:5000/api/subscription", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subscription: planId,
          amount: selectedPlanData.price,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Subscription created successfully:", data)

        // Update user data with subscription info
        const updatedUser = {
          ...user,
          subscription: planId,
          subscriptionExpiry: data.subscription.expiryDate,
        }
        localStorage.setItem("fitnessUser", JSON.stringify(updatedUser))

        onSubscriptionSuccess()
      } else {
        const errorData = await response.json()
        console.error("Subscription creation failed:", errorData.message)
        alert(`Failed to create subscription: ${errorData.message}`)
      }
    } catch (error) {
      console.error("Error creating subscription:", error)
      alert("Network error. Please check your connection and try again.")
    } finally {
      setIsProcessing(false)
      setSelectedPlan("")
      setShowPaymentPopup(false)
    }
  }

  const handlePaymentSubmit = async (e) => {
    e.preventDefault()

    if (!validatePaymentForm()) {
      alert("Please fill in all payment details correctly")
      return
    }

    setIsProcessing(true)

    try {
      await processSubscription(selectedPlan)
    } catch (error) {
      console.error("Payment processing error:", error)
      alert("Payment failed. Please try again.")
      setIsProcessing(false)
    }
  }

  const formatCardNumber = (value) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "")
    const matches = v.match(/\d{4,16}/g)
    const match = (matches && matches[0]) || ""
    const parts = []
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4))
    }
    if (parts.length) {
      return parts.join(" ")
    } else {
      return v
    }
  }

  const formatExpiryDate = (value) => {
    const v = value.replace(/\s+/g, "").replace(/[^0-9]/gi, "")
    if (v.length >= 2) {
      return v.substring(0, 2) + "/" + v.substring(2, 4)
    }
    return v
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4">
      <div className="container mx-auto max-w-6xl">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Choose Your Fitness Journey</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Select a subscription plan to unlock your full potential and start tracking your fitness goals
          </p>
        </div>

        {/* Pricing Cards */}
        <div className="grid md:grid-cols-3 gap-8 mb-8">
          {plans.map((plan) => {
            const IconComponent = plan.icon
            return (
              <div
                key={plan.id}
                className={`relative bg-white rounded-2xl shadow-lg overflow-hidden transform transition-all duration-300 hover:scale-105 ${
                  plan.popular ? "ring-4 ring-blue-500 ring-opacity-50" : ""
                }`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                    <span className="bg-blue-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                      Most Popular
                    </span>
                  </div>
                )}

                <div className="p-8">
                  {/* Plan Header */}
                  <div className="text-center mb-6">
                    <div
                      className={`inline-flex items-center justify-center w-16 h-16 ${plan.color} rounded-full mb-4`}
                    >
                      <IconComponent className="h-8 w-8 text-white" />
                    </div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                    <p className="text-gray-600">{plan.description}</p>
                  </div>

                  {/* Pricing */}
                  <div className="text-center mb-6">
                    <div className="flex items-baseline justify-center">
                      <span className="text-5xl font-bold text-gray-900">${plan.price}</span>
                      {plan.price > 0 && <span className="text-gray-500 ml-2">/{plan.duration}</span>}
                    </div>
                    {plan.price === 0 && <p className="text-sm text-gray-500 mt-1">Free for {plan.duration}</p>}
                  </div>

                  {/* Features */}
                  <ul className="space-y-3 mb-8">
                    {plan.features.map((feature, index) => (
                      <li key={index} className="flex items-center">
                        <Check className="h-5 w-5 text-green-500 mr-3 flex-shrink-0" />
                        <span className="text-gray-700">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA Button */}
                  <button
                    onClick={() => handlePlanSelect(plan.id)}
                    disabled={isProcessing && selectedPlan === plan.id}
                    className={`w-full px-6 py-2 rounded-lg font-semibold text-white transition-colors btn-primary hover:btn-primary-700 disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {isProcessing && selectedPlan === plan.id ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Processing...
                      </div>
                    ) : (
                      `Choose ${plan.name}`
                    )}
                  </button>
                </div>
              </div>
            )
          })}
        </div>

        {/* Back Button */}
        <div className="text-center">
          <button
            onClick={onBack}
            className="bg-blue text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            ← Back to Home
          </button>
        </div>

        {/* Security Notice */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>🔒 Secure payment processing • Cancel anytime • 30-day money-back guarantee</p>
        </div>
      </div>

      {showPaymentPopup && (
        <div
          className="fixed top-0 left-0 w-full h-full bg-black bg-opacity-50 z-50"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md"
            style={{
              maxHeight: "90vh",
              overflow: "auto",
            }}
          >
            <div className="p-6">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold text-gray-900">PAYMENT METHOD</h2>
                <button
                  onClick={() => {
                    setShowPaymentPopup(false)
                    setSelectedPlan("")
                  }}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              {/* Payment Form */}
              <form onSubmit={handlePaymentSubmit}>
                {/* Credit Card Section */}
                <div className="border border-gray-200 rounded-lg p-4 mb-6">
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-semibold text-gray-900">CREDIT / DEBIT CARD</span>
                    <div className="flex space-x-2">
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/4/41/Visa_Logo.png"
                        alt="Visa"
                        className="h-6"
                      />
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg"
                        alt="Mastercard"
                        className="h-6"
                      />
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/3/30/American_Express_logo.svg"
                        alt="Amex"
                        className="h-6"
                      />
                      <img
                        src="https://upload.wikimedia.org/wikipedia/commons/a/a4/Maestro_2016.svg"
                        alt="Maestro"
                        className="h-6"
                      />
                    </div>
                  </div>

                  {/* Card Number */}
                  <div className="mb-4 relative">
                    <input
                      type="text"
                      placeholder="5*** **** **** 4358"
                      value={paymentData.cardNumber}
                      onChange={(e) =>
                        setPaymentData({
                          ...paymentData,
                          cardNumber: formatCardNumber(e.target.value),
                        })
                      }
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      maxLength="19"
                    />
                    {paymentData.cardNumber.length >= 16 && (
                      <Check className="absolute right-3 top-3 h-5 w-5 text-green-500" />
                    )}
                  </div>

                  {/* Expiry and CVV */}
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="12/25"
                        value={paymentData.expiryDate}
                        onChange={(e) =>
                          setPaymentData({
                            ...paymentData,
                            expiryDate: formatExpiryDate(e.target.value),
                          })
                        }
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        maxLength="5"
                      />
                      {paymentData.expiryDate.length >= 5 && (
                        <Check className="absolute right-3 top-3 h-5 w-5 text-green-500" />
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        placeholder="345"
                        value={paymentData.cvv}
                        onChange={(e) =>
                          setPaymentData({
                            ...paymentData,
                            cvv: e.target.value.replace(/[^0-9]/g, "").substring(0, 4),
                          })
                        }
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        maxLength="4"
                      />
                      {paymentData.cvv.length >= 3 && (
                        <Check className="absolute right-3 top-3 h-5 w-5 text-green-500" />
                      )}
                    </div>
                  </div>

                  {/* Cardholder Name */}
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="Samanta Smith"
                      value={paymentData.cardholderName}
                      onChange={(e) =>
                        setPaymentData({
                          ...paymentData,
                          cardholderName: e.target.value,
                        })
                      }
                      className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    {paymentData.cardholderName.trim().length > 0 && (
                      <Check className="absolute right-3 top-3 h-5 w-5 text-green-500" />
                    )}
                  </div>
                </div>

                {/* Selected Plan Summary */}
                {selectedPlan && (
                  <div className="bg-gray-50 rounded-lg p-4 mb-6">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold">{plans.find((p) => p.id === selectedPlan)?.name}</span>
                      <span className="font-bold text-lg">${plans.find((p) => p.id === selectedPlan)?.price}</span>
                    </div>
                  </div>
                )}

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={isProcessing}
                  className={`w-full py-3 px-6 rounded-lg font-semibold transition-colors ${
                    !isProcessing
                      ? "bg-blue text-white hover:bg-purple-700 p-4"
                      : "bg-blue-700 text-white cursor-not-allowed"
                  }`}
                >
                  {isProcessing ? (
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                      Processing Payment...
                    </div>
                  ) : (
                    "Complete Payment"
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
