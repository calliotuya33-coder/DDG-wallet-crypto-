import { ethers } from 'ethers'

const isEthereumAvailable = typeof window !== 'undefined' && window.ethereum

export async function connect() {
  if (!isEthereumAvailable) {
    throw new Error('MetaMask is not installed.')
  }

  const provider = new ethers.BrowserProvider(window.ethereum)

  try {
    await provider.send('eth_requestAccounts', [])
    const signer = await provider.getSigner()
    const address = await signer.getAddress()
    return { address, provider }
  } catch (error) {
    const message = error?.message || String(error)
    if (message.toLowerCase().includes('user rejected')) {
      throw new Error('User rejected the MetaMask connection request.')
    }
    throw new Error(message)
  }
}

export async function getAccount() {
  if (!isEthereumAvailable) {
    throw new Error('MetaMask is not installed.')
  }

  const provider = new ethers.BrowserProvider(window.ethereum)
  const signer = await provider.getSigner()
  return signer.getAddress()
}

export async function getBalance(address) {
  if (!isEthereumAvailable) {
    throw new Error('MetaMask is not installed.')
  }

  if (!address) {
    throw new Error('Ethereum address is required to fetch balance.')
  }

  const provider = new ethers.BrowserProvider(window.ethereum)
  const rawBalance = await provider.getBalance(address)
  return ethers.formatEther(rawBalance)
}
