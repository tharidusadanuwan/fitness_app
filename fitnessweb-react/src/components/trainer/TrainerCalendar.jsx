"use client"

import { useState, useEffect } from "react"
import { Search, Plus, Edit2, Trash2, ArrowLeft } from "lucide-react"
import "../../App.css"

const TrainerCalendar = ({ onBack }) => {
  const [calendars, setCalendars] = useState([])
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingCalendar, setEditingCalendar] = useState(null)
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
    fetchCalendars()
  }, [])

  const fetchCalendars = async () => {
    try {
      const token = localStorage.getItem("trainerToken")
      const response = await fetch("http://localhost:5000/api/trainer/calendar", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      if (response.ok) {
        const data = await response.json()
        setCalendars(data)
      }
    } catch (error) {
      console.error("Error fetching calendars:", error)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("trainerToken")
      const url = editingCalendar
        ? `http://localhost:5000/api/trainer/calendar/${editingCalendar.calendar_tbl}`
        : "http://localhost:5000/api/trainer/calendar"
      const method = editingCalendar ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        alert(editingCalendar ? "Calendar updated successfully!" : "Calendar created successfully!")
        setShowModal(false)
        setEditingCalendar(null)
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
        fetchCalendars()
      }
    } catch (error) {
      console.error("Error saving calendar:", error)
      alert("Failed to save calendar")
    }
  }

  const handleEdit = (calendar) => {
    setEditingCalendar(calendar)
    setFormData({
      workout_plan_id: calendar.workout_plan_id || "",
      Day_1: calendar.Day_1 || "",
      Day_2: calendar.Day_2 || "",
      Day_3: calendar.Day_3 || "",
      Day_4: calendar.Day_4 || "",
      Day_5: calendar.Day_5 || "",
      Day_6: calendar.Day_6 || "",
      Day_7: calendar.Day_7 || "",
    })
    setShowModal(true)
  }

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this calendar?")) {
      try {
        const token = localStorage.getItem("trainerToken")
        const response = await fetch(`http://localhost:5000/api/trainer/calendar/${id}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          alert("Calendar deleted successfully!")
          fetchCalendars()
        }
      } catch (error) {
        console.error("Error deleting calendar:", error)
        alert("Failed to delete calendar")
      }
    }
  }

  const filteredCalendars = calendars.filter(
    (cal) => cal.calendar_tbl?.toString().includes(searchTerm) || cal.workout_plan_id?.toString().includes(searchTerm),
  )

  return (
    <div className="management-container">
      <div className="management-header">
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button onClick={onBack} className="">
            <ArrowLeft size={18} />
            Back
          </button>
          <h2>Calendar Management</h2>
        </div>
        <button
          onClick={() => {
            setEditingCalendar(null)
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
          Create Calendar
        </button>
      </div>

      <div className="search-bar">
        <br />
        <input
          type="text"
          placeholder="Search by Calendar ID or Workout Plan ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Calendar ID</th>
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
            {filteredCalendars.map((cal) => (
              <tr key={cal.calendar_tbl}>
                <td>{cal.calendar_tbl}</td>
                <td>{cal.workout_plan_id}</td>
                <td>{cal.Day_1?.substring(0, 50)}...</td>
                <td>{cal.Day_2?.substring(0, 50)}...</td>
                <td>{cal.Day_3?.substring(0, 50)}...</td>
                <td>{cal.Day_4?.substring(0, 50)}...</td>
                <td>{cal.Day_5?.substring(0, 50)}...</td>
                <td>{cal.Day_6?.substring(0, 50)}...</td>
                <td>{cal.Day_7?.substring(0, 50)}...</td>
                <td>
                  <div className="action-buttons">
                    <button onClick={() => handleEdit(cal)} className="btn-edit px-4 py-2 bg-blue hover:bg-green-700">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(cal.calendar_tbl)} className="btn-delete px-4 py-2 btn-secondary hover:btn-secondary-700">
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
            <h3>{editingCalendar ? "Edit Calendar" : "Create Calendar"}</h3>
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
                    placeholder={`Enter workout for Day ${day}`}
                  />
                </div>
              ))}
              <div className="modal-actions space-x-4">
                <button type="submit" className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium">
                  {editingCalendar ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false)
                    setEditingCalendar(null)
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

export default TrainerCalendar
