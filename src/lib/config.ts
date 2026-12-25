// Backend adresi: VITE_API_URL ile değiştirilebilir (bkz. .env.example)
export const API_URL = (import.meta.env.VITE_API_URL || 'https://chat.tarikatasoy.com').replace(/\/+$/, '')
