import { db } from './db'
import { 
  generateFingerprintForStorage, 
  detectPeaksFromSlices, 
  type Peak,
  type StoredFingerprint,
  SAMPLE_RATE,
  FFT_SIZE,
  FREQ_BANDS,
  PEAK_THRESHOLD
} from './fingerprint'

export interface Song {
  id: string
  title: string
  artist: string
  album: string | null
  albumArt: string | null
  spotifyUrl: string | null
  appleMusicUrl: string | null
  youtubeUrl: string | null
  duration: number | null
  createdAt: Date
}

export async function getAllSongs(): Promise<Song[]> {
  const songs = await db.song.findMany({
    orderBy: { createdAt: 'desc' }
  })
  return songs
}

export async function getSongById(id: string): Promise<Song | null> {
  const song = await db.song.findUnique({
    where: { id }
  })
  return song
}

export interface SongWithHashCount extends Song {
  hashCount: number
}

export async function getSongsWithHashCount(): Promise<SongWithHashCount[]> {
  const songs = await db.song.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      _count: {
        select: { hashes: true }
      }
    }
  })
  
  return songs.map(song => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    album: song.album,
    albumArt: song.albumArt,
    spotifyUrl: song.spotifyUrl,
    appleMusicUrl: song.appleMusicUrl,
    youtubeUrl: song.youtubeUrl,
    duration: song.duration,
    createdAt: song.createdAt,
    hashCount: song._count.hashes
  }))
}

/**
 * Create a song with fingerprint hashes
 */
export async function createSongWithData(data: {
  title: string
  artist: string
  album?: string
  albumArt?: string
  spotifyUrl?: string
  appleMusicUrl?: string
  youtubeUrl?: string
  duration?: number
  frequencySlices?: Array<{ data: Uint8Array; time: number }>
  peaks?: Peak[]
}): Promise<Song> {
  let peaks = data.peaks || []
  
  if (data.frequencySlices && data.frequencySlices.length > 0) {
    peaks = detectPeaksFromSlices(data.frequencySlices, SAMPLE_RATE, FFT_SIZE)
  }
  
  const storedHashes = generateFingerprintForStorage(peaks)
  
  const song = await db.song.create({
    data: {
      title: data.title,
      artist: data.artist,
      album: data.album ?? null,
      albumArt: data.albumArt ?? null,
      spotifyUrl: data.spotifyUrl ?? null,
      appleMusicUrl: data.appleMusicUrl ?? null,
      youtubeUrl: data.youtubeUrl ?? null,
      duration: data.duration ?? null,
      hashes: {
        create: storedHashes.map(h => ({
          hash: h.hash,
          anchorTime: h.anchorTime
        }))
      }
    }
  })
  
  return song
}

/**
 * Get all stored hashes for matching
 */
export async function getAllHashes(): Promise<Array<{ songId: string; hash: string; anchorTime: number }>> {
  const hashes = await db.audioHash.findMany({
    select: {
      songId: true,
      hash: true,
      anchorTime: true
    }
  })
  
  return hashes.map(h => ({
    songId: h.songId,
    hash: h.hash,
    anchorTime: h.anchorTime
  }))
}

/**
 * Get hashes by hash value for fast lookup
 */
export async function getHashesByValue(hashValues: string[]): Promise<Map<string, Array<{ songId: string; anchorTime: number }>>> {
  const hashes = await db.audioHash.findMany({
    where: {
      hash: { in: hashValues }
    },
    select: {
      hash: true,
      songId: true,
      anchorTime: true
    }
  })
  
  const hashMap = new Map<string, Array<{ songId: string; anchorTime: number }>>()
  
  for (const h of hashes) {
    if (!hashMap.has(h.hash)) {
      hashMap.set(h.hash, [])
    }
    hashMap.get(h.hash)!.push({
      songId: h.songId,
      anchorTime: h.anchorTime
    })
  }
  
  return hashMap
}

/**
 * Get hash count for a song
 */
export async function getSongHashCount(songId: string): Promise<number> {
  return db.audioHash.count({
    where: { songId }
  })
}

/**
 * Clear all songs and hashes
 */
export async function clearAllSongs(): Promise<void> {
  await db.audioHash.deleteMany()
  await db.searchHistory.deleteMany()
  await db.song.deleteMany()
}
