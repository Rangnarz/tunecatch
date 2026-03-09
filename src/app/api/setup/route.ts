import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// SQL to create the necessary tables
const CREATE_TABLES_SQL = `
-- Songs table
CREATE TABLE IF NOT EXISTS songs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  album TEXT,
  album_art TEXT,
  spotify_url TEXT,
  apple_music_url TEXT,
  youtube_url TEXT,
  duration INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Audio hashes table
CREATE TABLE IF NOT EXISTS audio_hashes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id TEXT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  hash TEXT NOT NULL,
  anchor_time REAL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Search history table
CREATE TABLE IF NOT EXISTS search_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id TEXT REFERENCES songs(id) ON DELETE SET NULL,
  matched BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_audio_hashes_hash ON audio_hashes(hash);
CREATE INDEX IF NOT EXISTS idx_audio_hashes_song_id ON audio_hashes(song_id);
CREATE INDEX IF NOT EXISTS idx_search_history_song_id ON search_history(song_id);
`

export async function GET() {
  try {
    // Test connection by checking if tables exist
    const { error: testError } = await db
      .from('songs')
      .select('id')
      .limit(1)
    
    if (testError) {
      // Tables don't exist - return SQL for manual creation
      return NextResponse.json({
        success: false,
        message: 'Tables do not exist. Please run the following SQL in Supabase SQL Editor:',
        sql: CREATE_TABLES_SQL,
        instructions: [
          '1. Go to Supabase Dashboard',
          '2. Navigate to SQL Editor',
          '3. Paste and run the SQL above',
          '4. Then visit /api/seed to populate data'
        ]
      })
    }
    
    return NextResponse.json({
      success: true,
      message: 'Database is ready. Tables exist.',
      nextStep: 'Visit /api/seed to populate songs data'
    })
  } catch (error) {
    console.error('Setup error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to verify database setup',
      sql: CREATE_TABLES_SQL,
      details: String(error)
    })
  }
}

export { CREATE_TABLES_SQL }
