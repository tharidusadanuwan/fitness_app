"use client"

import { useState } from "react"
import TrainerHeader from "./TrainerHeader"
import ViewClients from "./ViewClients" // ✅ Real component
import CreateWorkoutPlan from "./CreateWorkoutPlan" // ✅ Real component
import TrackProgress from "./TrackProgress" // ✅ Real component

export default function TrainerDashboard({ trainerUser, onLogout, onBackToHome }) {
  const [activeView, setActiveView] = useState("clients") // default view

  const renderActiveView = () => {
    switch (activeView) {
      case "clients":
        return <ViewClients trainerId={trainerUser?.id} /> // pass trainerId if needed
      case "workoutPlan":
        return <CreateWorkoutPlan trainerId={trainerUser?.id} />
      case "progress":
        return <TrackProgress trainerId={trainerUser?.id} />
      default:
        return <ViewClients trainerId={trainerUser?.id} />
    }
  }

  const handleLinkClick = (viewKey) => {
    setActiveView(viewKey)
  }

  return (
    <TrainerHeader
      onLinkClick={handleLinkClick}
      onLogout={onLogout}
      activeView={activeView}
      trainerUser={trainerUser}
      onBackToHome={onBackToHome}
    >
      {renderActiveView()}
    </TrainerHeader>
  )
}
