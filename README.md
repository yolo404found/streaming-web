# Pikmi Streaming Web App

A modern streaming platform web application built with React, TypeScript, and Material-UI.

## Features

- 🔐 **Authentication**: User registration, login, and profile management
- 📺 **Live Streaming**: Create, manage, and watch live streams
- 💬 **Real-time Chat**: Direct messaging between users
- 💭 **Comments**: Real-time comments on streams
- 🎨 **Modern UI**: Beautiful Material-UI interface with dark theme
- ⚡ **Real-time**: WebSocket integration for live updates
- 📱 **Responsive**: Mobile-friendly design

## Tech Stack

- **Frontend**: React 18, TypeScript, Material-UI
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Forms**: React Hook Form with Zod validation
- **Routing**: React Router v6
- **Real-time**: Socket.IO Client
- **Build Tool**: Vite
- **Architecture**: Feature-Sliced Design (FSD)

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- Backend API running on http://localhost:3000

### Installation

1. Install dependencies:
```bash
npm install
```

2. Start the development server:
```bash
npm run dev
```

3. Open http://localhost:3001 in your browser

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
src/
├── app/                 # App-level configuration
│   ├── App.tsx         # Main app component
│   └── providers/      # App providers (Auth, etc.)
├── pages/              # Page components
│   ├── auth/           # Authentication pages
│   ├── home/           # Home page
│   ├── profile/        # Profile page
│   ├── stream/         # Streaming pages
│   └── chat/           # Chat page
├── widgets/            # Complex UI blocks
│   └── layout/         # Layout components
├── shared/             # Shared code
│   ├── api/            # API clients
│   ├── store/          # Zustand stores
│   ├── types/          # TypeScript types
│   ├── validation/     # Zod schemas
│   └── services/       # Services (WebSocket, etc.)
```

## API Integration

The app integrates with the Pikmi Streaming API:

- **Authentication**: `/api/auth/*`
- **Streams**: `/api/streams/*`
- **Comments**: `/api/streams/:id/comments`
- **Chat**: `/api/chat/*`
- **Agora**: `/api/agora/*`

## Environment Variables

Create a `.env` file in the root directory:

```env
VITE_API_URL=http://localhost:3000
VITE_WS_URL=http://localhost:3000
```

## Features Overview

### Authentication
- User registration and login
- JWT token management
- Protected routes
- Profile management

### Streaming
- Create new streams
- View live streams
- Stream management (start/end)
- Stream categories and tags
- Private and age-restricted streams

### Real-time Features
- Live comments on streams
- Direct messaging
- WebSocket integration
- Real-time updates

### UI/UX
- Dark theme
- Responsive design
- Material-UI components
- Loading states
- Error handling
- Toast notifications

## Contributing

1. Follow the Feature-Sliced Design architecture
2. Use TypeScript for type safety
3. Write clean, maintainable code
4. Test your changes thoroughly
5. Follow the existing code style

## License

This project is part of the Pikmi Streaming Platform.
