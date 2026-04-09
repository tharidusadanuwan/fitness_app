const API_BASE_URL = "http://localhost:5000/api"

// Helper function to get auth token
const getAuthToken = () => {
  return localStorage.getItem("authToken")
}

// Helper function to make authenticated requests
const makeAuthenticatedRequest = async (url, options = {}) => {
  const token = getAuthToken()
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  if (response.status === 401) {
    // Token expired or invalid
    localStorage.removeItem("authToken")
    localStorage.removeItem("fitnessUser")
    window.location.reload()
  }

  return response
}

export const authAPI = {
  // Register new user
  register: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(userData),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || "Registration failed")
    }

    return data
  },

  // Login user
  login: async (credentials) => {
    const response = await fetch(`${API_BASE_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || "Login failed")
    }

    return data
  },

  // Get user profile
  getProfile: async () => {
    const response = await makeAuthenticatedRequest(`${API_BASE_URL}/profile`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || "Failed to get profile")
    }

    return data
  },

  // Update user profile
  updateProfile: async (profileData) => {
    const response = await makeAuthenticatedRequest(`${API_BASE_URL}/profile`, {
      method: "PUT",
      body: JSON.stringify(profileData),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || "Failed to update profile")
    }

    return data
  },

  // Verify token
  verifyToken: async () => {
    const response = await makeAuthenticatedRequest(`${API_BASE_URL}/verify-token`)
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || "Token verification failed")
    }

    return data
  },
}
