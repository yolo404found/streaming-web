import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(20, 'Username must be less than 20 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  displayName: z.string().min(1, 'Display name is required').max(50, 'Display name must be less than 50 characters'),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
})

export const createStreamSchema = z.object({
  title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
  description: z.string().max(1000, 'Description must be less than 1000 characters').optional(),
  category: z.enum(['gaming', 'music', 'sports', 'education', 'talk_show', 'cooking', 'art', 'technology', 'other'], {
    errorMap: () => ({ message: 'Please select a valid category' })
  }),
  tags: z.string().max(200, 'Tags must be less than 200 characters').optional(),
  isPublic: z.boolean().default(true),
  allowComments: z.boolean().default(true),
  allowChat: z.boolean().default(true),
  recordStream: z.boolean().default(false),
  quality: z.enum(['480p', '720p', '1080p']).default('720p'),
  bitrate: z.number().min(1000).max(50000).default(10000),
  scheduledStartTime: z.string().optional().or(z.literal('')),
}).transform((data) => ({
  title: data.title,
  description: data.description,
  category: data.category,
  tags: data.tags ? data.tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0) : [],
  scheduledStartTime: data.scheduledStartTime || undefined,
  settings: {
    isPublic: data.isPublic,
    allowComments: data.allowComments,
    allowChat: data.allowChat,
    recordStream: data.recordStream,
    quality: data.quality,
    bitrate: data.bitrate,
  },
}))

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
})

export const updateProfileSchema = z.object({
  displayName: z.string().min(1, 'Display name is required').max(50, 'Display name must be less than 50 characters'),
  bio: z.string().max(500, 'Bio must be less than 500 characters').optional(),
  avatarUrl: z.string().url('Invalid URL').optional(),
  coverImageUrl: z.string().url('Invalid URL').optional(),
})

export const commentSchema = z.object({
  message: z.string().min(1, 'Message is required').max(500, 'Message must be less than 500 characters'),
  parentCommentId: z.string().optional(),
})

export const messageSchema = z.object({
  content: z.string().min(1, 'Message is required').max(1000, 'Message must be less than 1000 characters'),
  type: z.enum(['text', 'image', 'file']).default('text'),
  replyToMessageId: z.string().optional(),
})

export type LoginFormData = z.infer<typeof loginSchema>
export type RegisterFormData = z.infer<typeof registerSchema>
export type CreateStreamFormData = z.infer<typeof createStreamSchema>
export type ChangePasswordFormData = z.infer<typeof changePasswordSchema>
export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>
export type CommentFormData = z.infer<typeof commentSchema>
export type MessageFormData = z.infer<typeof messageSchema>
