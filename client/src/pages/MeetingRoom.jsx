import { useEffect, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { io } from 'socket.io-client'
import { useAuth } from '../context/AuthContext'

const ICE_SERVERS = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
const initials = (name = '') => name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()

const MeetingRoom = () => {
  const { meetingId } = useParams(); const { user } = useAuth(); const navigate = useNavigate()
  const [participants, setParticipants] = useState([]); const [isMuted, setIsMuted] = useState(false); const [isCameraOff, setIsCameraOff] = useState(false)
  const [tab, setTab] = useState('people'); const [messages, setMessages] = useState([]); const [draft, setDraft] = useState(''); const [toast, setToast] = useState(''); const [showReactions, setShowReactions] = useState(false)
  const socketRef = useRef(null); const localStreamRef = useRef(null); const myVideoRef = useRef(null); const peersRef = useRef({}); const remoteVideosRef = useRef({}); const hasCleanedRef = useRef(false)
  const notify = (message) => { setToast(message); setTimeout(() => setToast(''), 2200) }
  useEffect(() => { startCall(); return cleanup }, [])
  const startCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true }); localStreamRef.current = stream
      if (myVideoRef.current) myVideoRef.current.srcObject = stream
    } catch { notify('Camera unavailable — you can still join with chat.'); setIsCameraOff(true) }
    socketRef.current = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000')
    const socket = socketRef.current
    socket.emit('join-room', { roomId: meetingId, userId: user.id, userName: user.name })
    socket.on('existing-users', users => users.forEach(({ socketId, userName }) => createPeerConnection(socketId, userName, true)))
    socket.on('user-joined', ({ socketId, userName }) => { createPeerConnection(socketId, userName, false); setParticipants(prev => [...prev, { socketId, userName }]) })
    socket.on('offer', async ({ from, offer }) => { const pc = peersRef.current[from]; if (!pc) return; await pc.setRemoteDescription(offer); const answer = await pc.createAnswer(); await pc.setLocalDescription(answer); socket.emit('answer', { to: from, answer }) })
    socket.on('answer', async ({ from, answer }) => peersRef.current[from]?.setRemoteDescription(answer))
    socket.on('ice-candidate', ({ from, candidate }) => peersRef.current[from]?.addIceCandidate(candidate))
    socket.on('user-left', ({ socketId }) => { peersRef.current[socketId]?.close(); delete peersRef.current[socketId]; setParticipants(prev => prev.filter(p => p.socketId !== socketId)) })
    socket.on('chat-message', message => setMessages(prev => [...prev, message]))
  }
  const createPeerConnection = async (socketId, userName, shouldCreateOffer) => {
    const pc = new RTCPeerConnection(ICE_SERVERS); peersRef.current[socketId] = pc
    localStreamRef.current?.getTracks().forEach(track => pc.addTrack(track, localStreamRef.current))
    pc.ontrack = event => { setParticipants(prev => prev.some(p => p.socketId === socketId) ? prev : [...prev, { socketId, userName }]); setTimeout(() => { if (remoteVideosRef.current[socketId]) remoteVideosRef.current[socketId].srcObject = event.streams[0] }, 50) }
    pc.onicecandidate = event => event.candidate && socketRef.current?.emit('ice-candidate', { to: socketId, candidate: event.candidate })
    if (shouldCreateOffer) { const offer = await pc.createOffer(); await pc.setLocalDescription(offer); socketRef.current?.emit('offer', { to: socketId, offer }) }
  }
  const cleanup = () => { if (hasCleanedRef.current) return; hasCleanedRef.current = true; localStreamRef.current?.getTracks().forEach(t => t.stop()); Object.values(peersRef.current).forEach(pc => pc.close()); socketRef.current?.disconnect() }
  const toggleMute = () => { const t = localStreamRef.current?.getAudioTracks()[0]; if (t) { t.enabled = !t.enabled; setIsMuted(!t.enabled) } }
  const toggleCamera = () => { const t = localStreamRef.current?.getVideoTracks()[0]; if (t) { t.enabled = !t.enabled; setIsCameraOff(!t.enabled) } else notify('No camera detected') }
  const shareScreen = async () => { try { const stream = await navigator.mediaDevices.getDisplayMedia({ video: true }); const track = stream.getVideoTracks()[0]; Object.values(peersRef.current).forEach(pc => pc.getSenders().find(s => s.track?.kind === 'video')?.replaceTrack(track)); if (myVideoRef.current) myVideoRef.current.srcObject = stream; track.onended = () => notify('Screen sharing ended') } catch { } }
  const copyInvite = async () => { await navigator.clipboard?.writeText(`${window.location.origin}/meeting/${meetingId}`); notify('Meeting link copied to clipboard') }
  const sendMessage = () => { if (!draft.trim()) return; const message = { name: user.name, text: draft.trim() }; socketRef.current?.emit('chat-message', { roomId: meetingId, message }); setMessages(prev => [...prev, message]); setDraft('') }
  const leave = () => { cleanup(); navigate('/dashboard') }
  return <div className="room"><header className="room-header"><div className="brand"><span className="brand-mark">◉</span><div>Meetly<small>Room {meetingId} <span className="room-status" /></small></div></div><button className="copy-link" onClick={copyInvite}>⌁ Copy invite</button></header>
    {toast && <div className="toast">{toast}</div>}<main className="room-main"><section className="stage"><div className={`video-tile ${isCameraOff ? 'camera-off' : ''}`}>{isCameraOff && <div className="video-avatar">{initials(user?.name)}</div>}<video ref={myVideoRef} autoPlay muted playsInline /><span className="speaking">You</span><span className="tile-label">{user?.name} {isMuted ? '· muted' : ''}</span></div>{participants.map(({ socketId, userName }) => <div className="video-tile" key={socketId}><video autoPlay playsInline ref={el => { if (el) remoteVideosRef.current[socketId] = el }} /><span className="tile-label">{userName}</span></div>)}</section>
      <aside className="sidepanel"><div className="tabs"><button className={`tab ${tab === 'people' ? 'active' : ''}`} onClick={() => setTab('people')}>People ({participants.length + 1})</button><button className={`tab ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>Chat</button></div>{tab === 'people' ? <div className="panel-body"><div className="participant"><span className="mini-avatar">{initials(user?.name)}</span>{user?.name} <small>Host · You</small></div>{participants.map(p => <div className="participant" key={p.socketId}><span className="mini-avatar">{initials(p.userName)}</span>{p.userName}<small>In call</small></div>)}</div> : <><div className="panel-body">{messages.length ? messages.map((m,i) => <div className="message" key={i}><b>{m.name}</b>{m.text}</div>) : <div className="chat-empty">No messages yet.<br/>Say hello to everyone.</div>}</div><div className="chat-compose"><input value={draft} placeholder="Message everyone" onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendMessage()} /><button onClick={sendMessage}>↑</button></div></>}</aside></main>
    {showReactions && <div className="reaction-pop">{['👍','👏','🎉','❤️'].map(r => <button key={r} onClick={() => { notify(`${r} reaction sent`); setShowReactions(false) }}>{r}</button>)}</div>}<footer className="controls-bar"><button className={`round-control ${isMuted ? '' : 'active'}`} onClick={toggleMute}>{isMuted ? '◉' : '◌'}</button><button className={`round-control ${isCameraOff ? '' : 'active'}`} onClick={toggleCamera}>{isCameraOff ? '▧' : '▣'}</button><button className="round-control" onClick={shareScreen}>▱</button><button className="round-control" onClick={() => setShowReactions(!showReactions)}>☺</button><button className="round-control" onClick={() => setTab(tab === 'people' ? 'chat' : 'people')}>☰</button><button className="round-control danger" onClick={leave}>Leave</button></footer></div>
}
export default MeetingRoom
