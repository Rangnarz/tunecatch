import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!

// Server-side client with service role key (admin privileges)
export const db = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// Table names
export const TABLES = {
  SONGS: 'songs',
  AUDIO_HASHES: 'audio_hashes',
  SEARCH_HISTORY: 'search_history'
} as const
