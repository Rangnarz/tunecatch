import { NextRequest, NextResponse } from 'next/server'
import { db, TABLES } from '@/lib/db'
import { 
  matchSong,
  deserializeFingerprint,
  type HashPair
} from '@/lib/fingerprint'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { fingerprint, demoSongId } = body

    console.log('Received request:', { 
      hasFingerprint: !!fingerprint, 
      fingerprintLength: fingerprint ? JSON.parse(fingerprint).length : 0,
      demoSongId 
    })

    // Demo mode: Direct song selection with high confidence
    if (demoSongId) {
      const { data: song, error } = await db
        .from(TABLES.SONGS)
        .select('*')
        .eq('id', demoSongId)
        .single()

      if (song) {
        // Save to search history
        await db
          .from(TABLES.SEARCH_HISTORY)
          .insert({
            id: crypto.randomUUID(),
            song_id: song.id,
            matched: true
          })

        console.log('Demo mode: returning song', song.title)

        return NextResponse.json({
          success: true,
          matched: true,
          song: {
            id: song.id,
            title: song.title,
            artist: song.artist,
            album: song.album,
            albumArt: song.album_art,
            spotifyUrl: song.spotify_url,
            appleMusicUrl: song.apple_music_url,
            youtubeUrl: song.youtube_url,
            duration: song.duration
          },
          confidence: 0.95,
          algorithm: 'demo-mode'
        })
      }
    }

    if (!fingerprint) {
      return NextResponse.json(
        { success: false, error: 'Missing fingerprint data' },
        { status: 400 }
      )
    }

    // Parse the incoming fingerprint (hash pairs)
    let queryHashes: HashPair[]
    try {
      queryHashes = typeof fingerprint === 'string' 
        ? deserializeFingerprint(fingerprint) 
        : fingerprint
    } catch (e) {
      console.error('Failed to parse fingerprint:', e)
      return NextResponse.json(
        { success: false, error: 'Invalid fingerprint format' },
        { status: 400 }
      )
    }

    console.log('Query hashes count:', queryHashes.length)

    if (queryHashes.length === 0) {
      await db
        .from(TABLES.SEARCH_HISTORY)
        .insert({
          id: crypto.randomUUID(),
          song_id: null,
          matched: false
        })

      return NextResponse.json({
        success: true,
        matched: false,
        message: 'No fingerprint hashes generated from audio',
        confidence: 0
      })
    }

    // Get hash values for lookup
    const hashValues = [...new Set(queryHashes.map(h => h.hash))]
    
    console.log('Unique hash values:', hashValues.length)
    
    // Get matching hashes from database - fetch in batches to avoid URL length limits
    const batchSize = 500
    let allStoredHashes: Array<{ song_id: string; hash: string; anchor_time: number }> = []
    
    for (let i = 0; i < hashValues.length; i += batchSize) {
      const batch = hashValues.slice(i, i + batchSize)
      const { data, error } = await db
        .from(TABLES.AUDIO_HASHES)
        .select('song_id, hash, anchor_time')
        .in('hash', batch)
      
      if (data) {
        allStoredHashes = allStoredHashes.concat(data)
      }
      if (error) {
        console.error('Error fetching hashes:', error)
      }
    }

    console.log(`Query hashes: ${queryHashes.length}, Matching hashes found: ${allStoredHashes.length}`)

    if (allStoredHashes.length === 0) {
      await db
        .from(TABLES.SEARCH_HISTORY)
        .insert({
          id: crypto.randomUUID(),
          song_id: null,
          matched: false
        })

      return NextResponse.json({
        success: true,
        matched: false,
        message: 'No matching hashes found in database',
        confidence: 0,
        stats: {
          queryHashes: queryHashes.length,
          storedHashes: 0
        }
      })
    }

    // Run the matching algorithm with time alignment
    const match = matchSong(queryHashes, allStoredHashes.map(h => ({
      songId: h.song_id,
      hash: h.hash,
      anchorTime: h.anchor_time
    })))

    console.log('Match result:', match)

    if (match) {
      const { data: song, error } = await db
        .from(TABLES.SONGS)
        .select('*')
        .eq('id', match.songId)
        .single()

      if (song) {
        // Save to search history
        await db
          .from(TABLES.SEARCH_HISTORY)
          .insert({
            id: crypto.randomUUID(),
            song_id: song.id,
            matched: true
          })

        return NextResponse.json({
          success: true,
          matched: true,
          song: {
            id: song.id,
            title: song.title,
            artist: song.artist,
            album: song.album,
            albumArt: song.album_art,
            spotifyUrl: song.spotify_url,
            appleMusicUrl: song.apple_music_url,
            youtubeUrl: song.youtube_url,
            duration: song.duration
          },
          confidence: match.confidence,
          timeOffset: match.offset,
          algorithm: 'shazam-like',
          stats: {
            queryHashes: queryHashes.length,
            matchedHashes: allStoredHashes.length
          }
        })
      }
    }

    // No match found
    await db
      .from(TABLES.SEARCH_HISTORY)
      .insert({
        id: crypto.randomUUID(),
        song_id: null,
        matched: false
      })

    return NextResponse.json({
      success: true,
      matched: false,
      message: 'No song matched with sufficient confidence',
      confidence: 0,
      stats: {
        queryHashes: queryHashes.length,
        matchedHashes: allStoredHashes.length
      }
    })

  } catch (error) {
    console.error('Error in recognition:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to process recognition request', details: String(error) },
      { status: 500 }
    )
  }
}
