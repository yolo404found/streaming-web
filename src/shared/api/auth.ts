import { apiClient } from './client'
import type { User, LoginRequest, RegisterRequest, ApiResponse } from '../types'

export const authApi = {
  async login(credentials: LoginRequest): Promise<ApiResponse<{ user: User; token: string }>> {
    return apiClient.post('/auth/login', credentials)
  },

  async register(userData: RegisterRequest): Promise<ApiResponse<{ user: User; token: string }>> {
    return apiClient.post('/auth/register', userData)
  },

  async getProfile(): Promise<User> {
    const response = await apiClient.get<ApiResponse<{ user: User }>>('/auth/profile')
    return response.data!.user
  },

  async updateProfile(data: Partial<User>): Promise<ApiResponse<{ user: User }>> {
    return apiClient.put('/auth/profile', data)
  },

  async changePassword(data: { currentPassword: string; newPassword: string }): Promise<ApiResponse<void>> {
    return apiClient.put('/auth/change-password', data)
  },

  async refreshToken(): Promise<ApiResponse<{ token: string }>> {
    return apiClient.post('/auth/refresh-token')
  },
}
