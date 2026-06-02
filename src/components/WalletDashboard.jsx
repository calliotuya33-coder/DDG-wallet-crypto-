import { useEffect, useMemo, useState } from 'react'
import {
  formatBalance,
  getAlchemyProvider,
  getBrowserProvider,
  truncateAddress,
} from '../utils/web3Provider'
import { ethers } from 'ethers'
import {
  createNewWallet,
  importWalletFromMnemonic,
  loadWalletFromPassword,
  clearKeystore,
  signAndSendTransaction,
} from '../utils/wallet'
import { getTokenBalanceFormatted } from '../utils/wallet'

function WalletDashboard() {
  const [blockNumber, setBlockNumber] = useState('--')
  const [walletAddress, setWalletAddress] = useState(null)
  const [balance, setBalance] = useState(null)
  const [network, setNetwork] = useState('mainnet')
  const [error, setError] = useState(null)
  const [isConnecting, setIsConnecting] = useState(false)
  const [localWalletAddress, setLocalWalletAddress] = useState(null)
  const [localWallet, setLocalWallet] = useState(null)
  const [mnemonicShown, setMnemonicShown] = useState(null)
  const [keystorePassword, setKeystorePassword] = useState('')
  const [importMnemonic, setImportMnemonic] = useState('')
  const [txTo, setTxTo] = useState('')
  const [txAmount, setTxAmount] = useState('')
  const [tokenAddressInput, setTokenAddressInput] = useState('')
  const [tokenBalanceDisplay, setTokenBalanceDisplay] = useState(null)

  const [readProvider, setReadProvider] = useState(() => getAlchemyProvider())
  const [customRpc, setCustomRpc] = useState('')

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
                Web3 wallet ecosystem
              </p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-100 sm:text-5xl">
                Crypto Dashboard
              </h1>
              <p className="mt-4 max-w-2xl text-slate-400">
                Read network state from Alchemy and connect MetaMask to display your wallet address and ETH balance instantly.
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
                  <div className="inline-flex items-center gap-3">
                    <span className="inline-flex rounded-full bg-slate-800 px-3 py-1 text-xs uppercase tracking-[0.24em] text-slate-300">
                      {network}
                    </span>
                    <input
                      value={customRpc}
                      onChange={(e) => setCustomRpc(e.target.value)}
                      placeholder="Custom RPC URL"
                      className="w-60 rounded-lg bg-slate-800 px-2 py-1 text-xs text-slate-200"
                    />
                    <button
                      onClick={() => {
                        try {
                          if (!customRpc) return
                          const p = new ethers.JsonRpcProvider(customRpc)
                          setReadProvider(p)
                          setError(null)
                        } catch (err) {
                          console.error(err)
                          setError('Invalid RPC URL')
                        }
                      }}
                      className="rounded-lg bg-sky-500 px-3 py-1 text-xs font-semibold text-slate-900"
                    >
                      Set RPC
                    </button>
                  </div>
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
                <p className="text-sm text-slate-400">Read-only provider</p>
                <p className="mt-2 text-base text-slate-100">Connected to Alchemy Mainnet RPC for live block updates.</p>
              </div>
            </div>

            <div className="space-y-6 rounded-3xl border border-slate-800/70 bg-slate-900/90 p-8">
              <div>
                <p className="text-sm uppercase tracking-[0.24em] text-slate-500">Wallet connection</p>
                <h2 className="mt-3 text-2xl font-semibold text-slate-100">Secure browser wallet</h2>
              </div>

              <div className="space-y-4 rounded-3xl bg-slate-950/80 p-5 text-slate-300">
                <p>
                  Use MetaMask to securely authorize access to your account. The app only reads the address and ETH balance after permission is granted.
                </p>
                <div className="rounded-3xl border border-slate-800/80 bg-slate-900/80 p-4">
                  <p className="text-sm text-slate-500">Status</p>
                  <p className="mt-2 text-base font-medium text-slate-100">
                    {walletAddress ? 'Connected' : 'Disconnected'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={connectWallet}
                disabled={!isWalletInstalled || isConnecting}
                className="w-full rounded-3xl bg-sky-500 px-5 py-4 text-base font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                {isConnecting ? 'Connecting…' : walletAddress ? 'Reconnect Wallet' : 'Connect Wallet'}
              </button>

              <div className="mt-4 space-y-2">
                <input
                  value={keystorePassword}
                  onChange={(e) => setKeystorePassword(e.target.value)}
                  placeholder="Keystore password"
                  className="w-full rounded-2xl bg-slate-800 px-3 py-2 text-slate-200"
                />

                <div className="grid gap-2 sm:grid-cols-2">
                  <button
                    onClick={async () => {
                        try {
                          if (!keystorePassword) {
                            setError('Please enter a keystore password')
                            return
                          }
                          const res = await createNewWallet(keystorePassword)
                          setLocalWalletAddress(res.address)
                          setMnemonicShown(res.mnemonic)
                          setError(null)
                        } catch (err) {
                          console.error(err)
                          setError('Unable to create wallet')
                        }
                      }}
                    className="rounded-2xl bg-emerald-500 px-3 py-2 text-sm font-semibold text-slate-950"
                  >
                    Create Wallet
                  </button>

                  <button
                    onClick={() => {
                      clearKeystore()
                      setLocalWalletAddress(null)
                      setLocalWallet(null)
                      setMnemonicShown(null)
                    }}
                    className="rounded-2xl bg-rose-500 px-3 py-2 text-sm font-semibold text-slate-100"
                  >
                    Lock / Clear Wallet
                  </button>
                </div>

                <div className="pt-2">
                  <input
                    value={importMnemonic}
                    onChange={(e) => setImportMnemonic(e.target.value)}
                    placeholder="Import mnemonic phrase"
                    className="w-full rounded-2xl bg-slate-800 px-3 py-2 text-slate-200"
                  />
                  <button
                    onClick={async () => {
                      try {
                        if (!keystorePassword) {
                          setError('Please enter a keystore password')
                          return
                        }
                        await importWalletFromMnemonic(importMnemonic.trim(), keystorePassword)
                        setLocalWalletAddress((await loadWalletFromPassword(keystorePassword)).address)
                        setError(null)
                      } catch (err) {
                        console.error(err)
                        setError('Unable to import wallet. Check mnemonic and password.')
                      }
                    }}
                    className="mt-2 w-full rounded-2xl bg-sky-600 px-3 py-2 text-sm font-semibold text-slate-950"
                  >
                    Import Wallet
                  </button>
                </div>

                {mnemonicShown && (
                  <div className="mt-3 rounded-2xl bg-slate-800 p-3 text-sm text-slate-200">
                    <p className="text-xs text-slate-400">Save this mnemonic securely (shown once)</p>
                    <p className="mt-2 font-mono text-sm">{mnemonicShown}</p>
                    <button
                      onClick={() => setMnemonicShown(null)}
                      className="mt-2 rounded-xl bg-slate-700 px-3 py-1 text-xs"
                    >
                      Hide
                    </button>
                  </div>
                )}

                {localWalletAddress && (
                  <div className="mt-3 rounded-2xl bg-slate-900/70 p-3 text-sm text-slate-200">
                    <p className="text-sm">Local wallet: {truncateAddress(localWalletAddress)}</p>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2">
                      <input
                        value={txTo}
                        onChange={(e) => setTxTo(e.target.value)}
                        placeholder="Recipient address"
                        className="rounded-2xl bg-slate-800 px-3 py-2 text-slate-200"
                      />
                      <input
                        value={txAmount}
                        onChange={(e) => setTxAmount(e.target.value)}
                        placeholder="Amount (ETH)"
                        className="rounded-2xl bg-slate-800 px-3 py-2 text-slate-200"
                      />
                    </div>
                    <div className="mt-3">
                      <input
                        value={tokenAddressInput}
                        onChange={(e) => setTokenAddressInput(e.target.value)}
                        placeholder="ERC-20 token contract address"
                        className="w-full rounded-2xl bg-slate-800 px-3 py-2 text-slate-200"
                      />
                      <button
                        onClick={async () => {
                          try {
                            const provider = readProvider
                            const res = await getTokenBalanceFormatted(provider, tokenAddressInput, localWalletAddress)
                            setTokenBalanceDisplay(`${res.formatted} ${res.symbol}`)
                            setError(null)
                          } catch (err) {
                            console.error(err)
                            setError('Unable to fetch token balance')
                          }
                        }}
                        className="mt-2 w-full rounded-2xl bg-sky-600 px-3 py-2 text-sm font-semibold text-slate-950"
                      >
                        Check Token Balance
                      </button>
                      {tokenBalanceDisplay && (
                        <p className="mt-2 text-sm text-slate-300">{tokenBalanceDisplay}</p>
                      )}
                    </div>
                    <button
                      onClick={async () => {
                          try {
                            if (!keystorePassword) { setError('Enter keystore password'); return }
                            if (!txTo || !txAmount) { setError('Enter recipient and amount'); return }
                            const confirmOk = window.confirm(`Send ${txAmount} ETH to ${txTo}?`)
                            if (!confirmOk) return
                            const wallet = await loadWalletFromPassword(keystorePassword)
                            const provider = getAlchemyProvider()
                            const tx = {
                              to: txTo,
                              value: ethers.parseEther(txAmount),
                            }
                            const sent = await signAndSendTransaction(provider, wallet, tx)
                            setError(null)
                            alert('Transaction sent: ' + sent.hash)
                          } catch (err) {
                            console.error(err)
                            setError('Failed to send transaction')
                          }
                        }}
                      className="mt-3 w-full rounded-2xl bg-amber-500 px-3 py-2 text-sm font-semibold text-slate-950"
                    >
                      Send Transaction
                    </button>
                    <div className="mt-3">
                      <p className="text-sm text-slate-400">Transaction history</p>
                      <ul className="mt-2 max-h-40 overflow-auto text-xs">
                        {(JSON.parse(localStorage.getItem('ddg_tx_history') || '[]') || []).map((t) => (
                          <li key={t.hash} className="py-1">{new Date(t.time).toLocaleString()} — {truncateAddress(t.to)} — {t.hash}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-3">
                      <p className="text-sm text-slate-400">Sign a message</p>
                      <MessageSigner keystorePassword={keystorePassword} setError={setError} />
                    </div>
                  </div>
                )}
              </div>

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
