import { useEffect, useMemo, useRef, useState } from 'react'
import {
  formatBalance,
  getAlchemyProvider,
  getBrowserProvider,
  truncateAddress,
} from '../utils/web3Provider'
import {
  clearSecureSession,
  initSecureSession,
  loadSecureSession,
  saveSecureSession,
} from '../utils/secureSession'

const INACTIVITY_SECONDS = 120

function WalletDashboard() {
  const [blockNumber, setBlockNumber] = useState('--')
  const [walletAddress, setWalletAddress] = useState(null)
  const [balance, setBalance] = useState(null)
  const [network, setNetwork] = useState('mainnet')
  const [error, setError] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [locked, setLocked] = useState(false)
  const [timeLeft, setTimeLeft] = useState(INACTIVITY_SECONDS)

  const sessionKeyRef = useRef(null)
  const autoLockTimerRef = useRef(null)

  const readProvider = useMemo(() => getAlchemyProvider(), [])

  useEffect(() => {
    let active = true
    const updateBlock = async () => {
      try {
        const latest = await readProvider.getBlockNumber()
        if (active) setBlockNumber(latest)
      } catch (err) {
        console.error(err)
        if (active) setError('Unable to fetch current block number.')
      }
    }

    updateBlock()

    const onBlock = (block) => {
      if (active) setBlockNumber(block)
    }

    readProvider.on('block', onBlock)
    return () => {
      active = false
      readProvider.off('block', onBlock)
    }
  }, [readProvider])

  useEffect(() => {
    const handleAccountsChanged = (accounts) => {
      if (!accounts || accounts.length === 0) {
        setWalletAddress(null)
        setBalance(null)
        setError(null)
        return
      }
      setWalletAddress(accounts[0])
      fetchBalance(accounts[0])
    }

    if (typeof window !== 'undefined' && window.ethereum) {
      window.ethereum.on('accountsChanged', handleAccountsChanged)
      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged)
      }
    }
    return undefined
  }, [])

  const lockWallet = async () => {
    setLocked(true)
    setWalletAddress(null)
    setBalance(null)
    setNetwork('mainnet')
    setError('Session locked due to inactivity. Reconnect to continue.')
    setTimeLeft(INACTIVITY_SECONDS)
    clearSecureSession()
    if (autoLockTimerRef.current) {
      window.clearTimeout(autoLockTimerRef.current)
      autoLockTimerRef.current = null
    }
  }

  const resetAutoLockTimer = () => {
    if (locked || !walletAddress) return
    setTimeLeft(INACTIVITY_SECONDS)
    if (autoLockTimerRef.current) {
      window.clearTimeout(autoLockTimerRef.current)
    }
    autoLockTimerRef.current = window.setTimeout(() => {
      lockWallet()
    }, INACTIVITY_SECONDS * 1000)
  }

  useEffect(() => {
    const hydrateSecureSession = async () => {
      if (typeof window === 'undefined' || !window.crypto?.subtle) return
      try {
        sessionKeyRef.current = await initSecureSession()
        const restored = await loadSecureSession(sessionKeyRef.current)
        if (restored) {
          setWalletAddress(restored.address)
          setBalance(restored.balance)
          setNetwork(restored.network || 'mainnet')
        }
      } catch (err) {
        console.warn('Secure session restore failed.', err)
      }
    }

    hydrateSecureSession()
  }, [])

  useEffect(() => {
    if (walletAddress && !locked && sessionKeyRef.current) {
      saveSecureSession(sessionKeyRef.current, {
        address: walletAddress,
        network,
        balance,
      }).catch((err) => {
        console.warn('Failed to save secure session.', err)
      })
    }
  }, [walletAddress, network, balance, locked])

  useEffect(() => {
    if (!walletAddress || locked) {
      return undefined
    }

    const updateTimeLeft = () => {
      setTimeLeft((previous) => Math.max(previous - 1, 0))
    }

    const handleVisibility = () => {
      if (document.hidden) {
        lockWallet()
      }
    }

    const activityEvents = ['mousemove', 'mousedown', 'keydown', 'touchstart']
    activityEvents.forEach((event) => window.addEventListener(event, resetAutoLockTimer))
    window.addEventListener('visibilitychange', handleVisibility)

    const countdownInterval = window.setInterval(updateTimeLeft, 1000)
    resetAutoLockTimer()

    return () => {
      activityEvents.forEach((event) => window.removeEventListener(event, resetAutoLockTimer))
      window.removeEventListener('visibilitychange', handleVisibility)
      window.clearInterval(countdownInterval)
      if (autoLockTimerRef.current) {
        window.clearTimeout(autoLockTimerRef.current)
      }
    }
  }, [walletAddress, locked])

  const fetchBalance = async (address) => {
    try {
      const provider = getBrowserProvider()
      const rawBalance = await provider.getBalance(address)
      const networkData = await provider.getNetwork()
      setBalance(formatBalance(rawBalance))
      setNetwork(networkData.name)
    } catch (err) {
      console.error(err)
      setError('Unable to retrieve wallet balance.')
    }
  }

  const connectWallet = async () => {
    setError(null)
    setIsConnecting(true)

    try {
      const provider = getBrowserProvider()
      await provider.send('eth_requestAccounts', [])
      const signer = await provider.getSigner()
      const address = await signer.getAddress()
      const rawBalance = await signer.getBalance()
      const networkData = await provider.getNetwork()

      setWalletAddress(address)
      setBalance(formatBalance(rawBalance))
      setNetwork(networkData.name)
      setLocked(false)
      setError(null)
    } catch (err) {
      console.error(err)
      const message = err?.data?.message || err?.message || String(err)
      if (message.includes('User rejected') || message.includes('user rejected')) {
        setError('Wallet connection request was rejected.')
      } else if (message.includes('MetaMask not installed')) {
        setError('MetaMask is not installed. Install it to connect.')
      } else {
        setError('Unable to connect wallet. Please try again.')
      }
    } finally {
      setIsConnecting(false)
    }
  }

  const isWalletInstalled = typeof window !== 'undefined' && window.ethereum

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-sky-500/10 via-transparent to-transparent" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-12">
        <div className="rounded-[32px] border border-slate-800/70 bg-slate-950/95 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
          <div className="mb-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-sky-300/80">
                Wallet ecosystem
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-100 sm:text-5xl">
                DDG Wallet Hub
              </h1>
              <p className="mt-4 max-w-2xl text-slate-400">
                Built for browser wallet ecosystems: connect MetaMask, monitor ETH balances, and keep your session secured with built-in auto-lock.
              </p>
            </div>
            <div className="rounded-3xl border border-slate-800/80 bg-slate-900/80 px-5 py-4 shadow-lg shadow-slate-950/20">
              <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Realtime chain status</p>
              <p className="mt-3 text-3xl font-semibold text-slate-100">{blockNumber}</p>
              <p className="text-sm text-slate-400">Ethereum Mainnet block</p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="space-y-6 rounded-3xl border border-slate-800/70 bg-slate-900/80 p-8">
              <div className="flex items-center justify-between text-slate-300">
                <div>
                  <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Dashboard</p>
                  <p className="mt-2 text-xl font-semibold text-slate-100">Your wallet snapshot</p>
                </div>
                <span className="inline-flex rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-300">
                  {network}
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl bg-slate-950/80 p-5">
                  <p className="text-sm text-slate-400">Wallet address</p>
                  <p className="mt-3 text-lg font-medium text-slate-100">
                    {walletAddress ? truncateAddress(walletAddress) : 'Not connected'}
                  </p>
                </div>
                <div className="rounded-3xl bg-slate-950/80 p-5">
                  <p className="text-sm text-slate-400">ETH balance</p>
                  <p className="mt-3 text-lg font-medium text-slate-100">
                    {walletAddress ? `${balance} ETH` : '—'}
                  </p>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800/80 bg-slate-900/80 p-5">
                <p className="text-sm text-slate-400">Wallet ecosystem features</p>
                <ul className="mt-2 space-y-2 text-slate-100 text-sm">
                  <li>• Live Ethereum block updates from Alchemy</li>
                  <li>• Auto-lock after inactivity for improved privacy</li>
                  <li>• Encrypted browser session restore with Web Crypto</li>
                </ul>
              </div>
            </div>

            <div className="space-y-6 rounded-3xl border border-slate-800/70 bg-slate-900/90 p-8">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Wallet connection</p>
                <h2 className="mt-3 text-2xl font-semibold text-slate-100">Secure browser wallet</h2>
              </div>

              <div className="space-y-4 rounded-3xl bg-slate-950/80 p-5 text-slate-300">
                <p>
                  Connect MetaMask to authorize access in a trusted browser wallet flow. The app only reads your address and ETH balance after permission is granted.
                </p>
                <div className="rounded-3xl border border-slate-800/80 bg-slate-900/80 p-4">
                  <p className="text-sm text-slate-500">Status</p>
                  <p className="mt-2 text-base font-medium text-slate-100">
                    {locked ? 'Locked' : walletAddress ? 'Connected' : 'Disconnected'}
                  </p>
                </div>
                {walletAddress && !locked && (
                  <div className="rounded-3xl border border-sky-500/30 bg-sky-500/10 p-4">
                    <p className="text-sm text-slate-400">Auto-lock countdown</p>
                    <p className="mt-2 text-base font-semibold text-slate-100">
                      {timeLeft} second{timeLeft === 1 ? '' : 's'} until lock
                    </p>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={connectWallet}
                disabled={!isWalletInstalled || isConnecting}
                className="w-full rounded-3xl bg-sky-500 px-5 py-4 text-base font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                {isConnecting
                  ? 'Connecting…'
                  : locked
                  ? 'Unlock Wallet'
                  : walletAddress
                  ? 'Reconnect Wallet'
                  : 'Connect Wallet'}
              </button>

              {!isWalletInstalled && (
                <p className="rounded-3xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  MetaMask is not installed. Please install it to connect your wallet.
                </p>
              )}

              {error && (
                <div className="rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default WalletDashboard
