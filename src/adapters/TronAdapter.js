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
