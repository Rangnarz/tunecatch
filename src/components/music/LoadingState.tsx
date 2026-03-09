'use client'

import { motion } from 'framer-motion'
import { useState, useEffect, useMemo } from 'react'

interface LoadingStateProps {
  message?: string
}

const messages = [
  'กำลังวิเคราะห์คลื่นเสียง...',
  'กำลังค้นหาในฐานข้อมูล...',
  'กำลังจับคู่รูปแบบเสียง...',
  'เกือบได้ผลลัพธ์แล้ว...'
]

export function LoadingState({ message }: LoadingStateProps) {
  const [messageIndex, setMessageIndex] = useState(0)

  // Use derived state for the current message
  const currentMessage = useMemo(() => {
    return message || messages[messageIndex]
  }, [message, messageIndex])

  useEffect(() => {
    if (message) return

    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % messages.length)
    }, 2000)

    return () => clearInterval(interval)
  }, [message])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col items-center gap-6 p-6"
    >
      {/* Animated loader */}
      <div className="relative w-24 h-24">
        {/* Outer ring */}
        <motion.div
          className="absolute inset-0 rounded-full border-4 border-purple-500/20"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
        
        {/* Spinning gradient */}
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'conic-gradient(from 0deg, transparent, #a855f7, #ec4899, transparent)'
          }}
          animate={{ rotate: 360 }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        />
        
        {/* Inner circle */}
        <div className="absolute inset-2 rounded-full bg-slate-900 flex items-center justify-center">
          <motion.div
            className="w-8 h-8 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
            animate={{ scale: [1, 0.8, 1] }}
            transition={{ duration: 1, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
      </div>

      {/* Message */}
      <motion.p
        key={currentMessage}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
        className="text-lg text-white/80 text-center"
      >
        {currentMessage}
      </motion.p>

      {/* Animated dots */}
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="w-2 h-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"
            animate={{
              y: [0, -8, 0],
              opacity: [0.5, 1, 0.5]
            }}
            transition={{
              duration: 0.6,
              repeat: Infinity,
              delay: i * 0.2,
              ease: 'easeInOut'
            }}
          />
        ))}
      </div>
    </motion.div>
  )
}
