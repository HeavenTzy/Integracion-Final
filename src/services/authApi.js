import { API_URLS, requestJson } from './smartcommerceApi'

export async function loginAdmin(email, password) {
  return requestJson(`${API_URLS.auth}/login`, {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function getAuthUsers() {
  return requestJson(`${API_URLS.auth}/users`)
}
