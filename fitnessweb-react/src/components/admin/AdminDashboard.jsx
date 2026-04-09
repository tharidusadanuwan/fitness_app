"use client"

import { useState, useEffect } from "react"
import { Users, CreditCard, Dumbbell, Target, UserCog, ShieldCheck } from "lucide-react"
import Header from "./Header"
import UserManagement from "./UserManagement"
import ProfileManagement from "./ProfileManagement"
import FitnessGoalsManagement from "./FitnessGoalsManagement"
import WorkoutPlansManagement from "./WorkoutPlansManagement"
import PaymentManagement from "./PaymentManagement"
import AdminManagement from "./AdminManagement"
import Report from "./Report"
import "./Admin.css"

export default function AdminDashboard({ adminUser, onAdminLogout, onBackToHome }) {
  const [currentView, setCurrentView] = useState("dashboard")
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeSubscriptions: 0,
    workoutPlans: 0,
    fitnessGoals: 0,
    totalTrainers: 0,
    totalAdmins: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  const fetchDashboardStats = async () => {
    try {
      const token = localStorage.getItem("adminToken")
      const response = await fetch("http://localhost:5000/api/admin/stats", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      console.error("Failed to fetch dashboard stats:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    onAdminLogout()
  }

  const handleLinkClick = (view) => {
    setCurrentView(view)
  }

  const renderContent = () => {
    switch (currentView) {
      case "users":
        return <UserManagement />
      case "profile":
        return <ProfileManagement />
      case "goals":
        return <FitnessGoalsManagement />
      case "workout":
        return <WorkoutPlansManagement />
      case "payment":
        return <PaymentManagement />
      case "admin":
        return <AdminManagement />
      case "report":
        return <Report />
      default:
        return (
          <div className="fade-in">
            <div className="mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">Dashboard Overview</h2>
              <p className="text-gray-600">Monitor your fitness app statistics and metrics</p>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-8">
                {/* Total Users */}
                <div className="stats-card blue">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Total Users</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalUsers}</p>
                    </div>
                    <div className="bg-blue-100 rounded-full p-3">
                      <Users className="w-8 h-8 text-blue-600" />
                    </div>
                  </div>
                </div>

                {/* Active Subscriptions */}
                <div className="stats-card green">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Active Subscriptions</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{stats.activeSubscriptions}</p>
                    </div>
                    <div className="bg-green-100 rounded-full p-3">
                      <CreditCard className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                </div>

                {/* Workout Plans */}
                <div className="stats-card purple">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Workout Plans</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{stats.workoutPlans}</p>
                    </div>
                    <div className="bg-purple-100 rounded-full p-3">
                      <Dumbbell className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>
                </div>

                {/* Fitness Goals */}
                <div className="stats-card orange">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Fitness Goals</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{stats.fitnessGoals}</p>
                    </div>
                    <div className="bg-orange-100 rounded-full p-3">
                      <Target className="w-8 h-8 text-orange-600" />
                    </div>
                  </div>
                </div>

                {/* Total Trainers */}
                <div className="stats-card green">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Total Trainers</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalTrainers}</p>
                    </div>
                    <div className="bg-green-100 rounded-full p-3">
                      <UserCog className="w-8 h-8 text-green-600" />
                    </div>
                  </div>
                </div>

                {/* Total Admins */}
                <div className="stats-card purple">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-600 text-sm font-medium">Total Admins</p>
                      <p className="text-3xl font-bold text-gray-900 mt-2">{stats.totalAdmins}</p>
                    </div>
                    <div className="bg-purple-100 rounded-full p-3">
                      <ShieldCheck className="w-8 h-8 text-purple-600" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )
    }
  }

  return (
    <Header
      onLinkClick={handleLinkClick}
      onLogout={handleLogout}
      activeView={currentView}
      adminUser={adminUser}
      onBackToHome={onBackToHome}
    >
      {renderContent()}
    </Header>
  )
}
