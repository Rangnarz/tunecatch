'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { X, Music, Trash2, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

interface HistoryItem {
  id: string
  matched: boolean
  createdAt: string
  song: {
    id: string
    title: string
    artist: string
    album: string | null
    albumArt: string | null
  } | null
}

interface HistoryPanelProps {
  isOpen: boolean
  onClose: () => void
  history: HistoryItem[]
  onSelectSong: (song: HistoryItem['song']) => void
  onClearHistory: () => void
}

export function HistoryPanel({ isOpen, onClose, history, onSelectSong, onClearHistory }: HistoryPanelProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    return new Intl.DateTimeFormat('th-TH', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date)
  }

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
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-slate-900/95 backdrop-blur-lg border-l border-white/10 z-50"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-white/60" />
                <h2 className="text-lg font-semibold text-white">ประวัติการค้นหา</h2>
              </div>
              <div className="flex items-center gap-2">
                {history.length > 0 && (
                  <Button
                    onClick={onClearHistory}
                    variant="ghost"
                    size="sm"
                    className="text-white/60 hover:text-white hover:bg-white/10"
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    ล้าง
                  </Button>
                )}
                <Button
                  onClick={onClose}
                  variant="ghost"
                  size="icon"
                  className="text-white/60 hover:text-white hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <ScrollArea className="flex-1 h-[calc(100vh-80px)]">
              {history.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                  <Music className="w-16 h-16 text-white/20 mb-4" />
                  <p className="text-white/40">ยังไม่มีประวัติการค้นหา</p>
                  <p className="text-white/30 text-sm mt-1">
                    เริ่มค้นหาเพลงเพื่อดูประวัติที่นี่
                  </p>
                </div>
              ) : (
                <div className="p-2">
                  {history.map((item) => (
                    <motion.button
                      key={item.id}
                      onClick={() => item.song && onSelectSong(item.song)}
                      disabled={!item.song}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      className={`
                        w-full p-3 rounded-lg mb-2 text-left transition-colors
                        ${item.song 
                          ? 'bg-white/5 hover:bg-white/10 cursor-pointer' 
                          : 'bg-white/5 opacity-60 cursor-not-allowed'
                        }
                      `}
                    >
                      <div className="flex items-center gap-3">
                        {/* Album Art or Placeholder */}
                        <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                          {item.song?.albumArt ? (
                            <img
                              src={item.song.albumArt}
                              alt={item.song.album || ''}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className={`
                              w-full h-full flex items-center justify-center
                              ${item.matched 
                                ? 'bg-gradient-to-br from-purple-600 to-pink-500' 
                                : 'bg-white/10'
                              }
                            `}>
                              <Music className="w-6 h-6 text-white/60" />
                            </div>
                          )}
                        </div>

                        {/* Song Info */}
                        <div className="flex-1 min-w-0">
                          {item.song ? (
                            <>
                              <p className="text-white font-medium truncate">
                                {item.song.title}
                              </p>
                              <p className="text-white/60 text-sm truncate">
                                {item.song.artist}
                              </p>
                            </>
                          ) : (
                            <p className="text-white/60 text-sm">
                              ไม่พบเพลง
                            </p>
                          )}
                        </div>

                        {/* Time */}
                        <div className="text-white/40 text-xs flex-shrink-0">
                          {formatDate(item.createdAt)}
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </ScrollArea>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
