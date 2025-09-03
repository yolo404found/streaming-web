export interface User {
  id: string
  email: string
  username: string
  displayName: string
  bio?: string
  role: 'user' | 'admin' | 'moderator'
  isVerified: boolean
  isActive: boolean
  avatarUrl?: string
  coverImageUrl?: string
  followersCount: number
  followingCount: number
  totalStreams: number
  totalStreamTime: number
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface Stream {
  id: string
  channelName: string
  title: string
  description?: string
  status: 'scheduled' | 'live' | 'ended'
  thumbnailUrl?: string
  streamKey?: string
  viewerCount: number
  likeCount: number
  commentCount: number
  category: string
  tags: string[]
  scheduledStartTime?: string
  actualStartTime?: string
  endTime?: string
  duration?: number
  settings: {
    bitrate: number
    quality: string
    isPublic: boolean
    allowChat: boolean
    recordStream: boolean
    allowComments: boolean
  }
  analytics: Record<string, any>
  createdAt: string
  updatedAt: string
  streamerId: string
  streamer?: User
}

export interface Comment {
  id: string
  message: string
  type: 'comment' | 'reply'
  isEdited: boolean
  isDeleted: boolean
  likeCount: number
  replyCount: number
  reportCount: number
  createdAt: string
  updatedAt: string
  userId: string
  streamId: string
  parentCommentId?: string
  user?: User
  replies?: Comment[]
}

export interface Message {
  id: string
  content: string
  type: 'text' | 'image' | 'file'
  status: 'sent' | 'delivered' | 'read'
  isEdited: boolean
  isDeleted: boolean
  createdAt: string
  updatedAt: string
  senderId: string
  receiverId: string
  conversationId: string
  replyToMessageId?: string
  sender?: User
  receiver?: User
}

export interface Conversation {
  id: string
  type: 'direct' | 'group'
  status: 'active' | 'archived'
  otherUser?: User
  lastMessage?: string
  lastMessageAt?: string
  unreadCount: number
  isPinned: boolean
  isMuted: boolean
  isArchived: boolean
}

export interface ApiResponse<T> {
  success: boolean
  message?: string
  data?: T
  error?: string
}

export interface PaginationResponse<T> {
  data: T[]
  pagination: {
    page: number
    limit: number
    total: number
    pages: number
  }
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  username: string
  password: string
  displayName: string
  bio?: string
}

export interface CreateStreamRequest {
  title: string
  description?: string
  category: string
  tags?: string
  isPrivate: boolean
  isAgeRestricted: boolean
  scheduledStartTime?: string
}

export interface AgoraTokenRequest {
  channelName: string
  uid: string
  role: 'publisher' | 'subscriber'
}

export interface AgoraTokenResponse {
  token: string
  appId: string
  channelName: string
  uid: string
  role: string
  expirationTime: number
}
