"use client"

import { useState, useEffect } from "react"
import Navigation from "./Navigation"

export default function WorkoutPlan({
  user,
  onLogout,
  onShowProfile,
  onShowAuth,
  setShowAuthModal,
  setAuthMode,
  onBack,
  fitnessGoal,
  userBMI,
  onShowCalendar,
}) {
  const [workoutPlans, setWorkoutPlans] = useState([])
  const [dietPlans, setDietPlans] = useState({}) // Store diet plans by workout_plan_id
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [bmiRange, setBmiRange] = useState("")

  useEffect(() => {
    const fetchWorkoutPlans = async () => {
      try {
        const token = localStorage.getItem("authToken")
        if (!token) {
          setError("Authentication required")
          setIsLoading(false)
          return
        }

        if (!fitnessGoal || !userBMI) {
          setError("Fitness goal and BMI information required")
          setIsLoading(false)
          return
        }

        console.log("[v0] Fetching workout plans with:", { fitnessGoal, userBMI })

        const response = await fetch(
          `http://localhost:5000/api/workout-plans-with-calendar?fitness_goal=${encodeURIComponent(fitnessGoal)}&bmi=${userBMI}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
          },
        )

        console.log("[v0] API response status:", response.status)

        if (response.ok) {
          const data = await response.json()
          console.log("[v0] API response data:", data)
          if (data.success) {
            setWorkoutPlans(data.data)
            setBmiRange(data.bmiRange)
            console.log("[v0] Workout plans set:", data.data)

            const dietPlansData = {}
            for (const plan of data.data) {
              try {
                const dietResponse = await fetch(`http://localhost:5000/api/diet-plan/${plan.workout_plan_id}`, {
                  headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                  },
                })

                if (dietResponse.ok) {
                  const dietData = await dietResponse.json()
                  if (dietData.success && dietData.data) {
                    dietPlansData[plan.workout_plan_id] = dietData.data
                    console.log("[v0] Diet plan fetched for workout_plan_id:", plan.workout_plan_id)
                  }
                }
              } catch (dietError) {
                console.error("[v0] Error fetching diet plan:", dietError)
              }
            }
            setDietPlans(dietPlansData)
          } else {
            setError("Failed to fetch workout plans")
          }
        } else {
          const errorData = await response.json()
          console.log("[v0] API error:", errorData)
          setError(errorData.message || "Failed to fetch workout plans")
        }
      } catch (error) {
        console.error("Error fetching workout plans:", error)
        setError("Network error occurred")
      } finally {
        setIsLoading(false)
      }
    }

    fetchWorkoutPlans()
  }, [fitnessGoal, userBMI])

  const handleNavigate = (section) => {
    if (section === "home") {
      onBack()
    }
  }

  const handleGetStarted = async (plan) => {
    try {
      const token = localStorage.getItem("authToken")
      if (!token) {
        alert("Please login to continue")
        return
      }

      if (!plan.fitnessgoals_id) {
        alert("Error: Fitness goal ID not found. Please try again.")
        console.error("Missing fitnessgoals_id in plan:", plan)
        return
      }

      // Get today's date
      const startDate = new Date().toISOString().split("T")[0]

      const response = await fetch("http://localhost:5000/api/my-plan", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          workout_id: plan.workout_plan_id,
          fitnessgoals_id: plan.fitnessgoals_id, // Using actual fitnessgoals_id from plan data instead of hardcoded 1
          date: startDate,
        }),
      })

      console.log("[v0] Save response status:", response.status)

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Workout plan saved:", data)
        alert("Workout plan started successfully!")
        // Navigate to calendar view
        if (onShowCalendar) {
          onShowCalendar()
        }
      } else {
        const errorData = await response.json()
        console.error("[v0] Save error:", errorData)
        alert(errorData.message || "Failed to start workout plan")
      }
    } catch (error) {
      console.error("Error starting workout plan:", error)
      alert("Network error occurred")
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your workout plan...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-8">
          <div className="bg-red-100 rounded-full h-16 w-16 mx-auto mb-4 flex items-center justify-center">
            <span className="text-red-600 text-2xl">⚠️</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Error Loading Workout Plan</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={onBack}
            className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700 transition-colors"
          >
            Go Back
          </button>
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
      <div className="bg-white shadow-sm border-b mt-16">
        <div className="container mx-auto px-6">
          <div className="flex items-center justify-between py-4">
            <div className="flex items-center space-x-4">
              <button
                onClick={onBack}
                className="flex items-center text-gray-600 hover:text-gray-900 transition-colors"
              >
                <span className="mr-2">←</span>
                Back to Profile
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Workout Plan Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-6xl mx-auto">
          {/* Plan Info Header */}
          <div className="bg-white rounded-xl shadow-lg p-8 mb-8">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">
                <span className="text-2xl">💪</span> {fitnessGoal} Workout Plan
              </h2>
              <div className="flex justify-center items-center space-x-6 text-lg flex-wrap gap-4">
                <div className="flex items-center">
                  <span className="text-red-600 mr-2">🎯</span>
                  <span className="text-gray-700">
                    Goal: <strong>{fitnessGoal}</strong>
                  </span>
                </div>
                <div className="flex items-center">
                  <span className="text-blue-600 mr-2">📊</span>
                  <span className="text-gray-700">
                    BMI Range: <strong>{bmiRange}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Workout Plans */}
          {workoutPlans.length === 0 ? (
            <div className="bg-white rounded-xl shadow-lg p-8 text-center">
              <div className="text-gray-400 text-6xl mb-4">🏋️</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">No Workout Plans Found</h3>
              <p className="text-gray-600">
                No workout plans are available for your current fitness goal and BMI range.
              </p>
              <div className="mt-4 text-sm text-gray-500">
                <p>
                  Looking for: Goal = "{fitnessGoal}", BMI = {userBMI}
                </p>
                <p>BMI Range: "{bmiRange}"</p>
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              {workoutPlans.map((plan, index) => (
                <div key={plan.workout_plan_id} className="bg-white rounded-xl shadow-lg p-8">
                  <h3 className="text-3xl font-bold text-gray-900 mb-6 text-center">your plans</h3>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Workout Plan Column */}
                    <div className="border-l-4 border-purple-600 pl-6">
                      <div className="mb-4">
                        <button
                          disabled
                          className="px-4 py-2 font-semibold bg-green-100 text-green-700 rounded-lg border-2 border-green-400 transition-colors"
                        >
                          💪 Workout
                        </button>
                      </div>

                      <div className="bg-gray-50 rounded-lg p-6 max-h-[600px] overflow-y-auto scrollbar-thin scrollbar-thumb-purple-400 scrollbar-track-gray-200 hover:scrollbar-thumb-purple-500">
                        <div className="text-gray-800 leading-relaxed space-y-4">
                          {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                            const dayKey = `Day_${dayNum}`
                            const dayContent = plan[dayKey]

                            if (!dayContent || dayContent.trim() === "") {
                              return null
                            }

                            return (
                              <div key={dayNum} className="mb-4">
                                <h4 className="font-bold text-lg text-purple-600 mb-2">Day {dayNum}</h4>
                                <div className="ml-4 text-gray-700 text-sm">
                                  {dayContent.split("\n").map((line, lineIndex) => (
                                    <p key={lineIndex} className="mb-1">
                                      {line.trim()}
                                    </p>
                                  ))}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Diet Plan Column */}
                    {dietPlans[plan.workout_plan_id] && (
                      <div className="border-l-4 border-green-600 pl-6">
                        <div className="mb-4">
                          <button
                            disabled
                            className="px-4 py-2 font-semibold bg-green-100 text-green-700 rounded-lg border-2 border-green-400 transition-colors"
                          >
                            🥗 Diet Plan
                          </button>
                        </div>

                        <div className="bg-gray-50 rounded-lg p-6 max-h-[600px] overflow-y-auto scrollbar-thin scrollbar-thumb-green-400 scrollbar-track-gray-200 hover:scrollbar-thumb-green-500">
                          <div className="text-gray-800 leading-relaxed space-y-4">
                            {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => {
                              const dayKey = `Day_${dayNum}`
                              const dayContent = dietPlans[plan.workout_plan_id][dayKey]

                              if (!dayContent || dayContent.trim() === "") {
                                return null
                              }

                              return (
                                <div key={dayNum} className="mb-4">
                                  <h4 className="font-bold text-lg text-green-600 mb-2">Day {dayNum}</h4>
                                  <div className="ml-4 text-gray-700 text-sm">
                                    {dayContent.split("\n").map((line, lineIndex) => (
                                      <p key={lineIndex} className="mb-1">
                                        {line.trim()}
                                      </p>
                                    ))}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-8 flex justify-center">
                    <button
                      onClick={() => handleGetStarted(plan)}
                      className="btn-primary text-white px-8 py-3 rounded-lg hover:btn-primarye-700 transition-colors font-semibold flex items-center space-x-2"
                    >
                      <span>🚀</span>
                      <span>Get Started</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-8 flex justify-center space-x-4">
            <button
              onClick={onBack}
              className="btn-primary text-white px-6 py-3 rounded-lg hover:btn-primary-700 transition-colors flex items-center mb-4"
            >
              <span className="mr-2">←</span>
              Back to Profile
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
