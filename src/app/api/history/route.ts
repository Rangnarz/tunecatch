import { NextRequest, NextResponse } from 'next/server'
import { db, TABLES } from '@/lib/db'

export async function GET() {
  try {
    const { data: history, error } = await db
      .from(TABLES.SEARCH_HISTORY)
      .select(`
        id,
        song_id,
        matched,
        created_at,
        songs (
          id,
          title,
          artist,
          album,
          album_art,
          spotify_url,
          apple_music_url,
          youtube_url,
          duration
        )
      `)
      .order('created_at', { ascending: false })
      .limit(50)
    
    if (error) {
      console.error('Error fetching history:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to fetch history' },
        { status: 500 }
      )
    }

    // Transform data to match expected format
    const transformedHistory = (history || []).map(item => ({
      id: item.id,
      songId: item.song_id,
      matched: item.matched,
      createdAt: item.created_at,
      song: item.songs ? {
        id: item.songs.id,
        title: item.songs.title,
        artist: item.songs.artist,
        album: item.songs.album,
        albumArt: item.songs.album_art,
        spotifyUrl: item.songs.spotify_url,
        appleMusicUrl: item.songs.apple_music_url,
        youtubeUrl: item.songs.youtube_url,
        duration: item.songs.duration
      } : null
    }))

    return NextResponse.json({ success: true, data: transformedHistory })
  } catch (error) {
    console.error('Error fetching history:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch history' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { songId, matched } = body

    const { data, error } = await db
      .from(TABLES.SEARCH_HISTORY)
      .insert({
        id: crypto.randomUUID(),
        song_id: songId || null,
        matched: matched ?? false
      })
      .select()
      .single()

    if (error) {
      console.error('Error saving to history:', error)
      return NextResponse.json(
        { success: false, error: 'Failed to save to history' },
        { status: 500 }
      )
    }

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error('Error saving to history:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to save to history' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (id) {
      const { error } = await db
        .from(TABLES.SEARCH_HISTORY)
        .delete()
        .eq('id', id)
      
      if (error) {
        console.error('Error deleting history item:', error)
        return NextResponse.json(
          { success: false, error: 'Failed to delete history item' },
          { status: 500 }
        )
      }
    } else {
      // Clear all history
      const { error } = await db
        .from(TABLES.SEARCH_HISTORY)
        .delete()
        .neq('id', '')
      
      if (error) {
        console.error('Error clearing history:', error)
        return NextResponse.json(
          { success: false, error: 'Failed to clear history' },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting history:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to delete history' },
      { status: 500 }
    )
  }
}
