import { create } from 'zustand'
import type { Stream } from '../types'

interface StreamsState {
  currentStream: Stream | null
  streams: Stream[]
  setCurrentStream: (stream: Stream | null) => void
  setStreams: (streams: Stream[]) => void
  addStream: (stream: Stream) => void
  updateStream: (streamId: string, updates: Partial<Stream>) => void
  removeStream: (streamId: string) => void
}

export const useStreamsStore = create<StreamsState>((set) => ({
  currentStream: null,
  streams: [],
  setCurrentStream: (stream) => set({ currentStream: stream }),
  setStreams: (streams) => set({ streams }),
  addStream: (stream) =>
    set((state) => ({ streams: [stream, ...state.streams] })),
  updateStream: (streamId, updates) =>
    set((state) => ({
      streams: state.streams.map((stream) =>
        stream.id === streamId ? { ...stream, ...updates } : stream
      ),
      currentStream:
        state.currentStream?.id === streamId
          ? { ...state.currentStream, ...updates }
          : state.currentStream,
    })),
  removeStream: (streamId) =>
    set((state) => ({
      streams: state.streams.filter((stream) => stream.id !== streamId),
      currentStream:
        state.currentStream?.id === streamId ? null : state.currentStream,
    })),
}))
