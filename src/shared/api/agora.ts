import { apiClient } from './client'
import type { AgoraTokenRequest, AgoraTokenResponse, ApiResponse } from '../types'

export const agoraApi = {
  async generateToken(data: AgoraTokenRequest): Promise<ApiResponse<AgoraTokenResponse>> {
    return apiClient.post('/agora/token', data)
  },
}
