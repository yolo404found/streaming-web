import { apiClient } from './client'
import type { Message, Conversation, ApiResponse, PaginationResponse } from '../types'

export const chatApi = {
  async sendMessage(data: {
    receiverId: string
    content: string
    type: 'text' | 'image' | 'file'
    replyToMessageId?: string
  }): Promise<ApiResponse<{ message: Message; conversationId: string }>> {
    return apiClient.post('/chat/messages', data)
  },

  async getConversations(params?: {
    page?: number
    limit?: number
  }): Promise<ApiResponse<PaginationResponse<Conversation>>> {
    return apiClient.get('/chat/conversations', { params })
  },

  async getConversationMessages(
    conversationId: string,
    params?: { page?: number; limit?: number }
  ): Promise<ApiResponse<PaginationResponse<Message>>> {
    return apiClient.get(`/chat/conversations/${conversationId}/messages`, { params })
  },
}
