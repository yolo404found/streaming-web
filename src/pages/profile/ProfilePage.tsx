import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  Box,
  Card,
  CardContent,
  TextField,
  Button,
  Typography,
  Avatar,
  Grid,
  Divider,
  Alert,
  CircularProgress,
  Chip,
} from '@mui/material'
import { useMutation, useQuery } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import { updateProfileSchema, type UpdateProfileFormData } from '@/shared/validation/schemas'
import { authApi } from '@/shared/api/auth'
import { useAuthStore } from '@/shared/store/auth'

export const ProfilePage = () => {
  const { user, setUser } = useAuthStore()
  const [error, setError] = useState<string>('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      displayName: user?.displayName || '',
      bio: user?.bio || '',
      avatarUrl: user?.avatarUrl || '',
      coverImageUrl: user?.coverImageUrl || '',
    },
  })

  const updateProfileMutation = useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: (response) => {
      if (response.success && response.data) {
        setUser(response.data.user)
        toast.success('Profile updated successfully!')
        reset({
          displayName: response.data.user.displayName,
          bio: response.data.user.bio,
          avatarUrl: response.data.user.avatarUrl,
          coverImageUrl: response.data.user.coverImageUrl,
        })
      }
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to update profile'
      setError(message)
      toast.error(message)
    },
  })

  const onSubmit = (data: UpdateProfileFormData) => {
    setError('')
    updateProfileMutation.mutate(data)
  }

  if (!user) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Profile
      </Typography>

      <Grid container spacing={3}>
        {/* Profile Info Card */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent sx={{ textAlign: 'center', p: 3 }}>
              <Avatar
                src={user.avatarUrl}
                sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
              >
                {user.displayName.charAt(0)}
              </Avatar>
              <Typography variant="h5" gutterBottom>
                {user.displayName}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                @{user.username}
              </Typography>
              {user.isVerified && (
                <Chip label="Verified" color="primary" size="small" sx={{ mb: 2 }} />
              )}
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {user.bio}
              </Typography>
              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="h6" color="primary">
                    {user.followersCount}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Followers
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="h6" color="primary">
                    {user.followingCount}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Following
                  </Typography>
                </Grid>
              </Grid>
              <Divider sx={{ my: 2 }} />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="h6" color="primary">
                    {user.totalStreams}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Streams
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="h6" color="primary">
                    {Math.floor(user.totalStreamTime / 3600)}h
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Stream Time
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Edit Profile Form */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Edit Profile
              </Typography>

              {error && (
                <Alert severity="error" sx={{ mb: 2 }}>
                  {error}
                </Alert>
              )}

              <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
                <TextField
                  {...register('displayName')}
                  fullWidth
                  label="Display Name"
                  error={!!errors.displayName}
                  helperText={errors.displayName?.message}
                  sx={{ mb: 2 }}
                />

                <TextField
                  {...register('bio')}
                  fullWidth
                  label="Bio"
                  multiline
                  rows={4}
                  error={!!errors.bio}
                  helperText={errors.bio?.message}
                  sx={{ mb: 2 }}
                />

                <TextField
                  {...register('avatarUrl')}
                  fullWidth
                  label="Avatar URL"
                  error={!!errors.avatarUrl}
                  helperText={errors.avatarUrl?.message}
                  sx={{ mb: 2 }}
                />

                <TextField
                  {...register('coverImageUrl')}
                  fullWidth
                  label="Cover Image URL"
                  error={!!errors.coverImageUrl}
                  helperText={errors.coverImageUrl?.message}
                  sx={{ mb: 3 }}
                />

                <Button
                  type="submit"
                  variant="contained"
                  disabled={updateProfileMutation.isPending}
                >
                  {updateProfileMutation.isPending ? (
                    <CircularProgress size={24} color="inherit" />
                  ) : (
                    'Update Profile'
                  )}
                </Button>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
