"use client"

import { useState, useEffect } from "react"
import Navigation from "./Navigation"
import MessageTrainer from "./MessageTrainer"

export default function ProfilePage({
  user,
  onUpdateUser,
  onBack,
  onLogout,
  onShowProfile,
  onShowAuth,
  setShowAuthModal,
  setAuthMode,
  onShowWorkoutPlan,
  onContactTrainer,
}) {
  const [formData, setFormData] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
    password: "", // Added password field for editing
    age: user?.age || "",
    height: user?.height || "",
    weight: user?.weight || "",
    fitnessGoal: user?.fitnessGoal || "weight_loss",
  })

  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [calculatedCalories, setCalculatedCalories] = useState(user?.calorie || 0) // Added calculated calories state
  const [isLoading, setIsLoading] = useState(true) // Added loading state
  const [subscriptionStatus, setSubscriptionStatus] = useState(null)
  const [isCheckingSubscription, setIsCheckingSubscription] = useState(true)

  const [fitnessGoalsData, setFitnessGoalsData] = useState([])
  const [isLoadingFitnessGoals, setIsLoadingFitnessGoals] = useState(true)

  const [selectedFitnessGoal, setSelectedFitnessGoal] = useState(null)
  const [showMessageTrainer, setShowMessageTrainer] = useState(false)

  useEffect(() => {
    const fetchFitnessGoals = async () => {
      try {
        const token = localStorage.getItem("authToken")
        if (!token) {
          setIsLoadingFitnessGoals(false)
          return
        }

        const response = await fetch("http://localhost:5000/api/fitness-goals", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.data) {
            setFitnessGoalsData(data.data)
            // Set default selected goal to first one
            if (data.data.length > 0) {
              setSelectedFitnessGoal(data.data[0])
            }
          }
        } else {
          console.error("Failed to fetch fitness goals")
        }
      } catch (error) {
        console.error("Error fetching fitness goals:", error)
      } finally {
        setIsLoadingFitnessGoals(false)
      }
    }

    // Only fetch fitness goals if subscription is active
    if (!isCheckingSubscription && subscriptionStatus?.hasActiveSubscription) {
      fetchFitnessGoals()
    } else if (!isCheckingSubscription) {
      setIsLoadingFitnessGoals(false)
    }
  }, [isCheckingSubscription, subscriptionStatus])

  useEffect(() => {
    const checkSubscriptionStatus = async () => {
      try {
        const token = localStorage.getItem("authToken")
        if (!token) {
          setIsCheckingSubscription(false)
          return
        }

        const response = await fetch("http://localhost:5000/api/subscription/status", {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        })

        if (response.ok) {
          const data = await response.json()
          setSubscriptionStatus(data)

          // If subscription is expired, redirect to subscription page
          if (!data.hasActiveSubscription) {
            alert("Your subscription has expired. Please renew to continue using the app.")
            onBack() // Redirect to home/subscription page
            return
          }
        } else {
          console.error("Failed to check subscription status")
          setSubscriptionStatus({ hasActiveSubscription: false })
        }
      } catch (error) {
        console.error("Error checking subscription:", error)
        setSubscriptionStatus({ hasActiveSubscription: false })
      } finally {
        setIsCheckingSubscription(false)
      }
    }

    checkSubscriptionStatus()
  }, [onBack])

  useEffect(() => {
    const fetchPhysicalInfo = async () => {
      try {
        const token = localStorage.getItem("authToken")
        if (!token) {
          setIsLoading(false)
          return
        }

        const response = await fetch("http://localhost:5000/api/profile/physical", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.status === 403) {
          const errorData = await response.json()
          if (errorData.subscriptionRequired) {
            alert("Your subscription has expired. Please renew to access your profile.")
            onBack()
            return
          }
        }

        if (response.ok) {
          const data = await response.json()
          if (data.success && data.data) {
            // Update form data with existing physical information
            setFormData((prev) => ({
              ...prev,
              age: data.data.age || "",
              height: data.data.height || "",
              weight: data.data.weight || "",
            }))
            setCalculatedCalories(data.data.calorie || 0)
          }
        }
      } catch (error) {
        console.error("Error fetching physical information:", error)
      } finally {
        setIsLoading(false)
      }
    }

    // Only fetch physical info if subscription is active
    if (!isCheckingSubscription && subscriptionStatus?.hasActiveSubscription) {
      fetchPhysicalInfo()
    } else if (!isCheckingSubscription) {
      setIsLoading(false)
    }
  }, [isCheckingSubscription, subscriptionStatus, onBack])

  const validateSubscriptionForAction = () => {
    if (!subscriptionStatus?.hasActiveSubscription) {
      alert("Your subscription has expired. Please renew to perform this action.")
      onBack()
      return false
    }
    return true
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const calculateCalories = () => {
    if (!validateSubscriptionForAction()) return

    const { age, height, weight, fitnessGoal } = formData

    if (!age || !height || !weight) {
      alert("Please fill in age, height, and weight to calculate calories")
      return
    }

    // Harris-Benedict equation for BMR (assuming male for simplicity)
    // For more accuracy, you could add gender selection
    const bmr =
      88.362 + 13.397 * Number.parseFloat(weight) + 4.799 * Number.parseFloat(height) - 5.677 * Number.parseFloat(age)

    // Activity factor based on fitness goal
    let activityFactor = 1.2 // sedentary
    switch (fitnessGoal) {
      case "weight_loss":
        activityFactor = 1.375 // light exercise
        break
      case "muscle_gain":
        activityFactor = 1.725 // heavy exercise
        break
      case "maintenance":
        activityFactor = 1.55 // moderate exercise
        break
      case "endurance":
        activityFactor = 1.725 // heavy exercise
        break
      case "strength":
        activityFactor = 1.9 // very heavy exercise
        break
    }

    const dailyCalories = Math.round(bmr * activityFactor)
    setCalculatedCalories(dailyCalories)
  }

  const handleSave = async () => {
    if (!validateSubscriptionForAction()) return

    setIsSaving(true)
    try {
      const token = localStorage.getItem("authToken")
      console.log("[v0] Token found:", !!token)

      if (!token) {
        alert("You are not logged in. Please log in first.")
        setIsSaving(false)
        return
      }

      if (!token.startsWith("eyJ")) {
        console.log("[v0] Invalid token format, clearing localStorage")
        localStorage.removeItem("authToken")
        alert("Invalid authentication token. Please log in again.")
        setIsSaving(false)
        return
      }

      console.log("[v0] Token value:", token.substring(0, 20) + "...")

      if (!formData.age || !formData.height || !formData.weight) {
        alert("Please fill in all physical information fields (age, height, weight)")
        setIsSaving(false)
        return
      }

      const bmi = (formData.weight / (formData.height / 100) ** 2).toFixed(1)

      const physicalData = {
        age: Number.parseInt(formData.age),
        height: Number.parseInt(formData.height),
        weight: Number.parseInt(formData.weight),
        calorie: calculatedCalories,
        bmi: Number.parseFloat(bmi), // Include BMI in save data
      }
      console.log("[v0] Sending physical data:", physicalData)

      console.log("[v0] Making request to: http://localhost:5000/api/profile/physical")

      // Save physical information to backend
      const physicalResponse = await fetch("http://localhost:5000/api/profile/physical", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(physicalData),
      })

      console.log("[v0] Physical response status:", physicalResponse.status)
      console.log("[v0] Physical response headers:", Object.fromEntries(physicalResponse.headers.entries()))

      const physicalResult = await physicalResponse.json()
      console.log("[v0] Physical response data:", physicalResult)

      if (physicalResponse.status === 401 || physicalResponse.status === 403) {
        console.log("[v0] Authentication failed, clearing token")
        localStorage.removeItem("authToken")

        if (physicalResult.subscriptionRequired) {
          alert("Your subscription has expired. Please renew to continue using the app.")
          onBack()
        } else {
          alert("Your session has expired. Please log in again.")
        }
        setIsSaving(false)
        return
      }

      if (!physicalResponse.ok) {
        console.error("[v0] API Error:", physicalResult)
        throw new Error(`Failed to save physical information: ${physicalResult.message || physicalResponse.statusText}`)
      }

      // Save personal information to backend if password is provided
      if (formData.password) {
        const personalResponse = await fetch("http://localhost:5000/api/profile/personal", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            password: formData.password,
          }),
        })

        if (!personalResponse.ok) {
          throw new Error("Failed to update personal information")
        }
      }

      const updatedUser = {
        ...user,
        ...formData,
        calorie: calculatedCalories,
        bmi: Number.parseFloat(bmi),
      }

      // Update localStorage for consistency
      localStorage.setItem("fitnessUser", JSON.stringify(updatedUser))
      onUpdateUser(updatedUser)

      setIsEditing(false)
      setFormData((prev) => ({ ...prev, password: "" }))

      alert("Profile updated successfully!")
    } catch (error) {
      console.error("[v0] Error saving profile:", error)
      console.error("[v0] Error details:", {
        message: error.message,
        stack: error.stack,
        name: error.name,
      })
      alert(`Failed to save profile: ${error.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdate = async () => {
    if (!validateSubscriptionForAction()) return

    setIsSaving(true)
    try {
      const token = localStorage.getItem("authToken")

      if (!token) {
        alert("You are not logged in. Please log in first.")
        setIsSaving(false)
        return
      }

      if (!formData.age || !formData.height || !formData.weight) {
        alert("Please fill in all physical information fields (age, height, weight)")
        setIsSaving(false)
        return
      }

      const bmi = (formData.weight / (formData.height / 100) ** 2).toFixed(1)

      const physicalData = {
        age: Number.parseInt(formData.age),
        height: Number.parseInt(formData.height),
        weight: Number.parseInt(formData.weight),
        calorie: calculatedCalories,
        bmi: Number.parseFloat(bmi),
      }

      // Update physical information in backend
      const physicalResponse = await fetch("http://localhost:5000/api/profile/physical", {
        method: "PUT", // Use PUT method for updates
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(physicalData),
      })

      if (physicalResponse.status === 401 || physicalResponse.status === 403) {
        const errorData = await physicalResponse.json()
        localStorage.removeItem("authToken")

        if (errorData.subscriptionRequired) {
          alert("Your subscription has expired. Please renew to continue using the app.")
          onBack()
        } else {
          alert("Your session has expired. Please log in again.")
        }
        setIsSaving(false)
        return
      }

      if (!physicalResponse.ok) {
        const result = await physicalResponse.json()
        throw new Error(`Failed to update physical information: ${result.message || physicalResponse.statusText}`)
      }

      const updatedUser = {
        ...user,
        ...formData,
        calorie: calculatedCalories,
        bmi: Number.parseFloat(bmi),
      }

      localStorage.setItem("fitnessUser", JSON.stringify(updatedUser))
      onUpdateUser(updatedUser)

      alert("Profile updated successfully!")
    } catch (error) {
      console.error("Error updating profile:", error)
      alert(`Failed to update profile: ${error.message}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleUpdatePersonal = async () => {
    if (!validateSubscriptionForAction()) return

    setIsSaving(true)
    try {
      const token = localStorage.getItem("authToken")

      if (!token) {
        alert("You are not logged in. Please log in first.")
        setIsSaving(false)
        return
      }

      if (!token.startsWith("eyJ")) {
        localStorage.removeItem("authToken")
        alert("Invalid authentication token. Please log in again.")
        setIsSaving(false)
        return
      }

      const personalResponse = await fetch("http://localhost:5000/api/profile/personal", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          ...(formData.password ? { password: formData.password } : {}),
        }),
      })

      if (personalResponse.status === 401 || personalResponse.status === 403) {
        const errorData = await personalResponse.json()
        localStorage.removeItem("authToken")

        if (errorData.subscriptionRequired) {
          alert("Your subscription has expired. Please renew to continue using the app.")
          onBack()
        } else {
          alert("Your session has expired. Please log in again.")
        }
        setIsSaving(false)
        return
      }

      if (!personalResponse.ok) {
        throw new Error("Failed to update personal information")
      }

      const updatedUser = {
        ...user,
        name: formData.name,
        email: formData.email,
      }

      localStorage.setItem("fitnessUser", JSON.stringify(updatedUser))
      onUpdateUser(updatedUser)

      setIsEditing(false)
      setFormData((prev) => ({ ...prev, password: "" }))

      alert("Personal information updated successfully!")
    } catch (error) {
      console.error("Error updating personal information:", error)
      alert("Failed to update personal information. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const handleNavigate = (section) => {
    if (section === "home") {
      onBack() // Go back to home page
    }
    // Add other navigation cases as needed
  }

  const handleContactTrainer = () => {
    setShowMessageTrainer(true)
  }

  const handleCloseMessageTrainer = () => {
    setShowMessageTrainer(false)
  }

  if (isCheckingSubscription) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Verifying subscription status...</p>
        </div>
      </div>
    )
  }

  if (!subscriptionStatus?.hasActiveSubscription) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="bg-red-100 rounded-full h-16 w-16 mx-auto mb-4 flex items-center justify-center">
            <span className="text-red-600 text-2xl">⚠️</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Subscription Required</h2>
          <p className="text-gray-600 mb-6">
            Your subscription has expired. Please renew your subscription to continue accessing your profile and fitness
            data.
          </p>
          <button
            onClick={onBack}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Renew Subscription
          </button>
        </div>
      </div>
    )
  }

  if (showMessageTrainer) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation
          user={user}
          onLogout={onLogout}
          onShowProfile={onShowProfile}
          onShowAuth={onShowAuth}
          setShowAuthModal={setShowAuthModal}
          setAuthMode={setAuthMode}
          onNavigate={handleNavigate}
        />
        <div className="container mx-auto px-6 py-8 mt-16">
          <MessageTrainer userId={user?.id} onBack={handleCloseMessageTrainer} />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation
        user={user}
        onLogout={onLogout}
        onShowProfile={onShowProfile}
        onShowAuth={onShowAuth}
        setShowAuthModal={setShowAuthModal}
        setAuthMode={setAuthMode}
        onNavigate={handleNavigate}
      />

      {/* Header */}
      <br />
      <br />
      <br />
      <div className="bg-white shadow-sm border-b mt-16">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={onBack}
                className="flex items-center btn-primary hover:btn-primary-700 text-gray-600 hover:text-gray-900 transition-colors"
              >
                <span className="mr-2">←</span>
                Back to Home
              </button>
              <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
            </div>
            {subscriptionStatus?.subscription && (
              <div className="flex items-center space-x-2 text-sm">
                <span className="text-green-600">✓</span>
                <span className="text-gray-600">
                  {subscriptionStatus.subscription.plan} plan - {subscriptionStatus.subscription.daysRemaining} days
                  remaining
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Profile Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Profile Header Card */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
            <div className="flex items-center space-x-6">
              <div className="h-24 w-24 rounded-full bg-purple-600 text-white flex items-center justify-center text-3xl font-bold">
                {formData.name
                  .split(" ")
                  .map((word) => word.charAt(0))
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)}
              </div>
              <div>
                <h2 className="text-3xl font-bold text-gray-900">{formData.name}</h2>
                <p className="text-lg text-gray-600">{formData.email}</p>
                <div className="mt-4">
                  <button
                    onClick={handleContactTrainer}
                    className="btn-primary text-white px-4 py-2 rounded-lg hover:btn-primary-700 transition-colors"
                  >
                    💬 Contact Trainer
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Profile Information */}
          <div className="grid md:grid-cols-2 gap-8">
            {/* Personal Information */}
            <div className="bg-white rounded-xl shadow-lg p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <span className="mr-2 text-purple-600">👤</span>
                Personal Information
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
                  {isEditing ? (
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  ) : (
                    <div className="px-4 py-3 bg-gray-50 rounded-lg text-gray-900">{formData.name}</div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email Address</label>
                  {isEditing ? (
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  ) : (
                    <div className="px-4 py-3 bg-gray-50 rounded-lg text-gray-900 flex items-center">
                      <span className="mr-2 text-gray-500">📧</span>
                      {formData.email}
                    </div>
                  )}
                </div>

                {isEditing && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Password (leave blank to keep current)
                    </label>
                    <input
                      type="password"
                      name="password"
                      value={formData.password}
                      onChange={handleInputChange}
                      placeholder="Enter new password"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    />
                  </div>
                )}
              </div>

              <div className="mt-8">
                {!isEditing ? (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full btn-primary text-white px-4 py-2 rounded-lg hover:btn-primary-700 transition-colors"
                  >
                    Update Personal Information
                  </button>
                ) : (
                  <div className="flex space-x-2">
                    <button
                      onClick={() => setIsEditing(false)}
                      className="flex-1 btn-primary text-white px-4 py-2 rounded-lg hover:btn-primary-600 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleUpdatePersonal}
                      disabled={isSaving}
                      className="flex-1 btn-primary text-white px-4 py-2 rounded-lg hover:btn-primary-700 transition-colors flex items-center justify-center disabled:opacity-50"
                    >
                      <span className="mr-2">💾</span>
                      {isSaving ? "Updating..." : "Update"}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Physical Information */}
            <div className="bg-white rounded-xl shadow-lg p-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
                <span className="mr-2 text-purple-600">📏</span>
                Physical Information
                {isLoading && <span className="ml-2 text-sm text-gray-500">(Loading...)</span>}
              </h3>

              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Age (years)</label>
                  <input
                    type="number"
                    name="age"
                    value={formData.age}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your age"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Height (cm)</label>
                  <input
                    type="number"
                    name="height"
                    value={formData.height}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your height in cm"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Weight (kg)</label>
                  <input
                    type="number"
                    name="weight"
                    value={formData.weight}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="Enter your weight in kg"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Daily Calorie Needs</label>
                  <div className="flex items-center space-x-3">
                    <div className="px-4 py-3 bg-orange-50 rounded-lg text-orange-900 flex items-center flex-1">
                      <span className="mr-2 text-orange-500">🔥</span>
                      {calculatedCalories ? `${calculatedCalories} calories/day` : "Not calculated"}
                    </div>
                    <button
                      onClick={calculateCalories}
                      className="btn-secondary text-white px-3 py-2 rounded-lg hover:btn-secondary transition-colors whitespace-nowrap"
                    >
                      Calculate
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex space-x-2">
                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="flex-1 bg-blue text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center disabled:opacity-50"
                >
                  <span className="mr-2">💾</span>
                  {isSaving ? "Saving..." : "Save New"}
                </button>
                <button
                  onClick={handleUpdate}
                  disabled={isSaving}
                  className="flex-1 bg-blue text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center disabled:opacity-50"
                >
                  <span className="mr-2">🔄</span>
                  {isSaving ? "Updating..." : "Update"}
                </button>
              </div>
            </div>
          </div>

          {/* Health Metrics */}
          {formData.height && formData.weight && (
            <div className="bg-white rounded-xl shadow-lg p-8 mt-8">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Health Metrics</h3>
              <div className="grid md:grid-cols-4 gap-6">
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {(formData.weight / (formData.height / 100) ** 2).toFixed(1)}
                  </div>
                  <div className="text-sm text-gray-600">BMI</div>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">{formData.height} cm</div>
                  <div className="text-sm text-gray-600">Height</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">{formData.weight} kg</div>
                  <div className="text-sm text-gray-600">Weight</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600">{calculatedCalories}</div>
                  <div className="text-sm text-gray-600">Daily Calories</div>
                </div>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl shadow-lg p-8 mt-8">
            <h3 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
              <span className="mr-2 text-purple-600">🎯</span>
              Fitness Goals
              {isLoadingFitnessGoals && <span className="ml-2 text-sm text-gray-500">(Loading...)</span>}
            </h3>

            {isLoadingFitnessGoals ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading fitness goals...</p>
              </div>
            ) : fitnessGoalsData.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-600">No fitness goals available.</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-4">
                    What's your primary fitness goal?
                  </label>
                  <div className="grid md:grid-cols-2 gap-4">
                    {fitnessGoalsData.map((goal) => (
                      <label
                        key={goal.goals_id}
                        className={`flex items-center p-4 border-2 rounded-lg cursor-pointer transition-colors ${
                          selectedFitnessGoal?.goals_id === goal.goals_id
                            ? "border-purple-500 bg-purple-50"
                            : "border-gray-200 hover:border-gray-300"
                        }`}
                      >
                        <input
                          type="radio"
                          name="fitnessGoal"
                          value={goal.goals_id}
                          checked={selectedFitnessGoal?.goals_id === goal.goals_id}
                          onChange={() => setSelectedFitnessGoal(goal)}
                          className="sr-only"
                        />
                        <div
                          className={`w-4 h-4 rounded-full border-2 mr-3 flex items-center justify-center ${
                            selectedFitnessGoal?.goals_id === goal.goals_id
                              ? "border-purple-500 bg-purple-500"
                              : "border-gray-300"
                          }`}
                        >
                          {selectedFitnessGoal?.goals_id === goal.goals_id && (
                            <div className="w-2 h-2 rounded-full bg-white"></div>
                          )}
                        </div>
                        <span className="font-medium text-gray-900">{goal.FitnessGoals_name}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {selectedFitnessGoal && (
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-semibold text-blue-900 mb-2">Goal Description:</h4>
                    <p className="text-blue-800">{selectedFitnessGoal.Goal_Description}</p>
                    <div className="mt-4">
                      <button
                        onClick={() => {
                          const userBMI =
                            formData.height && formData.weight
                              ? (formData.weight / (formData.height / 100) ** 2).toFixed(1)
                              : null

                          if (!userBMI) {
                            alert("Please fill in your height and weight first to get a personalized workout plan.")
                            return
                          }

                          // Navigate to workout plan page with fitness goal and BMI
                          onShowWorkoutPlan(selectedFitnessGoal.FitnessGoals_name, userBMI)
                        }}
                        className="btn-primary text-white px-6 py-3 rounded-lg hover:btn-primary-700 transition-colors flex items-center mt-8"
                      >
                        <span className="mr-2">💪</span>
                        Get Exercise plan
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
