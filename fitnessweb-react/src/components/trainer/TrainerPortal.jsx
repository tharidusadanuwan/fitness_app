"use client"

import { useState, useEffect } from "react"
import TrainerLogin from "./TrainerLogin"
import TrainerDashboard from "./TrainerDashboard"

export default function TrainerPortal({ onBackToHome }) {
  const [trainerUser, setTrainerUser] = useState(null)

  useEffect(() => {
    const token = localStorage.getItem("trainerToken")
    const savedTrainer = localStorage.getItem("trainerUser")

    if (token && savedTrainer) {
      try {
        const trainerData = JSON.parse(savedTrainer)
        setTrainerUser(trainerData)
      } catch (error) {
        console.error("Failed to parse trainer data:", error)
        localStorage.removeItem("trainerToken")
        localStorage.removeItem("trainerUser")
      }
    }
  }, [])

  const handleTrainerLogin = (trainerData, token) => {
    setTrainerUser(trainerData)
    localStorage.setItem("trainerUser", JSON.stringify(trainerData))
    localStorage.setItem("trainerToken", token)
  }

  const handleTrainerLogout = () => {
    setTrainerUser(null)
    localStorage.removeItem("trainerToken")
    localStorage.removeItem("trainerUser")
    window.history.pushState({}, "", "/trainer")
  }

  if (!trainerUser) {
    return <TrainerLogin onTrainerLogin={handleTrainerLogin} onBackToHome={onBackToHome} />
  }

  return <TrainerDashboard trainerUser={trainerUser} onLogout={handleTrainerLogout} onBackToHome={onBackToHome} />
}
