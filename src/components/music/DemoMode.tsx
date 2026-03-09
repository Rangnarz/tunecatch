'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { X, Music, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

interface DemoSong {
  id: string
  title: string
  artist: string
  album: string | null
  albumArt: string | null
}

interface DemoModeProps {
  isOpen: boolean
  onClose: () => void
  songs: DemoSong[]
  onSelectSong: (song: DemoSong) => void
}

export function DemoMode({ isOpen, onClose, songs, onSelectSong }: DemoModeProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />

          {/* Panel */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 max-h-[70vh] bg-slate-900/95 backdrop-blur-lg border-t border-white/10 rounded-t-3xl z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Play className="w-5 h-5 text-purple-400" />
                <h2 className="text-lg font-semibold text-white">โหมดทดสอบ</h2>
              </div>
              <Button
                onClick={onClose}
                variant="ghost"
                size="icon"
                className="text-white/60 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </Button>
            </div>

            {/* Info */}
            <div className="px-4 py-2 bg-purple-500/10 border-b border-white/5">
              <p className="text-sm text-purple-300 text-center">
                เลือกเพลงเพื่อจำลองการค้นหา (ไม่ต้องบันทึกเสียงจริง)
              </p>
            </div>

            {/* Song List */}
            <ScrollArea className="h-[calc(70vh-120px)]">
              <div className="p-4 grid gap-2">
                {songs.map((song) => (
                  <motion.button
                    key={song.id}
                    onClick={() => onSelectSong(song)}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/5 hover:border-purple-500/50 transition-all text-left flex items-center gap-3"
                  >
                    {/* Album Art */}
                    <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0">
                      {song.albumArt ? (
                        <img
                          src={song.albumArt}
                          alt={song.album || song.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-purple-600 to-pink-500 flex items-center justify-center">
                          <Music className="w-6 h-6 text-white/80" />
                        </div>
                      )}
                    </div>

                    {/* Song Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-white font-medium truncate">
                        {song.title}
                      </p>
                      <p className="text-white/60 text-sm truncate">
                        {song.artist}
                      </p>
                      {song.album && (
                        <p className="text-white/40 text-xs truncate">
                          {song.album}
                        </p>
                      )}
                    </div>

                    {/* Play Icon */}
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
                      <Play className="w-5 h-5 text-white ml-0.5" />
                    </div>
                  </motion.button>
                ))}
              </div>
            </ScrollArea>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
