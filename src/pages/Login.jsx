import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Eye, EyeOff, Ellipsis, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import '../styles/login.css'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@bookflow.co')
  const [password, setPassword] = useState('admin123')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin() {
    setLoading(true)
    setError('')

    try {
      const ok = await login(email.trim(), password)
      if (!ok) {
        setError('Credenciales invalidas')
        return
      }
      navigate('/dashboard', { replace: true })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-screen">
      <div className="login-shell">
        <aside className="login-left">
          <div className="login-brand">
            <div className="login-brand-icon">
              <BookOpen size={17} strokeWidth={2.2} />
            </div>
            <div>
              <p className="login-brand-title">BookFlow AI Commerce</p>
              <p className="login-brand-subtitle">Panel administrativo</p>
            </div>
          </div>

          <div className="login-quote-wrap">
            <p className="login-quote-mark">"</p>
            <p className="login-quote">
              Un lector vive mil vidas antes de morir. El que nunca lee, solo vive una.
            </p>
            <p className="login-quote-author">- George R.R. Martin</p>
          </div>

          <div className="login-left-dots">
            <span className="login-left-dot login-left-dot--active" />
            <span className="login-left-dot" />
            <span className="login-left-dot" />
          </div>
        </aside>

        <section className="login-right">
          <button className="login-menu-btn" type="button" aria-label="menu">
            <Ellipsis size={18} />
          </button>

          <p className="login-kicker">Acceso restringido</p>
          <h1 className="login-heading">Bienvenido al módulo administrador</h1>
          <p className="login-subheading">Ingresa tus credenciales para continuar</p>

          <label className="login-field">
            <span>Correo electronico</span>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              className="login-input"
            />
          </label>

          <label className="login-field">
            <span>Contrasena</span>
            <div className="login-password-wrap">
              <input
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                type={showPassword ? 'text' : 'password'}
                className="login-input login-input--password"
              />
              <button
                className="login-eye-btn"
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label="mostrar contrasena"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </label>

          <div className="login-row">
            <label className="login-remember">
              <input
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                type="checkbox"
              />
              <span>Recordarme</span>
            </label>
            <a className="login-forgot" href="#">
              Olvidaste tu contrasena?
            </a>
          </div>

          {error ? <div className="login-error">{error}</div> : null}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="login-submit"
          >
            <span className="login-submit-dot">
              <ArrowRight size={14} />
            </span>
          </button>

          <p className="login-footer">Panel v1.0 - BookFlow IA Commerce 2026</p>
        </section>
      </div>
    </div>
  )
}
