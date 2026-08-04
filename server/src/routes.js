import { Router } from 'express'
import bcrypt from 'bcryptjs'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { createUser, findUserByEmail, findUserById } from './db.js'
import { signToken, setAuthCookie, clearAuthCookie, requireAuth } from './auth.js'

const router = Router()

// Brute-force guard on the credential endpoints only; /me is called on every page load.
const credentialLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please try again in a few minutes.' },
})

const signupSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(200)
    .regex(/[a-zA-Z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
})

const signinSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

// Turns a ZodError into { field: message } so the client can render inline errors.
function fieldErrors(error) {
  const out = {}
  for (const issue of error.issues) {
    const key = issue.path[0]
    if (key && !out[key]) out[key] = issue.message
  }
  return out
}

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, createdAt: row.created_at }
}

router.post('/signup', credentialLimiter, async (req, res, next) => {
  const parsed = signupSchema.safeParse(req.body ?? {})
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please fix the errors below', fields: fieldErrors(parsed.error) })
  }

  const { name, email, password } = parsed.data
  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const user = createUser({ name, email, passwordHash })
    setAuthCookie(res, signToken(user))
    res.status(201).json({ user: publicUser(user) })
  } catch (err) {
    if (String(err.message).includes('UNIQUE constraint failed')) {
      return res
        .status(409)
        .json({ error: 'That email is already registered', fields: { email: 'That email is already registered' } })
    }
    next(err)
  }
})

router.post('/signin', credentialLimiter, async (req, res, next) => {
  const parsed = signinSchema.safeParse(req.body ?? {})
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please fix the errors below', fields: fieldErrors(parsed.error) })
  }

  const { email, password } = parsed.data
  try {
    const user = findUserByEmail(email)
    // Hash against a dummy value when the user is missing so the response time
    // does not reveal whether an email is registered.
    const hash = user?.password_hash ?? '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidinv'
    const ok = await bcrypt.compare(password, hash)

    if (!user || !ok) {
      return res.status(401).json({ error: 'Incorrect email or password' })
    }

    setAuthCookie(res, signToken(user))
    res.json({ user: publicUser(user) })
  } catch (err) {
    next(err)
  }
})

router.post('/signout', (req, res) => {
  clearAuthCookie(res)
  res.json({ ok: true })
})

router.get('/me', requireAuth, (req, res) => {
  const user = findUserById(req.userId)
  if (!user) {
    clearAuthCookie(res)
    return res.status(401).json({ error: 'Not authenticated' })
  }
  res.json({ user: publicUser(user) })
})

export default router
