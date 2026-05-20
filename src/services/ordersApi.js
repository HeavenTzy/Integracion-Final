import { API_URLS, requestJson } from './smartcommerceApi'

export async function getOrders() {
  const payload = await requestJson(API_URLS.orders)

  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.items)) return payload.items

  return []
}
