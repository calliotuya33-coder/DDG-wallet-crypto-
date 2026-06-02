import useMultiChainWallet from '../hooks/useMultiChainWallet'

/* eslint-disable react/prop-types */
function NetworkCard({
  title,
  description,
  status,
  address,
  balance,
  unit,
  onConnect,
  onRefresh,
  isConnecting,
  isAvailable,
  error,
  extensionName,
}) {
  const canRefresh = Boolean(address && !isConnecting && isAvailable)

  return (
    <div className="rounded-3xl border border-slate-800/80 bg-slate-900/90 p-8 shadow-lg shadow-slate-950/20">
      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.24em] text-sky-300/80">{title}</p>
          <h2 className="mt-2 text-2xl font-semibold text-slate-100">{description}</h2>
        </div>
        <span className="rounded-full border border-slate-800/80 bg-slate-950/80 px-4 py-2 text-sm text-slate-300">
          {status}
        </span>
      </div>

      <div className="space-y-4 rounded-3xl border border-slate-800/70 bg-slate-950/80 p-6">
        <div>
          <p className="text-sm text-slate-400">Connected address</p>
          <p className="mt-2 break-all text-base font-medium text-slate-100">
            {address || 'Not connected'}
          </p>
        </div>

        <div>
          <p className="text-sm text-slate-400">Balance</p>
          <p className="mt-2 text-xl font-semibold text-slate-100">
            {balance !== null ? `${balance} ${unit}` : '—'}
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-3xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {!isAvailable && (
        <div className="mt-5 rounded-3xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-100">
          {extensionName} is not installed or not available in this browser.
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={onConnect}
          disabled={!isAvailable || isConnecting}
          className="w-full rounded-3xl bg-sky-500 px-5 py-4 text-base font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700"
        >
          {isConnecting ? 'Connecting…' : address ? `Reconnect ${title}` : `Connect ${title}`}
        </button>

        <button
          type="button"
          onClick={onRefresh}
          disabled={!canRefresh}
          className="w-full rounded-3xl border border-slate-700 bg-slate-950 px-5 py-4 text-base font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-slate-900 disabled:cursor-not-allowed disabled:border-slate-800 disabled:text-slate-500"
        >
          Refresh balance
        </button>
      </div>
    </div>
  )
}

export default function MultiChainDashboard() {
  const {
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
  } = useMultiChainWallet()

  const defaultChainLabel = defaultChain === 'tron' ? 'TronLink' : 'MetaMask'
  const defaultChainStatus = defaultChain === 'tron' ? 'TVM' : 'EVM'
  const isDefaultChainAvailable = defaultChain === 'tron' ? isTronAvailable : isEvmAvailable

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-sky-500/10 via-transparent to-transparent" />
      <div className="relative mx-auto max-w-7xl px-6 py-12">
        <div className="mb-10 rounded-[32px] border border-slate-800/70 bg-slate-950/95 p-8 shadow-2xl shadow-slate-950/40 backdrop-blur-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.24em] text-sky-300/80">Multi-chain ecosystem</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-100 sm:text-5xl">
                Multi-Chain Wallet Dashboard
              </h1>
              <p className="mt-4 max-w-2xl text-slate-400">
                Access Ethereum and Tron in one interface. Connect MetaMask for EVM and TronLink for TVM with separate adapter flows.
              </p>
            </div>
            <div className="rounded-3xl border border-slate-800/70 bg-slate-900/90 p-5 shadow-lg shadow-slate-950/10">
              <p className="text-sm text-slate-400">Default chain from env</p>
              <p className="mt-2 text-lg font-semibold text-slate-100">
                {defaultChainLabel} ({defaultChainStatus})
              </p>
              <button
                type="button"
                onClick={connectDefaultChain}
                disabled={!isDefaultChainAvailable}
                className="mt-4 inline-flex items-center justify-center rounded-3xl bg-sky-500 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-400 disabled:cursor-not-allowed disabled:bg-slate-700"
              >
                Connect default chain
              </button>
              {!isDefaultChainAvailable && (
                <p className="mt-3 text-xs text-amber-200">
                  Install {defaultChainLabel} or unlock it to enable the default connector.
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <NetworkCard
            title="Ethereum"
            description="MetaMask support"
            status={evmAddress ? 'Connected' : 'Ready to connect'}
            address={evmAddress}
            balance={evmBalance}
            unit="ETH"
            onConnect={connectEVM}
            onRefresh={refreshEvmBalance}
            isConnecting={isEvmConnecting}
            isAvailable={isEvmAvailable}
            error={evmError}
            extensionName="MetaMask"
          />

          <NetworkCard
            title="Tron"
            description="TronLink support"
            status={tronAddress ? 'Connected' : 'Ready to connect'}
            address={tronAddress}
            balance={tronBalance}
            unit="TRX"
            onConnect={connectTron}
            onRefresh={refreshTronBalance}
            isConnecting={isTronConnecting}
            isAvailable={isTronAvailable}
            error={tronError}
            extensionName="TronLink"
          />
        </div>
      </div>
    </div>
  )
}
