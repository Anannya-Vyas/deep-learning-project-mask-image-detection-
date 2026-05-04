import express from 'express'
import cors from 'cors'
import { buddyRouter } from './routes/buddy.js'
import { notificationRouter } from './routes/notifications.js'

const app = express()
app.use(cors())
app.use(express.json())

app.use('/buddy', buddyRouter)
app.use('/notify', notificationRouter)

app.get('/health', (_req, res) => res.json({ status: 'ok' }))

const PORT = process.env.PORT ?? 3001
app.listen(PORT, () => console.log(`NUDGE social backend running on :${PORT}`))
