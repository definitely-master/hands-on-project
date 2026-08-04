import { Router } from 'express'
import { z } from 'zod'
import { listUsers } from './db.js'
import { requireAuth } from './auth.js'

const router = Router()

const querySchema = z.object({
  q: z.string().trim().max(100).optional().default(''),
  page: z.coerce.number().int().min(1).optional().default(1),
  // Bounded so a crafted ?pageSize=100000 cannot pull the whole table.
  pageSize: z.coerce.number().int().min(1).max(50).optional().default(8),
})

router.get('/', requireAuth, (req, res) => {
  const parsed = querySchema.safeParse(req.query ?? {})
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid query parameters' })
  }

  const { q, page, pageSize } = parsed.data
  const { rows, total } = listUsers({ search: q, limit: pageSize, offset: (page - 1) * pageSize })

  res.json({
    users: rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      createdAt: row.created_at,
    })),
    total,
    page,
    pageSize,
    pageCount: Math.max(1, Math.ceil(total / pageSize)),
  })
})

export default router
