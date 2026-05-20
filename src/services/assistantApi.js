import { API_URLS, requestJson } from './smartcommerceApi'

export async function sendChatMessage(message, history = []) {
  const payload = await requestJson(API_URLS.assistant, {
    method: 'POST',
    body: JSON.stringify({ message, history }),
  })

  return payload.reply || 'No recibi una respuesta del asistente.'
}
