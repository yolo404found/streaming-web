import { useEffect, useRef, useState, useCallback } from 'react'
import { Box, CircularProgress, Alert, Typography, Chip } from '@mui/material'
import AgoraRTC, {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  ConnectionState,
  ClientConfig
} from 'agora-rtc-sdk-ng'
import { toast } from 'react-hot-toast'
import { agoraApi } from '@/shared/api/agora'
import { useAuthStore } from '@/shared/store/auth'

interface VideoPlayerProps {
  streamId: string
  isOwner?: boolean
  streamStatus?: 'scheduled' | 'live' | 'ended'
  scheduledStartTime?: string
  onStreamStarted?: () => void
  onStreamEnded?: () => void
}

export const VideoPlayer = ({ 
  streamId, 
  isOwner = false, 
  streamStatus = 'live',
  scheduledStartTime,
  onStreamStarted,
  onStreamEnded 
}: VideoPlayerProps) => {
  const { user } = useAuthStore()
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string>('')
  const [isStreaming, setIsStreaming] = useState(false)

  const [countdown, setCountdown] = useState<string>('')
  
  // Debug logging for props
  console.log('VideoPlayer props:', {
    streamId,
    isOwner,
    streamStatus,
    scheduledStartTime,
    hasUser: !!user
  })
  
  const clientRef = useRef<IAgoraRTCClient | null>(null)
  const localVideoTrackRef = useRef<ICameraVideoTrack | null>(null)
  const localAudioTrackRef = useRef<IMicrophoneAudioTrack | null>(null)
  const remoteUsersRef = useRef<IAgoraRTCRemoteUser[]>([])
  
  const localVideoRef = useRef<HTMLDivElement>(null)
  const remoteVideoRef = useRef<HTMLDivElement>(null)

  // Countdown timer for scheduled streams
  useEffect(() => {
    if (streamStatus === 'scheduled' && scheduledStartTime) {
      const updateCountdown = () => {
        const now = new Date().getTime()
        const startTime = new Date(scheduledStartTime).getTime()
        const difference = startTime - now

        if (difference > 0) {
          const days = Math.floor(difference / (1000 * 60 * 60 * 24))
          const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
          const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60))
          const seconds = Math.floor((difference % (1000 * 60)) / 1000)

          if (days > 0) {
            setCountdown(`${days}d ${hours}h ${minutes}m`)
          } else if (hours > 0) {
            setCountdown(`${hours}h ${minutes}m ${seconds}s`)
          } else {
            setCountdown(`${minutes}m ${seconds}s`)
          }
        } else {
          setCountdown('Starting soon...')
        }
      }

      updateCountdown()
      const interval = setInterval(updateCountdown, 1000)

      return () => clearInterval(interval)
    }
  }, [streamStatus, scheduledStartTime])

  const cleanup = useCallback(async () => {
    try {
      // Stop and close local tracks
      if (localVideoTrackRef.current) {
        localVideoTrackRef.current.stop()
        localVideoTrackRef.current.close()
        localVideoTrackRef.current = null
      }
      
      if (localAudioTrackRef.current) {
        localAudioTrackRef.current.stop()
        localAudioTrackRef.current.close()
        localAudioTrackRef.current = null
      }

      // Stop and close remote tracks
      remoteUsersRef.current.forEach(user => {
        if (user.videoTrack) {
          user.videoTrack.stop()
        }
        if (user.audioTrack) {
          user.audioTrack.stop()
        }
      })

      // Leave channel and cleanup client
      if (clientRef.current) {
        await clientRef.current.leave()
        clientRef.current = null
      }

      // Clear video containers
      if (localVideoRef.current) {
        localVideoRef.current.innerHTML = ''
      }
      if (remoteVideoRef.current) {
        remoteVideoRef.current.innerHTML = ''
      }

      remoteUsersRef.current = []
    } catch (err) {
      console.error('Error during cleanup:', err)
    }
  }, [])

  useEffect(() => {
    console.log('VideoPlayer useEffect triggered:', { 
      streamId, 
      userId: user?.id, 
      isOwner, 
      streamStatus,
      hasUser: !!user 
    })
    
    if (!streamId || !user) {
      console.log('Early return: missing streamId or user')
      return
    }

    // Set up autoplay failed handler
    const handleAutoplayFailed = () => {
      console.log('Autoplay failed, user interaction required')
      setError('Please click to start audio/video playback')
    }

    // Add autoplay failed handler
    AgoraRTC.onAutoplayFailed = handleAutoplayFailed

    const initializeAgora = async () => {
      try {
        setIsLoading(true)
        setError('')

        // Check stream status first
        console.log('Checking stream status:', streamStatus)
        
        if (streamStatus === 'ended') {
          console.log('Stream has ended')
          setError('This stream has ended')
          setIsLoading(false)
          return
        }

        if (streamStatus === 'scheduled') {
          console.log('Stream is scheduled, showing countdown')
          // For scheduled streams, show countdown instead of trying to join
          setIsLoading(false)
          setIsStreaming(false)
          return
        }

        // Only proceed with Agora initialization for live streams
        if (streamStatus !== 'live') {
          console.log('Stream is not live, status:', streamStatus)
          setError('Stream is not live yet')
          setIsLoading(false)
          return
        }
        
        console.log('Stream is live, proceeding with Agora initialization')

        // Check if AgoraRTC is available
        if (!AgoraRTC || !AgoraRTC.createClient) {
          throw new Error('Agora RTC SDK not available')
        }

        // Create Agora client with proper web SDK configuration
        let client
        try {
          const config: ClientConfig = {
            mode: 'rtc', // Use RTC mode for interactive live streaming
            codec: 'vp8' // Use VP8 codec for better web compatibility
          }
          client = AgoraRTC.createClient(config)
        } catch (clientError) {
          console.error('Error creating Agora client:', clientError)
          throw new Error('Failed to create Agora client')
        }

        clientRef.current = client

        // Set up event listeners with error handling
        try {
          client.on('user-published', handleUserPublished)
          client.on('user-unpublished', handleUserUnpublished)
          client.on('user-left', handleUserLeft)
          client.on('connection-state-change', handleConnectionStateChange)
        } catch (eventError) {
          console.error('Error setting up event listeners:', eventError)
          throw new Error('Failed to set up event listeners')
        }

        // Get Agora token from backend with retry logic
        // Generate a unique string UID for this session (before token generation)
        const timestamp = Date.now()
        const random = Math.random().toString(36).substring(2, 8)
        const uid = `${user.id}_${timestamp}_${random}`
        
        console.log('Generated UID for token generation:', uid, 'from user ID:', user.id)

        let tokenResponse
        try {
          tokenResponse = await agoraApi.generateToken({
            channelName: streamId,
            uid: uid,
            role: isOwner ? 'publisher' : 'subscriber'
          })
        } catch (tokenError) {
          console.error('Error getting Agora token:', tokenError)
          
          // Check if it's a connection error
          if (tokenError instanceof Error && (
            tokenError.message.includes('ECONNREFUSED') ||
            tokenError.message.includes('ECONNRESET') ||
            tokenError.message.includes('Network Error')
          )) {
            throw new Error('Cannot connect to server. Please make sure the backend is running on localhost:3000')
          }
          
          throw new Error('Failed to get Agora token from server')
        }

        if (!tokenResponse.success || !tokenResponse.data) {
          throw new Error('Invalid token response from server')
        }

        const { token, appId } = tokenResponse.data

        // Validate token and appId
        if (!token || !appId) {
          throw new Error('Invalid token or app ID')
        }

        // Check if we're in development mode with demo credentials
        if (appId === 'demo-app-id' || appId === '' || !appId) {
          console.warn('Using demo Agora credentials. Video streaming will not work in production.')
          console.log('To enable video streaming:')
          console.log('1. Sign up at https://www.agora.io/')
          console.log('2. Create a project and get App ID + App Certificate')
          console.log('3. Set environment variables in backend/.env:')
          console.log('   AGORA_APP_ID=your-actual-agora-app-id')
          console.log('   AGORA_APP_CERTIFICATE=your-actual-agora-app-certificate')
          console.log('4. Restart the backend server')
          throw new Error('Agora is not configured. Please set up AGORA_APP_ID and AGORA_APP_CERTIFICATE environment variables.')
        }

        // Log that we have valid credentials
        console.log('✅ Agora credentials are valid:', {
          appId: appId,
          hasToken: !!token,
          tokenLength: token.length
        })

        // Debug logging
        console.log('Agora token response:', {
          appId: appId,
          token: token ? 'Present' : 'Missing',
          channelName: tokenResponse.data.channelName,
          uid: tokenResponse.data.uid,
          role: tokenResponse.data.role,
          expirationTime: tokenResponse.data.expirationTime
        })
        
        // Additional debug info
        console.log('Full token response data:', tokenResponse.data)
        console.log('Token length:', token ? token.length : 0)
        console.log('App ID length:', appId ? appId.length : 0)

        // Join channel with proper web SDK parameters
        let joinSuccess = false
        let joinAttempts = 0
        const maxJoinAttempts = 3
        
        while (!joinSuccess && joinAttempts < maxJoinAttempts) {
          try {
            joinAttempts++
            console.log(`Attempting to join channel (attempt ${joinAttempts}/${maxJoinAttempts})...`)
            
            // Use the same UID that was used for token generation
            console.log('Using UID for channel join:', uid)
            
            // Use proper web SDK join method
            const channelName = tokenResponse.data.channelName
            
            if (!channelName) {
              throw new Error('Channel name is missing from token response')
            }
            
            console.log('Channel name details:', {
              channelName: channelName,
              channelNameLength: channelName.length,
              channelNameBytes: new TextEncoder().encode(channelName).length
            })
            
            console.log('Attempting to join with:', {
              appId,
              channelName: channelName,
              token: token.substring(0, 20) + '...',
              uid,
              tokenLength: token.length
            })
            
            // Add timeout to join operation
            const joinPromise = client.join(appId, channelName, token, uid)
            const timeoutPromise = new Promise((_, reject) => {
              setTimeout(() => reject(new Error('Join operation timed out after 30 seconds')), 30000)
            })
            
            await Promise.race([joinPromise, timeoutPromise])
            joinSuccess = true
            console.log('Successfully joined Agora channel')
          } catch (joinError) {
            console.error(`Error joining Agora channel (attempt ${joinAttempts}):`, joinError)
            
            if (joinAttempts >= maxJoinAttempts) {
              // Check for specific error types
              if (joinError instanceof Error) {
                if (joinError.message.includes('INVALID_TOKEN') || joinError.message.includes('CAN_NOT_GET_GATEWAY_SERVER')) {
                  throw new Error(`Agora connection failed: ${joinError.message}. This might be a network issue or token problem.`)
                } else if (joinError.message.includes('TOKEN_EXPIRED')) {
                  throw new Error('Agora token has expired. Please refresh the page and try again.')
                } else if (joinError.message.includes('INVALID_CHANNEL_NAME')) {
                  throw new Error('Invalid channel name. Please check the stream ID.')
                } else if (joinError.message.includes('CONNECTION_LOST')) {
                  throw new Error('Connection lost. Please check your internet connection and try again.')
                }
              }
              throw new Error(`Failed to join video channel after ${maxJoinAttempts} attempts: ${joinError instanceof Error ? joinError.message : 'Unknown error'}`)
            }
            
            // Wait before retrying
            await new Promise(resolve => setTimeout(resolve, 1000 * joinAttempts))
          }
        }

        console.log('🔍 DEBUG: Checking ownership:', { isOwner, userId: user?.id })
        
        if (isOwner) {
          // Create and publish local tracks for stream owner
          try {
            console.log('🎥 STREAM OWNER: Starting to create and publish local tracks...')
            console.log('🎥 STREAM OWNER: About to request media permissions...')
            await createAndPublishLocalTracks(client)
            console.log('🎥 STREAM OWNER: Local tracks created and published successfully!')
            setIsStreaming(true)
            try {
              toast.success('Stream started successfully!')
            } catch (toastError) {
              console.warn('Toast notification failed:', toastError)
            }
            onStreamStarted?.()
          } catch (trackError) {
            console.error('❌ STREAM OWNER: Error creating local tracks:', trackError)
            const message = trackError instanceof Error ? trackError.message : 'Failed to start camera/microphone'
            throw new Error(message)
          }
        } else {
          // For viewers, just wait for remote streams
          console.log('User is viewer, waiting for remote streams...')
          setIsStreaming(true) // Viewers are "streaming" when they're connected and receiving content
          try {
            toast.success('Connected to stream!')
          } catch (toastError) {
            console.warn('Toast notification failed:', toastError)
          }
        }

        setIsLoading(false)
      } catch (err) {
        console.error('Agora initialization error:', err)
        const errorMessage = err instanceof Error ? err.message : 'Failed to initialize video stream'
        setError(errorMessage)
        setIsLoading(false)
      }
    }

    // Add a small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      initializeAgora()
    }, 100)

    return () => {
      clearTimeout(timer)
      cleanup()
      // Clean up autoplay handler
      AgoraRTC.onAutoplayFailed = undefined
    }
  }, [streamId, user?.id, isOwner, cleanup])

  const requestMediaPermissions = async () => {
    try {
      console.log('🎤 PERMISSIONS: Requesting media permissions...')
      console.log('🔍 DEBUG: navigator.mediaDevices available:', !!navigator.mediaDevices)
      console.log('🔍 DEBUG: getUserMedia available:', !!navigator.mediaDevices?.getUserMedia)
      
      // Check if we're on HTTPS or localhost
      const isSecure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1'
      console.log('🔍 DEBUG: Secure context:', isSecure, 'Protocol:', location.protocol, 'Hostname:', location.hostname)
      
      if (!isSecure) {
        throw new Error('Camera and microphone access requires HTTPS or localhost')
      }
      
      // First, try to get available devices
      try {
        console.log('🔍 DEBUG: Enumerating devices...')
        const devices = await navigator.mediaDevices.enumerateDevices()
        console.log('🔍 DEBUG: All devices:', devices)
        
        const videoDevices = devices.filter(device => device.kind === 'videoinput')
        const audioDevices = devices.filter(device => device.kind === 'audioinput')
        
        console.log('🔍 DEBUG: Video devices:', videoDevices.map(d => ({ 
          deviceId: d.deviceId, 
          label: d.label, 
          kind: d.kind 
        })))
        console.log('🔍 DEBUG: Audio devices:', audioDevices.map(d => ({ 
          deviceId: d.deviceId, 
          label: d.label, 
          kind: d.kind 
        })))
        
        if (videoDevices.length === 0) {
          console.warn('⚠️ No camera devices found - will continue with audio-only mode')
        }
        if (audioDevices.length === 0) {
          throw new Error('No microphone devices found')
        }
      } catch (deviceError) {
        console.error('❌ Could not enumerate devices:', deviceError)
        console.error('❌ Device error details:', {
          name: deviceError instanceof Error ? deviceError.name : 'Unknown',
          message: deviceError instanceof Error ? deviceError.message : String(deviceError),
          stack: deviceError instanceof Error ? deviceError.stack : undefined
        })
      }

      // Add a small delay to allow camera to be released if it was recently used
      console.log('Waiting 2 seconds for camera to be released...')
      await new Promise(resolve => setTimeout(resolve, 2000))

      // Request media permissions with fallback constraints
      let stream: MediaStream
      let hasVideo = false
      
      try {
        // Try with ideal constraints first
        console.log('🎥 ATTEMPT 1: Trying with ideal video constraints...')
        const idealConstraints = {
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 }
          },
          audio: {
            sampleRate: { ideal: 48000 },
            channelCount: { ideal: 2 },
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        }
        console.log('🔍 DEBUG: Ideal constraints:', idealConstraints)
        
        stream = await navigator.mediaDevices.getUserMedia(idealConstraints)
        hasVideo = true
        console.log('✅ SUCCESS: Media permissions granted with ideal video constraints')
        console.log('🔍 DEBUG: Stream tracks:', stream.getTracks().map(track => ({
          kind: track.kind,
          label: track.label,
          enabled: track.enabled,
          muted: track.muted,
          readyState: track.readyState
        })))
      } catch (error) {
        console.error('❌ FAILED: Ideal constraints failed:', error)
        console.error('❌ Error details:', {
          name: error instanceof Error ? error.name : 'Unknown',
          message: error instanceof Error ? error.message : String(error),
          constraint: (error as any)?.constraint,
          stack: error instanceof Error ? error.stack : undefined
        })
        
        // Fallback to basic constraints
        try {
          console.log('🎥 ATTEMPT 2: Trying with basic video constraints...')
          const basicConstraints = { video: true, audio: true }
          console.log('🔍 DEBUG: Basic constraints:', basicConstraints)
          
          stream = await navigator.mediaDevices.getUserMedia(basicConstraints)
          hasVideo = true
          console.log('✅ SUCCESS: Media permissions granted with basic video constraints')
          console.log('🔍 DEBUG: Stream tracks:', stream.getTracks().map(track => ({
            kind: track.kind,
            label: track.label,
            enabled: track.enabled,
            muted: track.muted,
            readyState: track.readyState
          })))
        } catch (fallbackError) {
          console.error('❌ FAILED: Basic constraints failed:', fallbackError)
          console.error('❌ Fallback error details:', {
            name: fallbackError instanceof Error ? fallbackError.name : 'Unknown',
            message: fallbackError instanceof Error ? fallbackError.message : String(fallbackError),
            constraint: (fallbackError as any)?.constraint,
            stack: fallbackError instanceof Error ? fallbackError.stack : undefined
          })
          
          // Last resort: audio only
          try {
            console.log('🎥 ATTEMPT 3: Trying audio-only...')
            const audioOnlyConstraints = { video: false, audio: true }
            console.log('🔍 DEBUG: Audio-only constraints:', audioOnlyConstraints)
            
            stream = await navigator.mediaDevices.getUserMedia(audioOnlyConstraints)
            hasVideo = false
            console.log('✅ SUCCESS: Media permissions granted with audio only')
            console.log('🔍 DEBUG: Stream tracks:', stream.getTracks().map(track => ({
              kind: track.kind,
              label: track.label,
              enabled: track.enabled,
              muted: track.muted,
              readyState: track.readyState
            })))
          } catch (audioOnlyError) {
            console.error('❌ FAILED: Even audio-only failed:', audioOnlyError)
            console.error('❌ Audio-only error details:', {
              name: audioOnlyError instanceof Error ? audioOnlyError.name : 'Unknown',
              message: audioOnlyError instanceof Error ? audioOnlyError.message : String(audioOnlyError),
              constraint: (audioOnlyError as any)?.constraint,
              stack: audioOnlyError instanceof Error ? audioOnlyError.stack : undefined
            })
            throw new Error('No microphone access available. Please check your browser permissions and microphone connection.')
          }
        }
      }
      
      // Stop the stream immediately as we just needed to get permissions
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
      console.log('Media permissions granted', { hasVideo })
      return hasVideo
    } catch (error) {
      console.error('❌ CRITICAL ERROR: Media permissions failed completely:', error)
      console.error('❌ Error details:', {
        name: error instanceof Error ? error.name : 'Unknown',
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined
      })
      
      // Provide more specific error messages
      if (error instanceof Error) {
        if (error.name === 'NotReadableError') {
          console.error('❌ CAMERA BUSY: Camera is being used by another application')
          throw new Error('Camera is being used by another application. Please close other apps using the camera and try again.')
        } else if (error.name === 'NotAllowedError') {
          console.error('❌ PERMISSION DENIED: Camera and microphone permissions were denied')
          throw new Error('Camera and microphone permissions were denied. Please allow access and refresh the page.')
        } else if (error.name === 'NotFoundError') {
          console.error('❌ DEVICE NOT FOUND: No camera or microphone found')
          throw new Error('No camera or microphone found. Please connect your devices and try again.')
        } else if (error.name === 'OverconstrainedError') {
          console.error('❌ CONSTRAINTS ERROR: Video constraints cannot be satisfied')
          throw new Error('Video constraints cannot be satisfied. Your camera may not support the required resolution or frame rate.')
        } else if (error.name === 'SecurityError') {
          console.error('❌ SECURITY ERROR: Security context issue')
          throw new Error('Security error: Camera access requires HTTPS or localhost.')
        }
      }
      console.error('❌ UNKNOWN ERROR: Generic media permissions error')
      throw new Error('Camera and microphone permissions are required to start streaming')
    }
  }

  const createAndPublishLocalTracks = async (client: IAgoraRTCClient) => {
    try {
      console.log('🎬 TRACKS: createAndPublishLocalTracks: Starting...')
      
      // Check if we have permission to access camera and microphone
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera and microphone access not supported in this browser')
      }

      // Check if we're on HTTPS or localhost
      if (location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1') {
        throw new Error('Camera and microphone access requires HTTPS or localhost')
      }

      console.log('🔍 DEBUG: Client state before permissions:', {
        connectionState: client.connectionState,
        uid: client.uid,
        channelName: client.channelName
      })
      
      console.log('🎬 TRACKS: Requesting media permissions...')
      // Request media permissions first
      const hasVideo = await requestMediaPermissions()
      console.log('🎬 TRACKS: Media permissions granted', { hasVideo })

      // Create video and audio tracks using web SDK methods
      let videoTrack: ICameraVideoTrack | undefined
      let audioTrack: IMicrophoneAudioTrack | undefined
      let videoAvailable = hasVideo
      
      console.log('createAndPublishLocalTracks: Starting track creation...')
      
      if (videoAvailable) {
        try {
          // Create tracks with web SDK configuration
          console.log('Creating video and audio tracks with ideal configuration...')
          const tracks = await AgoraRTC.createMicrophoneAndCameraTracks(
            {
              // Audio track configuration
              encoderConfig: {
                sampleRate: 48000,
                stereo: true,
                bitrate: 128,
              }
            },
            {
              // Video track configuration
              encoderConfig: {
                width: 1280,
                height: 720,
                frameRate: 30,
                bitrateMax: 2000,
                bitrateMin: 1000,
              }
            }
          )
          
          // The first track is audio, the second is video
          audioTrack = tracks[0] as IMicrophoneAudioTrack
          videoTrack = tracks[1] as ICameraVideoTrack
          console.log('Video and audio tracks created successfully')
        } catch (trackError) {
          console.error('Error creating video tracks, falling back to audio-only:', trackError)
          videoAvailable = false
        }
      }
      
      if (!videoAvailable) {
        try {
          console.log('Creating audio-only track...')
          audioTrack = await AgoraRTC.createMicrophoneAudioTrack()
          console.log('Audio-only track created successfully')
        } catch (audioOnlyError) {
          console.error('Error creating audio-only track:', audioOnlyError)
          throw new Error('Failed to access microphone. Please check your browser permissions and microphone connection.')
        }
      }

      if (!audioTrack) {
        throw new Error('Failed to create audio track')
      }
      
      if (!videoTrack) {
        console.warn('Video track not available, continuing with audio only')
      }

      localVideoTrackRef.current = videoTrack ?? null
      localAudioTrackRef.current = audioTrack

      // Play local video with proper error handling (only if video track exists)
      if (videoTrack && localVideoRef.current) {
        try {
          // Clear any existing content
          localVideoRef.current.innerHTML = ''
          
          // Play the video track directly on the container
          await videoTrack.play(localVideoRef.current)
          console.log('Local video track playing successfully')
        } catch (playError) {
          console.error('Error playing local video:', playError)
          console.warn('Continuing without video display')
        }
      }

      // Publish tracks using web SDK method
      console.log('createAndPublishLocalTracks: Starting to publish tracks...')
      try {
        if (videoTrack) {
          console.log('Publishing both audio and video tracks...')
          await client.publish([audioTrack, videoTrack])
        } else {
          console.log('Publishing audio track only...')
          await client.publish([audioTrack])
        }
        
        console.log('Tracks published successfully', { audio: !!audioTrack, video: !!videoTrack })
      } catch (publishError) {
        console.error('Error publishing tracks:', publishError)
        throw new Error('Failed to publish stream')
      }
    } catch (err) {
      console.error('Error creating local tracks:', err)
      throw err
    }
  }

  const handleUserPublished = useCallback(async (user: IAgoraRTCRemoteUser, mediaType: 'video' | 'audio') => {
    try {
      await clientRef.current?.subscribe(user, mediaType)
      
      if (mediaType === 'video' && user.videoTrack && remoteVideoRef.current) {
        try {
          // Clear any existing content
          remoteVideoRef.current.innerHTML = ''
          
          // Play the remote video track directly on the container
          await user.videoTrack.play(remoteVideoRef.current)
          console.log('Remote video track playing successfully')
        } catch (playError) {
          console.error('Error playing remote video:', playError)
          throw new Error('Failed to display remote video stream')
        }
      }
      
      if (mediaType === 'audio' && user.audioTrack) {
        try {
          await user.audioTrack.play()
          console.log('Remote audio track playing successfully')
        } catch (playError) {
          console.error('Error playing remote audio:', playError)
        }
      }

      remoteUsersRef.current.push(user)
    } catch (err) {
      console.error('Error subscribing to user:', err)
    }
  }, [])

  const handleUserUnpublished = useCallback((user: IAgoraRTCRemoteUser, mediaType: 'video' | 'audio') => {
    if (mediaType === 'video' && user.videoTrack) {
      user.videoTrack.stop()
    }
    if (mediaType === 'audio' && user.audioTrack) {
      user.audioTrack.stop()
    }
  }, [])

  const handleUserLeft = useCallback((user: IAgoraRTCRemoteUser) => {
    remoteUsersRef.current = remoteUsersRef.current.filter(u => u.uid !== user.uid)
  }, [])

  const handleConnectionStateChange = useCallback((curState: ConnectionState, revState: ConnectionState) => {
    console.log('Connection state changed:', curState, revState)
    
    switch (curState) {
      case 'CONNECTED':
        console.log('Connected to Agora channel')
        break
      case 'CONNECTING':
        console.log('Connecting to Agora channel...')
        break
      case 'DISCONNECTED':
        console.log('Disconnected from Agora channel')
        setIsStreaming(false)
        try {
          toast('Stream disconnected', { icon: 'ℹ️' })
        } catch (toastError) {
          console.warn('Toast notification failed:', toastError)
        }
        onStreamEnded?.()
        break
      case 'RECONNECTING':
        console.log('Reconnecting to Agora channel...')
        break
      case 'DISCONNECTING':
        console.log('Disconnecting from Agora channel...')
        break
      default:
        console.log('Unknown connection state:', curState)
    }
  }, [onStreamEnded])

  const testTokenGeneration = async () => {
    try {
      console.log('Testing token generation...')
      const testResponse = await agoraApi.generateToken({
        channelName: 'test-channel',
        uid: user?.id || 'test-user',
        role: 'publisher'
      })
      console.log('Token test successful:', testResponse)
      toast.success('Token generation test successful!')
      
      // Now test actual Agora connection
      await testAgoraConnection(testResponse.data)
    } catch (error) {
      console.error('Token test failed:', error)
      toast.error('Token generation test failed')
    }
  }

  const testAgoraConnection = async (tokenData: any) => {
    try {
      console.log('Testing Agora connection...')
      
      // Create a test client
      const testClient = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' })
      
      // Convert user ID to number for web SDK
      let uid: number
      const userId = user?.id || 'test-user'
      if (typeof userId === 'string' && userId.includes('-')) {
        uid = Math.abs(userId.split('').reduce((a, b) => {
          a = ((a << 5) - a) + b.charCodeAt(0)
          return a & a
        }, 0))
      } else {
        uid = parseInt(userId) || 0
      }
      
      console.log('Testing connection with:', {
        appId: tokenData.appId,
        channelName: tokenData.channelName,
        token: tokenData.token.substring(0, 20) + '...',
        uid
      })
      
      // Try to join the test channel
      await testClient.join(tokenData.appId, tokenData.channelName, tokenData.token, uid)
      console.log('Agora connection test successful!')
      
      // Leave the test channel
      await testClient.leave()
      
      toast.success('Agora connection test successful!')
    } catch (error) {
      console.error('Agora connection test failed:', error)
      toast.error('Agora connection test failed: ' + (error instanceof Error ? error.message : 'Unknown error'))
    }
  }

  if (isLoading) {
    return (
      <Box
        sx={{
          width: '100%',
          height: 400,
          bgcolor: 'grey.900',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 1,
        }}
      >
        <CircularProgress color="primary" />
      </Box>
    )
  }

  // Show scheduled stream UI
  if (streamStatus === 'scheduled') {
    return (
      <Box
        sx={{
          width: '100%',
          height: 400,
          bgcolor: 'grey.900',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 1,
          position: 'relative',
          p: 3,
        }}
      >
        <Chip
          label="SCHEDULED"
          color="warning"
          sx={{ mb: 2, fontWeight: 'bold' }}
        />
        
        <Typography variant="h4" color="white" gutterBottom>
          {countdown || 'Calculating...'}
        </Typography>
        
        <Typography variant="body1" color="grey.300" textAlign="center">
          Stream starts at {scheduledStartTime ? new Date(scheduledStartTime).toLocaleString() : 'TBD'}
        </Typography>

        {isOwner && (
          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="body2" color="grey.400">
              As the stream owner, you can start the stream early by clicking the "Start Stream" button
            </Typography>
          </Box>
        )}
      </Box>
    )
  }

  // Show ended stream UI
  if (streamStatus === 'ended') {
    return (
      <Box
        sx={{
          width: '100%',
          height: 400,
          bgcolor: 'grey.900',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 1,
          position: 'relative',
          p: 3,
        }}
      >
        <Chip
          label="ENDED"
          color="error"
          sx={{ mb: 2, fontWeight: 'bold' }}
        />
        
        <Typography variant="h5" color="white" gutterBottom>
          This stream has ended
        </Typography>
        
        <Typography variant="body1" color="grey.300" textAlign="center">
          Thank you for watching!
        </Typography>
      </Box>
    )
  }

  if (error) {
    // Check if it's an Agora configuration error
    const isAgoraConfigError = error.includes('Agora is not configured') && error.includes('environment variables')
    
    return (
      <Box
        sx={{
          width: '100%',
          height: 400,
          bgcolor: 'grey.900',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 1,
          position: 'relative',
          p: 2,
        }}
      >
        {isAgoraConfigError ? (
          // Development mode placeholder with setup instructions
          <Box sx={{ textAlign: 'center', color: 'white', p: 3 }}>
            <Typography variant="h5" gutterBottom>
              🎥 Video Player (Development Mode)
            </Typography>
            <Typography variant="body1" sx={{ mb: 2, color: 'grey.300' }}>
              Agora video streaming is not configured yet.
            </Typography>
            
            <Box sx={{ mb: 3, p: 2, bgcolor: 'grey.800', borderRadius: 1, textAlign: 'left' }}>
              <Typography variant="h6" color="white" gutterBottom>
                Setup Instructions:
              </Typography>
              <Typography variant="body2" color="grey.300" sx={{ mb: 1 }}>
                1. Sign up at <strong>https://www.agora.io/</strong>
              </Typography>
              <Typography variant="body2" color="grey.300" sx={{ mb: 1 }}>
                2. Create a project and get your App ID + App Certificate
              </Typography>
              <Typography variant="body2" color="grey.300" sx={{ mb: 1 }}>
                3. Create <code>backend/.env</code> file with:
              </Typography>
              <Box sx={{ ml: 2, fontFamily: 'monospace', fontSize: '0.875rem' }}>
                <Typography variant="body2" color="grey.400">
                  AGORA_APP_ID=your-actual-agora-app-id
                </Typography>
                <Typography variant="body2" color="grey.400">
                  AGORA_APP_CERTIFICATE=your-actual-agora-app-certificate
                </Typography>
              </Box>
              <Typography variant="body2" color="grey.300" sx={{ mt: 1 }}>
                4. Restart the backend server
              </Typography>
            </Box>
            
            <Box
              sx={{
                width: '100%',
                height: 200,
                bgcolor: 'grey.800',
                borderRadius: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px dashed',
                borderColor: 'grey.600',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              <Typography variant="h6" color="grey.500" sx={{ mb: 1 }}>
                {isOwner ? 'Your Video Stream' : 'Streamer Video'}
              </Typography>
              <Typography variant="body2" color="grey.600">
                Mock video player for development
              </Typography>
              {/* Mock video indicator */}
              <Box
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  width: 12,
                  height: 12,
                  bgcolor: 'error.main',
                  borderRadius: '50%',
                  animation: 'pulse 2s infinite',
                  '@keyframes pulse': {
                    '0%': { opacity: 1 },
                    '50%': { opacity: 0.5 },
                    '100%': { opacity: 1 },
                  },
                }}
              />
            </Box>
          </Box>
        ) : (
          // Regular error display
          <Alert severity="error" sx={{ maxWidth: 500, mb: 2 }}>
            <Typography variant="h6" gutterBottom>
              Video Stream Error
            </Typography>
            <Typography variant="body2">
              {error}
            </Typography>
            {error.includes('permissions') && (
              <Typography variant="body2" sx={{ mt: 1, fontSize: '0.875rem' }}>
                Please check your browser's camera and microphone permissions and try again.
              </Typography>
            )}
            {error.includes('HTTPS') && (
              <Typography variant="body2" sx={{ mt: 1, fontSize: '0.875rem' }}>
                Camera access requires HTTPS or localhost. Please use a secure connection.
              </Typography>
            )}
            {error.includes('token') && (
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" sx={{ mb: 1, fontSize: '0.875rem' }}>
                  Debug: Test token generation
                </Typography>
                <button 
                  onClick={testTokenGeneration}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#6366f1',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '0.875rem'
                  }}
                >
                  Test Token Generation
                </button>
              </Box>
            )}
          </Alert>
        )}
        
        {/* Status indicator */}
        <Box
          sx={{
            position: 'absolute',
            top: 16,
            left: 16,
            bgcolor: isAgoraConfigError ? 'warning.main' : 'grey.600',
            color: 'white',
            px: 2,
            py: 0.5,
            borderRadius: 1,
            fontSize: '0.75rem',
            fontWeight: 'bold',
          }}
        >
          {isAgoraConfigError ? 'DEV MODE' : 'OFFLINE'}
        </Box>
      </Box>
    )
  }

  return (
    <Box
      sx={{
        width: '100%',
        height: 400,
        bgcolor: 'grey.900',
        borderRadius: 1,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Video container */}
      <Box
        ref={isOwner ? localVideoRef : remoteVideoRef}
        sx={{
          width: '100%',
          height: '100%',
          position: 'relative',
          '& video': {
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
          },
        }}
      />

      {/* Stream status indicator */}
      <Box
        sx={{
          position: 'absolute',
          top: 16,
          left: 16,
          bgcolor: isStreaming ? 'error.main' : 'grey.600',
          color: 'white',
          px: 2,
          py: 0.5,
          borderRadius: 1,
          fontSize: '0.75rem',
          fontWeight: 'bold',
          zIndex: 1,
        }}
      >
        {isStreaming ? 'LIVE' : 'OFFLINE'}
      </Box>

      {/* Fallback message when no video */}
      {!isStreaming && (
        <Box
          sx={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            color: 'white',
            textAlign: 'center',
            zIndex: 1,
          }}
        >
          <Typography variant="h6" gutterBottom>
            {isOwner ? 'Start streaming to see your video' : 'Waiting for stream to start...'}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
