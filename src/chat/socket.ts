import { io } from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import { API_URL, getToken } from '../lib/api'

let socket: Socket | null = null
let socketToken: string | null = null

// Lazily create a single shared socket connection. It carries the login it was
// opened with, so signing in with another account replaces it.
export function getSocket(): Socket {
  const token = getToken()
  if (!socket || token !== socketToken) {
    socket?.disconnect()
    socketToken = token
    socket = io(API_URL, {
      transports: ['websocket'],
      auth: { token },
    })
  }
  return socket
}
