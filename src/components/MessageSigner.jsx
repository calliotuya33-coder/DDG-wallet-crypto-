import { useState } from 'react'
import { loadWalletFromPassword, signTypedData } from '../utils/wallet'

export default function MessageSigner({ keystorePassword, setError }) {
  const [message, setMessage] = useState('')
  const [signature, setSignature] = useState(null)

  const handleSign = async () => {
    try {
      if (!keystorePassword) { setError('Enter keystore password'); return }
      const wallet = await loadWalletFromPassword(keystorePassword)
      // Using simple personal_sign fallback
      const sig = await wallet.signMessage(message)
      setSignature(sig)
      setError(null)
    } catch (err) {
      console.error(err)
      setError('Failed to sign message')
    }
  }

  return (
    <div>
      <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Message to sign" className="w-full rounded-lg bg-slate-800 px-3 py-2 text-slate-200" />
      <button onClick={handleSign} className="mt-2 rounded-2xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-slate-100">Sign Message</button>
      {signature && <pre className="mt-2 text-xs break-words">{signature}</pre>}
    </div>
  )
}
