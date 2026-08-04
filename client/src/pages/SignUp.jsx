import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext.jsx'
import { ApiError } from '../api'
import Field from '../components/Field.jsx'

// Mirrors the server's rules so the user gets feedback before a round trip.
// The server still validates — this is convenience, not enforcement.
function validate({ name, email, password, confirm }) {
  const errors = {}
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters'
  if (!/^\S+@\S+\.\S+$/.test(email.trim())) errors.email = 'Enter a valid email address'
  if (password.length < 8) errors.password = 'Password must be at least 8 characters'
  else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password))
    errors.password = 'Password must contain a letter and a number'
  if (confirm !== password) errors.confirm = 'Passwords do not match'
  return errors
}

export default function SignUp() {
  const { signUp } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const update = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setFormError('')

    const clientErrors = validate(values)
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors)
      return
    }

    setSubmitting(true)
    setErrors({})
    try {
      await signUp({ name: values.name, email: values.email, password: values.password })
      navigate('/', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields || {})
        setFormError(err.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit} noValidate>
        <h1>Create account</h1>
        <p className="subtitle">It only takes a moment to get started.</p>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <Field
          label="Name"
          name="name"
          autoComplete="name"
          placeholder="Ada Lovelace"
          value={values.name}
          onChange={update('name')}
          error={errors.name}
          required
        />

        <Field
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={values.email}
          onChange={update('email')}
          error={errors.email}
          required
        />

        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={values.password}
          onChange={update('password')}
          error={errors.password}
          hint="Use 8+ characters with a letter and a number."
          required
        />

        <Field
          label="Confirm password"
          type="password"
          name="confirm"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={values.confirm}
          onChange={update('confirm')}
          error={errors.confirm}
          required
        />

        <button className="primary" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="switch">
          Already have an account? <Link to="/signin">Sign in</Link>
        </p>
      </form>
    </main>
  )
}
