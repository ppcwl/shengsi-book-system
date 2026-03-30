import express from 'express'
import cors from 'cors'
import { initializeDatabase } from './db/init.js'
import { getDb } from './db/client.js'
import { authRequired } from './middleware/auth.js'

import authRouter from './routes/auth.js'
import creaturesRouter from './routes/creatures.js'
import ledgerRouter from './routes/ledger.js'
import reincarnationRouter from './routes/reincarnation.js'
import usersRouter from './routes/users.js'
import statsRouter from './routes/stats.js'
import systemRouter from './routes/system.js'

initializeDatabase()

const app = express()

app.use(cors({ origin: 'http://localhost:5173' }))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

app.use('/api/auth', authRouter)
app.use('/api/souls', creaturesRouter)
app.use('/api/souls', ledgerRouter)
app.use('/api/reincarnation', reincarnationRouter)
app.use('/api/users', usersRouter)
app.use('/api/stats', statsRouter)
app.use('/api/system', systemRouter)
app.get('/api/roles', authRequired, (req, res) => {
  res.json(getDb().prepare('SELECT * FROM roles').all())
})

app.use((err, req, res, _next) => {
  console.error('[ERROR]', err)
  res.status(500).json({ message: '服务器内部错误', detail: err.message })
})

export default app
