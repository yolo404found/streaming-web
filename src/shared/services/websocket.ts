import { io, Socket } from 'socket.io-client'

class WebSocketService {
  private socket: Socket | null = null
  private token: string | null = null

  connect(token: string) {
    if (this.socket?.connected) {
      return this.socket
    }

    this.token = token
    this.socket = io('http://localhost:3000', {
      auth: {
        token,
      },
    })

    this.socket.on('connect', () => {
      console.log('Connected to WebSocket server')
    })

    this.socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server')
    })

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error)
    })

    return this.socket
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
    }
  }

  getSocket() {
    return this.socket
  }

  // Stream events
  joinStream(streamId: string) {
    this.socket?.emit('stream:join', { streamId })
  }

  leaveStream(streamId: string) {
    this.socket?.emit('stream:leave', { streamId })
  }

  onStreamUserJoined(callback: (data: any) => void) {
    this.socket?.on('stream:userJoined', callback)
  }

  onStreamUserLeft(callback: (data: any) => void) {
    this.socket?.on('stream:userLeft', callback)
  }

  // Comment events
  onNewComment(callback: (data: any) => void) {
    this.socket?.on('comment:new', callback)
  }

  onCommentError(callback: (data: any) => void) {
    this.socket?.on('comment:error', callback)
  }

  // Chat events
  joinChat(conversationId: string) {
    this.socket?.emit('chat:join', { conversationId })
  }

  leaveChat(conversationId: string) {
    this.socket?.emit('chat:leave', { conversationId })
  }

  onNewMessage(callback: (data: any) => void) {
    this.socket?.on('chat:newMessage', callback)
  }

  onMessageSent(callback: (data: any) => void) {
    this.socket?.on('chat:messageSent', callback)
  }

  onUserTyping(callback: (data: any) => void) {
    this.socket?.on('chat:userTyping', callback)
  }

  // Remove listeners
  removeAllListeners() {
    this.socket?.removeAllListeners()
  }
}

export const websocketService = new WebSocketService()
