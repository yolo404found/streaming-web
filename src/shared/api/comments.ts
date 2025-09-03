import { apiClient } from './client'
import type { Comment, ApiResponse, PaginationResponse } from '../types'

export const commentsApi = {
  async getStreamComments(
    streamId: string,
    params?: { page?: number; limit?: number }
  ): Promise<ApiResponse<PaginationResponse<Comment>>> {
    return apiClient.get(`/streams/${streamId}/comments`, { params })
  },

  async addComment(
    streamId: string,
    data: { message: string; parentCommentId?: string }
  ): Promise<ApiResponse<{ comment: Comment }>> {
    return apiClient.post(`/streams/${streamId}/comments`, data)
  },

  async updateComment(
    streamId: string,
    commentId: string,
    data: { message: string }
  ): Promise<ApiResponse<{ comment: Comment }>> {
    return apiClient.put(`/streams/${streamId}/comments/${commentId}`, data)
  },

  async deleteComment(
    streamId: string,
    commentId: string
  ): Promise<ApiResponse<void>> {
    return apiClient.delete(`/streams/${streamId}/comments/${commentId}`)
  },

  async toggleCommentLike(
    streamId: string,
    commentId: string
  ): Promise<ApiResponse<{ liked: boolean; likeCount: number }>> {
    return apiClient.post(`/streams/${streamId}/comments/${commentId}/like`)
  },
}
