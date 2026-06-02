import { useCallback, useMemo, useState } from 'react'
import * as EVMAdapter from '../adapters/EVMAdapter'
import * as TronAdapter from '../adapters/TronAdapter'

const formatAmount = (value, decimals = 6) => {
  if (value === null || value === undefined) {
    return null
  }

  const numberValue = Number(value)
  if (Number.isNaN(numberValue)) {
    return null
  }

  return numberValue.toFixed(decimals)
}

export default function useMultiChainWallet() {
  const [evmAddress, setEvmAddress] = useState(null)
  const [evmBalance, setEvmBalance] = useState(null)
  const [tronAddress, setTronAddress] = useState(null)
  const [tronBalance, setTronBalance] = useState(null)
  const [evmError, setEvmError] = useState(null)
  const [tronError, setTronError] = useState(null)
  const [isEvmConnecting, setIsEvmConnecting] = useState(false)
  const [isTronConnecting, setIsTronConnecting] = useState(false)

  const isEvmAvailable = useMemo(
    () => typeof window !== 'undefined' && Boolean(window.ethereum),
    []
  )

  const isTronAvailable = useMemo(
    () => typeof window !== 'undefined' && Boolean(window.tronWeb),
    []
  )

  const defaultChain = useMemo(() => {
    const envValue = import.meta.env.VITE_DEFAULT_CHAIN?.toLowerCase()
    return envValue === 'tron' ? 'tron' : 'evm'
  }, [])

  const connectEVM = useCallback(async () => {
    setEvmError(null)
    setIsEvmConnecting(true)

    try {
      const { address } = await EVMAdapter.connect()
      const rawBalance = await EVMAdapter.getBalance(address)
      setEvmAddress(address)
      setEvmBalance(formatAmount(rawBalance))
    } catch (error) {
      setEvmAddress(null)
      setEvmBalance(null)
      setEvmError(error?.message || 'Unable to connect to MetaMask.')
    } finally {
      setIsEvmConnecting(false)
    }
  }, [])

  const connectTron = useCallback(async () => {
    setTronError(null)
    setIsTronConnecting(true)

    try {
      const { address } = await TronAdapter.connect()
      const rawBalance = await TronAdapter.getBalance(address)
      setTronAddress(address)
      setTronBalance(formatAmount(rawBalance, 6))
    } catch (error) {
      setTronAddress(null)
      setTronBalance(null)
      setTronError(error?.message || 'Unable to connect to TronLink.')
    } finally {
      setIsTronConnecting(false)
    }
  }, [])

  const connectDefaultChain = useCallback(async () => {
    if (defaultChain === 'tron') {
      return connectTron()
    }

    return connectEVM()
  }, [connectEVM, connectTron, defaultChain])

  const refreshEvmBalance = useCallback(async () => {
    if (!evmAddress) return
    try {
      const rawBalance = await EVMAdapter.getBalance(evmAddress)
      setEvmBalance(formatAmount(rawBalance))
      setEvmError(null)
    } catch (error) {
      setEvmError(error?.message || 'Unable to refresh Ethereum balance.')
    }
  }, [evmAddress])

  const refreshTronBalance = useCallback(async () => {
    if (!tronAddress) return
    try {
      const rawBalance = await TronAdapter.getBalance(tronAddress)
      setTronBalance(formatAmount(rawBalance, 6))
      setTronError(null)
    } catch (error) {
      setTronError(error?.message || 'Unable to refresh Tron balance.')
    }
  }, [tronAddress])

  return {
    evmAddress,
    evmBalance,
    tronAddress,
    tronBalance,
    evmError,
    tronError,
    isEvmAvailable,
    isTronAvailable,
    isEvmConnecting,
    isTronConnecting,
    defaultChain,
    connectEVM,
    connectTron,
    connectDefaultChain,
    refreshEvmBalance,
    refreshTronBalance,
  }
}
