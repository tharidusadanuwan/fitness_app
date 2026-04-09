"use client"

import { useState, useEffect } from "react"
import { CreditCard, Plus, Edit, Trash2, Search } from "lucide-react"

export default function PaymentManagement() {
  const [payments, setPayments] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [showModal, setShowModal] = useState(false)
  const [editingPayment, setEditingPayment] = useState(null)
  const [formData, setFormData] = useState({ user_id: "", subscription: "", amount: "", payment_day: "" })

  useEffect(() => {
    fetchPayments()
  }, [])

  const fetchPayments = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/payments", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setPayments(data)
      }
    } catch (error) {
      console.error("Failed to fetch payments:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      const token = localStorage.getItem("adminToken")
      const url = editingPayment
        ? `http://localhost:5000/api/admin/payments/${editingPayment.payment_id}`
        : "http://localhost:5000/api/admin/payments"
      const method = editingPayment ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        fetchPayments()
        setShowModal(false)
        setFormData({ user_id: "", subscription: "", amount: "", payment_day: "" })
        setEditingPayment(null)
      }
    } catch (error) {
      console.error("Failed to save payment:", error)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this payment record?")) return

    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch(`http://localhost:5000/api/admin/payments/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        fetchPayments()
      }
    } catch (error) {
      console.error("Failed to delete payment:", error)
    }
  }

  const filteredPayments = payments.filter((payment) => payment.user_id?.toString().includes(searchTerm))

  return (
    <div>
      {/* Header & Add Payment Button */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center">
            <CreditCard className="w-8 h-8 mr-3 text-purple-600" />
            Payment Management
          </h2>
          <p className="text-gray-600 mt-1">Manage user subscriptions and payments</p>
        </div>
        <button
          onClick={() => {
            setEditingPayment(null)
            setFormData({ user_id: "", subscription: "", amount: "", payment_day: "" })
            setShowModal(true)
          }}
          className="flex items-center px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700 transition-colors"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Payment
        </button>
      </div>

      {/* MODAL FORM - MOVED ABOVE THE TABLE */}
      {showModal && (
        <div className="mb-6 bg-white rounded-xl shadow-md p-6">
          <h3 className="text-xl font-bold mb-4">{editingPayment ? "Edit Payment" : "Add New Payment"}</h3>
          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">User ID</label>
                <input
                  type="number"
                  value={formData.user_id}
                  onChange={(e) => setFormData({ ...formData, user_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                  disabled={editingPayment}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Subscription Type</label>
                <select
                  value={formData.subscription}
                  onChange={(e) => setFormData({ ...formData, subscription: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                >
                  <option value="">Select Subscription</option>
                  <option value="free">Free</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
              <br/>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Payment Date :</label>
                <input
                  type="date"
                  value={formData.payment_day}
                  onChange={(e) => setFormData({ ...formData, payment_day: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end space-x-4 mt-8">
              <button
                type="button"
                onClick={() => {
                  setShowModal(false)
                  setEditingPayment(null)
                  setFormData({ user_id: "", subscription: "", amount: "", payment_day: "" })
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 btn-primary text-white rounded-lg hover:btn-primary-700">
                {editingPayment ? "Update" : "Create"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payment Table */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="mb-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by user ID..."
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
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User ID</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subscription</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Payment Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredPayments.map((payment) => (
                  <tr key={payment.payment_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{payment.payment_id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{payment.user_id}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-medium ${
                          payment.subscription === "free"
                            ? "bg-gray-100 text-gray-800"
                            : payment.subscription === "monthly"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-purple-100 text-purple-800"
                        }`}
                      >
                        {payment.subscription}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${payment.amount}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(payment.payment_day).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                      <button
                        onClick={() => {
                          setEditingPayment(payment)
                          setFormData({
                            user_id: payment.user_id,
                            subscription: payment.subscription,
                            amount: payment.amount,
                            payment_day: new Date(payment.payment_day).toISOString().split("T")[0],
                          })
                          setShowModal(true)
                        }}
                        className="px-6 py-2 bg-blue text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                      >
                        <Edit className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleDelete(payment.payment_id)}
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
