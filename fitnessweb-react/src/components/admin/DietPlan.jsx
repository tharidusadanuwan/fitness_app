"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Edit2, Trash2, X } from "lucide-react"
import "./Admin.css"

const DietPlan = () => {
  const [dietPlans, setDietPlans] = useState([])
  const [filteredPlans, setFilteredPlans] = useState([])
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
  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")

  useEffect(() => {
    fetchDietPlans()
  }, [])

  useEffect(() => {
    const filtered = dietPlans.filter(
      (plan) =>
        plan.workout_plan_id?.toString().includes(searchTerm) || plan.Diet_plan_id?.toString().includes(searchTerm),
    )
    setFilteredPlans(filtered)
  }, [searchTerm, dietPlans])

  const fetchDietPlans = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/diet-plan", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()
      if (response.ok) {
        setDietPlans(data.dietPlans || [])
        setFilteredPlans(data.dietPlans || [])
      } else {
        setError(data.message || "Failed to fetch diet plans")
      }
    } catch (err) {
      setError("Error fetching diet plans: " + err.message)
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    try {
      const token = localStorage.getItem("adminToken")
      const url = editingPlan
        ? `http://localhost:5000/api/admin/diet-plan/${editingPlan.Diet_plan_id}`
        : "http://localhost:5000/api/admin/diet-plan"

      const response = await fetch(url, {
        method: editingPlan ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()
      if (response.ok) {
        setSuccess(editingPlan ? "Diet plan updated successfully!" : "Diet plan created successfully!")
        fetchDietPlans()
        handleCloseModal()
      } else {
        setError(data.message || "Failed to save diet plan")
      }
    } catch (err) {
      setError("Error saving diet plan: " + err.message)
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

  const handleDelete = async (dietPlanId) => {
    if (!window.confirm("Are you sure you want to delete this diet plan?")) return

    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch(`http://localhost:5000/api/admin/diet-plan/${dietPlanId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()
      if (response.ok) {
        setSuccess("Diet plan deleted successfully!")
        fetchDietPlans()
      } else {
        setError(data.message || "Failed to delete diet plan")
      }
    } catch (err) {
      setError("Error deleting diet plan: " + err.message)
    }
  }

  const handleCloseModal = () => {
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
    setError("")
  }

  return (
    <div className="admin-container">
      <div className="admin-header">
        <h2>Diet Plan Management</h2>
        <button className="btn-primary mb-4" onClick={() => setShowModal(true)}>
          <Plus size={20} />
          Add Diet Plan
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div className="search-bar">
        <input
          type="text"
          placeholder="Search by Diet Plan ID or Workout Plan ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table className="admin-table">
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
            {filteredPlans.length > 0 ? (
              filteredPlans.map((plan) => (
                <tr key={plan.Diet_plan_id}>
                  <td>{plan.Diet_plan_id}</td>
                  <td>{plan.workout_plan_id}</td>
                  <td className="truncate">{plan.Day_1?.substring(0, 50)}...</td>
                  <td className="truncate">{plan.Day_2?.substring(0, 50)}...</td>
                  <td className="truncate">{plan.Day_3?.substring(0, 50)}...</td>
                  <td className="truncate">{plan.Day_4?.substring(0, 50)}...</td>
                  <td className="truncate">{plan.Day_5?.substring(0, 50)}...</td>
                  <td className="truncate">{plan.Day_6?.substring(0, 50)}...</td>
                  <td className="truncate">{plan.Day_7?.substring(0, 50)}...</td>
                  <td>
                    <div className="action-buttons">
                      <button className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium" onClick={() => handleEdit(plan)}>
                        <Edit2 size={16} />
                      </button>
                      <button className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors" onClick={() => handleDelete(plan.Diet_plan_id)}>
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="10" style={{ textAlign: "center" }}>
                  No diet plans found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{editingPlan ? "Edit Diet Plan" : "Add New Diet Plan"}</h3>
              <button className="btn-close" onClick={handleCloseModal}>
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Workout Plan ID *</label>
                <input
                  type="number"
                  name="workout_plan_id"
                  value={formData.workout_plan_id}
                  onChange={handleInputChange}
                  required
                  disabled={editingPlan}
                />
              </div>

              {[1, 2, 3, 4, 5, 6, 7].map((day) => (
                <div className="form-group mb-2" key={day}>
                  <label>Day {day} Diet Plan *</label>
                  <textarea
                    name={`Day_${day}`}
                    value={formData[`Day_${day}`]}
                    onChange={handleInputChange}
                    rows="4"
                    placeholder={`Enter diet plan for Day ${day}...`}
                    required
                  />
                </div>
              ))}

              <div className="modal-actions space-x-4">
                <button type="button" className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors" onClick={handleCloseModal}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingPlan ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default DietPlan
