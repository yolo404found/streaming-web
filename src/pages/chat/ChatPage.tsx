import { useState, useEffect, useRef } from 'react'
import {
  Box,
  Typography,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  TextField,
  Button,
  Grid,
  Divider,
  IconButton,
  Badge,
  CircularProgress,
} from '@mui/material'
import {
  Send,
  Search,
  MoreVert,
} from '@mui/icons-material'
import { useQuery, useMutation } from '@tanstack/react-query'
import { format } from 'date-fns'
import toast from 'react-hot-toast'

import { chatApi } from '@/shared/api/chat'
import { useAuthStore } from '@/shared/store/auth'
import { websocketService } from '@/shared/services/websocket'
import { messageSchema, type MessageFormData } from '@/shared/validation/schemas'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import type { Conversation, Message } from '@/shared/types'

export const ChatPage = () => {
  const { user } = useAuthStore()
  const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<MessageFormData>({
    resolver: zodResolver(messageSchema),
  })

  const { data: conversationsData, isLoading: conversationsLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: () => chatApi.getConversations(),
  })

  const { data: messagesData, isLoading: messagesLoading, refetch: refetchMessages } = useQuery({
    queryKey: ['messages', selectedConversation],
    queryFn: () => chatApi.getConversationMessages(selectedConversation!),
    enabled: !!selectedConversation,
  })

  const sendMessageMutation = useMutation({
    mutationFn: (data: { receiverId: string; content: string; type: 'text' }) =>
      chatApi.sendMessage(data),
    onSuccess: () => {
      toast.success('Message sent!')
      reset()
      refetchMessages()
    },
  })

  const conversations = conversationsData?.data?.data || []
  const messages = messagesData?.data?.data || []
  const selectedConv = conversations.find(conv => conv.id === selectedConversation)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (selectedConversation && user) {
      // Join chat room via WebSocket
      websocketService.joinChat(selectedConversation)

      // Listen for new messages
      websocketService.onNewMessage((data) => {
        refetchMessages()
      })

      return () => {
        websocketService.leaveChat(selectedConversation)
      }
    }
  }, [selectedConversation, user, refetchMessages])

  const onSubmitMessage = (data: MessageFormData) => {
    if (selectedConv?.otherUser?.id) {
      sendMessageMutation.mutate({
        receiverId: selectedConv.otherUser.id,
        content: data.content,
        type: 'text',
      })
    }
  }

  const filteredConversations = conversations.filter(conv =>
    conv.otherUser?.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.otherUser?.username?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  if (conversationsLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Messages
      </Typography>

      <Grid container spacing={2} sx={{ height: 'calc(100vh - 200px)' }}>
        {/* Conversations List */}
        <Grid item xs={12} md={4}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flexGrow: 1, p: 0 }}>
              {/* Search */}
              <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                <TextField
                  fullWidth
                  placeholder="Search conversations..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  InputProps={{
                    startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
                  }}
                  size="small"
                />
              </Box>

              {/* Conversations */}
              <List sx={{ flexGrow: 1, overflow: 'auto' }}>
                {filteredConversations.map((conversation) => (
                  <ListItem
                    key={conversation.id}
                    button
                    selected={selectedConversation === conversation.id}
                    onClick={() => setSelectedConversation(conversation.id)}
                    sx={{
                      '&.Mui-selected': {
                        bgcolor: 'primary.main',
                        '&:hover': {
                          bgcolor: 'primary.dark',
                        },
                      },
                    }}
                  >
                    <ListItemAvatar>
                      <Badge
                        badgeContent={conversation.unreadCount}
                        color="error"
                        invisible={conversation.unreadCount === 0}
                      >
                        <Avatar src={conversation.otherUser?.avatarUrl}>
                          {conversation.otherUser?.displayName?.charAt(0)}
                        </Avatar>
                      </Badge>
                    </ListItemAvatar>
                    <ListItemText
                      primary={conversation.otherUser?.displayName}
                      secondary={
                        <Box>
                          <Typography
                            variant="body2"
                            sx={{
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {conversation.lastMessage}
                          </Typography>
                          {conversation.lastMessageAt && (
                            <Typography variant="caption" color="text.secondary">
                              {format(new Date(conversation.lastMessageAt), 'HH:mm')}
                            </Typography>
                          )}
                        </Box>
                      }
                    />
                    <IconButton size="small">
                      <MoreVert />
                    </IconButton>
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Chat Area */}
        <Grid item xs={12} md={8}>
          <Card sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            {selectedConversation ? (
              <>
                {/* Chat Header */}
                <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <Avatar src={selectedConv?.otherUser?.avatarUrl} sx={{ mr: 2 }}>
                      {selectedConv?.otherUser?.displayName?.charAt(0)}
                    </Avatar>
                    <Box>
                      <Typography variant="h6">
                        {selectedConv?.otherUser?.displayName}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        @{selectedConv?.otherUser?.username}
                      </Typography>
                    </Box>
                  </Box>
                </Box>

                {/* Messages */}
                <Box sx={{ flexGrow: 1, overflow: 'auto', p: 2 }}>
                  {messagesLoading ? (
                    <Box display="flex" justifyContent="center" py={4}>
                      <CircularProgress />
                    </Box>
                  ) : (
                    <List>
                      {messages.map((message: Message) => (
                        <ListItem
                          key={message.id}
                          sx={{
                            justifyContent: message.senderId === user?.id ? 'flex-end' : 'flex-start',
                            px: 0,
                          }}
                        >
                          <Box
                            sx={{
                              display: 'flex',
                              flexDirection: message.senderId === user?.id ? 'row-reverse' : 'row',
                              alignItems: 'flex-end',
                              maxWidth: '70%',
                            }}
                          >
                            <Avatar
                              src={message.sender?.avatarUrl}
                              sx={{ mx: 1, width: 32, height: 32 }}
                            >
                              {message.sender?.displayName?.charAt(0)}
                            </Avatar>
                            <Box
                              sx={{
                                bgcolor: message.senderId === user?.id ? 'primary.main' : 'grey.800',
                                color: 'white',
                                p: 1.5,
                                borderRadius: 2,
                                wordBreak: 'break-word',
                              }}
                            >
                              <Typography variant="body2">
                                {message.content}
                              </Typography>
                              <Typography
                                variant="caption"
                                sx={{
                                  display: 'block',
                                  textAlign: 'right',
                                  opacity: 0.7,
                                  mt: 0.5,
                                }}
                              >
                                {format(new Date(message.createdAt), 'HH:mm')}
                              </Typography>
                            </Box>
                          </Box>
                        </ListItem>
                      ))}
                      <div ref={messagesEndRef} />
                    </List>
                  )}
                </Box>

                {/* Message Input */}
                <Box sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
                  <Box component="form" onSubmit={handleSubmit(onSubmitMessage)}>
                    <Box sx={{ display: 'flex', gap: 1 }}>
                      <TextField
                        {...register('content')}
                        fullWidth
                        placeholder="Type a message..."
                        error={!!errors.content}
                        helperText={errors.content?.message}
                        multiline
                        maxRows={3}
                      />
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={sendMessageMutation.isPending}
                        sx={{ minWidth: 'auto', px: 2 }}
                      >
                        <Send />
                      </Button>
                    </Box>
                  </Box>
                </Box>
              </>
            ) : (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  flexDirection: 'column',
                }}
              >
                <Typography variant="h6" color="text.secondary">
                  Select a conversation to start chatting
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Choose from your conversations on the left
                </Typography>
              </Box>
            )}
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}
