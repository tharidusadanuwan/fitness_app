"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Edit2, Trash2, ArrowLeft } from "lucide-react"
import "../../App.css"

const TrainerDietPlan = ({ onBack }) => {
  const [dietPlans, setDietPlans] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const [formData, setFormData] = useState({
    workout_plan_id: "",
    Day_1: "",
    Day_2: "",
    Day_3: "",
    Day_4: "",
    Day_5: "",
    Day_6: "",
    Day_7: "",
  })

  useEffect(() => {
    fetchDietPlans()
  }, [])

  const fetchDietPlans = async () => {
    try {
      const token = localStorage.getItem("trainerToken")
      console.log("[v0] Fetching diet plans with token:", token ? "exists" : "missing")
      const response = await fetch("http://localhost:5000/api/trainer/diet-plan", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      console.log("[v0] Diet plans response status:", response.status)
      if (response.ok) {
        const data = await response.json()
        console.log("[v0] Diet plans data received:", data)
        setDietPlans(data.dietPlans || [])
      } else {
        const errorData = await response.json()
        console.error("[v0] Error response:", errorData)
        alert(`Failed to fetch diet plans: ${errorData.message || "Unknown error"}`)
      }
    } catch (error) {
      console.error("[v0] Error fetching diet plans:", error)
      alert("Failed to fetch diet plans. Check console for details.")
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("trainerToken")
      const url = editingPlan
        ? `http://localhost:5000/api/trainer/diet-plan/${editingPlan.Diet_plan_id}`
        : "http://localhost:5000/api/trainer/diet-plan"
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
        alert(editingPlan ? "Diet plan updated successfully!" : "Diet plan created successfully!")
        setShowModal(false)
        setEditingPlan(null)
        setFormData({
          workout_plan_id: "",
          Day_1: "",
          Day_2: "",
          Day_3: "",
          Day_4: "",
          Day_5: "",
          Day_6: "",
          Day_7: "",
        })
        fetchDietPlans()
      }
    } catch (error) {
      console.error("Error saving diet plan:", error)
      alert("Failed to save diet plan")
    }
  }

  const handleEdit = (plan) => {
    setEditingPlan(plan)
    setFormData({
      workout_plan_id: plan.workout_plan_id || "",
      Day_1: plan.Day_1 || "",
      Day_2: plan.Day_2 || "",
      Day_3: plan.Day_3 || "",
      Day_4: plan.Day_4 || "",
      Day_5: plan.Day_5 || "",
      Day_6: plan.Day_6 || "",
      Day_7: plan.Day_7 || "",
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this diet plan?")) {
      try {
        const token = localStorage.getItem("trainerToken")
        const response = await fetch(`http://localhost:5000/api/trainer/diet-plan/${id}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          alert("Diet plan deleted successfully!")
          fetchDietPlans()
        }
      } catch (error) {
        console.error("Error deleting diet plan:", error)
        alert("Failed to delete diet plan")
      }
    }
  }

  const filteredPlans = dietPlans.filter(
    (plan) =>
      plan.Diet_plan_id?.toString().includes(searchTerm) || plan.workout_plan_id?.toString().includes(searchTerm),
  )

  return (
    <div className="management-container">
      <div className="management-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button onClick={onBack} className="">
            <ArrowLeft size={18} />
            Back
          </button>
          <h2>Diet Plan Management</h2>
        </div>
        <button
          onClick={() => {
            setEditingPlan(null)
            setFormData({
              workout_plan_id: "",
              Day_1: "",
              Day_2: "",
              Day_3: "",
              Day_4: "",
              Day_5: "",
              Day_6: "",
              Day_7: "",
            })
            setShowModal(true)
          }}
          className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
        >
          <Plus size={18} />
          Create Diet Plan
        </button>
      </div>

      <div className="search-bar">
        <br />
        <input
          type="text"
          placeholder="Search by Diet Plan ID or Workout Plan ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Diet Plan ID</th>
              <th>Workout Plan ID</th>
              <th>Day 1</th>
              <th>Day 2</th>
              <th>Day 3</th>
              <th>Day 4</th>
              <th>Day 5</th>
              <th>Day 6</th>
              <th>Day 7</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredPlans.map((plan) => (
              <tr key={plan.Diet_plan_id}>
                <td>{plan.Diet_plan_id}</td>
                <td>{plan.workout_plan_id}</td>
                <td>{plan.Day_1?.substring(0, 50)}...</td>
                <td>{plan.Day_2?.substring(0, 50)}...</td>
                <td>{plan.Day_3?.substring(0, 50)}...</td>
                <td>{plan.Day_4?.substring(0, 50)}...</td>
                <td>{plan.Day_5?.substring(0, 50)}...</td>
                <td>{plan.Day_6?.substring(0, 50)}...</td>
                <td>{plan.Day_7?.substring(0, 50)}...</td>
                <td>
                  <div className="action-buttons">
                    <button onClick={() => handleEdit(plan)} className="btn-edit px-4 py-2 bg-blue hover:bg-green-700">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(plan.Diet_plan_id)} className="btn-delete px-4 py-2 btn-secondary hover:btn-secondary-700">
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
            <h3>{editingPlan ? "Edit Diet Plan" : "Create Diet Plan"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Workout Plan ID</label>
                <input
                  type="number"
                  value={formData.workout_plan_id}
                  onChange={(e) => setFormData({ ...formData, workout_plan_id: e.target.value })}
                  required
                />
              </div>
              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <div key={day} className="form-group mb-2">
                  <label>Day {day}</label>
                  <textarea
                    value={formData[`Day_${day}`]}
                    onChange={(e) => setFormData({ ...formData, [`Day_${day}`]: e.target.value })}
                    rows="3"
                    placeholder={`Enter diet for Day ${day}`}
                  />
                </div>
              ))}
              <div className="modal-actions space-x-4">
                <button type="submit" className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium">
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

export default TrainerDietPlan
