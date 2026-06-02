const encoder = new TextEncoder()
const decoder = new TextDecoder()

const toBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i])
  }
  return window.btoa(binary)
}

const fromBase64 = (base64) => {
  const binary = window.atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes.buffer
}

export const initSecureSession = async () => {
  if (typeof window === 'undefined' || !window.crypto?.subtle || !window.sessionStorage) {
    throw new Error('Secure session is not available in this browser environment.')
  }

  const existingKey = window.sessionStorage.getItem('walletSessionKey')

  if (existingKey) {
    return crypto.subtle.importKey(
      'jwk',
      JSON.parse(existingKey),
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    )
  }

  const key = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  )

  const exportedKey = await crypto.subtle.exportKey('jwk', key)
  window.sessionStorage.setItem('walletSessionKey', JSON.stringify(exportedKey))
  return key
}

export const encryptSessionData = async (key, payload) => {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = encoder.encode(typeof payload === 'string' ? payload : JSON.stringify(payload))
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
  return `${toBase64(iv)}:${toBase64(encrypted)}`
}

export const decryptSessionData = async (key, cipherText) => {
  const [ivBase64, dataBase64] = cipherText.split(':')
  if (!ivBase64 || !dataBase64) {
    throw new Error('Invalid encrypted session payload')
  }

  const iv = new Uint8Array(fromBase64(ivBase64))
  const data = fromBase64(dataBase64)
  const decrypted = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data)
  return decoder.decode(decrypted)
}

export const saveSecureSession = async (key, session) => {
  const encrypted = await encryptSessionData(key, session)
  window.sessionStorage.setItem('walletSession', encrypted)
}

export const loadSecureSession = async (key) => {
  const cipherText = window.sessionStorage.getItem('walletSession')
  if (!cipherText) return null
  const decrypted = await decryptSessionData(key, cipherText)
  return JSON.parse(decrypted)
}

export const clearSecureSession = () => {
  if (typeof window !== 'undefined' && window.sessionStorage) {
    window.sessionStorage.removeItem('walletSession')
    window.sessionStorage.removeItem('walletSessionKey')
  }
}
