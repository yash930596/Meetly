import express from 'express'
import { v4 as uuidv4 } from 'uuid'
import Meeting from '../models/Meeting.js'
import protect from '../middleware/auth.js'

const router = express.Router()

// ─── Create a new meeting ────────────────────────────────
router.post('/create', protect, async (req, res) => {
  try {
    const meetingId = uuidv4().substring(0, 8)  // short 8-char ID like "a1b2c3d4"

    const meeting = await Meeting.create({
      meetingId,
      host: req.user.id,
      participants: [req.user.id],
    })

    res.status(201).json({ meetingId: meeting.meetingId })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

// ─── Validate a meeting ID before joining ───────────────
router.get('/validate/:meetingId', protect, async (req, res) => {
  try {
    const meeting = await Meeting.findOne({
      meetingId: req.params.meetingId,
      isActive: true,
    })

    if (!meeting) {
      return res.status(404).json({ message: 'Meeting not found or has ended' })
    }

    res.json({ valid: true, meetingId: meeting.meetingId })
  } catch (error) {
    res.status(500).json({ message: error.message })
  }
})

export default router