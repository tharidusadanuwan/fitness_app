"use client"

import { useEffect, useState } from "react"

export default function ViewClients({ trainerId: propTrainerId }) {
  const [trainerId, setTrainerId] = useState(null)
  const [clients, setClients] = useState([])
  const [selectedClient, setSelectedClient] = useState(null)
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState("")
  const [error, setError] = useState(null)
  const [checkingAuth, setCheckingAuth] = useState(true)

  const getAuthHeaders = () => {
    const token = localStorage.getItem("trainerToken")
    if (!token) {
      console.error("[v0] No trainer token found")
      return null
    }
    return {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("trainerToken")
    if (!token) {
      console.error("[v0] No trainer token - redirecting to login")
      localStorage.removeItem("trainerToken")
      localStorage.removeItem("trainerUser")
      window.location.href = "/trainer/login"
      return
    }

    if (propTrainerId) {
      setTrainerId(propTrainerId)
    } else {
      const stored = localStorage.getItem("trainerUser")
      if (stored) {
        try {
          const trainerData = JSON.parse(stored)
          const id = trainerData.id || trainerData.trainer_id
          console.log("[v0] Trainer ID from storage:", id)
          setTrainerId(id)
        } catch (err) {
          console.error("[v0] Failed to parse trainer data:", err)
          localStorage.removeItem("trainerToken")
          localStorage.removeItem("trainerUser")
          window.location.href = "/trainer/login"
        }
      }
    }
    setCheckingAuth(false)
  }, [propTrainerId])

  useEffect(() => {
    if (!trainerId) return

    const fetchClients = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) {
          setError("Authentication failed")
          return
        }

        const res = await fetch(`http://localhost:5000/api/trainer/${trainerId}/clients`, { headers })
        if (res.status === 401) {
          localStorage.removeItem("trainerToken")
          window.location.href = "/trainer/login"
          return
        }

        const data = await res.json()
        setClients(data)
        setError(null)
      } catch (err) {
        setError(err.message)
      }
    }

    fetchClients()
  }, [trainerId])

  useEffect(() => {
    if (!selectedClient || !trainerId) return

    const fetchMessages = async () => {
      try {
        const headers = getAuthHeaders()
        if (!headers) return

        const res = await fetch(`http://localhost:5000/api/messages/${trainerId}/${selectedClient.user_id}`, {
          headers,
        })
        if (res.status === 401) {
          localStorage.removeItem("trainerToken")
          window.location.href = "/trainer/login"
          return
        }

        const data = await res.json()
        setMessages(data)
      } catch (err) {
        console.error("[v0] Error fetching messages:", err)
      }
    }

    fetchMessages()
  }, [selectedClient, trainerId])

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedClient || !trainerId) return

    try {
      const headers = getAuthHeaders()
      if (!headers) return

      const res = await fetch("http://localhost:5000/api/messages/send", {
        method: "POST",
        headers,
        body: JSON.stringify({
          trainer_id: trainerId,
          user_id: selectedClient.user_id,
          sender_type: "trainer",
          message_text: newMessage,
        }),
      })

      const data = await res.json()
      setMessages([...messages, data])
      setNewMessage("")
    } catch (err) {
      console.error("[v0] Error sending message:", err)
    }
  }

  if (checkingAuth) return <div className="flex items-center justify-center h-[85vh]">Checking authentication...</div>

  return (
    <div className="view-clients-container">
      {/* Clients List */}
      <div className="client-list">
        <h2 className="client-list-title">My Clients</h2>
        {error && <p className="error-text">⚠️ {error}</p>}
        {clients.length === 0 ? (
          <p className="no-clients-text">No clients yet. Wait for a user to message you first.</p>
        ) : (
          clients.map((client) => (
            <button
              key={client.user_id}
              onClick={() => setSelectedClient(client)}
              className={`client-item ${selectedClient?.user_id === client.user_id ? "active" : ""}`}
            >
              <p className="client-name">{client.username}</p>
              <p className="client-email">{client.email}</p>
            </button>
          ))
        )}
      </div>

      {/* Chat Section */}
      <div className="chat-section">
        {!selectedClient ? (
          <div className="empty-chat">Select a client to start chatting 💬</div>
        ) : (
          <>
            <div className="messages">
              {messages.map((msg) => (
                <div
                  key={msg.message_id}
                  className={`message-row ${msg.sender_type === "trainer" ? "trainer" : "user"}`}
                >
                  <div className={`message-bubble ${msg.sender_type}`}>
                    <p>{msg.message_text}</p>
                    <span className="timestamp">
                      {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className="message-input-container">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleSend()}
                placeholder="Type a message..."
                className="message-input"
              />
              <button onClick={handleSend} className="send-btn">
                Send
              </button>
            </div>
          </>
        )}
      </div>

      {/* ✅ Added inline CSS styling */}
      <style jsx>{`
        .view-clients-container {
          display: flex;
          height: 80vh;
          background: #f9fafb;
          border-radius: 1rem;
          box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
          overflow: hidden;
        }

        .client-list {
          width: 32%;
          background: linear-gradient(180deg, #2150a8ff, #4c1d95);
          color: white;
          padding: 1.25rem;
          overflow-y: auto;
        }

        .client-list-title {
          font-size: 1.25rem;
          font-weight: bold;
          margin-bottom: 1rem;
          border-bottom: 2px solid rgba(255, 255, 255, 0.2);
          padding-bottom: 0.5rem;
        }

        .client-item {
          width: 100%;
          text-align: left;
          background: rgba(255, 255, 255, 0.1);
          padding: 0.75rem 1rem;
          border-radius: 0.5rem;
          margin-bottom: 0.5rem;
          transition: background 0.3s;
        }

        .client-item:hover {
          background: rgba(255, 255, 255, 0.2);
        }

        .client-item.active {
          background: rgba(255, 255, 255, 0.35);
        }

        .client-name {
          font-weight: 600;
        }

        .client-email {
          font-size: 0.85rem;
          color: rgba(255, 255, 255, 0.7);
        }

        .error-text {
          color: #ffe2e2;
          margin-bottom: 0.5rem;
        }

        .no-clients-text {
          color: rgba(255, 255, 255, 0.6);
          text-align: center;
          margin-top: 2rem;
        }

        .chat-section {
          flex: 1;
          display: flex;
          flex-direction: column;
          background: white;
        }

        .empty-chat {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #9ca3af;
          font-size: 1.1rem;
        }

        .messages {
          flex: 1;
          overflow-y: auto;
          padding: 1rem;
          display: flex;
          flex-direction: column;
          gap: 0.75rem;
        }

        .message-row {
          display: flex;
        }

        .message-row.trainer {
          justify-content: flex-end;
        }

        .message-row.user {
          justify-content: flex-start;
        }

        .message-bubble {
          max-width: 70%;
          padding: 0.6rem 0.9rem;
          border-radius: 0.75rem;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
          font-size: 0.95rem;
          position: relative;
        }

        .message-bubble.trainer {
          background: #477bebff;
          color: white;
        }

        .message-bubble.user {
          background: #e5e7eb;
          color: #111827;
        }

        .timestamp {
          display: block;
          font-size: 0.75rem;
          opacity: 0.7;
          margin-top: 0.3rem;
          text-align: right;
        }

        .message-input-container {
          border-top: 1px solid #e5e7eb;
          display: flex;
          align-items: center;
          padding: 0.75rem;
          gap: 0.5rem;
        }

        .message-input {
          flex: 1;
          border: 1px solid #d1d5db;
          border-radius: 0.5rem;
          padding: 0.6rem 0.9rem;
          font-size: 1rem;
          outline: none;
          transition: border 0.3s;
        }

        .message-input:focus {
          border-color: #68a8f1ff;
        }

        .send-btn {
          background: #2a4eecff;
          color: white;
          padding: 0.6rem 1.2rem;
          border-radius: 0.5rem;
          transition: background 0.3s;
        }

        .send-btn:hover {
          background: #341ba0ff;
        }

        /* Custom scrollbar */
        .client-list::-webkit-scrollbar,
        .messages::-webkit-scrollbar {
          width: 6px;
        }
        .client-list::-webkit-scrollbar-thumb,
        .messages::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.3);
          border-radius: 3px;
        }
      `}</style>
    </div>
  )
}
