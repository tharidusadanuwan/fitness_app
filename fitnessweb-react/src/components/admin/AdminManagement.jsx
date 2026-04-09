"use client"

import { useState, useEffect } from "react"
import "../../App.css"

export default function AdminManagement() {
  const [admins, setAdmins] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState(null)
  const [formData, setFormData] = useState({
    username: "",
    Email: "",
    password: "",
  })

  useEffect(() => {
    fetchAdmins()
  }, [])

  const fetchAdmins = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/admins", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()
      if (response.ok) {
        setAdmins(data)
      }
    } catch (error) {
      console.error("Error fetching admins:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("adminToken")
      const url = editingAdmin
        ? `http://localhost:5000/api/admin/admins/${editingAdmin.admin_id}`
        : "http://localhost:5000/api/admin/admins"
      const method = editingAdmin ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        fetchAdmins()
        setShowModal(false)
        resetForm()
      }
    } catch (error) {
      console.error("Error saving admin:", error)
    }
  }

  const handleDelete = async (adminId) => {
    if (window.confirm("Are you sure you want to delete this admin?")) {
      try {
        const token = localStorage.getItem("adminToken")
        const response = await fetch(`http://localhost:5000/api/admin/admins/${adminId}`, {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.ok) {
          fetchAdmins()
        }
      } catch (error) {
        console.error("Error deleting admin:", error)
      }
    }
  }

  const handleEdit = (admin) => {
    setEditingAdmin(admin)
    setFormData({
      username: admin.username,
      Email: admin.Email,
      password: "",
    })
    setShowModal(true)
  }

  const resetForm = () => {
    setFormData({ username: "", Email: "", password: "" })
    setEditingAdmin(null)
  }

  const filteredAdmins = admins.filter(
    (admin) =>
      admin.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      admin.Email?.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  if (loading) {
    return <div className="loading">Loading...</div>
  }

  return (
    <div className="management-container">
      <div className="management-header">
        <h2>Admin Management</h2>
        <button
          className="btn-primary mb-4"
          onClick={() => {
            resetForm()
            setShowModal(true)
          }}
        >
          Add New Admin
        </button>
      </div>

      <div className="search-bar">
        <input
          type="text"
          placeholder="Search admins..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
      </div>

      <div className="table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredAdmins.map((admin) => (
              <tr key={admin.admin_id}>
                <td>{admin.admin_id}</td>
                <td>{admin.username}</td>
                <td>{admin.Email}</td>
                <td className="space-x-2">
                  <button
                  className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                  onClick={() => handleEdit(admin)}
                  >
                    Edit
                  </button>
                  <button
                  className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors"
                  onClick={() => handleDelete(admin.admin_id)}>
                    Delete
                  </button>
                  </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h3>{editingAdmin ? "Edit Admin" : "Add New Admin"}</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Username</label>
                <input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  value={formData.Email}
                  onChange={(e) => setFormData({ ...formData, Email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Password {editingAdmin && "(leave blank to keep current)"}</label>
                <input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required={!editingAdmin}
                />
              </div>
              <div className="modal-actions space-x-4 mt-8">
                <button type="submit" className="btn-primary">
                  {editingAdmin ? "Update" : "Create"}
                </button>
                <button
                  type="button"
                  className="px-6 py-2 btn-secondary hover:btn-secondary-700 text-white rounded-lg transition-colors"
                  onClick={() => {
                    setShowModal(false)
                    resetForm()
                  }}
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
