// TRON API Configuration
const TRON_API_KEY = '7e7389ed-6498-469d-acf0-d6b418f6c67c'
const TRON_API_URL = import.meta.env.VITE_TRON_API_URL || 'https://api.trongrid.io'

const isTronWebAvailable = typeof window !== 'undefined' && window.tronWeb

function getTronWebInstance() {
  if (!isTronWebAvailable) {
    throw new Error('TronLink is not installed.')
  }

  if (!window.tronWeb.ready) {
    throw new Error('TronLink is locked. Please unlock TronLink to continue.')
  }

  return window.tronWeb
}

export async function connect() {
  const tronWeb = getTronWebInstance()
  const address = tronWeb.defaultAddress?.base58

  if (!address) {
    throw new Error('Unable to retrieve Tron account from TronLink.')
  }

  return { address, tronWeb }
}

export async function getAccount() {
  const tronWeb = getTronWebInstance()
  const address = tronWeb.defaultAddress?.base58

  if (!address) {
    throw new Error('Unable to retrieve Tron account from TronLink.')
  }

  return address
}

export async function getBalance(address) {
  if (!isTronWebAvailable) {
    throw new Error('TronLink is not installed.')
  }

  if (!address) {
    throw new Error('Tron address is required to fetch balance.')
  }

  const tronWeb = getTronWebInstance()
  const balanceSun = await tronWeb.trx.getBalance(address)
  return tronWeb.fromSun(balanceSun)
}

// API-based functions for TRON operations using TRON Grid API
export async function getBalanceViaAPI(address) {
  if (!address) {
    throw new Error('Tron address is required to fetch balance.')
  }

  try {
    const response = await fetch(`${TRON_API_URL}/v1/accounts/${address}`, {
      headers: {
        'TRON-PRO-API-KEY': TRON_API_KEY,
      },
    })

    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`)
    }

    const data = await response.json()
    const balanceSun = data.balance || 0

    // Convert from Sun to TRX (1 TRX = 1,000,000 Sun)
    return balanceSun / 1_000_000
  } catch (error) {
    throw new Error(`Failed to fetch balance via API: ${error.message}`)
  }
}

// Get TRX balance for multiple addresses via API
export async function getMultipleBalancesViaAPI(addresses) {
  if (!Array.isArray(addresses) || addresses.length === 0) {
    throw new Error('At least one address is required.')
  }

  try {
    const balances = await Promise.all(
      addresses.map(async (address) => {
        const balance = await getBalanceViaAPI(address)
        return { address, balance }
      })
    )
    return balances
  } catch (error) {
    throw new Error(`Failed to fetch multiple balances: ${error.message}`)
  }
}
