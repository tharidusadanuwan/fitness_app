"use client"

import { useState, useEffect } from "react"
import "./Community.css"

export default function Community({ user }) {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showNewPostForm, setShowNewPostForm] = useState(false)
  const [newPostTitle, setNewPostTitle] = useState("")
  const [newPostContent, setNewPostContent] = useState("")
  const [newPostCategory, setNewPostCategory] = useState("Fitness")
  const [expandedPostId, setExpandedPostId] = useState(null)
  const [replies, setReplies] = useState({})
  const [newReplyText, setNewReplyText] = useState({})

  useEffect(() => {
    const token = localStorage.getItem("authToken")
    console.log("[v0] Community mounted - Token in localStorage:", token ? "YES" : "NO")
    console.log("[v0] User prop:", user)
    console.log("[v0] All localStorage keys:", Object.keys(localStorage))
    fetchPosts()
  }, [])

  const fetchPosts = async () => {
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch("http://localhost:5000/api/community/posts", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()
      if (data.success) {
        setPosts(data.data)
        if (data.data.length === 0) {
          setShowNewPostForm(true)
        }
      }
      setLoading(false)
    } catch (error) {
      console.error("Error fetching posts:", error)
      setLoading(false)
    }
  }

  // Fetch replies for a post
  const fetchReplies = async (postId) => {
    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`http://localhost:5000/api/community/posts/${postId}/replies`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
      const data = await response.json()
      if (data.success) {
        setReplies((prev) => ({
          ...prev,
          [postId]: data.data,
        }))
      }
    } catch (error) {
      console.error("Error fetching replies:", error)
    }
  }

  // Create new post
  const handleCreatePost = async (e) => {
    e.preventDefault()
    if (!newPostTitle.trim() || !newPostContent.trim()) {
      alert("Please fill in all fields")
      return
    }

    try {
      const token = localStorage.getItem("authToken")
      console.log("[v0] handleCreatePost - Token:", token ? "EXISTS" : "MISSING")
      console.log("[v0] handleCreatePost - User:", user)

      if (!token) {
        console.log("[v0] No token found! Checking all localStorage:", localStorage)
        alert("Error: No authentication token found. Please log in again.")
        return
      }

      console.log("[v0] Sending post with token:", token.substring(0, 20) + "...")

      const response = await fetch("http://localhost:5000/api/community/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newPostTitle,
          content: newPostContent,
          category: newPostCategory,
        }),
      })

      console.log("[v0] Response status:", response.status)
      const data = await response.json()
      console.log("[v0] Response data:", data)

      if (response.status === 201 || data.success) {
        console.log("[v0] Post created successfully!")
        setNewPostTitle("")
        setNewPostContent("")
        setNewPostCategory("Fitness")
        setShowNewPostForm(false)
        fetchPosts()
        alert("Post created successfully!")
      } else {
        console.error("[v0] Post creation failed:", data.message)
        alert("Error creating post: " + (data.message || "Unknown error"))
      }
    } catch (error) {
      console.error("[v0] Error creating post:", error)
      alert("Error creating post: " + error.message)
    }
  }

  // Create new reply
  const handleCreateReply = async (postId) => {
    const replyText = newReplyText[postId]
    if (!replyText || !replyText.trim()) {
      alert("Please enter a reply")
      return
    }

    try {
      const token = localStorage.getItem("authToken")
      const response = await fetch(`http://localhost:5000/api/community/posts/${postId}/replies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: replyText,
        }),
      })
      const data = await response.json()
      if (data.success) {
        setNewReplyText((prev) => ({
          ...prev,
          [postId]: "",
        }))
        fetchReplies(postId)
      }
    } catch (error) {
      console.error("Error creating reply:", error)
    }
  }

  // Toggle post expansion
  const togglePostExpansion = (postId) => {
    if (expandedPostId === postId) {
      setExpandedPostId(null)
    } else {
      setExpandedPostId(postId)
      if (!replies[postId]) {
        fetchReplies(postId)
      }
    }
  }

  if (loading) {
    return (
      <div className="community-container">
        <p>Loading posts...</p>
      </div>
    )
  }

  return (
    <div className="community-container">
      <br />
      <br />
      <div className="community-header mt-8">
        <h1>Community Forum</h1>
        <button
          className="new-post-btn"
          onClick={() => setShowNewPostForm(!showNewPostForm)}
          style={{
            backgroundColor: "#007bff",
            color: "white",
            border: "none",
            padding: "12px 24px",
            borderRadius: "5px",
            cursor: "pointer",
            fontSize: "16px",
            fontWeight: "bold",
            transition: "background-color 0.3s",
          }}
          onMouseEnter={(e) => (e.target.style.backgroundColor = "#0056b3")}
          onMouseLeave={(e) => (e.target.style.backgroundColor = "#007bff")}
        >
          {showNewPostForm ? "✕ Cancel" : "+ New Post"}
        </button>
      </div>

      {showNewPostForm && (
        <form className="new-post-form" onSubmit={handleCreatePost}>
          <h3>Create New Post</h3>
          <p className="form-instruction">Share your fitness tips, events, or ask questions with the community!</p>
          <input
            type="text"
            placeholder="Post Title"
            value={newPostTitle}
            onChange={(e) => setNewPostTitle(e.target.value)}
            required
          />
          <textarea
            placeholder="Post Content"
            value={newPostContent}
            onChange={(e) => setNewPostContent(e.target.value)}
            rows="5"
            required
          />
          <select value={newPostCategory} onChange={(e) => setNewPostCategory(e.target.value)}>
            <option value="Fitness">Fitness</option>
            <option value="Events">Events</option>
            <option value="Tips">Tips</option>
            <option value="Other">Other</option>
          </select>
          <button type="submit" className="submit-btn">
            Post
          </button>
        </form>
      )}

      <div className="posts-list">
        {posts.length === 0 ? (
          <p className="no-posts">
            No posts yet. Be the first to post! Click the "+ New Post" button above to create a new post.
          </p>
        ) : (
          posts.map((post) => (
            <div key={post.post_id} className="post-card">
              <div className="post-header">
                <h3>{post.title}</h3>
                <span className="post-category">{post.category}</span>
              </div>
              <p className="post-content">{post.content}</p>
              <div className="post-meta">
                <span className="post-author">By: {post.username}</span>
                <span className="post-date">{new Date(post.created_at).toLocaleDateString()}</span>
              </div>
              <button className="expand-btn" onClick={() => togglePostExpansion(post.post_id)}>
                {expandedPostId === post.post_id ? "Hide Replies" : "View Replies"}
              </button>

              {expandedPostId === post.post_id && (
                <div className="replies-section">
                  <div className="replies-list">
                    {replies[post.post_id] && replies[post.post_id].length > 0 ? (
                      replies[post.post_id].map((reply) => (
                        <div key={reply.reply_id} className="reply-card">
                          <p className="reply-content">{reply.message}</p>
                          <div className="reply-meta">
                            <span className="reply-author">By: {reply.username}</span>
                            <span className="reply-date">{new Date(reply.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="no-replies">No replies yet</p>
                    )}
                  </div>

                  <div className="reply-form">
                    <textarea
                      placeholder="Write a reply..."
                      value={newReplyText[post.post_id] || ""}
                      onChange={(e) =>
                        setNewReplyText((prev) => ({
                          ...prev,
                          [post.post_id]: e.target.value,
                        }))
                      }
                      rows="3"
                    />
                    <button className="reply-btn" onClick={() => handleCreateReply(post.post_id)}>
                      Reply
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
