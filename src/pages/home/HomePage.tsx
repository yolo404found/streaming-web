import { useState } from 'react'
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  CardMedia,
  CardActions,
  Button,
  Chip,
  Avatar,
  TextField,
  InputAdornment,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  CircularProgress,
} from '@mui/material'
import {
  Search,
  Visibility,
  ThumbUp,
  Chat,
  PlayArrow,
  Schedule,
} from '@mui/icons-material'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'

import { streamsApi } from '@/shared/api/streams'
import type { Stream } from '@/shared/types'

export const HomePage = () => {
  const navigate = useNavigate()
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const { data: streamsData, isLoading, error } = useQuery({
    queryKey: ['streams', { category: categoryFilter, status: statusFilter }],
    queryFn: () => streamsApi.getStreams({
      category: categoryFilter || undefined,
      status: statusFilter || undefined,
      limit: 20,
    }),
  })

  const streams = streamsData?.data?.streams || []
  
  // Debug logging
  console.log('HomePage Debug:', {
    isLoading,
    error,
    streamsData,
    streams,
    streamsLength: streams.length
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'live':
        return 'error'
      case 'scheduled':
        return 'warning'
      case 'ended':
        return 'default'
      default:
        return 'default'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'live':
        return <PlayArrow />
      case 'scheduled':
        return <Schedule />
      default:
        return null
    }
  }

  const filteredStreams = streams.filter((stream) =>
    stream.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    stream.description?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Live Streams
      </Typography>

      {/* Filters */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField
          placeholder="Search streams..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <Search />
              </InputAdornment>
            ),
          }}
          sx={{ minWidth: 200 }}
        />

        <FormControl sx={{ minWidth: 120 }}>
          <InputLabel>Category</InputLabel>
          <Select
            value={categoryFilter}
            label="Category"
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            <MenuItem value="">All Categories</MenuItem>
            <MenuItem value="gaming">Gaming</MenuItem>
            <MenuItem value="music">Music</MenuItem>
            <MenuItem value="sports">Sports</MenuItem>
            <MenuItem value="education">Education</MenuItem>
            <MenuItem value="talk_show">Talk Show</MenuItem>
            <MenuItem value="cooking">Cooking</MenuItem>
            <MenuItem value="art">Art</MenuItem>
            <MenuItem value="technology">Technology</MenuItem>
            <MenuItem value="other">Other</MenuItem>
          </Select>
        </FormControl>

        <FormControl sx={{ minWidth: 120 }}>
          <InputLabel>Status</InputLabel>
          <Select
            value={statusFilter}
            label="Status"
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <MenuItem value="">All Status</MenuItem>
            <MenuItem value="live">Live</MenuItem>
            <MenuItem value="scheduled">Scheduled</MenuItem>
            <MenuItem value="ended">Ended</MenuItem>
          </Select>
        </FormControl>
      </Box>

      {/* Streams Grid */}
      <Grid container spacing={3}>
        {filteredStreams.map((stream) => (
          <Grid item xs={12} sm={6} md={4} key={stream.id}>
            <Card
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                '&:hover': {
                  transform: 'translateY(-4px)',
                },
              }}
              onClick={() => navigate(`/stream/${stream.id}`)}
            >
              {stream.thumbnailUrl ? (
                <CardMedia
                  component="img"
                  height="200"
                  image={stream.thumbnailUrl}
                  alt={stream.title}
                />
              ) : (
                <Box
                  sx={{
                    height: 200,
                    bgcolor: 'grey.800',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <PlayArrow sx={{ fontSize: 60, color: 'grey.500' }} />
                </Box>
              )}

              <CardContent sx={{ flexGrow: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Chip
                    icon={getStatusIcon(stream.status)}
                    label={stream.status.toUpperCase()}
                    color={getStatusColor(stream.status)}
                    size="small"
                    sx={{ mr: 1 }}
                  />
                  {!stream.settings.isPublic && (
                    <Chip label="Private" size="small" variant="outlined" />
                  )}
                </Box>

                <Typography variant="h6" component="h2" gutterBottom noWrap>
                  {stream.title}
                </Typography>

                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                    mb: 2,
                  }}
                >
                  {stream.description}
                </Typography>

                <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                  <Avatar
                    src={stream.streamer?.avatarUrl}
                    sx={{ width: 24, height: 24, mr: 1 }}
                  >
                    {stream.streamer?.displayName?.charAt(0)}
                  </Avatar>
                  <Typography variant="body2" color="text.secondary">
                    {stream.streamer?.displayName}
                  </Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Visibility sx={{ fontSize: 16, mr: 0.5 }} />
                    <Typography variant="body2">{stream.viewerCount}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <ThumbUp sx={{ fontSize: 16, mr: 0.5 }} />
                    <Typography variant="body2">{stream.likeCount}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Chat sx={{ fontSize: 16, mr: 0.5 }} />
                    <Typography variant="body2">{stream.commentCount}</Typography>
                  </Box>
                </Box>

                {stream.scheduledStartTime && (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                    Scheduled: {format(new Date(stream.scheduledStartTime), 'MMM dd, HH:mm')}
                  </Typography>
                )}
              </CardContent>

              <CardActions>
                <Button
                  size="small"
                  variant="contained"
                  fullWidth
                  onClick={(e) => {
                    e.stopPropagation()
                    navigate(`/stream/${stream.id}`)
                  }}
                >
                  {stream.status === 'live' ? 'Watch Live' : 'View Stream'}
                </Button>
              </CardActions>
            </Card>
          </Grid>
        ))}
      </Grid>

      {filteredStreams.length === 0 && (
        <Box textAlign="center" py={4}>
          <Typography variant="h6" color="text.secondary">
            No streams found
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Try adjusting your search or filters
          </Typography>
        </Box>
      )}
    </Box>
  )
}
