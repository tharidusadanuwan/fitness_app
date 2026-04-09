const express = require("express")
const mysql = require("mysql2")
const bcrypt = require("bcryptjs")
const jwt = require("jsonwebtoken")
const cors = require("cors")
require("dotenv").config()

const app = express()
const PORT = process.env.PORT || 5000

// Middleware
app.use(cors())
app.use(express.json())

// MySQL Database Connection
const db = mysql.createConnection({
  host: "localhost",
  user: "root", // Your MySQL username
  password: "", // Your MySQL password (empty for XAMPP default)
  database: "fitness_app",
})

// Connect to database
db.connect((err) => {
  if (err) {
    console.error("Database connection failed:", err)
    return
  }
  console.log("Connected to MySQL database")
})

// JWT Secret (in production, use environment variable)
const JWT_SECRET = process.env.JWT_SECRET || "your-secret-key-here"

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"]
  const token = authHeader && authHeader.split(" ")[1]

  console.log("[v0] Auth header:", authHeader ? "present" : "missing")
  console.log("[v0] Token present:", token ? "yes" : "no")
  console.log(
    "[v0] JWT_SECRET being used:",
    JWT_SECRET === "your-secret-key-here" ? "DEFAULT (not set in env)" : "from environment",
  )

  if (!token) {
    return res.status(401).json({ message: "Access token required", success: false })
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      console.log("[v0] Token verification error:", err.message)
      console.log("[v0] Error type:", err.name)
      return res.status(403).json({ message: "Invalid or expired token", success: false, error: err.message })
    }
    console.log("[v0] Token verified successfully for user:", user)
    req.user = user
    next()
  })
}

// Middleware to check subscription status for protected routes
const checkSubscription = (req, res, next) => {
  const getSubscriptionQuery = `
    SELECT subscription, payment_day, amount
    FROM payment_tbl
    WHERE user_id = ?
    AND (
      (subscription = 'free' AND DATEDIFF(CURDATE(), payment_day) <= 15) OR
      (subscription = 'monthly' AND DATEDIFF(CURDATE(), payment_day) <= 30) OR
      (subscription = 'yearly' AND DATEDIFF(CURDATE(), payment_day) <= 365)
    )
    ORDER BY payment_day DESC
    LIMIT 1
  `

  db.query(getSubscriptionQuery, [req.user.id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      if (err.code === "ER_NO_SUCH_TABLE" || err.message.includes("doesn't exist")) {
        return res.status(403).json({
          message: "Active subscription required to access this feature",
          subscriptionRequired: true,
        })
      }
      return res.status(500).json({ message: "Database error" })
    }

    if (results.length === 0) {
      return res.status(403).json({
        message: "Active subscription required to access this feature",
        subscriptionRequired: true,
      })
    }

    req.subscription = results[0]
    next()
  })
}

// Routes

// Register new user
app.post("/api/register", async (req, res) => {
  try {
    const { username, email, password } = req.body

    // Validate input
    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" })
    }

    // Check if user already exists
    const checkUserQuery = "SELECT * FROM users WHERE email = ? OR username = ?"
    db.query(checkUserQuery, [email, username], async (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error" })
      }

      if (results.length > 0) {
        return res.status(400).json({ message: "User already exists with this email or username" })
      }

      // Hash password
      const saltRounds = 10
      const hashedPassword = await bcrypt.hash(password, saltRounds)

      // Insert new user
      const insertUserQuery = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)"
      db.query(insertUserQuery, [username, email, hashedPassword], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Failed to create user" })
        }

        // Generate JWT token
        const token = jwt.sign(
          {
            id: result.insertId,
            username: username,
            email: email,
          },
          JWT_SECRET,
          { expiresIn: "24h" },
        )

        res.status(201).json({
          message: "User created successfully",
          token: token,
          user: {
            id: result.insertId,
            username: username,
            email: email,
          },
        })
      })
    })
  } catch (error) {
    console.error("Registration error:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Login user
app.post("/api/login", (req, res) => {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" })
    }

    // Find user by email
    const findUserQuery = "SELECT * FROM users WHERE email = ?"
    db.query(findUserQuery, [email], async (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error" })
      }

      if (results.length === 0) {
        return res.status(401).json({ message: "Invalid email or password" })
      }

      const user = results[0]

      // Compare password
      const isPasswordValid = await bcrypt.compare(password, user.password)
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid email or password" })
      }

      // Generate JWT token
      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          email: user.email,
        },
        JWT_SECRET,
        { expiresIn: "24h" },
      )

      res.json({
        message: "Login successful",
        token: token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
        },
      })
    })
  } catch (error) {
    console.error("Login error:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Trainer registration endpoint
app.post("/api/trainer/register", async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" })
    }

    const checkTrainerQuery = "SELECT * FROM trainer_tbl WHERE Email = ?"
    db.query(checkTrainerQuery, [email], async (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error" })
      }

      if (results.length > 0) {
        return res.status(400).json({ message: "Trainer already exists with this email" })
      }

      const saltRounds = 10
      const hashedPassword = await bcrypt.hash(password, saltRounds)

      const insertTrainerQuery = "INSERT INTO trainer_tbl (username, Email, password) VALUES (?, ?, ?)"
      db.query(insertTrainerQuery, [name, email, hashedPassword], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Failed to create trainer account" })
        }

        const token = jwt.sign(
          {
            id: result.insertId,
            email: email,
            role: "trainer",
          },
          JWT_SECRET,
          { expiresIn: "24h" },
        )

        res.status(201).json({
          success: true,
          message: "Trainer account created successfully",
          token: token,
          trainer: {
            id: result.insertId,
            username: name,
            email: email,
            role: "trainer",
          },
        })
      })
    })
  } catch (error) {
    console.error("Trainer registration error:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Trainer Login
app.post("/api/trainer/login", (req, res) => {
  const { email, password } = req.body

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required" })
  }

  const query = "SELECT * FROM trainer_tbl WHERE Email = ?"
  db.query(query, [email], async (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Server error" })
    }

    if (results.length === 0) {
      return res.status(400).json({ message: "Invalid email or password" })
    }

    const trainer = results[0]

    const isPasswordValid = await bcrypt.compare(password, trainer.password)
    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid email or password" })
    }

    // Changed: Added role: "trainer" to JWT token for authentication
    const token = jwt.sign(
      {
        id: trainer.trainer_id,
        email: trainer.Email,
        role: "trainer",
      },
      JWT_SECRET,
      { expiresIn: "2h" },
    )

    res.json({
      success: true,
      message: "Trainer login successful",
      trainer: {
        id: trainer.trainer_id,
        username: trainer.username,
        email: trainer.Email,
        role: "trainer",
      },
      token,
    })
  })
})

// Get user profile with stats from profile_tbl (protected route)
app.get("/api/profile", authenticateToken, (req, res) => {
  const getProfileQuery = `
    SELECT 
      u.id, 
      u.username, 
      u.email,
      p.age,
      p.height,
      p.weight,
      p.calorie,
      p.BMI
    FROM users u
    LEFT JOIN profile_tbl p ON u.id = p.useid
    WHERE u.id = ?
  `

  db.query(getProfileQuery, [req.user.id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "User not found" })
    }

    res.json({ user: results[0] })
  })
})

// Update user profile (protected route)
app.put("/api/profile", authenticateToken, (req, res) => {
  const { username, email } = req.body

  if (!username || !email) {
    return res.status(400).json({ message: "Username and email are required" })
  }

  const updateUserQuery = "UPDATE users SET username = ?, email = ? WHERE id = ?"
  db.query(updateUserQuery, [username, email, req.user.id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    res.json({ message: "Profile updated successfully" })
  })
})

// Verify token endpoint
app.get("/api/verify-token", authenticateToken, (req, res) => {
  res.json({
    valid: true,
    user: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
    },
  })
})

// Get physical information (protected route)
app.get("/api/profile/physical", authenticateToken, (req, res) => {
  const getPhysicalQuery = "SELECT age, height, weight, calorie, BMI FROM profile_tbl WHERE useid = ?"
  db.query(getPhysicalQuery, [req.user.id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    if (results.length === 0) {
      return res.json({
        success: true,
        data: {
          age: null,
          height: null,
          weight: null,
          calorie: null,
          bmi: null,
        },
      })
    }

    res.json({
      success: true,
      data: results[0],
    })
  })
})

// Save/Update physical information (protected route)
app.post("/api/profile/physical", authenticateToken, (req, res) => {
  const { age, height, weight, calorie, bmi } = req.body

  // Validate input
  if (!age || !height || !weight) {
    return res.status(400).json({ message: "Age, height, and weight are required" })
  }

  // Validate numeric values
  if (isNaN(age) || isNaN(height) || isNaN(weight)) {
    return res.status(400).json({ message: "Age, height, and weight must be valid numbers" })
  }

  // Use provided calorie or calculate if not provided
  const finalCalorie = calorie || Math.round(88.362 + 13.397 * weight + 4.799 * height - 5.677 * age)

  // Use provided BMI or calculate if not provided
  const finalBMI = bmi || (weight / (height / 100) ** 2).toFixed(1)

  // Check if profile exists
  const checkProfileQuery = "SELECT id FROM profile_tbl WHERE useid = ?"
  db.query(checkProfileQuery, [req.user.id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    if (results.length > 0) {
      const updateQuery = "UPDATE profile_tbl SET age = ?, height = ?, weight = ?, calorie = ?, BMI = ? WHERE useid = ?"
      db.query(updateQuery, [age, height, weight, finalCalorie, finalBMI, req.user.id], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Failed to update physical information" })
        }
        res.json({
          message: "Physical information updated successfully",
          data: { age, height, weight, calorie: finalCalorie, bmi: finalBMI },
        })
      })
    } else {
      const insertQuery = "INSERT INTO profile_tbl (age, height, weight, calorie, BMI, useid) VALUES (?, ?, ?, ?, ?, ?)"
      db.query(insertQuery, [age, height, weight, finalCalorie, finalBMI, req.user.id], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Failed to save physical information" })
        }
        res.status(201).json({
          message: "Physical information saved successfully",
          data: { age, height, weight, calorie: finalCalorie, bmi: finalBMI },
        })
      })
    }
  })
})

// Update physical information (protected route) - PUT method
app.put("/api/profile/physical", authenticateToken, (req, res) => {
  const { age, height, weight, calorie, bmi } = req.body

  // Validate input
  if (!age || !height || !weight) {
    return res.status(400).json({ message: "Age, height, and weight are required" })
  }

  // Validate numeric values
  if (isNaN(age) || isNaN(height) || isNaN(weight)) {
    return res.status(400).json({ message: "Age, height, and weight must be valid numbers" })
  }

  // Use provided calorie or calculate if not provided
  const finalCalorie = calorie || Math.round(88.362 + 13.397 * weight + 4.799 * height - 5.677 * age)

  // Use provided BMI or calculate if not provided
  const finalBMI = bmi || (weight / (height / 100) ** 2).toFixed(1)

  // Update existing profile (PUT assumes record exists)
  const updateQuery = "UPDATE profile_tbl SET age = ?, height = ?, weight = ?, calorie = ?, BMI = ? WHERE useid = ?"
  db.query(updateQuery, [age, height, weight, finalCalorie, finalBMI, req.user.id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update physical information" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "No physical information found to update" })
    }

    res.json({
      message: "Physical information updated successfully",
      data: { age, height, weight, calorie: finalCalorie, bmi: finalBMI },
    })
  })
})

// Update personal information (protected route)
app.put("/api/profile/personal", authenticateToken, async (req, res) => {
  try {
    const { name, email, password } = req.body

    // Validate input
    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" })
    }

    let updateQuery = "UPDATE users SET username = ?, email = ?"
    const queryParams = [name, email]

    // If password is provided, hash it and include in update
    if (password && password.trim() !== "") {
      const saltRounds = 10
      const hashedPassword = await bcrypt.hash(password, saltRounds)
      updateQuery += ", password = ?"
      queryParams.push(hashedPassword)
    }

    updateQuery += " WHERE id = ?"
    queryParams.push(req.user.id)

    db.query(updateQuery, queryParams, (err, result) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to update personal information" })
      }

      res.json({
        message: "Personal information updated successfully",
        user: {
          id: req.user.id,
          username: name,
          email: email,
        },
      })
    })
  } catch (error) {
    console.error("Update personal info error:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.post("/api/subscription", authenticateToken, (req, res) => {
  try {
    const { subscription, amount } = req.body

    console.log("[v0] Subscription creation request:", {
      userId: req.user.id,
      subscription,
      amount,
    })

    // Validate input
    if (!subscription || amount === undefined) {
      console.log("[v0] Validation failed: missing subscription or amount")
      return res.status(400).json({ message: "Subscription type and amount are required" })
    }

    // Validate plan type
    const planConfig = {
      free: { validAmount: 0 },
      monthly: { validAmount: 10 },
      yearly: { validAmount: 90 },
    }

    if (!planConfig[subscription]) {
      console.log("[v0] Invalid subscription plan:", subscription)
      return res.status(400).json({ message: "Invalid subscription plan" })
    }

    const config = planConfig[subscription]

    // Validate amount matches plan
    if (amount !== config.validAmount) {
      console.log("[v0] Amount validation failed:", { expected: config.validAmount, received: amount })
      return res.status(400).json({
        message: `Invalid amount for ${subscription} plan. Expected: $${config.validAmount}`,
      })
    }

    // Format payment date for MySQL (YYYY-MM-DD format)
    const paymentDate = new Date().toISOString().slice(0, 10)

    console.log("[v0] Payment date:", paymentDate)

    const checkActiveQuery = `
      SELECT payment_id FROM payment_tbl
      WHERE user_id = ?
      AND (
        (subscription = 'free' AND DATEDIFF(CURDATE(), payment_day) <= 15) OR
        (subscription = 'monthly' AND DATEDIFF(CURDATE(), payment_day) <= 30) OR
        (subscription = 'yearly' AND DATEDIFF(CURDATE(), payment_day) <= 365)
      )
    `

    console.log("[v0] Checking for active subscription for user:", req.user.id)

    db.query(checkActiveQuery, [req.user.id], (err, results) => {
      if (err) {
        console.error("[v0] Database error in checkActiveQuery:", err)
        return res.status(500).json({ message: "Database error checking active subscription: " + err.message })
      }

      console.log("[v0] Active subscription check results:", results.length)

      // If user has active subscription, update it instead of creating new
      if (results.length > 0) {
        console.log("[v0] Updating existing subscription")
        const updateQuery = `
          UPDATE payment_tbl
          SET subscription = ?, amount = ?, payment_day = ?
          WHERE user_id = ? AND payment_id = ?
        `
        db.query(
          updateQuery,
          [subscription, amount, paymentDate, req.user.id, results[0].payment_id],
          (err, result) => {
            if (err) {
              console.error("[v0] Database error in updateQuery:", err)
              return res.status(500).json({ message: "Failed to update subscription: " + err.message })
            }

            console.log("[v0] Subscription updated successfully:", result)
            res.json({
              message: "Subscription updated successfully",
              subscription: {
                plan: subscription,
                amount: amount,
                paymentDate: paymentDate,
              },
            })
          },
        )
      } else {
        console.log("[v0] Creating new subscription")
        const insertQuery = `
          INSERT INTO payment_tbl (user_id, subscription, amount, payment_day)
          VALUES (?, ?, ?, ?)
        `
        console.log("[v0] Insert query parameters:", [req.user.id, subscription, amount, paymentDate])

        db.query(insertQuery, [req.user.id, subscription, amount, paymentDate], (err, result) => {
          if (err) {
            console.error("[v0] Database error in insertQuery:", err)
            return res.status(500).json({
              message: "Failed to create subscription: " + (err.sqlMessage || err.message),
            })
          }

          console.log("[v0] Subscription created successfully:", result)
          res.status(201).json({
            message: "Subscription created successfully",
            subscription: {
              id: result.insertId,
              plan: subscription,
              amount: amount,
              paymentDate: paymentDate,
            },
          })
        })
      }
    })
  } catch (error) {
    console.error("[v0] Subscription creation error:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Get subscription status (protected route)
app.get("/api/subscription/status", authenticateToken, (req, res) => {
  const getSubscriptionQuery = `
    SELECT subscription, amount, payment_day
    FROM payment_tbl
    WHERE user_id = ?
    AND (
      (subscription = 'free' AND DATEDIFF(CURDATE(), payment_day) <= 15) OR
      (subscription = 'monthly' AND DATEDIFF(CURDATE(), payment_day) <= 30) OR
      (subscription = 'yearly' AND DATEDIFF(CURDATE(), payment_day) <= 365)
    )
    ORDER BY payment_day DESC
    LIMIT 1
  `

  db.query(getSubscriptionQuery, [req.user.id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    if (results.length === 0) {
      return res.json({
        hasActiveSubscription: false,
        subscription: null,
        message: "No active subscription found",
      })
    }

    const subscription = results[0]

    // Calculate days remaining based on subscription type
    const daysSincePayment = Math.floor((new Date() - new Date(subscription.payment_day)) / (1000 * 60 * 60 * 24))
    let maxDays, daysRemaining

    switch (subscription.subscription) {
      case "free":
        maxDays = 15
        break
      case "monthly":
        maxDays = 30
        break
      case "yearly":
        maxDays = 365
        break
      default:
        maxDays = 0
    }

    daysRemaining = Math.max(0, maxDays - daysSincePayment)

    res.json({
      hasActiveSubscription: true,
      subscription: {
        plan: subscription.subscription,
        amount: subscription.amount,
        payment_date: subscription.payment_day,
        daysRemaining: daysRemaining,
      },
    })
  })
})

// Get subscription history (protected route)
app.get("/api/subscription/history", authenticateToken, (req, res) => {
  const getHistoryQuery = `
    SELECT subscription, amount, payment_day
    FROM payment_tbl
    WHERE user_id = ?
    ORDER BY payment_day DESC
  `

  db.query(getHistoryQuery, [req.user.id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    res.json({
      subscriptions: results.map((sub) => ({
        plan: sub.subscription,
        amount: sub.amount,
        payment_date: sub.payment_day,
      })),
    })
  })
})

// Get fitness goals (protected route)
app.get("/api/fitness-goals", authenticateToken, (req, res) => {
  const getFitnessGoalsQuery = `
    SELECT goals_id, FitnessGoals_name, Goal_Description
    FROM fitnessgoals_tbl
    ORDER BY goals_id ASC
  `

  db.query(getFitnessGoalsQuery, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error fetching fitness goals" })
    }

    res.json({
      success: true,
      data: results,
    })
  })
})

// Get workout plans based on fitness goals and BMI (protected route)
app.get("/api/workout-plans", authenticateToken, (req, res) => {
  const { fitness_goal, bmi } = req.query

  console.log("[v0] Workout plans request:", { fitness_goal, bmi })

  if (!fitness_goal || !bmi) {
    return res.status(400).json({ message: "Fitness goal and BMI are required" })
  }

  // Convert BMI value to BMI range string
  const bmiValue = Number.parseFloat(bmi)
  let bmiRange = ""

  if (bmiValue < 18.5) {
    bmiRange = "0 to 18.5"
  } else if (bmiValue >= 18.5 && bmiValue < 25) {
    bmiRange = "18.5 to 24"
  } else if (bmiValue >= 25 && bmiValue < 30) {
    bmiRange = "25 to 29"
  } else {
    bmiRange = "over 30"
  }

  console.log("[v0] BMI range calculated:", bmiRange)

  const getWorkoutPlansQuery = `
    SELECT id, fitness_goals, bmi, plan
    FROM workout_plan
    WHERE fitness_goals LIKE ? AND bmi = ?
    ORDER BY id ASC
  `

  const fitnessGoalPattern = `%${fitness_goal}%`

  console.log("[v0] Query parameters:", { fitnessGoalPattern, bmiRange })

  db.query(getWorkoutPlansQuery, [fitnessGoalPattern, bmiRange], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error fetching workout plans" })
    }

    console.log("[v0] Query results:", results)

    if (results.length === 0) {
      console.log("[v0] No results with LIKE, trying exact match")
      const exactMatchQuery = `
        SELECT id, fitness_goals, bmi, plan
        FROM workout_plan
        WHERE fitness_goals = ? AND bmi = ?
        ORDER BY id ASC
      `

      db.query(exactMatchQuery, [fitness_goal, bmiRange], (err, exactResults) => {
        if (err) {
          console.error("Database error on exact match:", err)
          return res.status(500).json({ message: "Database error fetching workout plans" })
        }

        console.log("[v0] Exact match results:", exactResults)

        res.json({
          success: true,
          data: exactResults,
          bmiRange: bmiRange,
          fitnessGoal: fitness_goal,
        })
      })
    } else {
      res.json({
        success: true,
        data: results,
        bmiRange: bmiRange,
        fitnessGoal: fitness_goal,
      })
    }
  })
})

app.get("/api/workout-plans-with-calendar", authenticateToken, (req, res) => {
  const { fitness_goal, bmi } = req.query

  console.log("[v0] Workout plans request:", { fitness_goal, bmi })

  if (!fitness_goal || !bmi) {
    return res.status(400).json({ message: "Fitness goal and BMI are required" })
  }

  // Convert BMI value to BMI range string
  const bmiValue = Number.parseFloat(bmi)
  let bmiRange = ""

  if (bmiValue < 18.5) {
    bmiRange = "0 to 18.5"
  } else if (bmiValue >= 18.5 && bmiValue < 25) {
    bmiRange = "18.5 to 24"
  } else if (bmiValue >= 25 && bmiValue < 30) {
    bmiRange = "25 to 29"
  } else {
    bmiRange = "over 30"
  }

  console.log("[v0] BMI range calculated:", bmiRange)

  const getWorkoutPlansQuery = `
    SELECT
      wp.id as workout_plan_id,
      wp.fitness_goals,
      wp.bmi,
      fg.goals_id as fitnessgoals_id,
      ct.calendar_tbl as calendar_id,
      ct.Day_1,
      ct.Day_2,
      ct.Day_3,
      ct.Day_4,
      ct.Day_5,
      ct.Day_6,
      ct.Day_7
    FROM workout_plan wp
    INNER JOIN calendar_tbl ct ON wp.id = ct.workout_plan_id
    LEFT JOIN fitnessgoals_tbl fg ON wp.fitness_goals = fg.FitnessGoals_name
    WHERE wp.fitness_goals LIKE ? AND wp.bmi = ?
    ORDER BY wp.id ASC
  `

  const fitnessGoalPattern = `%${fitness_goal}%`

  console.log("[v0] Query parameters:", { fitnessGoalPattern, bmiRange })
  console.log("[v0] Executing SQL query...")

  db.query(getWorkoutPlansQuery, [fitnessGoalPattern, bmiRange], (err, results) => {
    if (err) {
      console.error("[v0] Database error:", err)
      console.error("[v0] SQL Message:", err.sqlMessage)
      console.error("[v0] SQL State:", err.sqlState)
      console.error("[v0] Error Code:", err.code)
      return res.status(500).json({
        message: "Database error fetching workout plans",
        error: err.message,
        sqlMessage: err.sqlMessage,
        code: err.code,
      })
    }

    console.log("[v0] Query results count:", results.length)
    console.log("[v0] First result:", results[0])

    if (results.length === 0) {
      console.log("[v0] No results with LIKE, trying exact match")
      const exactMatchQuery = `
        SELECT
          wp.id as workout_plan_id,
          wp.fitness_goals,
          wp.bmi,
          fg.goals_id as fitnessgoals_id,
          ct.calendar_tbl as calendar_id,
          ct.Day_1,
          ct.Day_2,
          ct.Day_3,
          ct.Day_4,
          ct.Day_5,
          ct.Day_6,
          ct.Day_7
        FROM workout_plan wp
        INNER JOIN calendar_tbl ct ON wp.id = ct.workout_plan_id
        LEFT JOIN fitnessgoals_tbl fg ON wp.fitness_goals = fg.FitnessGoals_name
        WHERE wp.fitness_goals = ? AND wp.bmi = ?
        ORDER BY wp.id ASC
      `

      db.query(exactMatchQuery, [fitness_goal, bmiRange], (err, exactResults) => {
        if (err) {
          console.error("[v0] Database error on exact match:", err)
          console.error("[v0] SQL Message:", err.sqlMessage)
          return res.status(500).json({
            message: "Database error fetching workout plans",
            error: err.message,
            sqlMessage: err.sqlMessage,
          })
        }

        console.log("[v0] Exact match results count:", exactResults.length)
        console.log("[v0] First exact result:", exactResults[0])

        res.json({
          success: true,
          data: exactResults,
          bmiRange: bmiRange,
          fitnessGoal: fitness_goal,
        })
      })
    } else {
      res.json({
        success: true,
        data: results,
        bmiRange: bmiRange,
        fitnessGoal: fitness_goal,
      })
    }
  })
})

// Update POST /api/my-plan to fetch and include Diet_plan_id and calendar_id
app.post("/api/my-plan", authenticateToken, (req, res) => {
  try {
    const { workout_id, fitnessgoals_id, date } = req.body

    if (!workout_id || !date) {
      return res.status(400).json({ message: "Workout ID and date are required" })
    }

    // First, get the Diet_plan_id for this workout_id
    const dietQuery = `SELECT Diet_plan_id FROM diet_plan WHERE workout_plan_id = ? LIMIT 1`

    db.query(dietQuery, [workout_id], (err, dietResults) => {
      if (err) {
        console.error("Database error fetching diet plan:", err)
        return res.status(500).json({ message: "Failed to fetch diet plan: " + err.message })
      }

      if (!dietResults || dietResults.length === 0) {
        return res.status(404).json({ message: "No diet plan found for this workout plan" })
      }

      const dietPlanId = dietResults[0].Diet_plan_id

      // Get the calendar_id for this workout_id
      const calendarQuery = `SELECT calendar_tbl FROM calendar_tbl WHERE workout_plan_id = ? LIMIT 1`

      db.query(calendarQuery, [workout_id], (err, calendarResults) => {
        if (err) {
          console.error("Database error fetching calendar:", err)
          return res.status(500).json({ message: "Failed to fetch calendar: " + err.message })
        }

        if (!calendarResults || calendarResults.length === 0) {
          return res.status(404).json({ message: "No calendar found for this workout plan" })
        }

        const calendarId = calendarResults[0].calendar_tbl

        // Now insert into my_plan with Diet_plan_id and calendar_id
        const insertQuery = `
          INSERT INTO my_plan (user_id, fitnessgoals_id, workout_id, date, Diet_plan_id, calendar_id, remaining_days, finish_days)
          VALUES (?, ?, ?, ?, ?, ?, 7, 0)
        `

        db.query(
          insertQuery,
          [req.user.id, fitnessgoals_id || 1, workout_id, date, dietPlanId, calendarId],
          (err, result) => {
            if (err) {
              console.error("Database error:", err)
              return res.status(500).json({ message: "Failed to save workout plan: " + err.message })
            }

            res.status(201).json({
              message: "Workout plan saved successfully",
              plan_id: result.insertId,
            })
          },
        )
      })
    })
  } catch (error) {
    console.error("Error saving workout plan:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Save workout plan to my_plan table
app.post("/api/my-plan", authenticateToken, (req, res) => {
  try {
    const { workout_id, fitnessgoals_id, date } = req.body

    if (!workout_id || !date) {
      return res.status(400).json({ message: "Workout ID and date are required" })
    }

    const insertQuery = `
      INSERT INTO my_plan (user_id, fitnessgoals_id, workout_id, date, remaining_days, finish_days)
      VALUES (?, ?, ?, ?, 7, 0)
    `

    db.query(insertQuery, [req.user.id, fitnessgoals_id || 1, workout_id, date], (err, result) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to save workout plan: " + err.message })
      }

      res.status(201).json({
        message: "Workout plan saved successfully",
        plan_id: result.insertId,
      })
    })
  } catch (error) {
    console.error("Error saving workout plan:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.post("/api/my-plan/bulk", authenticateToken, (req, res) => {
  try {
    const { plans } = req.body

    if (!plans || !Array.isArray(plans) || plans.length === 0) {
      return res.status(400).json({ message: "Plans array is required" })
    }

    const values = plans.map((plan) => [
      req.user.id,
      plan.fitnessgoals_id || 1,
      plan.workout_id,
      plan.date,
      plan.day_number || 1,
      plan.day_content || "",
    ])

    const insertQuery = `
      INSERT INTO my_plan (user_id, fitnessgoals_id, workout_id, date, day_number, day_content)
      VALUES ?
    `

    db.query(insertQuery, [values], (err, result) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to save workout plans: " + err.message })
      }

      res.status(201).json({
        message: `${plans.length} workout plan days saved successfully`,
        inserted_count: result.affectedRows,
      })
    })
  } catch (error) {
    console.error("Error saving workout plans:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Get user's workout plans from my_plan table with calendar details
app.get("/api/my-plan", authenticateToken, (req, res) => {
  try {
    console.log("[v0] Fetching workout plan for user ID:", req.user.id)

    // First, let's test if my_plan table works alone
    const getMyPlansQuery = `
      SELECT
        mp.plan_id,
        mp.user_id,
        mp.fitnessgoals_id,
        mp.workout_id,
        mp.date,
        mp.calendar_id,
        mp.finish_days,
        mp.remaining_days,
        mp.Diet_plan_id
      FROM my_plan mp
      WHERE mp.user_id = ?
      ORDER BY mp.date ASC
      LIMIT 1
    `

    console.log("[v0] Executing query:", getMyPlansQuery)
    console.log("[v0] With user ID:", req.user.id)

    db.query(getMyPlansQuery, [req.user.id], (err, results) => {
      if (err) {
        console.error("[v0] Database error:", err)
        console.error("[v0] Error code:", err.code)
        console.error("[v0] Error SQL:", err.sql)
        console.error("[v0] SQL Message:", err.sqlMessage)
        return res.status(500).json({
          message: "Database error fetching workout plans",
          error: err.message,
          sqlMessage: err.sqlMessage,
          errorCode: err.code,
        })
      }

      console.log("[v0] Query results:", results)
      console.log("[v0] Number of results:", results.length)

      if (results.length === 0) {
        console.log("[v0] No workout plan found for user:", req.user.id)
        return res.json({
          success: true,
          data: null,
          message: "No active workout plan found. Please create a workout plan first.",
        })
      }

      // If we got results, now try to get the related data
      const planData = results[0]

      // Get workout_plan data
      const workoutQuery = `SELECT * FROM workout_plan WHERE id = ?`
      db.query(workoutQuery, [planData.workout_id], (wpErr, wpResults) => {
        if (wpErr) {
          console.error("[v0] Error fetching workout_plan:", wpErr)
        }

        // Get calendar data
        const calendarQuery = `SELECT * FROM calendar_tbl WHERE calendar_tbl = ?`
        db.query(calendarQuery, [planData.calendar_id], (ctErr, ctResults) => {
          if (ctErr) {
            console.error("[v0] Error fetching calendar_tbl:", ctErr)
          }

          // Get fitness goals data
          const goalsQuery = `SELECT * FROM fitnessgoals_tbl WHERE goals_id = ?`
          db.query(goalsQuery, [planData.fitnessgoals_id], (fgErr, fgResults) => {
            if (fgErr) {
              console.error("[v0] Error fetching fitnessgoals_tbl:", fgErr)
            }

            // Combine all data
            const combinedData = {
              ...planData,
              fitness_goals: wpResults && wpResults[0] ? wpResults[0].fitness_goals : null,
              bmi: wpResults && wpResults[0] ? wpResults[0].bmi : null,
              plan: wpResults && wpResults[0] ? wpResults[0].plan : null,
              FitnessGoals_name: fgResults && fgResults[0] ? fgResults[0].FitnessGoals_name : null,
              Day_1: ctResults && ctResults[0] ? ctResults[0].Day_1 : null,
              Day_2: ctResults && ctResults[0] ? ctResults[0].Day_2 : null,
              Day_3: ctResults && ctResults[0] ? ctResults[0].Day_3 : null,
              Day_4: ctResults && ctResults[0] ? ctResults[0].Day_4 : null,
              Day_5: ctResults && ctResults[0] ? ctResults[0].Day_5 : null,
              Day_6: ctResults && ctResults[0] ? ctResults[0].Day_6 : null,
              Day_7: ctResults && ctResults[0] ? ctResults[0].Day_7 : null,
            }

            console.log("[v0] Returning combined plan data:", combinedData)
            res.json({
              success: true,
              data: combinedData,
            })
          })
        })
      })
    })
  } catch (error) {
    console.error("[v0] Error fetching workout plans:", error)
    console.error("[v0] Error stack:", error.stack)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Delete workout plan from my_plan table
app.delete("/api/my-plan/:id", authenticateToken, (req, res) => {
  try {
    const { id } = req.params

    const deleteQuery = "DELETE FROM my_plan WHERE plan_id = ? AND user_id = ?"

    db.query(deleteQuery, [id, req.user.id], (err, result) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to delete workout plan" })
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Workout plan not found" })
      }

      res.json({ message: "Workout plan deleted successfully" })
    })
  } catch (error) {
    console.error("Error deleting workout plan:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.put("/api/my-plan/:id/complete", authenticateToken, (req, res) => {
  try {
    const { id } = req.params

    const updateQuery = `
      UPDATE my_plan
      SET is_completed = 1, completed_at = NOW()
      WHERE plan_id = ? AND user_id = ?
    `

    db.query(updateQuery, [id, req.user.id], (err, result) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to mark workout as complete" })
      }

      if (result.affectedRows === 0) {
        return res.status(404).json({ message: "Workout plan not found" })
      }

      res.json({ message: "Workout marked as completed successfully" })
    })
  } catch (error) {
    console.error("Error marking workout as complete:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.put("/api/my-plan/:id/finish-day", authenticateToken, (req, res) => {
  try {
    const { id } = req.params
    const { day_number } = req.body

    if (!day_number) {
      return res.status(400).json({ message: "Day number is required" })
    }

    // Get the current plan
    const getQuery = `
      SELECT plan_id, finish_days, remaining_days FROM my_plan
      WHERE plan_id = ? AND user_id = ?
    `

    db.query(getQuery, [id, req.user.id], (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to fetch workout plan" })
      }

      if (results.length === 0) {
        return res.status(404).json({ message: "Workout plan not found" })
      }

      const plan = results[0]
      const currentFinishedDays = plan.finish_days || 0
      const totalDays = 7

      // Increment finish_days count
      const newFinishedDays = currentFinishedDays + 1
      const newRemainingDays = totalDays - newFinishedDays

      // Prevent finishing more than total days
      if (newFinishedDays > totalDays) {
        return res.status(400).json({ message: "All days are already completed" })
      }

      // Update the plan with new counts
      const updateQuery = `
        UPDATE my_plan
        SET finish_days = ?, remaining_days = ?
        WHERE plan_id = ? AND user_id = ?
      `

      db.query(updateQuery, [newFinishedDays, newRemainingDays, id, req.user.id], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Failed to mark day as finished" })
        }

        res.json({
          message: "Day marked as finished successfully",
          finish_days: newFinishedDays,
          remaining_days: newRemainingDays,
        })
      })
    })
  } catch (error) {
    console.error("Error marking day as finished:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Admin Authentication Endpoints

// Admin Register
app.post("/api/admin/register", async (req, res) => {
  try {
    const { username, email, password } = req.body

    // Validate input
    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" })
    }

    // Check if admin already exists
    const checkAdminQuery = "SELECT * FROM admin_tbl WHERE Email = ? OR username = ?"
    db.query(checkAdminQuery, [email, username], async (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error" })
      }

      if (results.length > 0) {
        return res.status(400).json({ message: "Admin already exists with this email or username" })
      }

      // Hash password
      const saltRounds = 10
      const hashedPassword = await bcrypt.hash(password, saltRounds)

      // Insert new admin
      const insertAdminQuery = "INSERT INTO admin_tbl (username, Email, password) VALUES (?, ?, ?)"
      db.query(insertAdminQuery, [username, email, hashedPassword], (err, result) => {
        if (err) {
          console.error("Database error:", err)
          return res.status(500).json({ message: "Failed to create admin" })
        }

        // Generate JWT token
        const token = jwt.sign(
          {
            id: result.insertId,
            username: username,
            email: email,
            role: "admin",
          },
          JWT_SECRET,
          { expiresIn: "24h" },
        )

        res.status(201).json({
          message: "Admin created successfully",
          token: token,
          admin: {
            id: result.insertId,
            username: username,
            email: email,
          },
        })
      })
    })
  } catch (error) {
    console.error("Admin registration error:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Admin Login
app.post("/api/admin/login", (req, res) => {
  try {
    const { email, password } = req.body

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" })
    }

    // Find admin by email
    const findAdminQuery = "SELECT * FROM admin_tbl WHERE Email = ?"
    db.query(findAdminQuery, [email], async (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error" })
      }

      if (results.length === 0) {
        return res.status(401).json({ message: "Invalid email or password" })
      }

      const admin = results[0]

      // Compare password
      const isPasswordValid = await bcrypt.compare(password, admin.password)
      if (!isPasswordValid) {
        return res.status(401).json({ message: "Invalid email or password" })
      }

      // Generate JWT token
      const token = jwt.sign(
        {
          id: admin.admin_id,
          username: admin.username,
          email: admin.Email,
          role: "admin",
        },
        JWT_SECRET,
        { expiresIn: "24h" },
      )

      res.json({
        message: "Login successful",
        token: token,
        admin: {
          id: admin.admin_id,
          username: admin.username,
          email: admin.Email,
        },
      })
    })
  } catch (error) {
    console.error("Admin login error:", error)
    res.status(500).json({ message: "Server error" })
  }
})

// Verify admin token
app.get("/api/admin/verify-token", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  res.json({
    valid: true,
    admin: {
      id: req.user.id,
      username: req.user.username,
      email: req.user.email,
    },
  })
})

// Admin stats endpoint for dashboard
app.get("/api/admin/stats", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const getUsersCountQuery = "SELECT COUNT(*) as count FROM users"

  const getActiveSubscriptionsQuery = `
    SELECT COUNT(*) as count FROM payment_tbl
    WHERE (
      (subscription = 'free' AND DATEDIFF(CURDATE(), payment_day) <= 15) OR
      (subscription = 'monthly' AND DATEDIFF(CURDATE(), payment_day) <= 30) OR
      (subscription = 'yearly' AND DATEDIFF(CURDATE(), payment_day) <= 365)
    )
  `

  const getWorkoutPlansQuery = "SELECT COUNT(*) as count FROM workout_plan"
  const getFitnessGoalsQuery = "SELECT COUNT(*) as count FROM fitnessgoals_tbl"
  const getTrainersCountQuery = "SELECT COUNT(*) as count FROM trainer_tbl"
  const getAdminsCountQuery = "SELECT COUNT(*) as count FROM admin_tbl"

  db.query(getUsersCountQuery, (err1, usersResult) => {
    if (err1) {
      console.error("Database error (users):", err1)
      return res.status(500).json({ message: "Database error fetching users" })
    }

    db.query(getActiveSubscriptionsQuery, (err2, subsResult) => {
      if (err2) {
        console.error("Database error (subscriptions):", err2)
        return res.status(500).json({ message: "Database error fetching subscriptions" })
      }

      db.query(getWorkoutPlansQuery, (err3, plansResult) => {
        if (err3) {
          console.error("Database error (workout):", err3)
          return res.status(500).json({ message: "Database error fetching workout plans" })
        }

        db.query(getFitnessGoalsQuery, (err4, goalsResult) => {
          if (err4) {
            console.error("Database error (goals):", err4)
            return res.status(500).json({ message: "Database error fetching fitness goals" })
          }

          db.query(getTrainersCountQuery, (err5, trainersResult) => {
            if (err5) {
              console.error("Database error (trainers):", err5)
              return res.status(500).json({ message: "Database error fetching trainers" })
            }

            db.query(getAdminsCountQuery, (err6, adminsResult) => {
              if (err6) {
                console.error("Database error (admins):", err6)
                return res.status(500).json({ message: "Database error fetching admins" })
              }

              res.json({
                totalUsers: usersResult[0].count,
                activeSubscriptions: subsResult[0].count,
                workoutPlans: plansResult[0].count,
                fitnessGoals: goalsResult[0].count,
                totalTrainers: trainersResult[0].count,
                totalAdmins: adminsResult[0].count,
              })
            })
          })
        })
      })
    })
  })
})

// Admin CRUD endpoints for all tables

// Admin - Get all users
app.get("/api/admin/users", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = "SELECT id, username, email FROM users ORDER BY id DESC"
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }
    res.json(results)
  })
})

// Admin - Create user
app.post("/api/admin/users", authenticateToken, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { username, email, password } = req.body
  const hashedPassword = await bcrypt.hash(password, 10)

  const query = "INSERT INTO users (username, email, password) VALUES (?, ?, ?)"
  db.query(query, [username, email, hashedPassword], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to create user" })
    }
    res.status(201).json({ message: "User created successfully", id: result.insertId })
  })
})

// Admin - Update user
app.put("/api/admin/users/:id", authenticateToken, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { username, email, password } = req.body

  let query = "UPDATE users SET username = ?, email = ?"
  const params = [username, email]

  if (password) {
    const hashedPassword = await bcrypt.hash(password, 10)
    query += ", password = ?"
    params.push(hashedPassword)
  }

  query += " WHERE id = ?"
  params.push(id)

  db.query(query, params, (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update user" })
    }
    res.json({ message: "User updated successfully" })
  })
})

// Admin - Delete user
app.delete("/api/admin/users/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const query = "DELETE FROM users WHERE id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to delete user" })
    }
    res.json({ message: "User deleted successfully" })
  })
})

// Admin - Get all profiles
app.get("/api/admin/profiles", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = "SELECT * FROM profile_tbl ORDER BY id DESC"
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }
    res.json(results)
  })
})

// Admin - Create profile
app.post("/api/admin/profiles", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { useid, age, height, weight, calorie, BMI } = req.body
  const query = "INSERT INTO profile_tbl (useid, age, height, weight, calorie, BMI) VALUES (?, ?, ?, ?, ?, ?)"

  db.query(query, [useid, age, height, weight, calorie, BMI], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to create profile" })
    }
    res.status(201).json({ message: "Profile created successfully", id: result.insertId })
  })
})

// Admin - Update profile
app.put("/api/admin/profiles/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { age, height, weight, calorie, BMI } = req.body
  const query = "UPDATE profile_tbl SET age = ?, height = ?, weight = ?, calorie = ?, BMI = ? WHERE id = ?"

  db.query(query, [age, height, weight, calorie, BMI, id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update profile" })
    }
    res.json({ message: "Profile updated successfully" })
  })
})

// Admin - Delete profile
app.delete("/api/admin/profiles/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const query = "DELETE FROM profile_tbl WHERE id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to delete profile" })
    }
    res.json({ message: "Profile deleted successfully" })
  })
})

// Admin - Get all fitness goals
app.get("/api/admin/fitness-goals", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = "SELECT * FROM fitnessgoals_tbl ORDER BY goals_id DESC"
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }
    res.json(results)
  })
})

// Admin - Create fitness goal
app.post("/api/admin/fitness-goals", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { FitnessGoals_name, Goal_Description } = req.body
  const query = "INSERT INTO fitnessgoals_tbl (FitnessGoals_name, Goal_Description) VALUES (?, ?)"

  db.query(query, [FitnessGoals_name, Goal_Description], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to create fitness goal" })
    }
    res.status(201).json({ message: "Fitness goal created successfully", id: result.insertId })
  })
})

// Admin - Update fitness goal
app.put("/api/admin/fitness-goals/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { FitnessGoals_name, Goal_Description } = req.body
  const query = "UPDATE fitnessgoals_tbl SET FitnessGoals_name = ?, Goal_Description = ? WHERE goals_id = ?"

  db.query(query, [FitnessGoals_name, Goal_Description, id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update fitness goal" })
    }
    res.json({ message: "Fitness goal updated successfully" })
  })
})

// Admin - Delete fitness goal
app.delete("/api/admin/fitness-goals/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const query = "DELETE FROM fitnessgoals_tbl WHERE goals_id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to delete fitness goal" })
    }
    res.json({ message: "Fitness goal deleted successfully" })
  })
})

// Admin - Get all workout plans
app.get("/api/admin/workout-plans", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = "SELECT * FROM workout_plan ORDER BY id DESC"
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }
    res.json(results)
  })
})

// Admin - Create workout plan
app.post("/api/admin/workout-plans", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { fitness_goals, bmi, plan } = req.body
  const query = "INSERT INTO workout_plan (fitness_goals, bmi, plan) VALUES (?, ?, ?)"

  db.query(query, [fitness_goals, bmi, plan], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to create workout plan" })
    }
    res.status(201).json({ message: "Workout plan created successfully", id: result.insertId })
  })
})

// Admin - Update workout plan
app.put("/api/admin/workout-plans/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { fitness_goals, bmi, plan } = req.body
  const query = "UPDATE workout_plan SET fitness_goals = ?, bmi = ?, plan = ? WHERE id = ?"

  db.query(query, [fitness_goals, bmi, plan, id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update workout plan" })
    }
    res.json({ message: "Workout plan updated successfully" })
  })
})

// Admin - Delete workout plan
app.delete("/api/admin/workout-plans/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const query = "DELETE FROM workout_plan WHERE id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to delete workout plan" })
    }
    res.json({ message: "Workout plan deleted successfully" })
  })
})

// Admin - Get all payments
app.get("/api/admin/payments", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = "SELECT * FROM payment_tbl ORDER BY payment_id DESC"
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }
    res.json(results)
  })
})

// Admin - Create payment
app.post("/api/admin/payments", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { user_id, subscription, amount, payment_day } = req.body
  const query = "INSERT INTO payment_tbl (user_id, subscription, amount, payment_day) VALUES (?, ?, ?, ?)"

  db.query(query, [user_id, subscription, amount, payment_day], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to create payment" })
    }
    res.status(201).json({ message: "Payment created successfully", id: result.insertId })
  })
})

// Admin - Update payment
app.put("/api/admin/payments/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { subscription, amount, payment_day } = req.body
  const query = "UPDATE payment_tbl SET subscription = ?, amount = ?, payment_day = ? WHERE payment_id = ?"

  db.query(query, [subscription, amount, payment_day, id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update payment" })
    }
    res.json({ message: "Payment updated successfully" })
  })
})

// Admin - Delete payment
app.delete("/api/admin/payments/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const query = "DELETE FROM payment_tbl WHERE payment_id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to delete payment" })
    }
    res.json({ message: "Payment deleted successfully" })
  })
})

// Admin - Get all admins
app.get("/api/admin/admins", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = "SELECT admin_id, username, Email FROM admin_tbl ORDER BY admin_id DESC"
  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }
    res.json(results)
  })
})

// Admin - Create admin
app.post("/api/admin/admins", authenticateToken, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { username, Email, password } = req.body
  const hashedPassword = await bcrypt.hash(password, 10)

  const query = "INSERT INTO admin_tbl (username, Email, password) VALUES (?, ?, ?)"
  db.query(query, [username, Email, hashedPassword], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to create admin" })
    }
    res.status(201).json({ message: "Admin created successfully", id: result.insertId })
  })
})

// Admin - Update admin
app.put("/api/admin/admins/:id", authenticateToken, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { username, Email, password } = req.body

  let query = "UPDATE admin_tbl SET username = ?, Email = ?"
  const params = [username, Email]

  if (password) {
    const hashedPassword = await bcrypt.hash(password, 10)
    query += ", password = ?"
    params.push(hashedPassword)
  }

  query += " WHERE admin_id = ?"
  params.push(id)

  db.query(query, params, (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to update admin" })
    }
    res.json({ message: "Admin updated successfully" })
  })
})

// Admin - Delete admin
app.delete("/api/admin/admins/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const query = "DELETE FROM admin_tbl WHERE admin_id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to delete admin" })
    }
    res.json({ message: "Admin deleted successfully" })
  })
})

// Admin - Get payment report by date range
app.get("/api/admin/payment-report", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { start_date, end_date } = req.query

  if (!start_date || !end_date) {
    return res.status(400).json({ message: "Start date and end date are required" })
  }

  const query = `
    SELECT 
      DATE(payment_day) as date,
      COUNT(*) as payment_count,
      SUM(amount) as total_amount,
      subscription
    FROM payment_tbl
    WHERE payment_day BETWEEN ? AND ?
    GROUP BY DATE(payment_day), subscription
    ORDER BY DATE(payment_day) ASC
  `

  db.query(query, [start_date, end_date], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    // Transform data for chart display
    const chartData = {}

    results.forEach((row) => {
      const dateStr = new Date(row.date).toISOString().split("T")[0]

      if (!chartData[dateStr]) {
        chartData[dateStr] = {
          date: dateStr,
          total_amount: 0,
          payment_count: 0,
          free: 0,
          monthly: 0,
          yearly: 0,
        }
      }

      chartData[dateStr].total_amount += Number.parseFloat(row.total_amount)
      chartData[dateStr].payment_count += row.payment_count
      chartData[dateStr][row.subscription] = Number.parseFloat(row.total_amount)
    })

    const formattedData = Object.values(chartData)

    res.json({
      success: true,
      data: formattedData,
    })
  })
})

// Get all community posts
app.get("/api/community/posts", authenticateToken, (req, res) => {
  try {
    const query = `
      SELECT
        p.post_id,
        p.user_id,
        p.title,
        p.content,
        p.created_at,
        p.category,
        u.username
      FROM community_post p
      LEFT JOIN users u ON p.user_id = u.id
      ORDER BY p.created_at DESC
    `

    db.query(query, (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error fetching posts" })
      }

      res.json({
        success: true,
        data: results,
      })
    })
  } catch (error) {
    console.error("Error fetching posts:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Create new community post
app.post("/api/community/posts", authenticateToken, (req, res) => {
  try {
    const { title, content, category } = req.body

    console.log("[v0] Creating post with:", { title, content, category, userId: req.user.id })

    if (!title || !content) {
      return res.status(400).json({ message: "Title and content are required" })
    }

    const query = `
      INSERT INTO community_post (user_id, title, content, category, created_at)
      VALUES (?, ?, ?, ?, NOW())
    `

    db.query(query, [req.user.id, title, content, category || "General"], (err, result) => {
      if (err) {
        console.error("[v0] Database error:", err)
        return res.status(500).json({ message: "Failed to create post: " + err.message })
      }

      console.log("[v0] Post created successfully with ID:", result.insertId)

      res.status(201).json({
        success: true,
        message: "Post created successfully",
        post_id: result.insertId,
      })
    })
  } catch (error) {
    console.error("[v0] Error creating post:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Get replies for a specific post
app.get("/api/community/posts/:postId/replies", authenticateToken, (req, res) => {
  try {
    const { postId } = req.params

    const query = `
      SELECT
        r.reply_id,
        r.post_id,
        r.user_id,
        r.message,
        r.created_at,
        u.username
      FROM community_reply r
      LEFT JOIN users u ON r.user_id = u.id
      WHERE r.post_id = ?
      ORDER BY r.created_at ASC
    `

    db.query(query, [postId], (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Database error fetching replies" })
      }

      res.json({
        success: true,
        data: results,
      })
    })
  } catch (error) {
    console.error("Error fetching replies:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Create new reply to a post
app.post("/api/community/posts/:postId/replies", authenticateToken, (req, res) => {
  try {
    const { postId } = req.params
    const { message } = req.body

    console.log("[v0] Creating reply with:", { postId, message, userId: req.user.id })

    if (!message) {
      return res.status(400).json({ message: "Reply message is required" })
    }

    const query = `
      INSERT INTO community_reply (post_id, user_id, message, created_at)
      VALUES (?, ?, ?, NOW())
    `

    db.query(query, [postId, req.user.id, message], (err, result) => {
      if (err) {
        console.error("[v0] Database error:", err)
        return res.status(500).json({ message: "Failed to create reply: " + err.message })
      }

      console.log("[v0] Reply created successfully with ID:", result.insertId)

      res.status(201).json({
        success: true,
        message: "Reply created successfully",
        reply_id: result.insertId,
      })
    })
  } catch (error) {
    console.error("[v0] Error creating reply:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.get("/api/trainers", authenticateToken, (req, res) => {
  const query = "SELECT trainer_id as id, username, email FROM trainer_tbl ORDER BY username ASC"

  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to fetch trainers" })
    }

    res.json(results)
  })
})

app.get("/api/messages/:trainerId/:userId", authenticateToken, (req, res) => {
  try {
    const { trainerId, userId } = req.params

    const query = `
      SELECT message_id, trainer_id, user_id, sender_type, message_text, created_at, is_read
      FROM trainer_messages
      WHERE (trainer_id = ? AND user_id = ?)
      ORDER BY created_at ASC
    `

    db.query(query, [trainerId, userId], (err, results) => {
      if (err) {
        console.error("Database error:", err)
        return res.status(500).json({ message: "Failed to fetch messages" })
      }

      res.json(results || [])
    })
  } catch (error) {
    console.error("Error fetching messages:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.post("/api/messages/send", authenticateToken, (req, res) => {
  try {
    const { trainer_id, user_id, sender_type, message_text } = req.body

    console.log("[v0] Sending message:", { trainer_id, user_id, sender_type, message_text })

    if (!trainer_id || !user_id || !sender_type || !message_text) {
      return res.status(400).json({ message: "All fields are required" })
    }

    const query = `
      INSERT INTO trainer_messages (trainer_id, user_id, sender_type, message_text, created_at, is_read)
      VALUES (?, ?, ?, ?, NOW(), 0)
    `

    db.query(query, [trainer_id, user_id, sender_type, message_text], (err, result) => {
      if (err) {
        console.error("[v0] Database error:", err)
        return res.status(500).json({ message: "Failed to send message: " + err.message })
      }

      console.log("[v0] Message saved successfully with ID:", result.insertId)

      res.status(201).json({
        success: true,
        message: "Message sent successfully",
        message_id: result.insertId,
        created_at: new Date().toISOString(),
      })
    })
  } catch (error) {
    console.error("[v0] Error sending message:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.get("/api/trainer/:trainerId/clients", authenticateToken, (req, res) => {
  try {
    const { trainerId } = req.params

    console.log("[v0] Fetching clients for trainer:", trainerId)
    console.log("[v0] Authenticated user:", req.user)

    // Get all unique users who have messaged this trainer
    const query = `
      SELECT DISTINCT
        u.id as user_id,
        u.username,
        u.email,
        MAX(tm.created_at) as last_message_time,
        (SELECT COUNT(*) FROM trainer_messages WHERE trainer_id = ? AND user_id = u.id AND is_read = 0 AND sender_type = 'user') as unread_count
      FROM users u
      INNER JOIN trainer_messages tm ON u.id = tm.user_id
      WHERE tm.trainer_id = ?
      GROUP BY u.id, u.username, u.email
      ORDER BY last_message_time DESC
    `

    db.query(query, [trainerId, trainerId], (err, results) => {
      if (err) {
        console.error("[v0] Database error:", err)
        return res.status(500).json({
          message: "Failed to fetch clients",
          error: err.message,
        })
      }

      console.log("[v0] Clients found:", results.length)

      res.json(results || [])
    })
  } catch (error) {
    console.error("[v0] Error fetching clients:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.get("/api/diet-plan/:workout_plan_id", authenticateToken, (req, res) => {
  const { workout_plan_id } = req.params

  console.log("[v0] Fetching diet plan for workout_plan_id:", workout_plan_id)

  const query = `
    SELECT Diet_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id
    FROM diet_plan
    WHERE workout_plan_id = ?
  `

  db.query(query, [workout_plan_id], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error fetching diet plan" })
    }

    if (results.length === 0) {
      console.log("[v0] No diet plan found for workout_plan_id:", workout_plan_id)
      return res.json({ success: true, data: null, message: "No diet plan found" })
    }

    console.log("[v0] Diet plan found:", results[0])
    res.json({ success: true, data: results[0] })
  })
})

app.get("/api/my-plans", authenticateToken, (req, res) => {
  try {
    console.log("[v0] Fetching all workout plans for user ID:", req.user.id)

    const getMyPlansQuery = `
      SELECT
        mp.plan_id,
        mp.user_id,
        mp.fitnessgoals_id,
        mp.workout_id,
        mp.date,
        mp.calendar_id,
        mp.finish_days,
        mp.remaining_days,
        mp.Diet_plan_id,
        wp.fitness_goals,
        wp.bmi,
        fg.FitnessGoals_name
      FROM my_plan mp
      LEFT JOIN workout_plan wp ON mp.workout_id = wp.id
      LEFT JOIN fitnessgoals_tbl fg ON mp.fitnessgoals_id = fg.goals_id
      WHERE mp.user_id = ?
      ORDER BY mp.date DESC
    `

    db.query(getMyPlansQuery, [req.user.id], (err, results) => {
      if (err) {
        console.error("[v0] Database error:", err)
        return res.status(500).json({
          message: "Database error fetching workout plans",
          error: err.message,
        })
      }

      console.log("[v0] Found", results.length, "workout plans")
      res.json({
        success: true,
        data: results,
      })
    })
  } catch (error) {
    console.error("[v0] Error fetching workout plans:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.get("/api/my-plan/:planId", authenticateToken, (req, res) => {
  try {
    const planId = req.params.planId

    const getMyPlanQuery = `
      SELECT
        mp.plan_id,
        mp.user_id,
        mp.fitnessgoals_id,
        mp.workout_id,
        mp.date,
        mp.calendar_id,
        mp.finish_days,
        mp.remaining_days,
        mp.Diet_plan_id
      FROM my_plan mp
      WHERE mp.plan_id = ? AND mp.user_id = ?
    `

    db.query(getMyPlanQuery, [planId, req.user.id], (err, results) => {
      if (err) {
        console.error("[v0] Database error:", err)
        return res.status(500).json({
          message: "Database error fetching workout plan",
          error: err.message,
        })
      }

      if (results.length === 0) {
        return res.json({
          success: true,
          data: null,
          message: "Workout plan not found",
        })
      }

      const planData = results[0]

      // Get workout_plan data
      const workoutQuery = `SELECT * FROM workout_plan WHERE id = ?`
      db.query(workoutQuery, [planData.workout_id], (wpErr, wpResults) => {
        if (wpErr) console.error("[v0] Error fetching workout_plan:", wpErr)

        // Get calendar data
        const calendarQuery = `SELECT * FROM calendar_tbl WHERE calendar_tbl = ?`
        db.query(calendarQuery, [planData.calendar_id], (ctErr, ctResults) => {
          if (ctErr) console.error("[v0] Error fetching calendar_tbl:", ctErr)

          // Get fitness goals data
          const goalsQuery = `SELECT * FROM fitnessgoals_tbl WHERE goals_id = ?`
          db.query(goalsQuery, [planData.fitnessgoals_id], (fgErr, fgResults) => {
            if (fgErr) console.error("[v0] Error fetching fitnessgoals_tbl:", fgErr)

            const combinedData = {
              ...planData,
              fitness_goals: wpResults && wpResults[0] ? wpResults[0].fitness_goals : null,
              bmi: wpResults && wpResults[0] ? wpResults[0].bmi : null,
              FitnessGoals_name: fgResults && fgResults[0] ? fgResults[0].FitnessGoals_name : null,
              Day_1: ctResults && ctResults[0] ? ctResults[0].Day_1 : null,
              Day_2: ctResults && ctResults[0] ? ctResults[0].Day_2 : null,
              Day_3: ctResults && ctResults[0] ? ctResults[0].Day_3 : null,
              Day_4: ctResults && ctResults[0] ? ctResults[0].Day_4 : null,
              Day_5: ctResults && ctResults[0] ? ctResults[0].Day_5 : null,
              Day_6: ctResults && ctResults[0] ? ctResults[0].Day_6 : null,
              Day_7: ctResults && ctResults[0] ? ctResults[0].Day_7 : null,
            }

            res.json({
              success: true,
              data: combinedData,
            })
          })
        })
      })
    })
  } catch (error) {
    console.error("[v0] Error fetching workout plan:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

app.get("/api/workout-stats", authenticateToken, (req, res) => {
  try {
    // Get workout completion data for the last 30 days
    const statsQuery = `
      SELECT 
        DATE(date) as workout_date,
        finish_days,
        remaining_days,
        FitnessGoals_name
      FROM my_plan mp
      LEFT JOIN fitnessgoals_tbl fg ON mp.fitnessgoals_id = fg.goals_id
      WHERE mp.user_id = ?
      ORDER BY date ASC
      LIMIT 30
    `

    db.query(statsQuery, [req.user.id], (err, results) => {
      if (err) {
        console.error("Database error fetching workout stats:", err)
        return res.status(500).json({ message: "Failed to fetch workout statistics" })
      }

      // Format the data for the chart
      const chartData = results.map((row) => ({
        date: new Date(row.workout_date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        completed: row.finish_days || 0,
        remaining: row.remaining_days || 7,
        goal: row.FitnessGoals_name || "Workout",
      }))

      res.json({
        success: true,
        data: chartData,
      })
    })
  } catch (error) {
    console.error("Error fetching workout stats:", error)
    res.status(500).json({ message: "Server error: " + error.message })
  }
})

// Search users by email or username for trainer
app.get("/api/trainer/search-user-plan", authenticateToken, (req, res) => {
  const { query } = req.query

  if (!query || query.trim() === "") {
    return res.status(400).json({ message: "Search query is required" })
  }

  const searchQuery = `%${query}%`
  const sql = `
    SELECT id, username, email 
    FROM users 
    WHERE email LIKE ? OR username LIKE ?
    ORDER BY username ASC
    LIMIT 10
  `

  db.query(sql, [searchQuery, searchQuery], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Failed to search users" })
    }

    res.json({ users: results })
  })
})

// Get user details (profile and workout plans) for trainer
app.get("/api/trainer/user-details/:userId", authenticateToken, async (req, res) => {
  const { userId } = req.params

  console.log("[v0] Fetching user details for userId:", userId)

  try {
    const profileQuery = `
      SELECT 
        p.useid,
        p.age,
        p.height,
        p.weight,
        p.calorie,
        p.BMI
      FROM profile_tbl p
      WHERE p.useid = ?
    `

    const planQuery = `
      SELECT 
        plan_id,
        user_id,
        fitnessgoals_id,
        workout_id,
        date,
        remaining_days,
        finish_days
      FROM my_plan
      WHERE user_id = ?
    `

    // Execute both queries using the promise-based API for async/await
    const [profileResults] = await db.promise().query(profileQuery, [userId])
    console.log("[v0] Profile results:", profileResults)

    const [planResults] = await db.promise().query(planQuery, [userId])
    console.log("[v0] Plan results:", planResults)

    // Return the data
    res.json({
      profile: profileResults[0] || null, // Return the first profile or null if none found
      plans: planResults || [], // Return the array of plans or an empty array
    })
  } catch (error) {
    console.error("[v0] Error fetching user details:", error)
    res.status(500).json({
      error: "Failed to fetch user details",
      details: error.message,
    })
  }
})

// GET all calendar entries
app.get("/api/admin/calendar_tbl", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" })
  }

  const query = `SELECT * FROM calendar_tbl ORDER BY calendar_tbl DESC`

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching calendar data:", err)
      return res.status(500).json({ message: "Failed to fetch calendar data" })
    }
    res.json(results)
  })
})

// POST create new calendar entry
app.post("/api/admin/calendar_tbl", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" })
  }

  const { Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id } = req.body

  const query = `
    INSERT INTO calendar_tbl (Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `

  db.query(query, [Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id], (err, result) => {
    if (err) {
      console.error("Error creating calendar:", err)
      return res.status(500).json({ message: "Failed to create calendar" })
    }
    res.json({ message: "Calendar created successfully", id: result.insertId })
  })
})

// PUT update calendar entry
app.put("/api/admin/calendar_tbl/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" })
  }

  const { id } = req.params
  const { Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id } = req.body

  const query = `
    UPDATE calendar_tbl 
    SET Day_1 = ?, Day_2 = ?, Day_3 = ?, Day_4 = ?, Day_5 = ?, Day_6 = ?, Day_7 = ?, workout_plan_id = ?
    WHERE calendar_tbl = ?
  `

  db.query(query, [Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id, id], (err, result) => {
    if (err) {
      console.error("Error updating calendar:", err)
      return res.status(500).json({ message: "Failed to update calendar" })
    }
    res.json({ message: "Calendar updated successfully" })
  })
})

// DELETE calendar entry
app.delete("/api/admin/calendar_tbl/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" })
  }

  const { id } = req.params

  const query = `DELETE FROM calendar_tbl WHERE calendar_tbl = ?`

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Error deleting calendar:", err)
      return res.status(500).json({ message: "Failed to delete calendar" })
    }
    res.json({ message: "Calendar deleted successfully" })
  })
})

// GET all diet plans
app.get("/api/admin/diet-plan", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const query = `
    SELECT Diet_plan_id, workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7
    FROM diet_plan
    ORDER BY Diet_plan_id DESC
  `

  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error fetching diet plans:", err)
      return res.status(500).json({ message: "Failed to fetch diet plans" })
    }

    res.json({ dietPlans: results })
  })
})

// POST create new diet plan
app.post("/api/admin/diet-plan", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7 } = req.body

  if (!workout_plan_id || !Day_1 || !Day_2 || !Day_3 || !Day_4 || !Day_5 || !Day_6 || !Day_7) {
    return res.status(400).json({ message: "All fields are required" })
  }

  const query = `
    INSERT INTO diet_plan (workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `

  db.query(query, [workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7], (err, result) => {
    if (err) {
      console.error("Database error creating diet plan:", err)
      return res.status(500).json({ message: "Failed to create diet plan" })
    }

    res.status(201).json({
      message: "Diet plan created successfully",
      dietPlanId: result.insertId,
    })
  })
})

// PUT update diet plan
app.put("/api/admin/diet-plan/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params
  const { Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7 } = req.body

  if (!Day_1 || !Day_2 || !Day_3 || !Day_4 || !Day_5 || !Day_6 || !Day_7) {
    return res.status(400).json({ message: "All day fields are required" })
  }

  const query = `
    UPDATE diet_plan
    SET Day_1 = ?, Day_2 = ?, Day_3 = ?, Day_4 = ?, Day_5 = ?, Day_6 = ?, Day_7 = ?
    WHERE Diet_plan_id = ?
  `

  db.query(query, [Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, id], (err, result) => {
    if (err) {
      console.error("Database error updating diet plan:", err)
      return res.status(500).json({ message: "Failed to update diet plan" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Diet plan not found" })
    }

    res.json({ message: "Diet plan updated successfully" })
  })
})

// DELETE diet plan
app.delete("/api/admin/diet-plan/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied. Admin only." })
  }

  const { id } = req.params

  const query = "DELETE FROM diet_plan WHERE Diet_plan_id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error deleting diet plan:", err)
      return res.status(500).json({ message: "Failed to delete diet plan" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Diet plan not found" })
    }

    res.json({ message: "Diet plan deleted successfully" })
  })
})

// GET all workout plans for trainer
app.get("/api/trainer/workout-plan", authenticateToken, (req, res) => {
  console.log("[v0] GET /api/trainer/workout-plan called")
  console.log("[v0] req.user:", req.user)
  console.log("[v0] req.user.role:", req.user?.role)

  if (req.user.role !== "trainer") {
    console.log("[v0] Access denied - role is not trainer")
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const query = `
    SELECT id, fitness_goals, bmi
    FROM workout_plan
    ORDER BY id DESC
  `

  console.log("[v0] Executing query:", query)

  db.query(query, (err, results) => {
    if (err) {
      console.error("[v0] Database error fetching workout plans:", err)
      return res.status(500).json({ message: "Failed to fetch workout plans" })
    }

    console.log("[v0] Query successful, results count:", results.length)
    res.json({ workoutPlans: results })
  })
})

// POST create new workout plan for trainer
app.post("/api/trainer/workout-plan", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { fitness_goals, bmi } = req.body

  if (!fitness_goals || !bmi) {
    return res.status(400).json({ message: "All fields are required" })
  }

  const query = `
    INSERT INTO workout_plan (fitness_goals, bmi)
    VALUES (?, ?)
  `

  db.query(query, [fitness_goals, bmi], (err, result) => {
    if (err) {
      console.error("Database error creating workout plan:", err)
      return res.status(500).json({ message: "Failed to create workout plan" })
    }

    res.status(201).json({
      message: "Workout plan created successfully",
      workoutPlanId: result.insertId,
    })
  })
})

// PUT update workout plan for trainer
app.put("/api/trainer/workout-plan/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { id } = req.params
  const { fitness_goals, bmi } = req.body

  if (!fitness_goals || !bmi) {
    return res.status(400).json({ message: "All fields are required" })
  }

  const query = `
    UPDATE workout_plan
    SET fitness_goals = ?, bmi = ?
    WHERE id = ?
  `

  db.query(query, [fitness_goals, bmi, id], (err, result) => {
    if (err) {
      console.error("Database error updating workout plan:", err)
      return res.status(500).json({ message: "Failed to update workout plan" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Workout plan not found" })
    }

    res.json({ message: "Workout plan updated successfully" })
  })
})

// DELETE workout plan for trainer
app.delete("/api/trainer/workout-plan/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { id } = req.params

  const query = "DELETE FROM workout_plan WHERE id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error deleting workout plan:", err)
      return res.status(500).json({ message: "Failed to delete workout plan" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Workout plan not found" })
    }

    res.json({ message: "Workout plan deleted successfully" })
  })
})

// GET all calendar entries for trainer
app.get("/api/trainer/calendar", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const query = `SELECT * FROM calendar_tbl ORDER BY calendar_tbl DESC`

  db.query(query, (err, results) => {
    if (err) {
      console.error("Error fetching calendar data:", err)
      return res.status(500).json({ message: "Failed to fetch calendar data" })
    }
    res.json(results)
  })
})

// POST create new calendar entry for trainer
app.post("/api/trainer/calendar", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id } = req.body

  const query = `
    INSERT INTO calendar_tbl (Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `

  db.query(query, [Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id], (err, result) => {
    if (err) {
      console.error("Error creating calendar:", err)
      return res.status(500).json({ message: "Failed to create calendar" })
    }
    res.json({ message: "Calendar created successfully", id: result.insertId })
  })
})

// PUT update calendar entry for trainer
app.put("/api/trainer/calendar/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { id } = req.params
  const { Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id } = req.body

  const query = `
    UPDATE calendar_tbl 
    SET Day_1 = ?, Day_2 = ?, Day_3 = ?, Day_4 = ?, Day_5 = ?, Day_6 = ?, Day_7 = ?, workout_plan_id = ?
    WHERE calendar_tbl = ?
  `

  db.query(query, [Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, workout_plan_id, id], (err, result) => {
    if (err) {
      console.error("Error updating calendar:", err)
      return res.status(500).json({ message: "Failed to update calendar" })
    }
    res.json({ message: "Calendar updated successfully" })
  })
})

// DELETE calendar entry for trainer
app.delete("/api/trainer/calendar/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { id } = req.params

  const query = `DELETE FROM calendar_tbl WHERE calendar_tbl = ?`

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Error deleting calendar:", err)
      return res.status(500).json({ message: "Failed to delete calendar" })
    }
    res.json({ message: "Calendar deleted successfully" })
  })
})

// GET all diet plans for trainer
app.get("/api/trainer/diet-plan", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const query = `
    SELECT Diet_plan_id, workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7
    FROM diet_plan
    ORDER BY Diet_plan_id DESC
  `

  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error fetching diet plans:", err)
      return res.status(500).json({ message: "Failed to fetch diet plans" })
    }

    res.json({ dietPlans: results })
  })
})

// POST create new diet plan for trainer
app.post("/api/trainer/diet-plan", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7 } = req.body

  if (!workout_plan_id || !Day_1 || !Day_2 || !Day_3 || !Day_4 || !Day_5 || !Day_6 || !Day_7) {
    return res.status(400).json({ message: "All fields are required" })
  }

  const query = `
    INSERT INTO diet_plan (workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `

  db.query(query, [workout_plan_id, Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7], (err, result) => {
    if (err) {
      console.error("Database error creating diet plan:", err)
      return res.status(500).json({ message: "Failed to create diet plan" })
    }

    res.status(201).json({
      message: "Diet plan created successfully",
      dietPlanId: result.insertId,
    })
  })
})

// PUT update diet plan for trainer
app.put("/api/trainer/diet-plan/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { id } = req.params
  const { Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7 } = req.body

  if (!Day_1 || !Day_2 || !Day_3 || !Day_4 || !Day_5 || !Day_6 || !Day_7) {
    return res.status(400).json({ message: "All day fields are required" })
  }

  const query = `
    UPDATE diet_plan
    SET Day_1 = ?, Day_2 = ?, Day_3 = ?, Day_4 = ?, Day_5 = ?, Day_6 = ?, Day_7 = ?
    WHERE Diet_plan_id = ?
  `

  db.query(query, [Day_1, Day_2, Day_3, Day_4, Day_5, Day_6, Day_7, id], (err, result) => {
    if (err) {
      console.error("Database error updating diet plan:", err)
      return res.status(500).json({ message: "Failed to update diet plan" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Diet plan not found" })
    }

    res.json({ message: "Diet plan updated successfully" })
  })
})

// DELETE diet plan for trainer
app.delete("/api/trainer/diet-plan/:id", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const { id } = req.params

  const query = "DELETE FROM diet_plan WHERE Diet_plan_id = ?"

  db.query(query, [id], (err, result) => {
    if (err) {
      console.error("Database error deleting diet plan:", err)
      return res.status(500).json({ message: "Failed to delete diet plan" })
    }

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Diet plan not found" })
    }

    res.json({ message: "Diet plan deleted successfully" })
  })
})

app.get("/api/trainer/fitness-goals", authenticateToken, (req, res) => {
  if (req.user.role !== "trainer") {
    return res.status(403).json({ message: "Access denied. Trainer only." })
  }

  const query = `
    SELECT goals_id, FitnessGoals_name, Goal_Description
    FROM fitnessgoals_tbl
    ORDER BY goals_id ASC
  `

  db.query(query, (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error fetching fitness goals" })
    }

    res.json({ fitnessGoals: results })
  })
})

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})

const otpStore = new Map()

app.post("/api/forgot-password", async (req, res) => {
  const { email, role } = req.body

  if (!email || !role) {
    return res.status(400).json({ message: "Email and role are required" })
  }

  let table = "users"
  let emailColumn = "email"
  if (role === "trainer") {
    table = "trainer_tbl"
    emailColumn = "Email"
  } else if (role === "admin") {
    table = "admin_tbl"
    emailColumn = "Email"
  }

  const query = `SELECT * FROM ${table} WHERE ${emailColumn} = ?`

  db.query(query, [email], (err, results) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    if (results.length === 0) {
      return res.status(404).json({ message: "Email not found" })
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString()

    // Store OTP with expiration (5 minutes)
    otpStore.set(email, {
      otp,
      role,
      expiresAt: Date.now() + 5 * 60 * 1000,
    })

    // In production, send email using nodemailer
    // For now, just return the OTP (remove this in production!)
    console.log(`[v0] OTP for ${email}: ${otp}`)

    res.json({
      message: "OTP sent to your email",
      otp: otp, // Remove this in production!
    })
  })
})

app.post("/api/verify-otp", (req, res) => {
  const { email, otp } = req.body

  if (!email || !otp) {
    return res.status(400).json({ message: "Email and OTP are required" })
  }

  const stored = otpStore.get(email)

  if (!stored) {
    return res.status(400).json({ message: "OTP not found or expired" })
  }

  if (Date.now() > stored.expiresAt) {
    otpStore.delete(email)
    return res.status(400).json({ message: "OTP expired" })
  }

  if (stored.otp !== otp) {
    return res.status(400).json({ message: "Invalid OTP" })
  }

  res.json({ message: "OTP verified successfully", role: stored.role })
})

app.post("/api/reset-password", async (req, res) => {
  const { email, otp, newPassword } = req.body

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ message: "Email, OTP, and new password are required" })
  }

  const stored = otpStore.get(email)

  if (!stored || stored.otp !== otp || Date.now() > stored.expiresAt) {
    return res.status(400).json({ message: "Invalid or expired OTP" })
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10)

  let table = "users"
  let emailColumn = "email"
  if (stored.role === "trainer") {
    table = "trainer_tbl"
    emailColumn = "Email"
  } else if (stored.role === "admin") {
    table = "admin_tbl"
    emailColumn = "Email"
  }

  const query = `UPDATE ${table} SET password = ? WHERE ${emailColumn} = ?`

  db.query(query, [hashedPassword, email], (err, result) => {
    if (err) {
      console.error("Database error:", err)
      return res.status(500).json({ message: "Database error" })
    }

    // Clear OTP after successful password reset
    otpStore.delete(email)

    res.json({ message: "Password reset successfully" })
  })
})

app.get("/api/user/stats", authenticateToken, (req, res) => {
  const userId = req.user.id

  // Fetch workout plans count
  const getWorkoutPlansCountQuery = "SELECT COUNT(*) as count FROM my_plan WHERE user_id = ?"

  // Fetch active subscription status
  const getSubscriptionQuery = `
    SELECT subscription
    FROM payment_tbl
    WHERE user_id = ?
    AND (
      (subscription = 'free' AND DATEDIFF(CURDATE(), payment_day) <= 15) OR
      (subscription = 'monthly' AND DATEDIFF(CURDATE(), payment_day) <= 30) OR
      (subscription = 'yearly' AND DATEDIFF(CURDATE(), payment_day) <= 365)
    )
    ORDER BY payment_day DESC
    LIMIT 1
  `

  // Fetch number of active days in current plan
  const getActiveDaysQuery = `
    SELECT finish_days, remaining_days
    FROM my_plan
    WHERE user_id = ?
    ORDER BY date DESC
    LIMIT 1
  `

  // Fetch recent activity (e.g., last 5 completed workouts)
  const getRecentActivityQuery = `
    SELECT 
      mp.date, 
      fg.FitnessGoals_name 
    FROM my_plan mp
    LEFT JOIN fitnessgoals_tbl fg ON mp.fitnessgoals_id = fg.goals_id
    WHERE mp.user_id = ? AND mp.is_completed = 1
    ORDER BY mp.completed_at DESC
    LIMIT 5
  `

  db.query(getWorkoutPlansCountQuery, [userId], (err1, plansResult) => {
    if (err1) {
      console.error("Database error (workout plans count):", err1)
      return res.status(500).json({ message: "Database error fetching workout plans count" })
    }

    db.query(getSubscriptionQuery, [userId], (err2, subResult) => {
      if (err2) {
        console.error("Database error (subscription):", err2)
        return res.status(500).json({ message: "Database error fetching subscription status" })
      }
      const subscription = subResult.length > 0 ? subResult[0].subscription : "Free"

      db.query(getActiveDaysQuery, [userId], (err3, activeDaysResult) => {
        if (err3) {
          console.error("Database error (active days):", err3)
          return res.status(500).json({ message: "Database error fetching active days" })
        }
        const activeDays = activeDaysResult.length > 0 ? activeDaysResult[0].finish_days || 0 : 0

        db.query(getRecentActivityQuery, [userId], (err4, recentActivityResult) => {
          if (err4) {
            console.error("Database error (recent activity):", err4)
            return res.status(500).json({ message: "Database error fetching recent activity" })
          }
          const recentActivity = recentActivityResult.map((activity) => ({
            date: new Date(activity.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
            goal: activity.FitnessGoals_name || "Workout",
          }))

          res.json({
            workoutPlansCount: plansResult[0].count, // Total number of plans user has started/saved
            fitnessGoals: 0, // This might need to be fetched differently if available per user
            activeDays: activeDays,
            subscription: subscription,
            recentActivity: recentActivity,
          })
        })
      })
    })
  })
})
