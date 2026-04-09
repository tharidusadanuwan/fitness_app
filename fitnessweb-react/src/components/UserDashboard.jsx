"use client"

import { useState, useEffect } from "react"
import { User, Activity, Scale, Flame, TrendingUp, Calendar, Trash2 } from "lucide-react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer, Tooltip } from "recharts"

export default function Dashboard({ user }) {
  const [profile, setProfile] = useState(null)
  const [isLoadingProfile, setIsLoadingProfile] = useState(false)
  const [activeTab, setActiveTab] = useState("overview")
  const [workoutPlans, setWorkoutPlans] = useState([])
  const [isLoadingPlans, setIsLoadingPlans] = useState(false)
  const [workoutStats, setWorkoutStats] = useState([])
  const [isLoadingStats, setIsLoadingStats] = useState(false)

  useEffect(() => {
    fetchProfile()
  }, [])

  useEffect(() => {
    if (activeTab === "plans") {
      fetchWorkoutPlans()
    } else if (activeTab === "overview") {
      fetchWorkoutStats()
    }
  }, [activeTab])

  const fetchProfile = async () => {
    setIsLoadingProfile(true)
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch("http://localhost:5000/api/profile", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setProfile(data.user)
      }
    } catch (error) {
      console.error("Error fetching profile:", error)
    } finally {
      setIsLoadingProfile(false)
    }
  }

  const fetchWorkoutStats = async () => {
    setIsLoadingStats(true)
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch("http://localhost:5000/api/workout-stats", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setWorkoutStats(data.data || [])
      }
    } catch (error) {
      console.error("Error fetching workout stats:", error)
    } finally {
      setIsLoadingStats(false)
    }
  }

  const fetchWorkoutPlans = async () => {
    setIsLoadingPlans(true)
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch("http://localhost:5000/api/my-plans", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setWorkoutPlans(data.data || [])
      }
    } catch (error) {
      console.error("Error fetching workout plans:", error)
    } finally {
      setIsLoadingPlans(false)
    }
  }

  const handleDeletePlan = async (planId) => {
    if (!confirm("Are you sure you want to delete this workout plan?")) {
      return
    }

    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`http://localhost:5000/api/my-plan/${planId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        fetchWorkoutPlans()
        alert("Workout plan deleted successfully")
      } else {
        const data = await response.json()
        alert(data.message || "Failed to delete workout plan")
      }
    } catch (error) {
      console.error("Error deleting workout plan:", error)
      alert("Failed to delete workout plan")
    }
  }

  const formatDate = (dateString) => {
    if (!dateString) return "N/A"
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })
  }

  return (
    <div className="container mx-auto px-4 py-8 dashboard-container">
      <br />
      <br />
      <div className="mb-8 mt-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Dashboard</h1>
        <p className="text-gray-600">Track your fitness journey and stay on top of your goals</p>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-4 bg-white p-4 rounded-lg shadow-md mb-8 profile-card">
        {isLoadingProfile ? (
          <div className="w-full text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
            <p className="text-gray-500 mt-2">Loading profile...</p>
          </div>
        ) : profile ? (
          <>
            <div className="flex items-center space-x-2">
              <User className="h-4 w-4 text-gray-400" />
              <p className="text-gray-800 font-semibold">
                Age: <span className="text-indigo-600">{profile.age || "N/A"} yrs</span>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Activity className="h-4 w-4 text-gray-400" />
              <p className="text-gray-800 font-semibold">
                Height: <span className="text-indigo-600">{profile.height || "N/A"} cm</span>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Scale className="h-4 w-4 text-gray-400" />
              <p className="text-gray-800 font-semibold">
                Weight: <span className="text-indigo-600">{profile.weight || "N/A"} kg</span>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <Flame className="h-4 w-4 text-gray-400" />
              <p className="text-gray-800 font-semibold">
                Calories: <span className="text-indigo-600">{profile.calorie || "N/A"} kcal/day</span>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <TrendingUp className="h-4 w-4 text-gray-400" />
              <p className="text-gray-800 font-semibold">
                BMI: <span className="text-indigo-600">{profile.BMI || "N/A"}</span>{" "}
                <span className="text-sm text-gray-500">
                  (
                  {profile.BMI < 18.5
                    ? "Underweight"
                    : profile.BMI < 25
                      ? "Normal"
                      : profile.BMI < 30
                        ? "Overweight"
                        : "Obese"}
                  )
                </span>
              </p>
            </div>
          </>
        ) : (
          <div className="w-full text-center py-8">
            <p className="text-gray-500">No profile data available</p>
            <p className="text-sm text-gray-400 mt-2">Complete your profile to see your stats</p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-lg shadow-md tab-container">
        <div className="border-b">
          <div className="flex space-x-8 px-6 tab-buttons">
            {["overview", "plans"].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`tab-btn ${
                  activeTab === tab
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-gray-500 hover:text-gray-700"
                }`}
              >
                {tab === "plans" ? "My Plans" : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          {activeTab === "overview" && (
            <div>
              <div className="bg-gray-50 p-6 rounded-lg overview-section">
                <h3 className="text-lg font-semibold mb-4">Workout Plan Progress</h3>
                {isLoadingStats ? (
                  <div className="text-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                    <p className="text-gray-500 mt-2">Loading statistics...</p>
                  </div>
                ) : workoutStats.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-500">No workout data available</p>
                    <p className="text-sm text-gray-400 mt-2">Start a workout plan to see your progress</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={workoutStats}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="completed"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        name="Days Completed"
                      />
                      <Line
                        type="monotone"
                        dataKey="remaining"
                        stroke="#94a3b8"
                        strokeWidth={2}
                        name="Days Remaining"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {activeTab === "plans" && (
            <div>
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-semibold">My Workout Plans</h3>
                <Calendar className="h-5 w-5 text-gray-400" />
              </div>

              {isLoadingPlans ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto"></div>
                  <p className="text-gray-500 mt-2">Loading plans...</p>
                </div>
              ) : workoutPlans.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No workout plans found</p>
                  <p className="text-sm text-gray-400 mt-2">Create a plan from your profile to get started</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {workoutPlans.map((plan) => (
                    <div
                      key={plan.plan_id}
                      className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow plan-card"
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900">
                            {plan.FitnessGoals_name || plan.fitness_goals || "Workout Plan"}
                          </h4>
                          <p className="text-sm text-gray-600 mt-1">BMI: {plan.bmi || "N/A"}</p>
                          <p className="text-xs text-gray-500 mt-1">Started: {formatDate(plan.date)}</p>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center space-x-2">
                            <div
                              className={`px-3 py-1 rounded-full text-xs font-medium ${
                                plan.finish_days === 7 ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {plan.finish_days === 7 ? "Completed" : "In Progress"}
                            </div>
                            <button
                              onClick={() => handleDeletePlan(plan.plan_id)}
                              className="btn-secondary hover:btn-secondary-700 p-2 text-red-600 hover:bg-red-50 rounded-md transition-colors delete-btn"
                              title="Delete workout plan"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                          <p className="text-sm text-gray-600 mt-2">{plan.finish_days || 0}/7 days completed</p>
                          {plan.remaining_days !== null && (
                            <p className="text-xs text-gray-500">{plan.remaining_days} days remaining</p>
                          )}
                        </div>
                      </div>
                      <div className="mt-3">
                        <div className="w-full bg-gray-200 rounded-full h-2 progress-bar">
                          <div
                            className="bg-indigo-600 h-2 rounded-full transition-all progress-fill"
                            style={{ width: `${((plan.finish_days || 0) / 7) * 100}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .dashboard-container {
          background: linear-gradient(to bottom, #f8fafc, #ffffff);
          min-height: 100vh;
        }
        .profile-card {
          transition: all 0.3s ease;
        }
        .profile-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.08);
        }
        .tab-btn {
          padding: 1rem 0.5rem;
          font-weight: 500;
          text-transform: capitalize;
          border-bottom: 2px solid transparent;
          color: #000000ff;
          transition: all 0.3s ease;
        }

        .tab-btn:hover {
          color: #4f46e5;
          border-color: #4f46e5;
        }

        .tab-active {
          border-color: #4f46e5;
          color: #4f46e5;
        }

        .plan-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 0.75rem;
          padding: 1rem;
          transition: all 0.3s ease;
        }

        .plan-card:hover {
          box-shadow: 0 3px 8px rgba(0, 0, 0, 0.1);
          transform: scale(1.01);
        }

        .progress-bar {
          width: 100%;
          background: #e5e7eb;
          height: 8px;
          border-radius: 9999px;
        }

        .progress-fill {
          height: 8px;
          background: #4f46e5;
          border-radius: 9999px;
          transition: width 0.5s ease;
        }
      `}</style>
    </div>
  )
}
