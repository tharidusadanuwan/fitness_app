"use client"

import { useState, useEffect } from "react"
import { Target, Plus, Edit, Trash2, Search, X } from "lucide-react"

export default function FitnessGoalsManagement() {
  const [goals, setGoals] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [formData, setFormData] = useState({ FitnessGoals_name: "", Goal_Description: "" })

  useEffect(() => {
    fetchGoals()
  }, [])

  const fetchGoals = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/fitness-goals", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setGoals(data)
      }
    } catch (error) {
      console.error("Failed to fetch fitness goals:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("adminToken")
      const url = editingGoal
        ? `http://localhost:5000/api/admin/fitness-goals/${editingGoal.goals_id}`
        : "http://localhost:5000/api/admin/fitness-goals"
      const method = editingGoal ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        fetchGoals()
        setShowForm(false)
        setFormData({ FitnessGoals_name: "", Goal_Description: "" })
        setEditingGoal(null)
      }
    } catch (error) {
      console.error("Failed to save fitness goal:", error)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this fitness goal?")) return

    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch(`http://localhost:5000/api/admin/fitness-goals/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        fetchGoals()
      }
    } catch (error) {
      console.error("Failed to delete fitness goal:", error)
    }
  }

  const filteredGoals = goals.filter((goal) =>
    goal.FitnessGoals_name?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <div>
      {/* Header Section */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center">
            <Target className="w-8 h-8 mr-3 text-purple-600" />
            Fitness Goals Management
          </h2>
          <p className="text-gray-600 mt-1">Manage fitness goals and descriptions</p>
        </div>
        <button
          onClick={() => {
            setEditingGoal(null)
            setFormData({ FitnessGoals_name: "", Goal_Description: "" })
            setShowForm(!showForm)
          }}
          className="flex items-center px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          {showForm ? "Close Form" : "Add Goal"}
        </button>
      </div>

      {/* Add/Edit Form ABOVE Table */}
      {showForm && (
        <div className="bg-white rounded-xl shadow-md p-6 mb-6 border border-purple-100">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-800">
              {editingGoal ? "Edit Fitness Goal" : "Add New Fitness Goal"}
            </h3>
            <button
              onClick={() => {
                setShowForm(false)
                setEditingGoal(null)
                setFormData({ FitnessGoals_name: "", Goal_Description: "" })
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Goal Name</label>
                <input
                  type="text"
                  value={formData.FitnessGoals_name}
                  onChange={(e) => setFormData({ ...formData, FitnessGoals_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input
                type="text"
                value={formData.Goal_Description}
                onChange={(e) => setFormData({ ...formData, Goal_Description: e.target.value })}
                className="w-full px-3 py-3 h-14 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                required
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-8">
              <button
                type="button"
                onClick={() => {
                  setShowForm(false)
                  setEditingGoal(null)
                  setFormData({ FitnessGoals_name: "", Goal_Description: "" })
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700"
              >
                {editingGoal ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Table Section */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="mb-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search fitness goals..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="user-table w-full text-left border-collapse">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Goal Name</th>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredGoals.map((goal) => (
                  <tr key={goal.goals_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{goal.goals_id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{goal.FitnessGoals_name}</td>
                    <td className="px-6 py-4 text-sm text-gray-900">{goal.Goal_Description}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setEditingGoal(goal)
                          setFormData({
                            FitnessGoals_name: goal.FitnessGoals_name,
                            Goal_Description: goal.Goal_Description,
                          })
                          setShowForm(true)
                        }}
                        className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(goal.goals_id)}
                        className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors"
                      >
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
    </div>
  )
}
