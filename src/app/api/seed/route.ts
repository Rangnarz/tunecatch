import { NextRequest, NextResponse } from 'next/server'
import { db, TABLES } from '@/lib/db'
import { 
  createHash,
  type Peak,
  FREQ_BANDS,
  BASE_THRESHOLD,
  TARGET_ZONE_SIZE,
  TARGET_ZONE_DELAY_MIN,
  TARGET_ZONE_DELAY_MAX,
  BANDPASS_LOW,
  BANDPASS_HIGH,
  TARGET_SAMPLE_RATE
} from '@/lib/fingerprint'

// Helper to quantize frequency to band index
function freqToBandIndex(freqHz: number): number {
  for (let i = 0; i < FREQ_BANDS.length; i++) {
    if (freqHz >= FREQ_BANDS[i].low && freqHz < FREQ_BANDS[i].high) {
      return i
    }
  }
  if (freqHz < FREQ_BANDS[0].low) return 0
  return FREQ_BANDS.length - 1
}

// Generate deterministic peaks based on song characteristics
// Using optimized parameters: 16kHz sample rate, 50ms slices
function generateSongPeaks(
  baseFreqs: number[],
  timeRange: [number, number],
  intensity: number,
  seed: number
): Peak[] {
  const peaks: Peak[] = []
  const [startTime, endTime] = timeRange
  const duration = endTime - startTime
  
  // 50ms slices for denser fingerprint (matching FFT_HOP at 16kHz)
  const sliceInterval = 0.05  // 50ms
  const numSlices = Math.floor(duration / sliceInterval)
  
  for (let i = 0; i < numSlices; i++) {
    const time = startTime + (i * sliceInterval)
    
    for (let bandIdx = 0; bandIdx < FREQ_BANDS.length; bandIdx++) {
      const band = FREQ_BANDS[bandIdx]
      
      // Deterministic decision based on seed and position
      const decision = ((seed * (i + 1) * (bandIdx + 1) * 7) % 100) / 100
      
      // Use intensity to determine if this slice has a peak in this band
      if (decision < intensity) {
        // Select a frequency within this band's range (bandpass filtered)
        const freqVariation = ((seed * i * 13 + bandIdx * 17) % 100) / 100
        const freqHz = band.low + freqVariation * (band.high - band.low)
        
        // Ensure frequency is within bandpass range
        if (freqHz < BANDPASS_LOW || freqHz > BANDPASS_HIGH) continue
        
        // Determine magnitude (higher = stronger peak)
        const magnitude = BASE_THRESHOLD + (decision * (1 - BASE_THRESHOLD) * 0.8)
        
        peaks.push({
          time: parseFloat(time.toFixed(3)),
          freq: bandIdx,
          freqHz: Math.round(freqHz),
          magnitude: parseFloat(magnitude.toFixed(3))
        })
      }
    }
  }
  
  return peaks.sort((a, b) => a.time - b.time)
}

// Generate hashes from peaks using expanded anchor-target method
function generateHashesFromPeaks(peaks: Peak[]): Array<{ hash: string; anchorTime: number }> {
  const hashes: Array<{ hash: string; anchorTime: number }> = []
  
  if (peaks.length < 2) return hashes
  
  const sortedPeaks = [...peaks].sort((a, b) => a.time - b.time)
  
  for (let i = 0; i < sortedPeaks.length; i++) {
    const anchor = sortedPeaks[i]
    
    for (let j = 1; j <= TARGET_ZONE_SIZE && i + j < sortedPeaks.length; j++) {
      const target = sortedPeaks[i + j]
      const timeDelta = target.time - anchor.time
      
      // Time delta range (in seconds)
      const minDelta = TARGET_ZONE_DELAY_MIN * 0.05
      const maxDelta = TARGET_ZONE_DELAY_MAX * 0.05
      
      if (timeDelta < minDelta || timeDelta > maxDelta) {
        continue
      }
      
      const hash = createHash(anchor.freq, target.freq, timeDelta)
      
      hashes.push({
        hash,
        anchorTime: anchor.time
      })
    }
  }
  
  return hashes
}

// 10 Sample songs with characteristic frequency profiles
const sampleSongs = [
  {
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    album: '÷ (Divide)',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b273ba5db46f4b838ef6027e6f96',
    spotifyUrl: 'https://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3',
    appleMusicUrl: 'https://music.apple.com/us/album/shape-of-you/1440890148?i=1440890893',
    youtubeUrl: 'https://www.youtube.com/watch?v=JGwWNGJdvx8',
    duration: 234,
    baseFreqs: [400, 600, 900, 1200, 2000],
    intensity: 0.65,
    seed: 1
  },
  {
    title: 'Blinding Lights',
    artist: 'The Weeknd',
    album: 'After Hours',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b2738863bc11d2aa12b54f5aeb36',
    spotifyUrl: 'https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b',
    appleMusicUrl: 'https://music.apple.com/us/album/blinding-lights/1499378308?i=1499378632',
    youtubeUrl: 'https://www.youtube.com/watch?v=fHI8X4OXluQ',
    duration: 201,
    baseFreqs: [500, 800, 1200, 1800, 2500],
    intensity: 0.7,
    seed: 2
  },
  {
    title: 'Dance Monkey',
    artist: 'Tones and I',
    album: 'The Kids Are Coming',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b273c6f7af36ecdc3ed6e0a1f169',
    spotifyUrl: 'https://open.spotify.com/track/2XvM1scZIoEzVViNPBf0hN',
    appleMusicUrl: 'https://music.apple.com/us/album/dance-monkey/1470052501?i=1470052706',
    youtubeUrl: 'https://www.youtube.com/watch?v=q0hyYWKXF0Q',
    duration: 210,
    baseFreqs: [600, 900, 1400, 2000, 2800],
    intensity: 0.65,
    seed: 3
  },
  {
    title: 'Uptown Funk',
    artist: 'Bruno Mars ft. Mark Ronson',
    album: 'Uptown Special',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b273e419ccba0baa8bd3f3d7abf2',
    spotifyUrl: 'https://open.spotify.com/track/32OlwWuMpZ6b0aN2RZOeMS',
    appleMusicUrl: 'https://music.apple.com/us/album/uptown-funk/966470548?i=966470605',
    youtubeUrl: 'https://www.youtube.com/watch?v=OPf0YbXqDm0',
    duration: 270,
    baseFreqs: [350, 700, 1100, 1600, 2200],
    intensity: 0.6,
    seed: 4
  },
  {
    title: 'Someone Like You',
    artist: 'Adele',
    album: '21',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b273b35c515d9e388bd88f23d1d9',
    spotifyUrl: 'https://open.spotify.com/track/3YJJjQPAbDT7mGpX3WtQ9A',
    appleMusicUrl: 'https://music.apple.com/us/album/someone-like-you/475392553?i=475392658',
    youtubeUrl: 'https://www.youtube.com/watch?v=hLQl3WQQoQ0',
    duration: 285,
    baseFreqs: [400, 800, 1200, 1800, 2500],
    intensity: 0.55,
    seed: 5
  },
  {
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    album: 'A Night at the Opera',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b273b84dd3a3d65ed7c3291c5c5b',
    spotifyUrl: 'https://open.spotify.com/track/7tFiyTwD0nx5a1eklYtX2J',
    appleMusicUrl: 'https://music.apple.com/us/album/bohemian-rhapsody/1441155540?i=1441155541',
    youtubeUrl: 'https://www.youtube.com/watch?v=fJ9rUzIMcZQ',
    duration: 354,
    baseFreqs: [350, 650, 1000, 1500, 2100],
    intensity: 0.65,
    seed: 6
  },
  {
    title: 'Bad Guy',
    artist: 'Billie Eilish',
    album: 'When We All Fall Asleep, Where Do We Go?',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b27350a3147b4edd7701a876c6ce',
    spotifyUrl: 'https://open.spotify.com/track/2Fxmhks0bxGSBdJ92vM42m',
    appleMusicUrl: 'https://music.apple.com/us/album/bad-guy/1459200991?i=1459201166',
    youtubeUrl: 'https://www.youtube.com/watch?v=DyDfgMOUjCI',
    duration: 194,
    baseFreqs: [300, 600, 1000, 1600, 2400],
    intensity: 0.6,
    seed: 7
  },
  {
    title: 'Despacito',
    artist: 'Luis Fonsi ft. Daddy Yankee',
    album: 'Vida',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b2738324cb7c1a31c2e696c8a599',
    spotifyUrl: 'https://open.spotify.com/track/6habFhsOp2NvshLv26DqMb',
    appleMusicUrl: 'https://music.apple.com/us/album/despacito/1222005384?i=1222005390',
    youtubeUrl: 'https://www.youtube.com/watch?v=kJQP7kiw5Fk',
    duration: 229,
    baseFreqs: [450, 850, 1300, 1900, 2700],
    intensity: 0.65,
    seed: 8
  },
  {
    title: 'Starboy',
    artist: 'The Weeknd ft. Daft Punk',
    album: 'Starboy',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b2734718e2b124f79258be7bc452',
    spotifyUrl: 'https://open.spotify.com/track/7MXVkk9rcttMoVY4v2RfXr',
    appleMusicUrl: 'https://music.apple.com/us/album/starboy/1126750991?i=1126751188',
    youtubeUrl: 'https://www.youtube.com/watch?v=34Na4j8AVgA',
    duration: 230,
    baseFreqs: [400, 750, 1200, 1750, 2500],
    intensity: 0.65,
    seed: 9
  },
  {
    title: 'Perfect',
    artist: 'Ed Sheeran',
    album: '÷ (Divide)',
    albumArt: 'https://i.scdn.co/image/ab67616d0000b273ba5db46f4b838ef6027e6f96',
    spotifyUrl: 'https://open.spotify.com/track/0tgVpDi06FyKpA1z0VMD4v',
    appleMusicUrl: 'https://music.apple.com/us/album/perfect/1440890148?i=1440890703',
    youtubeUrl: 'https://www.youtube.com/watch?v=2Vv-BfVoq4g',
    duration: 263,
    baseFreqs: [450, 850, 1300, 1800, 2600],
    intensity: 0.6,
    seed: 10
  }
]

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const force = searchParams.get('force') === 'true'
    
    // Check if songs already exist
    const { count: existingCount, error: countError } = await db
      .from(TABLES.SONGS)
      .select('*', { count: 'exact', head: true })
    
    if (countError) {
      return NextResponse.json({ 
        success: false, 
        error: 'Tables not found. Please create tables in Supabase first.',
        sql: getTableCreationSQL()
      })
    }
    
    if ((existingCount || 0) > 0 && !force) {
      const { data: songs } = await db
        .from(TABLES.SONGS)
        .select('id, title, artist')
      
      const songsWithCounts = await Promise.all(
        (songs || []).map(async (song) => {
          const { count } = await db
            .from(TABLES.AUDIO_HASHES)
            .select('*', { count: 'exact', head: true })
            .eq('song_id', song.id)
          return { ...song, hashCount: count || 0 }
        })
      )
      
      return NextResponse.json({ 
        success: true, 
        message: `Database already has ${existingCount} songs. Use ?force=true to re-seed.`,
        seeded: false,
        songs: songsWithCounts
      })
    }
    
    // Clear existing data if force=true
    if (force && (existingCount || 0) > 0) {
      await db.from(TABLES.AUDIO_HASHES).delete().neq('id', '')
      await db.from(TABLES.SEARCH_HISTORY).delete().neq('id', '')
      await db.from(TABLES.SONGS).delete().neq('id', '')
      console.log('Cleared existing data for re-seeding')
    }
    
    // Create songs with optimized fingerprint hashes
    let totalHashes = 0
    let totalPeaks = 0
    
    for (const songData of sampleSongs) {
      // Generate peaks for 15 seconds of audio
      const peaks = generateSongPeaks(
        songData.baseFreqs,
        [0, 15],
        songData.intensity,
        songData.seed
      )
      
      // Generate hashes from peaks
      const hashes = generateHashesFromPeaks(peaks)
      
      // Generate UUID for song
      const songId = crypto.randomUUID()
      
      // Create song
      const { error: songError } = await db
        .from(TABLES.SONGS)
        .insert({
          id: songId,
          title: songData.title,
          artist: songData.artist,
          album: songData.album,
          album_art: songData.albumArt,
          spotify_url: songData.spotifyUrl,
          apple_music_url: songData.appleMusicUrl,
          youtube_url: songData.youtubeUrl,
          duration: songData.duration
        })
      
      if (songError) {
        console.error('Error creating song:', songError)
        continue
      }
      
      // Create hashes in batches
      const hashBatchSize = 500
      for (let i = 0; i < hashes.length; i += hashBatchSize) {
        const batch = hashes.slice(i, i + hashBatchSize)
        const { error: hashError } = await db
          .from(TABLES.AUDIO_HASHES)
          .insert(batch.map(h => ({
            id: crypto.randomUUID(),
            song_id: songId,
            hash: h.hash,
            anchor_time: h.anchorTime
          })))
        
        if (hashError) {
          console.error('Error creating hashes:', hashError)
        }
      }
      
      totalHashes += hashes.length
      totalPeaks += peaks.length
      console.log(`✅ Created: ${songData.title} by ${songData.artist} | ${peaks.length} peaks → ${hashes.length} hashes`)
    }
    
    return NextResponse.json({ 
      success: true, 
      message: `Seeded ${sampleSongs.length} songs with ${totalHashes} total hashes`,
      seeded: true,
      stats: {
        songCount: sampleSongs.length,
        totalPeaks,
        totalHashes,
        avgPeaksPerSong: Math.round(totalPeaks / sampleSongs.length),
        avgHashesPerSong: Math.round(totalHashes / sampleSongs.length),
        parameters: {
          sampleRate: TARGET_SAMPLE_RATE,
          fftSize: 2048,
          bandpassLow: BANDPASS_LOW,
          bandpassHigh: BANDPASS_HIGH,
          targetZoneSize: TARGET_ZONE_SIZE,
          histogramBinWidth: 0.1,
          sliceInterval: '50ms'
        }
      }
    })
  } catch (error) {
    console.error('Seed error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to seed database', details: String(error) },
      { status: 500 }
    )
  }
}

function getTableCreationSQL(): string {
  return `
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

CREATE TABLE IF NOT EXISTS audio_hashes (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id TEXT NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  hash TEXT NOT NULL,
  anchor_time REAL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS search_history (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  song_id TEXT REFERENCES songs(id) ON DELETE SET NULL,
  matched BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audio_hashes_hash ON audio_hashes(hash);
CREATE INDEX IF NOT EXISTS idx_audio_hashes_song_id ON audio_hashes(song_id);
CREATE INDEX IF NOT EXISTS idx_search_history_song_id ON search_history(song_id);
`
}
