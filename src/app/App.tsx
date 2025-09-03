import { Routes, Route, Navigate } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'

import { Layout } from '@/widgets/layout/Layout'
import { useAuthStore } from '@/shared/store/auth'

// Pages
import { HomePage } from '@/pages/home/HomePage'
import { LoginPage } from '@/pages/auth/login/LoginPage'
import { RegisterPage } from '@/pages/auth/register/RegisterPage'
import { ProfilePage } from '@/pages/profile/ProfilePage'
import { StreamPage } from '@/pages/stream/StreamPage'
import { CreateStreamPage } from '@/pages/stream/create/CreateStreamPage'
import { ChatPage } from '@/pages/chat/ChatPage'

function App() {
  const { isAuthenticated, isLoading } = useAuthStore()

  // Show loading spinner while checking authentication
  if (isLoading) {
    return (
      <Box 
        sx={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '100vh' 
        }}
      >
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        
        {/* Protected routes */}
        <Route
          path="/*"
          element={
            isAuthenticated ? (
              <Layout>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/stream/:streamId" element={<StreamPage />} />
                  <Route path="/stream/create" element={<CreateStreamPage />} />
                  <Route path="/chat" element={<ChatPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Layout>
            ) : (
              <Navigate to="/login" replace />
            )
          }
        />
      </Routes>
    </Box>
  )
}

export default App
