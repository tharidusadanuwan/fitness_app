"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Edit2, Trash2, Calendar, UtensilsCrossed } from "lucide-react"
import TrainerCalendar from "./TrainerCalendar"
import TrainerDietPlan from "./TrainerDietPlan"
import "../../App.css"

const CreateWorkoutPlan = () => {
  const [workoutPlans, setWorkoutPlans] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [currentView, setCurrentView] = useState("workout") // workout, calendar, dietplan
  const [fitnessGoals, setFitnessGoals] = useState([])
  const [formData, setFormData] = useState({
    fitness_goals: "",
    bmi: "",
  })

  useEffect(() => {
    if (currentView === "workout") {
      fetchWorkoutPlans()
      fetchFitnessGoals()
    }
  }, [currentView])

  const fetchFitnessGoals = async () => {
    try {
      const token = localStorage.getItem("trainerToken")
      const response = await fetch("http://localhost:5000/api/trainer/fitness-goals", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setFitnessGoals(data.fitnessGoals || [])
      }
    } catch (error) {
      console.error("Error fetching fitness goals:", error)
    }
  }

  const fetchWorkoutPlans = async () => {
    try {
      const token = localStorage.getItem("trainerToken")
      console.log("[v0] Fetching workout plans with token:", token ? "exists" : "missing")

      if (!token) {
        alert("Please log in again. Your session may have expired.")
        return
      }

      const response = await fetch("http://localhost:5000/api/trainer/workout-plan", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      console.log("[v0] Workout plans response status:", response.status)

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: "Unknown error" }))
        console.error("[v0] Error response:", errorData)

        if (response.status === 403) {
          alert("Access denied. Please log out and log back in to refresh your session.")
        } else if (response.status === 401) {
          alert("Authentication failed. Please log in again.")
        } else {
          alert(`Failed to fetch workout plans: ${errorData.message || "Unknown error"}`)
        }
        return
      }

      const data = await response.json()
      console.log("[v0] Workout plans data received:", data)
      setWorkoutPlans(data.workoutPlans || [])
    } catch (error) {
      console.error("[v0] Error fetching workout plans:", error)
      alert(`Network error: ${error.message}. Please check if the server is running.`)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("trainerToken")
      const url = editingPlan
        ? `http://localhost:5000/api/trainer/workout-plan/${editingPlan.id}`
        : "http://localhost:5000/api/trainer/workout-plan"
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
        alert(editingPlan ? "Workout plan updated successfully!" : "Workout plan created successfully!")
        setShowModal(false)
        setEditingPlan(null)
        setFormData({ fitness_goals: "", bmi: "" })
        fetchWorkoutPlans()
      }
    } catch (error) {
      console.error("Error saving workout plan:", error)
      alert("Failed to save workout plan")
    }
  }

  const handleEdit = (plan) => {
    setEditingPlan(plan)
    setFormData({
      fitness_goals: plan.fitness_goals,
      bmi: plan.bmi,
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this workout plan?")) {
      try {
        const token = localStorage.getItem("trainerToken")
        const response = await fetch(`http://localhost:5000/api/trainer/workout-plan/${id}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          alert("Workout plan deleted successfully!")
          fetchWorkoutPlans()
        }
      } catch (error) {
        console.error("Error deleting workout plan:", error)
        alert("Failed to delete workout plan")
      }
    }
  }

  const filteredPlans = workoutPlans.filter(
    (plan) =>
      plan.fitness_goals?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      plan.bmi?.toString().includes(searchTerm) ||
      plan.id?.toString().includes(searchTerm),
  )

  // Render different views based on currentView state
  if (currentView === "calendar") {
    return <TrainerCalendar onBack={() => setCurrentView("workout")} />
  }

  if (currentView === "dietplan") {
    return <TrainerDietPlan onBack={() => setCurrentView("workout")} />
  }

  return (
    <div className="management-container">
      <div className="management-header">
        <h2>Workout Plan Management</h2>
        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={() => setCurrentView("calendar")} className="btn-back-home">
            <Calendar size={18} />
            Calendar
          </button>
          <button onClick={() => setCurrentView("dietplan")} className="btn-back-home">
            <UtensilsCrossed size={18} />
            Diet Plan
          </button>
          <button
            onClick={() => {
              setEditingPlan(null)
              setFormData({ fitness_goals: "", bmi: "" })
              setShowModal(true)
            }}
            className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
          >
            <Plus size={18} />
            Create Workout Plan
          </button>
        </div>
      </div>

      <div className="search-bar">
        <br />
        <input
          type="text"
          placeholder="Search by ID, Fitness Goals, or BMI..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Fitness Goals</th>
              <th>BMI</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPlans.map((plan) => (
              <tr key={plan.id}>
                <td>{plan.id}</td>
                <td>{plan.fitness_goals}</td>
                <td>{plan.bmi}</td>
                <td>
                  <div className="action-buttons space-x-2">
                    <button
                      onClick={() => handleEdit(plan)}
                      className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDelete(plan.id)}
                      className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingPlan ? "Edit Workout Plan" : "Create Workout Plan"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Fitness Goals</label>
                <select
                  value={formData.fitness_goals}
                  onChange={(e) => setFormData({ ...formData, fitness_goals: e.target.value })}
                  required
                  className="form-select"
                >
                  <option value="">Select Fitness Goal</option>
                  {fitnessGoals.map((goal) => (
                    <option key={goal.goals_id} value={goal.FitnessGoals_name}>
                      {goal.FitnessGoals_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* ✅ BMI DROPDOWN ADDED HERE */}
              <div className="form-group">
                <label>BMI</label>
                <select
                  value={formData.bmi}
                  onChange={(e) => setFormData({ ...formData, bmi: e.target.value })}
                  required
                  className="form-select"
                >
                  <option value="">Select BMI Range</option>
                  <option value="0 to 18.5">0 to 18.5</option>
                  <option value="18.5 to 24">18.5 to 24</option>
                  <option value="25 to 29">25 to 29</option>
                  <option value="over 30">over 30</option>
                </select>
              </div>

              <div className="modal-actions">
                <button
                  type="submit"
                  className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                >
                  {editingPlan ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingPlan(null)
                  }}
                  className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default CreateWorkoutPlan
