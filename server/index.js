import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { createServer } from 'http'
import { Server } from 'socket.io'
import connectDB from './config/db.js'
import authRoutes from './routes/auth.js'
import meetingRoutes from './routes/meeting.js'

dotenv.config()
connectDB()

const app = express()
const httpServer = createServer(app)

const io = new Server(httpServer, {
  cors: {
    origin: 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

app.use(cors())
app.use(express.json())

app.use('/api/auth', authRoutes)
app.use('/api/meetings', meetingRoutes)

app.get('/', (req, res) => {
  res.json({ message: 'Server is running!' })
})

// ─── Socket.IO signaling ─────────────────────────────────
const rooms = {}  // tracks who is in each room

io.on('connection', (socket) => {
  console.log('User connected:', socket.id)

  // User joins a meeting room
  socket.on('join-room', ({ roomId, userId, userName }) => {
    socket.join(roomId)

    if (!rooms[roomId]) rooms[roomId] = []
    rooms[roomId].push({ socketId: socket.id, userId, userName })

    // Tell everyone else in the room that this user joined
    socket.to(roomId).emit('user-joined', {
      socketId: socket.id,
      userId,
      userName,
    })

    // Send this user the list of people already in the room
    const otherUsers = rooms[roomId].filter(u => u.socketId !== socket.id)
    socket.emit('existing-users', otherUsers)

    console.log(`${userName} joined room ${roomId}`)
  })

  // WebRTC signaling — offer
  socket.on('offer', ({ to, offer }) => {
    socket.to(to).emit('offer', { from: socket.id, offer })
  })

  // WebRTC signaling — answer
  socket.on('answer', ({ to, answer }) => {
    socket.to(to).emit('answer', { from: socket.id, answer })
  })

  // WebRTC signaling — ICE candidates
  socket.on('ice-candidate', ({ to, candidate }) => {
    socket.to(to).emit('ice-candidate', { from: socket.id, candidate })
  })

  socket.on('chat-message', ({ roomId, message }) => {
    socket.to(roomId).emit('chat-message', message)
  })

  // User leaves
  socket.on('disconnect', () => {
    for (const roomId in rooms) {
      const before = rooms[roomId].length
      rooms[roomId] = rooms[roomId].filter(u => u.socketId !== socket.id)
      if (rooms[roomId].length < before) {
        socket.to(roomId).emit('user-left', { socketId: socket.id })
        console.log(`User ${socket.id} left room ${roomId}`)
      }
      if (rooms[roomId].length === 0) delete rooms[roomId]
    }
  })
})

httpServer.listen(5000, () => {
  console.log('Server running on port 5000')
})
