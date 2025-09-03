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
  FormControl,
  FormLabel,
  FormControlLabel,
  Switch,
  Grid,
  Alert,
  CircularProgress,
  MenuItem,
} from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { useMutation } from '@tanstack/react-query'
import toast from 'react-hot-toast'

import { createStreamSchema, type CreateStreamFormData } from '@/shared/validation/schemas'
import { streamsApi } from '@/shared/api/streams'

const categories = [
  { value: 'gaming', label: 'Gaming' },
  { value: 'music', label: 'Music' },
  { value: 'sports', label: 'Sports' },
  { value: 'education', label: 'Education' },
  { value: 'talk_show', label: 'Talk Show' },
  { value: 'cooking', label: 'Cooking' },
  { value: 'art', label: 'Art' },
  { value: 'technology', label: 'Technology' },
  { value: 'other', label: 'Other' },
]

export const CreateStreamPage = () => {
  const navigate = useNavigate()
  const [error, setError] = useState<string>('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<CreateStreamFormData>({
    resolver: zodResolver(createStreamSchema),
    defaultValues: {
      isPublic: true,
      allowComments: true,
      allowChat: true,
      recordStream: false,
      quality: '720p',
      bitrate: 10000,
    },
  })

  const isPublic = watch('isPublic')
  const allowComments = watch('allowComments')
  const allowChat = watch('allowChat')
  const recordStream = watch('recordStream')

  const createStreamMutation = useMutation({
    mutationFn: streamsApi.createStream,
    onSuccess: (response) => {
      if (response.success && response.data) {
        toast.success('Stream created successfully!')
        navigate(`/stream/${response.data.stream.id}`)
      }
    },
    onError: (error: any) => {
      const message = error.response?.data?.message || 'Failed to create stream'
      setError(message)
      toast.error(message)
    },
  })

  const onSubmit = (data: CreateStreamFormData) => {
    setError('')
    createStreamMutation.mutate(data)
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Create New Stream
      </Typography>

      <Card sx={{ maxWidth: 800 }}>
        <CardContent>
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <Box component="form" onSubmit={handleSubmit(onSubmit)} noValidate>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <TextField
                  {...register('title')}
                  fullWidth
                  label="Stream Title"
                  placeholder="Enter an engaging title for your stream"
                  error={!!errors.title}
                  helperText={errors.title?.message}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  {...register('description')}
                  fullWidth
                  label="Description"
                  multiline
                  rows={4}
                  placeholder="Describe what your stream is about..."
                  error={!!errors.description}
                  helperText={errors.description?.message}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth error={!!errors.category}>
                  <TextField
                    {...register('category')}
                    select
                    label="Category"
                    error={!!errors.category}
                    helperText={errors.category?.message}
                  >
                    {categories.map((category) => (
                      <MenuItem key={category.value} value={category.value}>
                        {category.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  {...register('tags')}
                  fullWidth
                  label="Tags"
                  placeholder="gaming, live, entertainment"
                  helperText="Separate tags with commas"
                  error={!!errors.tags}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  {...register('scheduledStartTime')}
                  fullWidth
                  label="Scheduled Start Time"
                  type="datetime-local"
                  InputLabelProps={{
                    shrink: true,
                  }}
                  helperText="Leave empty to start immediately"
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth>
                  <TextField
                    {...register('quality')}
                    select
                    label="Stream Quality"
                    error={!!errors.quality}
                    helperText={errors.quality?.message}
                  >
                    <MenuItem value="480p">480p</MenuItem>
                    <MenuItem value="720p">720p</MenuItem>
                    <MenuItem value="1080p">1080p</MenuItem>
                  </TextField>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  {...register('bitrate', { valueAsNumber: true })}
                  fullWidth
                  label="Bitrate (kbps)"
                  type="number"
                  inputProps={{ min: 1000, max: 50000 }}
                  error={!!errors.bitrate}
                  helperText={errors.bitrate?.message}
                />
              </Grid>

              <Grid item xs={12}>
                <FormControl component="fieldset">
                  <FormLabel component="legend">Stream Settings</FormLabel>
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, mt: 1 }}>
                    <FormControlLabel
                      control={<Switch {...register('isPublic')} />}
                      label="Public Stream"
                    />
                    <FormControlLabel
                      control={<Switch {...register('allowComments')} />}
                      label="Allow Comments"
                    />
                    <FormControlLabel
                      control={<Switch {...register('allowChat')} />}
                      label="Allow Chat"
                    />
                    <FormControlLabel
                      control={<Switch {...register('recordStream')} />}
                      label="Record Stream"
                    />
                  </Box>
                </FormControl>
              </Grid>

              {!isPublic && (
                <Grid item xs={12}>
                  <Alert severity="info">
                    Private streams are only visible to users you invite.
                  </Alert>
                </Grid>
              )}

              {!allowComments && (
                <Grid item xs={12}>
                  <Alert severity="info">
                    Comments are disabled for this stream.
                  </Alert>
                </Grid>
              )}

              {!allowChat && (
                <Grid item xs={12}>
                  <Alert severity="info">
                    Chat is disabled for this stream.
                  </Alert>
                </Grid>
              )}

              {recordStream && (
                <Grid item xs={12}>
                  <Alert severity="info">
                    This stream will be recorded and saved.
                  </Alert>
                </Grid>
              )}

              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/')}
                    disabled={createStreamMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={createStreamMutation.isPending}
                  >
                    {createStreamMutation.isPending ? (
                      <CircularProgress size={24} color="inherit" />
                    ) : (
                      'Create Stream'
                    )}
                  </Button>
                </Box>
              </Grid>
            </Grid>
          </Box>
        </CardContent>
      </Card>
    </Box>
  )
}
