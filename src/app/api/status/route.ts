import { NextResponse } from 'next/server'
import { db, TABLES } from '@/lib/db'

// SQL to create the necessary tables in Supabase
export const CREATE_TABLES_SQL = `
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
    // Check if tables exist by trying to query the songs table
    const { error } = await db
      .from(TABLES.SONGS)
      .select('id')
      .limit(1)

    if (error) {
      return NextResponse.json({
        ready: false,
        message: 'Database tables not found. Please run the setup SQL in Supabase.',
        sql: CREATE_TABLES_SQL,
        instructions: [
          '1. Open Supabase SQL Editor',
          '2. Paste and run the SQL provided',
          '3. Then visit /api/seed to populate songs'
        ],
        dashboardUrl: 'https://supabase.com/dashboard/project/mpwczoknixxioqsahymk/sql'
      })
    }

    // Check song count
    const { count } = await db
      .from(TABLES.SONGS)
      .select('*', { count: 'exact', head: true })

    return NextResponse.json({
      ready: true,
      message: 'Database is ready',
      songCount: count || 0,
      needsSeeding: (count || 0) === 0
    })
  } catch (error) {
    return NextResponse.json({
      ready: false,
      message: 'Failed to check database status',
      error: String(error),
      sql: CREATE_TABLES_SQL
    })
  }
}
