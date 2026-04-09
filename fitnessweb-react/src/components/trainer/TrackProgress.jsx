"use client"

import { useState } from "react"

export default function TrackProgress() {
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [profileData, setProfileData] = useState(null)
  const [planData, setPlanData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  // 🔍 Search users
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setError("Please enter a username or email")
      return
    }

    const token = localStorage.getItem("trainerToken")
    if (!token) {
      setError("Authentication required. Please log in again.")
      return
    }

    setError("")
    setLoading(true)
    setSearchResults([])
    setSelectedUser(null)
    setProfileData(null)
    setPlanData([])

    try {
      const response = await fetch(
        `http://localhost:5000/api/trainer/search-user-plan?query=${encodeURIComponent(searchQuery)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )
      const data = await response.json()

      if (!response.ok) throw new Error(data.message || "Failed to search users")

      setSearchResults(data.users)
    } catch (err) {
      console.error("Search error:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // 👆 When user clicked
  const handleSelectUser = async (user) => {
    const token = localStorage.getItem("trainerToken")
    if (!token) {
      setError("Authentication required. Please log in again.")
      return
    }

    setSelectedUser(user)
    setLoading(true)
    setProfileData(null)
    setPlanData([])
    setError("")

    try {
      const response = await fetch(`http://localhost:5000/api/trainer/user-details/${user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()

      if (!response.ok) throw new Error(data.message || "Failed to load user details")

      setProfileData(data.profile)
      setPlanData(data.plans || [])
    } catch (err) {
      console.error("Fetch details error:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-slate-800 p-6 text-white">
      <style>{`
        .title-glow {
          text-shadow: 0 0 15px rgba(21, 21, 39, 0.6);
        }
        .card {
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(12px);
          border: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: 0 4px 15px rgba(0,0,0,0.4);
        }
        .hover-card:hover {
          transform: translateY(-3px);
          transition: all 0.3s ease;
          background: rgba(255, 255, 255, 0.12);
        }
        .input-box {
          background-color: rgba(255, 255, 255, 0.9);
        }
        .text-gray-200 { color: #e5e7eb; }
        .text-gray-300 { color: #d1d5db; }
        .text-gray-400 { color: #9ca3af; }
        .text-gray-500 { color: #6b7280; }
        .text-gray-600 { color: #4b5563; }
        .fade-in {
          animation: fadeIn 0.4s ease-in-out;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(5px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>

      <div className="max-w-5xl mx-auto fade-in">
        <h2 className="text-3xl font-bold text-center mb-8 text-gray-700 title-glow">
          Track User Progress
        </h2>

        {/* Search Bar */}
        <div className="flex flex-col sm:flex-row items-center gap-4 mb-8 space-x-4">
          <input
            type="text"
            placeholder="Enter username or email"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="flex-1 input-box px-4 py-2 rounded-lg text-gray-900 focus:ring-2 focus:ring-green-500 outline-none w-full"
          />
          <button
            onClick={handleSearch}
            className="bg-blue hover:bg-blue-700 px-6 py-2 rounded-lg text-white font-medium transition w-full sm:w-auto shadow-lg"
          >
            Search
          </button>
        </div>

        {/* Loading & Error */}
        {loading && <p className="text-center text-gray-400">Loading...</p>}
        {error && <p className="text-center text-red-400 mb-4">{error}</p>}

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="card p-4 rounded-xl mb-8 fade-in">
            <h3 className="text-lg font-semibold mb-3 text-gray-700">Select a User</h3>
            <ul className="space-y-2">
              {searchResults.map((user) => (
                <li
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  className="cursor-pointer hover-card transition rounded-lg p-3"
                >
                  <p className="font-medium text-gray-700">{user.username}</p>
                  <p className="text-sm text-gray-400">{user.email}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Selected User Info */}
        {selectedUser && (
          <div className="card p-6 rounded-xl shadow-lg mb-8 fade-in">
            <h3 className="text-xl font-semibold text-gray-700">{selectedUser.username}</h3>
            <p className="text-gray-400 text-sm">{selectedUser.email}</p>
          </div>
        )}

        {/* Profile Info */}
        {profileData && (
          <div className="card p-6 rounded-xl shadow-lg mb-8 fade-in">
            <h3 className="text-xl font-semibold mb-3 text-gray-700">User Profile</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm text-gray-700">
              <p><span className="text-gray-400">Age:</span> {profileData.age}</p>
              <p><span className="text-gray-400">Height:</span> {profileData.height} cm</p>
              <p><span className="text-gray-400">Weight:</span> {profileData.weight} kg</p>
              <p><span className="text-gray-400">Calories:</span> {profileData.calorie}</p>
              <p><span className="text-gray-400">BMI:</span> {profileData.BMI}</p>
            </div>
          </div>
        )}

        {/* Workout Plans */}
        {planData.length > 0 && (
          <div className="space-y-6 fade-in">
            <h3 className="text-xl font-semibold text-gray-700 mb-4">Workout Plans</h3>
            {planData.map((plan, index) => (
              <div
                key={index}
                className="card p-6 rounded-xl shadow-lg border border-white/10"
              >
                <div className="flex justify-between items-center mb-3">
                  <h4 className="font-semibold text-lg text-green-700">{plan.fitness_goals}</h4>
                  <span className="text-sm text-gray-400">
                    {new Date(plan.date).toLocaleDateString()}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm text-gray-700">
                  <p><span className="text-gray-400">BMI:</span> {plan.bmi}</p>
                  <p><span className="text-gray-400">Finished Days:</span> {plan.finish_days}</p>
                  <p><span className="text-gray-400">Remaining Days:</span> {plan.remaining_days}</p>
                  <p><span className="text-gray-400">Plan ID:</span> {plan.plan_id}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
