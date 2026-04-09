"use client"

import { useState } from "react"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { Calendar, DollarSign, TrendingUp } from "lucide-react"

export default function Report() {
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [chartData, setChartData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [summary, setSummary] = useState({
    totalRevenue: 0,
    totalPayments: 0,
    avgPayment: 0,
  })

  const handleGenerateChart = async () => {
    if (!startDate || !endDate) {
      setError("Please select both start and end dates")
      return
    }

    if (new Date(startDate) > new Date(endDate)) {
      setError("Start date must be before end date")
      return
    }

    const token = localStorage.getItem("adminToken")
    if (!token) {
      setError("Authentication required. Please log in again.")
      return
    }

    setLoading(true)
    setError("")

    try {
      console.log("[v0] Making payment report request with date range:", startDate, "to", endDate)

      const response = await fetch(
        `http://localhost:5000/api/admin/payment-report?start_date=${startDate}&end_date=${endDate}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      )

      const result = await response.json()
      console.log("[v0] Payment report response:", result)

      if (response.ok && result.success) {
        setChartData(result.data)

        // Calculate summary statistics
        const totalRevenue = result.data.reduce((sum, item) => sum + item.total_amount, 0)
        const totalPayments = result.data.reduce((sum, item) => sum + item.payment_count, 0)
        const avgPayment = totalPayments > 0 ? totalRevenue / totalPayments : 0

        setSummary({
          totalRevenue: totalRevenue.toFixed(2),
          totalPayments,
          avgPayment: avgPayment.toFixed(2),
        })
      } else {
        if (response.status === 401 || response.status === 403) {
          setError("Session expired. Please log in again.")
          // Optionally redirect to login after a delay
          setTimeout(() => {
            localStorage.removeItem("adminToken")
            window.location.href = "/admin"
          }, 2000)
        } else {
          setError(result.message || "Failed to fetch payment report")
        }
      }
    } catch (err) {
      console.error("[v0] Error fetching payment report:", err)
      setError("Failed to fetch payment report. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Payment Report</h1>
      </div>

      {/* Date Range Selection */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold mb-4">Select Date Range</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <div className="relative">
              
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <div className="relative">
              
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex items-end">
            <button
              onClick={handleGenerateChart}
              disabled={loading}
              className="w-full bg-blue text-white py-2 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Generating..." : "Generate Chart"}
            </button>
          </div>
        </div>

        {error && <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg">{error}</div>}
      </div>

      {/* Summary Statistics */}
      {chartData.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="text-2xl font-bold text-green-600">${summary.totalRevenue}</p>
              </div>
              <DollarSign className="w-10 h-10 text-green-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Payments</p>
                <p className="text-2xl font-bold text-blue-600">{summary.totalPayments}</p>
              </div>
              <TrendingUp className="w-10 h-10 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Average Payment</p>
                <p className="text-2xl font-bold text-purple-600">${summary.avgPayment}</p>
              </div>
              <DollarSign className="w-10 h-10 text-purple-600" />
            </div>
          </div>
        </div>
      )}

      {/* Chart */}
      {chartData.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Payment Trends</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} angle={-45} textAnchor="end" height={80} />
              <YAxis />
              <Tooltip formatter={(value) => `$${value.toFixed(2)}`} labelFormatter={(label) => `Date: ${label}`} />
              <Legend />
              <Line
                type="monotone"
                dataKey="total_amount"
                stroke="#3b82f6"
                strokeWidth={2}
                name="Total Revenue"
                dot={{ r: 4 }}
              />
              <Line
                type="monotone"
                dataKey="free"
                stroke="#10b981"
                strokeWidth={2}
                name="Free Subscription"
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="monthly"
                stroke="#f59e0b"
                strokeWidth={2}
                name="Monthly Subscription"
                dot={{ r: 3 }}
              />
              <Line
                type="monotone"
                dataKey="yearly"
                stroke="#8b5cf6"
                strokeWidth={2}
                name="Yearly Subscription"
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {chartData.length === 0 && !loading && !error && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <TrendingUp className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Select a date range and click "Generate Chart" to view payment report</p>
        </div>
      )}
    </div>
  )
}
