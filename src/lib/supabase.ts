import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!

// Server-side client with service role key (admin privileges)
export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// Types for our database tables
export interface Song {
  id: string
  title: string
  artist: string
  album: string | null
  album_art: string | null
  spotify_url: string | null
  apple_music_url: string | null
  youtube_url: string | null
  duration: number | null
  created_at: string
  updated_at: string
}

export interface AudioHash {
  id: string
  song_id: string
  hash: string
  anchor_time: number
  created_at: string
}

export interface SearchHistory {
  id: string
  song_id: string | null
  matched: boolean
  created_at: string
}

// Database table names
export const TABLES = {
  SONGS: 'songs',
  AUDIO_HASHES: 'audio_hashes',
  SEARCH_HISTORY: 'search_history'
} as const
