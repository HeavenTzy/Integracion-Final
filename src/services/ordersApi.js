import { API_URLS, requestJson } from './smartcommerceApi'

export async function getOrders() {
  const payload = await requestJson(API_URLS.orders)

  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload?.items)) return payload.items

  return []
}

export async function updateOrderStatus(orderId, status) {
  return requestJson(`${API_URLS.orders}/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({
      status,
      changed_by: 'admin',
      reason: `Cambio manual a ${status}`,
    }),
  })
}
