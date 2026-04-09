"use client"

import { useState, useEffect } from "react"
import Navigation from "./Navigation"

export default function WorkoutCalendar({
  user,
  onLogout,
  onShowProfile,
  onShowAuth,
  setShowAuthModal,
  setAuthMode,
  onBack,
  onShowWorkoutCalendar,
  onShowUserDashboard,
  onShowCommunity,
}) {
  const [allPlans, setAllPlans] = useState([])
  const [selectedPlanId, setSelectedPlanId] = useState(null)
  const [planData, setPlanData] = useState(null)
  const [dietPlanData, setDietPlanData] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedDay, setSelectedDay] = useState(null)
  const [isFinishing, setIsFinishing] = useState(false)
  const [finishedDaysCount, setFinishedDaysCount] = useState(0)
  const [error, setError] = useState(null)

  useEffect(() => {
    fetchAllPlans()
  }, [])

  useEffect(() => {
    if (selectedPlanId) {
      fetchPlanDetails(selectedPlanId)
    }
  }, [selectedPlanId])

  useEffect(() => {
    if (planData && planData.workout_id) {
      fetchDietPlan(planData.workout_id)
    }
  }, [planData])

  const fetchAllPlans = async () => {
    try {
      const token = localStorage.getItem("authToken")
      if (!token) {
        setIsLoading(false)
        setError("Please login to view your workout plan")
        return
      }

      const response = await fetch("http://localhost:5000/api/my-plans", {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        const data = await response.json()
        const incompletePlans = (data.data || []).filter((plan) => plan.finish_days < 7)

        setAllPlans(incompletePlans)

        if (incompletePlans.length > 0) {
          setSelectedPlanId(incompletePlans[0].plan_id)
        } else {
          setError("No active workout plans found. All plans are completed!")
        }
      } else {
        const errorData = await response.json()
        setError(errorData.message || "Failed to load workout plans")
      }
    } catch (error) {
      console.error("Error fetching workout plans:", error)
      setError("Error loading workout plans: " + error.message)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchPlanDetails = async (planId) => {
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`http://localhost:5000/api/my-plan/${planId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        const data = await response.json()
        if (data.data) {
          setPlanData(data.data)
          const finishDaysValue = data.data.finish_days
          const finishDaysNumber =
            typeof finishDaysValue === "number"
              ? finishDaysValue
              : finishDaysValue
                ? Number.parseInt(finishDaysValue, 10)
                : 0

          setFinishedDaysCount(finishDaysNumber)
          setError(null)
        }
      }
    } catch (error) {
      console.error("Error fetching plan details:", error)
    }
  }

  const fetchDietPlan = async (workoutPlanId) => {
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`http://localhost:5000/api/diet-plan/${workoutPlanId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      })

      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Fetched diet plan data:", data.data)
        setDietPlanData(data.data)
      }
    } catch (error) {
      console.error("[v0] Error fetching diet plan:", error)
    }
  }

  const handleFinishDay = async () => {
    if (!planData || !selectedDay) return

    setIsFinishing(true)
    try {
      const token = localStorage.getItem("authToken")
      const planId = planData.plan_id

      const response = await fetch(`http://localhost:5000/api/my-plan/${planId}/finish-day`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ day_number: selectedDay }),
      })

      if (response.ok) {
        const data = await response.json()
        setFinishedDaysCount(data.finish_days)

        if (data.finish_days >= 7) {
          await fetchAllPlans()
          alert("Congratulations! You've completed all 7 days of this workout plan!")
        } else {
          await fetchPlanDetails(planId)
          alert(`Day ${selectedDay} completed! Total days finished: ${data.finish_days}`)
        }
      } else {
        const error = await response.json()
        alert(error.message || "Failed to mark day as finished")
      }
    } catch (error) {
      console.error("Error finishing day:", error)
      alert("Error marking day as finished")
    } finally {
      setIsFinishing(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your workout calendar...</p>
        </div>
      </div>
    )
  }

  const totalDays = 7
  const getDayContent = (dayNum, dataSource) => {
    if (!dataSource) return null
    const dayKey = `Day_${dayNum}`
    return dataSource[dayKey] || null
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
        onShowWorkoutCalendar={onShowWorkoutCalendar}
        onShowUserDashboard={onShowUserDashboard}
        onShowCommunity={onShowCommunity}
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
              <h1 className="text-2xl font-bold text-gray-900">My 7-Day Workout Plan</h1>
            </div>
          </div>
        </div>
      </div>

      {/* Calendar Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="max-w-4xl mx-auto">
          {allPlans.length > 1 && (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Workout Plan</label>
              <select
                value={selectedPlanId || ""}
                onChange={(e) => setSelectedPlanId(Number.parseInt(e.target.value))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              >
                {allPlans.map((plan) => (
                  <option key={plan.plan_id} value={plan.plan_id}>
                    {plan.FitnessGoals_name || plan.fitness_goals} - Started {new Date(plan.date).toLocaleDateString()}{" "}
                    ({plan.finish_days || 0}/7 days completed)
                  </option>
                ))}
              </select>
            </div>
          )}

          {error ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <p className="text-gray-600 text-lg">{error}</p>
              <button
                onClick={onShowProfile}
                className="mt-4 bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
              >
                Go to Profile to Select Plan
              </button>
            </div>
          ) : planData ? (
            <>
              {/* Progress Info */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {planData.FitnessGoals_name || planData.fitness_goals}
                    </h3>
                    <p className="text-sm text-gray-600">BMI: {planData.bmi}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-purple-600">
                      {finishedDaysCount}/{totalDays}
                    </p>
                    <p className="text-sm text-gray-600">Days Completed</p>
                    {planData.remaining_days !== null && (
                      <p className="text-xs text-gray-500 mt-1">{planData.remaining_days} days remaining</p>
                    )}
                  </div>
                </div>
              </div>

              {/* 7-Day Calendar Grid */}
              <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Weekly Workout Schedule</h2>
                <div className="grid grid-cols-7 gap-3">
                  {Array.from({ length: totalDays }).map((_, index) => {
                    const dayNum = index + 1
                    const hasPlan = getDayContent(dayNum, planData) !== null

                    return (
                      <button
                        key={dayNum}
                        onClick={() => setSelectedDay(dayNum)}
                        disabled={!hasPlan}
                        className={`p-4 rounded-lg font-semibold text-center transition-all ${
                          selectedDay === dayNum
                            ? "bg-blue text-white border-2 border-blue-700 cursor-pointer mb-2"
                            : hasPlan
                              ? "btn-primary text-blue-900 border-2 border-blue-300 hover:bg-blue-200 cursor-pointer mb-2"
                              : "btn-primary text-gray-400 border-2 border-gray-300 cursor-not-allowed mb-2"
                        }`}
                      >
                        <div className="text-sm">Day {dayNum}</div>
                      </button>
                    )
                  })}
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>Progress</span>
                    <span>
                      {finishedDaysCount} of {totalDays} days completed
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(finishedDaysCount / totalDays) * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>

              {selectedDay && (
                <div className="space-y-6">
                  {/* Workout Details */}
                  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">Day {selectedDay} Workout</h3>
                      </div>
                      <button
                        onClick={() => setSelectedDay(null)}
                        className="btn-secondary hover:btn-secondary-700 text-gray-400 hover:text-gray-600 text-2xl px-4 py-3 leading-none"
                      >
                        ×
                      </button>
                    </div>

                    {/* Workout Content */}
                    <div className="bg-gray-50 rounded-lg p-4 max-h-96 overflow-y-auto mb-4">
                      <div className="text-gray-800 text-sm leading-relaxed">
                        {getDayContent(selectedDay, planData) ? (
                          getDayContent(selectedDay, planData)
                            .split("\n")
                            .map((line, lineIndex) => {
                              if (line.trim() === "") {
                                return <br key={lineIndex} />
                              }
                              return (
                                <p key={lineIndex} className="mb-1">
                                  {line.trim()}
                                </p>
                              )
                            })
                        ) : (
                          <p className="text-gray-500">No workout details available for this day</p>
                        )}
                      </div>
                    </div>

                    {/* Finish Button */}
                    <button
                      onClick={handleFinishDay}
                      disabled={isFinishing || finishedDaysCount >= totalDays}
                      className="w-full bg-blue hover:bg-blue-700 disabled:bg-gray-400 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                      {isFinishing
                        ? "Recording..."
                        : finishedDaysCount >= totalDays
                          ? "All Days Completed!"
                          : "✓ Record This Day"}
                    </button>
                  </div>

                  {dietPlanData && getDayContent(selectedDay, dietPlanData) && (
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">Day {selectedDay} Diet Plan</h3>
                      <div className="bg-blue-50 rounded-lg p-4 max-h-96 overflow-y-auto">
                        <div className="text-gray-800 text-sm leading-relaxed">
                          {getDayContent(selectedDay, dietPlanData)
                            .split("\n")
                            .map((line, lineIndex) => {
                              if (line.trim() === "") {
                                return <br key={lineIndex} />
                              }
                              return (
                                <p key={lineIndex} className="mb-1">
                                  {line.trim()}
                                </p>
                              )
                            })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <p className="text-gray-600 text-lg">No active workout plan found</p>
              <p className="text-gray-500 text-sm mt-2">Please select a workout plan from your profile</p>
              <button
                onClick={onShowProfile}
                className="mt-4 btn-primary hover:btn-primary-700 text-white font-medium py-2 px-6 rounded-lg transition-colors"
              >
                Go to Profile to Select Plan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
