"use client"

import { useState, useEffect } from "react"
import { Dumbbell, Plus, Edit, Trash2, Calendar, Utensils } from "lucide-react"
import CalendarManagement from "./CalendarManagement"
import DietPlan from "./DietPlan"

export default function WorkoutPlansManagement() {
  const [plans, setPlans] = useState([])
  const [fitnessGoals, setFitnessGoals] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [formData, setFormData] = useState({ fitness_goals: "", bmi: "" })
  const [showCalendar, setShowCalendar] = useState(false)
  const [showDietPlan, setShowDietPlan] = useState(false)

  useEffect(() => {
    fetchPlans()
    fetchFitnessGoals()
  }, [])

  // Fetch all workout plans
  const fetchPlans = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/workout-plans", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setPlans(data)
      }
    } catch (error) {
      console.error("Failed to fetch workout plans:", error)
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch all fitness goals
  const fetchFitnessGoals = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/fitness-goals", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setFitnessGoals(data)
      }
    } catch (error) {
      console.error("Failed to fetch fitness goals:", error)
    }
  }

  // Create or update plan
  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("adminToken")
      const url = editingPlan
        ? `http://localhost:5000/api/admin/workout-plans/${editingPlan.id}`
        : "http://localhost:5000/api/admin/workout-plans"
      const method = editingPlan ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        fetchPlans()
        setShowForm(false)
        setFormData({ fitness_goals: "", bmi: "" })
        setEditingPlan(null)
        alert(editingPlan ? "Workout plan updated successfully!" : "Workout plan created successfully!")
      } else {
        const err = await response.json()
        console.error("Save failed:", err)
        alert("Failed to save workout plan.")
      }
    } catch (error) {
      console.error("Failed to save workout plan:", error)
    }
  }

  // Delete plan
  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this workout plan?")) return
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch(`http://localhost:5000/api/admin/workout-plans/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) fetchPlans()
    } catch (error) {
      console.error("Failed to delete workout plan:", error)
    }
  }

  const filteredPlans = plans.filter((plan) =>
    plan.fitness_goals?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div>
      {/* Header */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center">
            <Dumbbell className="w-8 h-8 mr-3 text-purple-600" />
            Workout Plans Management
          </h2>
          <p className="text-gray-600 mt-1">Manage workout plans for different fitness goals and BMI ranges</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => {
              setEditingPlan(null)
              setFormData({ fitness_goals: "", bmi: "" })
              setShowForm(true)
              setShowCalendar(false)
              setShowDietPlan(false)
            }}
            className="flex items-center px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700 transition-colors"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Plan
          </button>

          <button
            onClick={() => {
              setShowCalendar(true)
              setShowForm(false)
              setShowDietPlan(false)
            }}
            className="flex items-center px-4 py-2 bg-blue text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Calendar className="w-5 h-5 mr-2" />
            Calendar
          </button>

          <button
            onClick={() => {
              setShowDietPlan(true)
              setShowCalendar(false)
              setShowForm(false)
            }}
            className="flex items-center px-4 py-2 bg-blue text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Utensils className="w-5 h-5 mr-2" />
            Diet Plan
          </button>
        </div>
      </div>

      {showDietPlan && <DietPlan />}
      {showCalendar && <CalendarManagement />}

      {/* Form */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-4">
          <h3 className="text-xl font-bold mb-4">{editingPlan ? "Edit Workout Plan" : "Add New Workout Plan"}</h3>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              {/* Fitness Goal */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fitness Goal</label>
                <select
                  value={formData.fitness_goals}
                  onChange={(e) => setFormData({ ...formData, fitness_goals: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">Select Fitness Goal</option>
                  {fitnessGoals.map((goal) => (
                    <option key={goal.goals_id} value={goal.FitnessGoals_name}>
                      {goal.FitnessGoals_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* BMI Range */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">BMI Range</label>
                <select
                  value={formData.bmi}
                  onChange={(e) => setFormData({ ...formData, bmi: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">Select BMI Range</option>
                  <option value="0 to 18.5">0 to 18.5</option>
                  <option value="18.5 to 24">18.5 to 24</option>
                  <option value="25 to 29">25 to 29</option>
                  <option value="over 30">over 30</option>
                </select>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex justify-end space-x-4 mt-8">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingPlan(null)
                  setFormData({ fitness_goals: "", bmi: "" })
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700">
                {editingPlan ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table */}
      {!showCalendar && !showDietPlan && (
        <div className="bg-white rounded-xl shadow-md p-6">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
          ) : (
            <div className="overflow-y-auto max-h-[450px] border rounded-lg">
              <table className="user-table">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Fitness Goal</th>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">BMI Range</th>
                    <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredPlans.map((plan) => (
                    <tr key={plan.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">{plan.id}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{plan.fitness_goals}</td>
                      <td className="px-6 py-4 text-sm text-gray-900">{plan.bmi}</td>
                      <td className="px-6 py-4 text-sm font-medium space-x-2">
                        <button
                          onClick={() => {
                            setEditingPlan(plan)
                            setFormData({
                              fitness_goals: plan.fitness_goals,
                              bmi: plan.bmi,
                            })
                            setShowForm(true)
                            setShowCalendar(false)
                            setShowDietPlan(false)
                          }}
                          className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button onClick={() => handleDelete(plan.id)} className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors">
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
