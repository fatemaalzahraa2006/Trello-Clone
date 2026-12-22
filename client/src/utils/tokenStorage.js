// remember me feature: if the user checks "remember me", the token will be stored in localStorage, otherwise it will be stored in sessionStorage. This way, the token will persist across sessions if "remember me" is checked, and will be cleared when the browser is closed if it's not checked.
const KEY = 'token'

export function getToken() {
  return localStorage.getItem(KEY) || sessionStorage.getItem(KEY)
}

export function saveToken(token, remember) {
  clearToken()
  ;(remember ? localStorage : sessionStorage).setItem(KEY, token)
}

export function clearToken() {
  localStorage.removeItem(KEY)
  sessionStorage.removeItem(KEY)
}