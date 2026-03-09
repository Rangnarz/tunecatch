import { NextRequest, NextResponse } from 'next/server'
import { db, TABLES } from '@/lib/db'

export async function GET() {
  try {
    const { data: songs, error } = await db
      .from(TABLES.SONGS)
      .select('id, title, artist, album, album_art, spotify_url, apple_music_url, youtube_url, duration, created_at')
      .order('created_at', { ascending: false })
    
    if (error) {
      console.error('Error fetching songs:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch songs' },
        { status: 500 }
      )
    }

    // Get hash counts for each song
    const songsWithCounts = await Promise.all(
      (songs || []).map(async (song) => {
        const { count, error: countError } = await db
          .from(TABLES.AUDIO_HASHES)
          .select('*', { count: 'exact', head: true })
          .eq('song_id', song.id)
        
        return {
          id: song.id,
          title: song.title,
          artist: song.artist,
          album: song.album,
          albumArt: song.album_art,
          spotifyUrl: song.spotify_url,
          appleMusicUrl: song.apple_music_url,
          youtubeUrl: song.youtube_url,
          duration: song.duration,
          hashCount: count || 0
        }
      })
    )

    return NextResponse.json({ 
      success: true, 
      data: songsWithCounts
    })
  } catch (error) {
    console.error('Error fetching songs:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch songs' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    const { 
      title, 
      artist, 
      album, 
      albumArt, 
      spotifyUrl, 
      appleMusicUrl, 
      youtubeUrl, 
      duration, 
      hashes 
    } = body

    if (!title || !artist || !hashes || !Array.isArray(hashes)) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: title, artist, hashes' },
        { status: 400 }
      )
    }

    const songId = crypto.randomUUID()

    // Create song
    const { error: songError } = await db
      .from(TABLES.SONGS)
      .insert({
        id: songId,
        title,
        artist,
        album: album ?? null,
        album_art: albumArt ?? null,
        spotify_url: spotifyUrl ?? null,
        apple_music_url: appleMusicUrl ?? null,
        youtube_url: youtubeUrl ?? null,
        duration: duration ?? null
      })

    if (songError) {
      console.error('Error creating song:', songError)
      return NextResponse.json(
        { success: false, error: 'Failed to create song' },
        { status: 500 }
      )
    }

    // Create hashes
    const { error: hashError } = await db
      .from(TABLES.AUDIO_HASHES)
      .insert(hashes.map((h: { hash: string; anchorTime: number }) => ({
        id: crypto.randomUUID(),
        song_id: songId,
        hash: h.hash,
        anchor_time: h.anchorTime
      })))

    if (hashError) {
      console.error('Error creating hashes:', hashError)
    }

    return NextResponse.json({ 
      success: true, 
      data: { id: songId, title, artist } 
    })
  } catch (error) {
    console.error('Error creating song:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to create song' },
      { status: 500 }
    )
  }
}
