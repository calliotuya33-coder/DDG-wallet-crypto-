import { ethers } from 'ethers'

const KEYSTORE_KEY = 'ddg_wallet_keystore_v1'

export const createNewWallet = async (password) => {
  if (!password) throw new Error('Password required')
  const wallet = ethers.Wallet.createRandom()
  const mnemonic = wallet.mnemonic?.phrase || null
  const encryptedJson = await wallet.encrypt(password)
  localStorage.setItem(KEYSTORE_KEY, encryptedJson)
  return { address: wallet.address, mnemonic, encryptedJson }
}

export const importWalletFromMnemonic = async (mnemonic, password) => {
  if (!password) throw new Error('Password required')
  let wallet
  if (ethers.Wallet.fromPhrase) {
    wallet = ethers.Wallet.fromPhrase(mnemonic)
  } else if (ethers.Wallet.fromMnemonic) {
    wallet = ethers.Wallet.fromMnemonic(mnemonic)
  } else {
    throw new Error('Ethers Wallet mnemonic import not supported in this runtime')
  }
  const encryptedJson = await wallet.encrypt(password)
  localStorage.setItem(KEYSTORE_KEY, encryptedJson)
  return { address: wallet.address, encryptedJson }
}

export const loadWalletFromPassword = async (password) => {
  if (!password) throw new Error('Password required')
  const json = localStorage.getItem(KEYSTORE_KEY)
  if (!json) throw new Error('No keystore found')
  const wallet = await ethers.Wallet.fromEncryptedJson(json, password)
  return wallet
}

export const clearKeystore = () => {
  localStorage.removeItem(KEYSTORE_KEY)
}

export const getBalance = async (provider, address) => {
  const bal = await provider.getBalance(address)
  return bal
}

export const signAndSendTransaction = async (provider, wallet, tx) => {
  const connected = wallet.connect(provider)
  const sent = await connected.sendTransaction(tx)
  try {
    const history = JSON.parse(localStorage.getItem('ddg_tx_history') || '[]')
    history.unshift({ hash: sent.hash, to: tx.to, value: tx.value?.toString?.() || null, time: Date.now() })
    localStorage.setItem('ddg_tx_history', JSON.stringify(history.slice(0, 50)))
  } catch (e) {
    // ignore
  }
  return sent
}

export const getTxHistory = () => {
  try {
    return JSON.parse(localStorage.getItem('ddg_tx_history') || '[]')
  } catch (e) {
    return []
  }
}

export const signTypedData = async (wallet, domain, types, value) => {
  if (!wallet) throw new Error('Wallet required')
  if (!wallet._signTypedData) {
    throw new Error('Typed data signing not supported by this wallet instance')
  }
  return wallet._signTypedData(domain, types, value)
}

const ERC20_ABI = [
  'function balanceOf(address) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)'
]

export const getTokenInfo = async (provider, tokenAddress, account) => {
  const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider)
  const [rawBalance, decimals, symbol] = await Promise.all([
    contract.balanceOf(account),
    contract.decimals(),
    contract.symbol(),
  ])
  return { rawBalance, decimals, symbol }
}

export const getTokenBalanceFormatted = async (provider, tokenAddress, account) => {
  const info = await getTokenInfo(provider, tokenAddress, account)
  const formatted = ethers.formatUnits(info.rawBalance, info.decimals)
  return { formatted, symbol: info.symbol }
}
