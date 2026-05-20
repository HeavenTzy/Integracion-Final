import { useEffect, useRef, useState } from 'react'
import { Bot, Send, User } from 'lucide-react'
import { sendChatMessage } from '../../services/assistantApi'

const WELCOME_MESSAGE = {
  role: 'assistant',
  content:
    'Hola. Soy el asistente administrativo de BookFlow. Puedo ayudarte con inventario, catalogo, pedidos y estado general del backend.',
}

const MAX_MESSAGE_LENGTH = 520

const QUICK_PROMPTS = [
  'Dame un resumen operativo',
  'Que pedidos estan pendientes?',
  'Como esta el inventario?',
  'Revisa el catalogo publicado',
]

export default function ChatAssistant() {
  const [messages, setMessages] = useState([WELCOME_MESSAGE])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function handleSend(value = input) {
    const text = value.trim()
    if (!text || loading) return
    if (text.length > MAX_MESSAGE_LENGTH) {
      setError(`Tu consulta supera ${MAX_MESSAGE_LENGTH} caracteres. Hazla un poco mas concreta.`)
      return
    }

    const userMessage = { role: 'user', content: text }
    const nextMessages = [...messages, userMessage]

    setMessages(nextMessages)
    setInput('')
    setLoading(true)
    setError('')

    try {
      const history = nextMessages
        .slice(1, -1)
        .slice(-8)
        .map(({ role, content }) => ({ role, content }))
      const reply = await sendChatMessage(text, history)
      setMessages((current) => [...current, { role: 'assistant', content: reply }])
    } catch (currentError) {
      setError(currentError.message || 'No se pudo conectar con el asistente.')
    } finally {
      setLoading(false)
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="chat-header-icon">
          <Bot size={20} />
        </div>
        <div>
          <p className="chat-header-title">BookFlow Admin Assistant</p>
          <p className="chat-header-sub">Conectado a smartcommerce-microservices</p>
        </div>
        <span className="chat-status-dot" title="Backend conectado" />
      </div>

      <div className="chat-messages">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`chat-bubble-wrap ${message.role === 'user' ? 'chat-bubble-wrap--user' : ''}`}
          >
            {message.role === 'assistant' ? (
              <div className="chat-avatar">
                <Bot size={16} />
              </div>
            ) : null}
            <div
              className={`chat-bubble ${
                message.role === 'user' ? 'chat-bubble--user' : 'chat-bubble--assistant'
              }`}
            >
              {message.content}
            </div>
            {message.role === 'user' ? (
              <div className="chat-avatar chat-avatar--user">
                <User size={16} />
              </div>
            ) : null}
          </div>
        ))}

        {loading ? (
          <div className="chat-bubble-wrap">
            <div className="chat-avatar">
              <Bot size={16} />
            </div>
            <div className="chat-bubble chat-bubble--assistant chat-bubble--typing">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        ) : null}

        {error ? <div className="chat-error">{error}</div> : null}

        <div ref={bottomRef} />
      </div>

      <div className="chat-quick-actions" aria-label="Consultas rapidas">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="chat-chip"
            onClick={() => handleSend(prompt)}
            disabled={loading}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="chat-input-bar">
        <div className="chat-input-wrap">
          <textarea
            className="chat-input"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Pregunta por stock, catalogo o pedidos..."
            rows={2}
            maxLength={MAX_MESSAGE_LENGTH}
            disabled={loading}
          />
          <span className="chat-input-meta">
            {input.length}/{MAX_MESSAGE_LENGTH}
          </span>
        </div>
        <button
          className="chat-send-btn"
          type="button"
          onClick={handleSend}
          disabled={loading || !input.trim()}
          title="Enviar"
        >
          <Send size={17} />
        </button>
      </div>
    </div>
  )
}
