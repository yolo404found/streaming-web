import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Avatar,
  Grid,
  TextField,
  IconButton,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Divider,
  CircularProgress,
  Alert,
} from '@mui/material'
import {
  PlayArrow,
  Stop,
  ThumbUp,
  Chat,
  Visibility,
  Send,
  Schedule,
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

import { streamsApi } from '@/shared/api/streams'
import { commentsApi } from '@/shared/api/comments'
import { useAuthStore } from '@/shared/store/auth'
import { useStreamsStore } from '@/shared/store/streams'
import { websocketService } from '@/shared/services/websocket'
import { commentSchema, type CommentFormData } from '@/shared/validation/schemas'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Comment } from '@/shared/types'
import { VideoPlayer } from '@/widgets/video-player'

export const StreamPage = () => {
  const { streamId } = useParams<{ streamId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { currentStream, setCurrentStream } = useStreamsStore()
  const queryClient = useQueryClient()
  const [newComment, setNewComment] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CommentFormData>({
    resolver: zodResolver(commentSchema),
  })

  const { data: streamData, isLoading: streamLoading } = useQuery({
    queryKey: ['stream', streamId],
    queryFn: () => streamsApi.getStream(streamId!),
    enabled: !!streamId,
  })

  const { data: commentsData, isLoading: commentsLoading, refetch: refetchComments } = useQuery({
    queryKey: ['comments', streamId],
    queryFn: () => commentsApi.getStreamComments(streamId!),
    enabled: !!streamId,
  })

  const startStreamMutation = useMutation({
    mutationFn: () => streamsApi.startStream(streamId!),
    onSuccess: () => {
      toast.success('Stream started!')
      refetchStream()
    },
  })

  const endStreamMutation = useMutation({
    mutationFn: () => streamsApi.endStream(streamId!),
    onSuccess: () => {
      toast.success('Stream ended!')
      refetchStream()
    },
  })

  const addCommentMutation = useMutation({
    mutationFn: (data: CommentFormData) => commentsApi.addComment(streamId!, data),
    onSuccess: () => {
      toast.success('Comment added!')
      reset()
      refetchComments()
    },
  })

  const stream = streamData?.data?.stream
  const comments = commentsData?.data?.data || []

  // Debug logging
  console.log('StreamPage Debug:', {
    streamId,
    user: user ? { id: user.id, username: user.username } : null,
    stream: stream ? { id: stream.id, status: stream.status, streamerId: stream.streamerId } : null,
    isOwner: user?.id === stream?.streamerId,
    streamLoading,
    streamData
  })

  const refetchStream = () => {
    // Refetch the stream data to get the latest status
    if (streamId) {
      queryClient.invalidateQueries({ queryKey: ['stream', streamId] })
    }
    // Also invalidate the streams list to update the homepage
    queryClient.invalidateQueries({ queryKey: ['streams'] })
  }

  useEffect(() => {
    if (stream) {
      setCurrentStream(stream)
    }
  }, [stream, setCurrentStream])

  useEffect(() => {
    if (streamId && user) {
      // Join stream room via WebSocket
      websocketService.joinStream(streamId)

      // Listen for new comments
      websocketService.onNewComment((data) => {
        refetchComments()
      })

      return () => {
        websocketService.leaveStream(streamId)
      }
    }
  }, [streamId, user, refetchComments])

  const onSubmitComment = (data: CommentFormData) => {
    addCommentMutation.mutate(data)
  }

  const isOwner = user?.id === stream?.streamerId

  if (streamLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <Box sx={{ textAlign: 'center' }}>
          <CircularProgress />
          <Typography variant="h6" sx={{ mt: 2 }}>Loading stream...</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Make sure the backend is running on localhost:3000
          </Typography>
        </Box>
      </Box>
    )
  }

  if (!stream) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
        <Box sx={{ textAlign: 'center' }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            <Typography variant="h6">Stream not found</Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              This could mean:
              <br />• The stream doesn't exist
              <br />• The backend server isn't running
              <br />• There's a network connection issue
            </Typography>
          </Alert>
          <Button onClick={() => navigate('/')} variant="contained">
            Back to Home
          </Button>
        </Box>
      </Box>
    )
  }

  return (
    <Box>
      <Grid container spacing={3}>
        {/* Stream Player */}
        <Grid item xs={12} lg={8}>
          <Card>
            <CardContent>
              {/* Video Player */}
              {stream ? (
                <VideoPlayer
                  streamId={streamId!}
                  isOwner={isOwner}
                  streamStatus={stream.status}
                  scheduledStartTime={stream.scheduledStartTime}
                  onStreamStarted={() => {
                    toast.success('Stream started!')
                    refetchStream()
                  }}
                  onStreamEnded={() => {
                    toast.info('Stream ended')
                    refetchStream()
                  }}
                />
              ) : (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="h6" color="text.secondary">
                    Loading stream data...
                  </Typography>
                </Box>
              )}

              {/* Stream Info */}
              {stream ? (
                <>
                  <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Chip
                  label={stream.status.toUpperCase()}
                  color={stream.status === 'live' ? 'error' : 'default'}
                  sx={{ mr: 2 }}
                />
                {!stream.settings.isPublic && (
                  <Chip label="Private" size="small" variant="outlined" sx={{ mr: 2 }} />
                )}
              </Box>

              <Typography variant="h4" gutterBottom>
                {stream.title}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Avatar
                  src={stream.streamer?.avatarUrl}
                  sx={{ mr: 2 }}
                >
                  {stream.streamer?.displayName?.charAt(0)}
                </Avatar>
                <Box>
                  <Typography variant="h6">
                    {stream.streamer?.displayName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    @{stream.streamer?.username}
                  </Typography>
                </Box>
              </Box>

              <Typography variant="body1" sx={{ mb: 2 }}>
                {stream.description}
              </Typography>

              <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, mb: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Visibility sx={{ mr: 1 }} />
                  <Typography>{stream.viewerCount} viewers</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <ThumbUp sx={{ mr: 1 }} />
                  <Typography>{stream.likeCount} likes</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Chat sx={{ mr: 1 }} />
                  <Typography>{stream.commentCount} comments</Typography>
                </Box>
              </Box>

              {stream.scheduledStartTime && (
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                  <Schedule sx={{ mr: 1 }} />
                  <Typography>
                    Scheduled: {format(new Date(stream.scheduledStartTime), 'MMM dd, yyyy HH:mm')}
                  </Typography>
                </Box>
              )}

              {/* Stream Controls (for owner) */}
              {isOwner && (
                <Box sx={{ mt: 3 }}>
                  {stream.status === 'scheduled' && (
                    <Button
                      variant="contained"
                      startIcon={<PlayArrow />}
                      onClick={() => startStreamMutation.mutate()}
                      disabled={startStreamMutation.isPending}
                    >
                      Start Stream
                    </Button>
                  )}
                  {stream.status === 'live' && (
                    <Button
                      variant="contained"
                      color="error"
                      startIcon={<Stop />}
                      onClick={() => endStreamMutation.mutate()}
                      disabled={endStreamMutation.isPending}
                    >
                      End Stream
                    </Button>
                  )}
                </Box>
              )}
                </>
              ) : (
                <Box sx={{ p: 3, textAlign: 'center' }}>
                  <Typography variant="h6" color="text.secondary">
                    Stream not found
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    The stream you're looking for doesn't exist or has been removed.
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Comments Section */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ height: 'fit-content' }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Comments ({comments.length})
              </Typography>

              {/* Add Comment Form */}
              <Box component="form" onSubmit={handleSubmit(onSubmitComment)} sx={{ mb: 2 }}>
                <TextField
                  {...register('message')}
                  fullWidth
                  multiline
                  rows={2}
                  placeholder="Add a comment..."
                  error={!!errors.message}
                  helperText={errors.message?.message}
                  sx={{ mb: 1 }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="small"
                  disabled={addCommentMutation.isPending}
                >
                  <Send sx={{ mr: 1 }} />
                  Send
                </Button>
              </Box>

              <Divider sx={{ mb: 2 }} />

              {/* Comments List */}
              {commentsLoading ? (
                <Box display="flex" justifyContent="center" py={2}>
                  <CircularProgress size={24} />
                </Box>
              ) : (
                <List sx={{ maxHeight: 400, overflow: 'auto' }}>
                  {comments.map((comment: Comment) => (
                    <ListItem key={comment.id} alignItems="flex-start" sx={{ px: 0 }}>
                      <ListItemAvatar>
                        <Avatar src={comment.user?.avatarUrl}>
                          {comment.user?.displayName?.charAt(0)}
                        </Avatar>
                      </ListItemAvatar>
                      <ListItemText
                        primary={
                          <Box>
                            <Typography variant="subtitle2" component="span">
                              {comment.user?.displayName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                              {format(new Date(comment.createdAt), 'HH:mm')}
                            </Typography>
                          </Box>
                        }
                        secondary={comment.message}
                      />
                    </ListItem>
                  ))}
                  {comments.length === 0 && (
                    <Typography variant="body2" color="text.secondary" align="center" py={2}>
                      No comments yet. Be the first to comment!
                    </Typography>
                  )}
                </List>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
