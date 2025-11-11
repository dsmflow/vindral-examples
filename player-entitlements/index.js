import { registerComponents } from "@vindral/web-sdk/player"

registerComponents()

// ============================================================================
// ENTITLEMENTS SYSTEM - Acts as "wrist band" for authenticated users
// ============================================================================

/**
 * User entitlement tiers
 */
const ENTITLEMENT_TIERS = {
  FREE: 'free',
  PREMIUM: 'premium',
  VIP: 'vip'
}

/**
 * Stream configuration with SSAI (Server-Side Ad Insertion)
 * In production, this would come from your backend API
 */
const STREAMS = [
  {
    id: 'demo-public',
    title: 'Live Sports - Public Stream',
    description: 'Free access with ads inserted server-side',
    channelId: 'vindral_demo1_ci_099ee1fa-80f3-455e-aa23-3d184e93e04f',
    requiredTier: ENTITLEMENT_TIERS.FREE,
    adLevel: 'With Ads'
  },
  {
    id: 'demo-premium',
    title: 'Concert Live Stream - Premium',
    description: 'Premium content with fewer ads',
    channelId: 'vindral_demo1_ci_099ee1fa-80f3-455e-aa23-3d184e93e04f',
    requiredTier: ENTITLEMENT_TIERS.PREMIUM,
    adLevel: 'Fewer Ads'
  },
  {
    id: 'demo-vip',
    title: 'Exclusive VIP Event',
    description: 'VIP-only access with minimal ads',
    channelId: 'vindral_demo1_ci_099ee1fa-80f3-455e-aa23-3d184e93e04f',
    requiredTier: ENTITLEMENT_TIERS.VIP,
    adLevel: 'Minimal Ads'
  }
]

/**
 * Entitlements Manager - The "Wrist Band" System
 * In production, this would validate against your authentication server
 */
class EntitlementsManager {
  constructor() {
    this.currentUser = null
    this.loadStoredSession()
  }

  /**
   * Simulates authentication with entitlement tier
   * In production, this would call your auth API
   */
  async authenticate(tier) {
    // Simulate API call
    await this.simulateApiCall(500)

    this.currentUser = {
      id: `user_${Date.now()}`,
      tier: tier,
      authenticated: true,
      timestamp: Date.now()
    }

    this.saveSession()
    return this.currentUser
  }

  /**
   * Logout current user
   */
  logout() {
    this.currentUser = null
    localStorage.removeItem('vindral_entitlements_session')
  }

  /**
   * Check if user has access to a stream
   */
  hasAccess(requiredTier) {
    if (!this.currentUser) return false

    const tierLevels = {
      [ENTITLEMENT_TIERS.FREE]: 1,
      [ENTITLEMENT_TIERS.PREMIUM]: 2,
      [ENTITLEMENT_TIERS.VIP]: 3
    }

    return tierLevels[this.currentUser.tier] >= tierLevels[requiredTier]
  }

  /**
   * Get available streams for current user
   */
  getAvailableStreams() {
    if (!this.currentUser) return []

    return STREAMS.filter(stream => this.hasAccess(stream.requiredTier))
  }

  /**
   * Get tier display name
   */
  getTierDisplayName() {
    if (!this.currentUser) return 'Guest'

    return this.currentUser.tier.charAt(0).toUpperCase() +
           this.currentUser.tier.slice(1)
  }

  /**
   * Get entitlements description
   */
  getEntitlementsDescription() {
    if (!this.currentUser) return 'No access'

    const descriptions = {
      [ENTITLEMENT_TIERS.FREE]: 'Public streams with ads',
      [ENTITLEMENT_TIERS.PREMIUM]: 'Premium streams with fewer ads',
      [ENTITLEMENT_TIERS.VIP]: 'All streams with minimal ads'
    }

    return descriptions[this.currentUser.tier]
  }

  /**
   * Save session to localStorage (in production, use secure cookies/tokens)
   */
  saveSession() {
    localStorage.setItem('vindral_entitlements_session', JSON.stringify(this.currentUser))
  }

  /**
   * Load stored session
   */
  loadStoredSession() {
    const stored = localStorage.getItem('vindral_entitlements_session')
    if (stored) {
      try {
        this.currentUser = JSON.parse(stored)
      } catch (e) {
        console.error('Failed to parse stored session', e)
      }
    }
  }

  /**
   * Simulate API call delay
   */
  simulateApiCall(ms) {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}

// ============================================================================
// APPLICATION STATE
// ============================================================================

const entitlementsManager = new EntitlementsManager()
let player = null
let currentStream = null

// ============================================================================
// UI MANAGEMENT
// ============================================================================

/**
 * Initialize UI elements
 */
function initUI() {
  // Login buttons
  document.getElementById('login-free').addEventListener('click', () => handleLogin(ENTITLEMENT_TIERS.FREE))
  document.getElementById('login-premium').addEventListener('click', () => handleLogin(ENTITLEMENT_TIERS.PREMIUM))
  document.getElementById('login-vip').addEventListener('click', () => handleLogin(ENTITLEMENT_TIERS.VIP))

  // Logout button
  document.getElementById('logout-btn').addEventListener('click', handleLogout)

  // Back to streams button
  document.getElementById('back-to-streams').addEventListener('click', showStreamSelection)

  // Check if user is already authenticated
  if (entitlementsManager.currentUser) {
    showAuthenticatedState()
  }
}

/**
 * Handle user login
 */
async function handleLogin(tier) {
  try {
    await entitlementsManager.authenticate(tier)
    showAuthenticatedState()
  } catch (error) {
    console.error('Authentication failed', error)
    alert('Authentication failed. Please try again.')
  }
}

/**
 * Handle user logout
 */
function handleLogout() {
  entitlementsManager.logout()

  // Stop player if playing
  if (player && currentStream) {
    player.pause()
    currentStream = null
  }

  // Show login form
  document.getElementById('login-form').style.display = 'block'
  document.getElementById('user-info').style.display = 'none'
  document.getElementById('stream-section').style.display = 'none'
  document.getElementById('player-section').style.display = 'none'
}

/**
 * Show authenticated state
 */
function showAuthenticatedState() {
  // Update user info
  document.getElementById('user-tier').textContent = entitlementsManager.getTierDisplayName()
  document.getElementById('user-entitlements').textContent = entitlementsManager.getEntitlementsDescription()

  // Show user info, hide login form
  document.getElementById('login-form').style.display = 'none'
  document.getElementById('user-info').style.display = 'block'

  // Show stream selection
  showStreamSelection()
}

/**
 * Show stream selection UI
 */
function showStreamSelection() {
  const streamList = document.getElementById('stream-list')
  streamList.innerHTML = ''

  // Show all streams (locked and unlocked)
  STREAMS.forEach(stream => {
    const hasAccess = entitlementsManager.hasAccess(stream.requiredTier)
    const streamCard = createStreamCard(stream, hasAccess)
    streamList.appendChild(streamCard)
  })

  document.getElementById('stream-section').style.display = 'block'
  document.getElementById('player-section').style.display = 'none'
}

/**
 * Create stream card element
 */
function createStreamCard(stream, hasAccess) {
  const card = document.createElement('div')
  card.className = `stream-card ${hasAccess ? '' : 'locked'}`

  if (hasAccess) {
    card.addEventListener('click', () => loadStream(stream))
  }

  card.innerHTML = `
    <div>
      <span class="stream-tier">${stream.requiredTier.toUpperCase()}</span>
      <span class="stream-ads">${stream.adLevel}</span>
    </div>
    <h4>${stream.title}</h4>
    <p>${stream.description}</p>
    ${!hasAccess ? '<span class="lock-icon">🔒</span><p><em>Upgrade to access</em></p>' : ''}
  `

  return card
}

/**
 * Load and play selected stream
 */
function loadStream(stream) {
  currentStream = stream

  // Update UI
  document.getElementById('current-stream-title').textContent = stream.title
  document.getElementById('stream-section').style.display = 'none'
  document.getElementById('player-section').style.display = 'block'

  // Configure player with stream
  player.setAttribute('channel-id', stream.channelId)

  // In production, you would pass authentication tokens here
  // player.setAttribute('auth-token', entitlementsManager.getAuthToken())
}

// ============================================================================
// PLAYER SETUP
// ============================================================================

/**
 * Initialize Vindral player
 */
function initPlayer() {
  player = document.querySelector("#vindral-player")
  const playbackState = document.querySelector("#playback-state")

  player.addEventListener("vindral-instance-ready", () => {
    // Handle errors
    player.instance.on("error", (error) => {
      if (error.isFatal()) {
        console.error("Fatal error:", error.message)
        playbackState.textContent = "Error: " + error.message

        // In production, check if error is due to entitlements
        // and show appropriate message to user
      }
    })

    // Update playback state
    player.instance.on("playback state", (state) => {
      playbackState.textContent = state
    })
  })
}

// ============================================================================
// INITIALIZATION
// ============================================================================

document.addEventListener('DOMContentLoaded', () => {
  initUI()
  initPlayer()
})
