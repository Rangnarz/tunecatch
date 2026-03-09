'use client'

import { motion } from 'framer-motion'
import { Mic, MicOff } from 'lucide-react'

interface MicrophoneButtonProps {
  isRecording: boolean
  onClick: () => void
  disabled?: boolean
}

export function MicrophoneButton({ isRecording, onClick, disabled }: MicrophoneButtonProps) {
  return (
    <div className="relative">
      {/* Outer ring animation when recording */}
      {isRecording && (
        <>
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-red-500"
            initial={{ scale: 1, opacity: 0.5 }}
            animate={{ 
              scale: [1, 1.3, 1],
              opacity: [0.5, 0, 0.5]
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: 'easeInOut'
            }}
            style={{ transform: 'translate(-50%, -50%)', left: '50%', top: '50%' }}
          />
          <motion.div
            className="absolute inset-0 rounded-full bg-gradient-to-r from-purple-500 via-pink-500 to-red-500"
            initial={{ scale: 1, opacity: 0.3 }}
            animate={{ 
              scale: [1, 1.5, 1],
              opacity: [0.3, 0, 0.3]
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: 0.3
            }}
            style={{ transform: 'translate(-50%, -50%)', left: '50%', top: '50%' }}
          />
        </>
      )}

      {/* Main button */}
      <motion.button
        onClick={onClick}
        disabled={disabled}
        className={`
          relative z-10 w-32 h-32 rounded-full 
          flex items-center justify-center
          transition-all duration-300
          ${isRecording 
            ? 'bg-gradient-to-br from-red-500 to-pink-600 shadow-lg shadow-red-500/30' 
            : 'bg-gradient-to-br from-purple-600 via-pink-500 to-red-500 shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 hover:scale-105'
          }
          ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
        `}
        whileTap={{ scale: 0.95 }}
        whileHover={{ scale: disabled ? 1 : 1.05 }}
      >
        <motion.div
          animate={isRecording ? { scale: [1, 1.1, 1] } : {}}
          transition={{
            duration: 0.5,
            repeat: isRecording ? Infinity : 0,
            ease: 'easeInOut'
          }}
        >
          {isRecording ? (
            <MicOff className="w-12 h-12 text-white" />
          ) : (
            <Mic className="w-12 h-12 text-white" />
          )}
        </motion.div>
      </motion.button>
    </div>
  )
}
