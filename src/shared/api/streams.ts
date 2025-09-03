import { apiClient } from './client'
import type { Stream, CreateStreamRequest, ApiResponse, PaginationResponse } from '../types'

export const streamsApi = {
  async getStreams(params?: {
    page?: number
    limit?: number
    category?: string
    status?: string
    isPrivate?: boolean
  }): Promise<ApiResponse<PaginationResponse<Stream>>> {
    return apiClient.get('/streams', { params })
  },

  async getStream(streamId: string): Promise<ApiResponse<{ stream: Stream }>> {
    return apiClient.get(`/streams/${streamId}`)
  },

  async createStream(data: CreateStreamRequest): Promise<ApiResponse<{ stream: Stream }>> {
    return apiClient.post('/streams', data)
  },

  async startStream(streamId: string): Promise<ApiResponse<{ stream: Partial<Stream> }>> {
    return apiClient.put(`/streams/${streamId}/start`)
  },

  async endStream(streamId: string): Promise<ApiResponse<{ stream: Partial<Stream> }>> {
    return apiClient.put(`/streams/${streamId}/end`)
  },
}
