import { ethers } from 'ethers'

const ALCHEMY_RPC_URL = import.meta.env.VITE_ALCHEMY_RPC_URL

if (!ALCHEMY_RPC_URL) {
  throw new Error('Missing VITE_ALCHEMY_RPC_URL environment variable')
}

export const getAlchemyProvider = () => {
  return new ethers.JsonRpcProvider(ALCHEMY_RPC_URL)
}

export const getBrowserProvider = () => {
  if (typeof window === 'undefined' || !window.ethereum) {
    throw new Error('MetaMask not installed')
  }
  return new ethers.BrowserProvider(window.ethereum)
}

export const truncateAddress = (address) => {
  if (!address) return ''
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export const formatBalance = (value) => {
  try {
    return Number(ethers.formatEther(value)).toFixed(4)
  } catch {
    return '0.0000'
  }
}
