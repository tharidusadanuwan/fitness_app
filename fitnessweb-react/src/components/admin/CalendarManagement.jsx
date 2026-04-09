"use client"

import { useState, useEffect } from "react"
import { Plus, Search, Edit, Trash2 } from "lucide-react"
import "./Admin.css"

export default function CalendarManagement() {
  const [calendars, setCalendars] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    Day_1: "",
    Day_2: "",
    Day_3: "",
    Day_4: "",
    Day_5: "",
    Day_6: "",
    Day_7: "",
    workout_plan_id: "",
  })

  useEffect(() => {
    fetchCalendarData()
  }, [])

  const fetchCalendarData = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/calendar_tbl", {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json()
        setCalendars(data)
      } else {
        console.error("Failed to fetch calendar data")
      }
    } catch (error) {
      console.error("Error fetching calendar data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("adminToken")
      const url = editingId
        ? `http://localhost:5000/api/admin/calendar_tbl/${editingId}`
        : "http://localhost:5000/api/admin/calendar_tbl"

      const method = editingId ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        fetchCalendarData()
        setShowForm(false)
        setEditingId(null)
        setFormData({
          Day_1: "",
          Day_2: "",
          Day_3: "",
          Day_4: "",
          Day_5: "",
          Day_6: "",
          Day_7: "",
          workout_plan_id: "",
        })
      }
    } catch (error) {
      console.error("Failed to save calendar:", error)
    }
  }

  const handleEdit = (calendar) => {
    setFormData({
      Day_1: calendar.Day_1 || "",
      Day_2: calendar.Day_2 || "",
      Day_3: calendar.Day_3 || "",
      Day_4: calendar.Day_4 || "",
      Day_5: calendar.Day_5 || "",
      Day_6: calendar.Day_6 || "",
      Day_7: calendar.Day_7 || "",
      workout_plan_id: calendar.workout_plan_id || "",
    })
    setEditingId(calendar.calendar_tbl)
    setShowForm(true)
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this calendar entry?")) return

    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch(`http://localhost:5000/api/admin/calendar_tbl/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        fetchCalendarData()
      }
    } catch (error) {
      console.error("Failed to delete calendar:", error)
    }
  }

  const filteredCalendars = calendars.filter((c) =>
    Object.values(c).join(" ").toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-3xl font-bold text-gray-900 flex items-center">
          <Plus className="w-8 h-8 mr-3 text-purple-600" />
          Calendar Management
        </h2>
        <button
          onClick={() => {
            setFormData({
              Day_1: "",
              Day_2: "",
              Day_3: "",
              Day_4: "",
              Day_5: "",
              Day_6: "",
              Day_7: "",
              workout_plan_id: "",
            })
            setEditingId(null)
            setShowForm(true)
          }}
          className="flex items-center px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Calendar
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 className="text-xl font-bold mb-4">{editingId ? "Edit Calendar" : "Add New Calendar"}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              {["Day_1", "Day_2", "Day_3", "Day_4", "Day_5", "Day_6", "Day_7"].map((day) => (
                <div key={day}>
                  <label className="block text-sm font-medium text-gray-700 mb-1">{day}</label>
                  <textarea
                    value={formData[day]}
                    onChange={(e) => setFormData({ ...formData, [day]: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                    rows="3"
                    required
                  />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Workout Plan ID</label>
                <input
                  type="number"
                  value={formData.workout_plan_id}
                  onChange={(e) => setFormData({ ...formData, workout_plan_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
              <div className="flex justify-end space-x-4 mt-8">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false)
                    setEditingId(null)
                  }}
                  className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700">
                  {editingId ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="mb-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search calendar..."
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
            <table className="user-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Day 1</th>
                  <th>Day 2</th>
                  <th>Day 3</th>
                  <th>Day 4</th>
                  <th>Day 5</th>
                  <th>Day 6</th>
                  <th>Day 7</th>
                  <th>Workout Plan ID</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCalendars.map((cal) => (
                  <tr key={cal.calendar_tbl}>
                    <td>{cal.calendar_tbl}</td>
                    <td className="max-w-xs truncate">{cal.Day_1}</td>
                    <td className="max-w-xs truncate">{cal.Day_2}</td>
                    <td className="max-w-xs truncate">{cal.Day_3}</td>
                    <td className="max-w-xs truncate">{cal.Day_4}</td>
                    <td className="max-w-xs truncate">{cal.Day_5}</td>
                    <td className="max-w-xs truncate">{cal.Day_6}</td>
                    <td className="max-w-xs truncate">{cal.Day_7}</td>
                    <td>{cal.workout_plan_id}</td>
                    <td>
                      <div className="flex space-x-2">
                        <button
                          onClick={() => handleEdit(cal)}
                          className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                          title="Edit"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => handleDelete(cal.calendar_tbl)}
                          className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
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
