"use client"

import { useEffect, useState } from "react"

export default function MessageTrainer({ userId, onBack }) {
  const [trainers, setTrainers] = useState([])
  const [selectedTrainer, setSelectedTrainer] = useState("")
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState("")
  const [selectedChat, setSelectedChat] = useState(null)
  const [loading, setLoading] = useState(false)

  const getAuthHeaders = () => {
    const token = localStorage.getItem("authToken")
    return {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
    }
  }

  // Fetch all trainers
  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/trainers", {
          headers: getAuthHeaders(),
        })
        const data = await res.json()
        setTrainers(data || [])
      } catch {
        setTrainers([])
      }
    }
    fetchTrainers()
  }, [])

  // Fetch message history when trainer is selected
  useEffect(() => {
    if (!selectedTrainer) return
    const fetchMessages = async () => {
      setLoading(true)
      try {
        const res = await fetch(`http://localhost:5000/api/messages/${selectedTrainer}/${userId}`, {
          headers: getAuthHeaders(),
        })
        const data = await res.json()
        setMessages(data || [])
      } catch {
        setMessages([])
      } finally {
        setLoading(false)
      }
    }
    fetchMessages()
  }, [selectedTrainer, userId])

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedTrainer) return

    const messageData = {
      trainer_id: selectedTrainer,
      user_id: userId,
      sender_type: "user",
      message_text: newMessage,
    }

    try {
      const res = await fetch("http://localhost:5000/api/messages/send", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(messageData),
      })
      if (res.ok) {
        const result = await res.json()
        setMessages((prev) => [
          ...prev,
          { ...messageData, message_id: result.message_id, created_at: result.created_at },
        ])
        setNewMessage("")
      }
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="max-w-4xl mx-auto mt-10 bg-gray-50 p-8 rounded-2xl shadow-lg">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-semibold text-gray-900">Select a Trainer</h2>
        <button
          onClick={onBack}
          className="text-gray-600 hover:text-red-500 transition-colors text-xl"
        >
          ✕
        </button>
      </div>

      {/* Trainer Dropdown */}
      <select
        value={selectedTrainer}
        onChange={(e) => setSelectedTrainer(e.target.value)}
        className="w-full border border-gray-300 rounded-full px-4 py-3 text-gray-800 focus:ring-2 focus:ring-blue-500 outline-none"
      >
        <option value="">-- Select a Trainer --</option>
        {trainers.map((t) => (
          <option key={t.id} value={t.id}>
            {t.username} ({t.email})
          </option>
        ))}
      </select>

      {/* Message Box */}
      {selectedTrainer && (
        <>
          <div className="mt-8">
            <textarea
              rows={8}
              placeholder="Type your message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="w-full border border-gray-300 rounded-2xl px-4 py-3 text-gray-700 focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            ></textarea>

            <div className="flex justify-end mt-4">
              <button
                onClick={handleSend}
                className="bg-blue text-white px-6 py-2 rounded-full hover:bg-blue-700 transition-all"
              >
                Send
              </button>
            </div>
          </div>

          {/* History */}
          <div className="mt-8">
            <h3 className="text-xl font-semibold text-gray-900 mb-3">History</h3>
            {loading ? (
              <p className="text-gray-500">Loading...</p>
            ) : messages.length === 0 ? (
              <p className="text-gray-400">No messages yet.</p>
            ) : (
              <div className="space-y-3">
                {messages.map((msg, index) => (
                  <div
                    key={index}
                    onClick={() => setSelectedChat(msg)}
                    className="p-3 border border-gray-200 rounded-xl cursor-pointer hover:bg-gray-100 transition"
                  >
                    <p className="text-gray-800 truncate">{msg.message_text}</p>
                    <span className="text-xs text-gray-500">
                      {new Date(msg.created_at).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Selected Chat View */}
          {selectedChat && (
            <div className="mt-6 p-4 border-t border-gray-300">
              <h4 className="font-semibold text-gray-900 mb-2">Chat Details</h4>
              <div className="space-y-3">
                <div className="p-3 bg-blue-100 rounded-xl text-gray-900">
                  <strong>You:</strong> {selectedChat.message_text}
                </div>
                <div className="p-3 bg-gray-200 rounded-xl text-gray-900">
                  <strong>Trainer:</strong>{" "}
                  {selectedChat.trainer_reply || "Trainer has not replied yet."}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
