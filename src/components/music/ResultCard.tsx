'use client'

import { motion } from 'framer-motion'
import { Music, ExternalLink, RefreshCw, Frown, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Song {
  id: string
  title: string
  artist: string
  album: string | null
  albumArt: string | null
  spotifyUrl: string | null
  appleMusicUrl: string | null
  youtubeUrl: string | null
  duration: number | null
}

interface ResultCardProps {
  matched: boolean
  song?: Song | null
  aiSuggestion?: string
  confidence?: number
  onReset: () => void
}

// Minimum confidence threshold (50%)
// With synthetic seed data and limited frequency bands, realistic confidence is 52-56%
const MIN_CONFIDENCE = 0.50

export function ResultCard({ matched, song, aiSuggestion, confidence, onReset }: ResultCardProps) {
  // Check if confidence meets minimum threshold
  const isHighConfidence = confidence !== undefined && confidence >= MIN_CONFIDENCE
  
  // Only show song if matched AND confidence >= 80%
  const showSong = matched && song && isHighConfidence

  if (showSong) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="flex flex-col items-center gap-6 p-6"
      >
        {/* Album Art */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
          className="relative"
        >
          {song.albumArt ? (
            <img
              src={song.albumArt}
              alt={song.album || song.title}
              className="w-64 h-64 rounded-2xl shadow-2xl object-cover"
            />
          ) : (
            <div className="w-64 h-64 rounded-2xl shadow-2xl bg-gradient-to-br from-purple-600 via-pink-500 to-red-500 flex items-center justify-center">
              <Music className="w-24 h-24 text-white/80" />
            </div>
          )}
          
          {/* Confidence badge */}
          {confidence && (
            <div className="absolute -top-2 -right-2 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full shadow-lg">
              {Math.round(confidence * 100)}% match
            </div>
          )}
        </motion.div>

        {/* Song Info */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-center"
        >
          <h2 className="text-2xl font-bold text-white mb-1">{song.title}</h2>
          <p className="text-lg text-white/70">{song.artist}</p>
          {song.album && (
            <p className="text-sm text-white/50 mt-1">{song.album}</p>
          )}
        </motion.div>

        {/* Streaming Links */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="flex flex-wrap gap-3 justify-center"
        >
          {song.spotifyUrl && (
            <a
              href={song.spotifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#1DB954] hover:bg-[#1ed760] text-white rounded-full transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"/>
              </svg>
              Spotify
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          
          {song.appleMusicUrl && (
            <a
              href={song.appleMusicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-pink-500 to-red-500 hover:from-pink-600 hover:to-red-600 text-white rounded-full transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.401-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.802.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.042-1.785-.455-2.105-1.245-.38-.94-.067-2.04.77-2.643.37-.265.79-.4 1.24-.46.376-.05.754-.063 1.13-.1.326-.033.65-.1.914-.332.164-.143.232-.333.232-.56V8.626c0-.104-.035-.15-.14-.167-.1-.016-.2-.023-.3-.04L9.627 7.637c-.093-.017-.187-.033-.28-.044-.24-.03-.25-.02-.25.21v8.112c0 .45-.05.894-.24 1.31-.32.7-.87 1.122-1.6 1.31-.38.1-.77.15-1.16.17-.96.04-1.8-.47-2.11-1.28-.37-.95-.04-2.07.82-2.66.37-.25.78-.38 1.22-.44.42-.06.84-.08 1.26-.12.2-.02.4-.06.58-.16.2-.1.3-.27.3-.5V5.95c0-.32.1-.46.4-.52.18-.03.36-.04.54-.06l7.17-.99 1.12-.15c.16-.02.23.02.23.2v5.69z"/>
              </svg>
              Apple Music
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
          
          {song.youtubeUrl && (
            <a
              href={song.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-full transition-colors"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
              </svg>
              YouTube
              <ExternalLink className="w-4 h-4" />
            </a>
          )}
        </motion.div>

        {/* Try Again Button */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Button
            onClick={onReset}
            variant="outline"
            className="border-white/20 text-white hover:bg-white/10"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            ค้นหาเพลงใหม่
          </Button>
        </motion.div>
      </motion.div>
    )
  }

  // No match found or low confidence
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="flex flex-col items-center gap-6 p-6 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
        className="w-32 h-32 rounded-full bg-white/10 flex items-center justify-center"
      >
        <VolumeX className="w-16 h-16 text-white/60" />
      </motion.div>

      <div>
        <h2 className="text-xl font-semibold text-white mb-2">
          ไม่พบเพลง
        </h2>
        <p className="text-white/60 max-w-md">
          กรุณาอยู่ในที่เงียบหรือลองอีกครั้ง
        </p>
        {confidence !== undefined && confidence > 0 && (
          <p className="text-white/40 text-sm mt-2">
            ความใกล้เคียง: {Math.round(confidence * 100)}% (ต้องการอย่างน้อย 50%)
          </p>
        )}
      </div>

      {aiSuggestion && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="bg-white/5 border border-white/10 rounded-lg p-4 max-w-md"
        >
          <p className="text-sm text-white/80">{aiSuggestion}</p>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
      >
        <Button
          onClick={onReset}
          className="bg-gradient-to-r from-purple-600 to-pink-500 hover:from-purple-700 hover:to-pink-600 text-white"
        >
          <RefreshCw className="w-4 h-4 mr-2" />
          ลองอีกครั้ง
        </Button>
      </motion.div>
    </motion.div>
  )
}
