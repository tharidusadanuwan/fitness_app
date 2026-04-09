const testSubscriptionFlow = async () => {
  console.log("🧪 Starting Subscription Flow Test...")

  // Test data
  const testUser = {
    username: "testuser",
    email: "test@example.com",
    password: "testpass123",
  }

  const baseUrl = "http://localhost:5000"
  let authToken = ""

  try {
    // Step 1: Register a new user
    console.log("📝 Step 1: Registering test user...")
    const registerResponse = await fetch(`${baseUrl}/api/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testUser),
    })

    if (registerResponse.ok) {
      const registerData = await registerResponse.json()
      authToken = registerData.token
      console.log("✅ User registered successfully")
    } else {
      // Try login if user already exists
      console.log("🔄 User exists, attempting login...")
      const loginResponse = await fetch(`${baseUrl}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: testUser.email, password: testUser.password }),
      })

      if (loginResponse.ok) {
        const loginData = await loginResponse.json()
        authToken = loginData.token
        console.log("✅ User logged in successfully")
      } else {
        throw new Error("Failed to register or login user")
      }
    }

    // Step 2: Check initial subscription status (should be none)
    console.log("📊 Step 2: Checking initial subscription status...")
    const statusResponse = await fetch(`${baseUrl}/api/subscription/status`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })

    if (statusResponse.ok) {
      const statusData = await statusResponse.json()
      console.log("✅ Subscription status check:", statusData.hasActiveSubscription ? "Active" : "None")
    } else {
      console.log("❌ Failed to check subscription status")
    }

    // Step 3: Create a free trial subscription
    console.log("🆓 Step 3: Creating free trial subscription...")
    const freeSubResponse = await fetch(`${baseUrl}/api/subscription`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        plan: "free",
        amount: 0,
        duration: 15,
      }),
    })

    if (freeSubResponse.ok) {
      const freeSubData = await freeSubResponse.json()
      console.log("✅ Free trial subscription created:", freeSubData.subscription.plan)
    } else {
      const errorData = await freeSubResponse.json()
      console.log("❌ Failed to create free subscription:", errorData.message)
    }

    // Step 4: Verify subscription is now active
    console.log("🔍 Step 4: Verifying active subscription...")
    const activeStatusResponse = await fetch(`${baseUrl}/api/subscription/status`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })

    if (activeStatusResponse.ok) {
      const activeStatusData = await activeStatusResponse.json()
      if (activeStatusData.hasActiveSubscription) {
        console.log("✅ Subscription is active:", activeStatusData.subscription.plan)
        console.log(`📅 Days remaining: ${activeStatusData.subscription.daysRemaining}`)
      } else {
        console.log("❌ Subscription should be active but isn't")
      }
    }

    // Step 5: Test subscription history
    console.log("�� Step 5: Checking subscription history...")
    const historyResponse = await fetch(`${baseUrl}/api/subscription/history`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })

    if (historyResponse.ok) {
      const historyData = await historyResponse.json()
      console.log(`✅ Subscription history: ${historyData.subscriptions.length} entries`)
    } else {
      console.log("❌ Failed to get subscription history")
    }

    // Step 6: Test protected route access
    console.log("🔒 Step 6: Testing protected route access...")
    const profileResponse = await fetch(`${baseUrl}/api/profile/physical`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })

    if (profileResponse.ok) {
      console.log("✅ Protected route accessible with active subscription")
    } else if (profileResponse.status === 403) {
      const errorData = await profileResponse.json()
      if (errorData.subscriptionRequired) {
        console.log("❌ Protected route blocked - subscription required")
      }
    }

    console.log("🎉 Subscription flow test completed successfully!")
  } catch (error) {
    console.error("💥 Test failed:", error.message)
  }
}

// Run the test
testSubscriptionFlow()
