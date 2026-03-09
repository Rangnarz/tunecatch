'use client'

import { motion } from 'framer-motion'

interface AudioVisualizerProps {
  frequencyData: Uint8Array | null
  isRecording: boolean
}

export function AudioVisualizer({ frequencyData, isRecording }: AudioVisualizerProps) {
  // Create array of bar indices
  const barCount = 32
  const bars = Array.from({ length: barCount }, (_, i) => i)

  const getBarHeight = (index: number): number => {
    if (!frequencyData) return 4

    // Sample frequency data at different positions
    const binSize = Math.floor(frequencyData.length / barCount)
    const dataIndex = index * binSize
    
    // Get average of nearby bins for smoother visualization
    let sum = 0
    const range = 2
    let count = 0
    for (let i = Math.max(0, dataIndex - range); i < Math.min(frequencyData.length, dataIndex + range); i++) {
      sum += frequencyData[i]
      count++
    }
    
    const average = count > 0 ? sum / count : 0
    
    // Scale to min 4px, max 120px
    return Math.max(4, (average / 255) * 120)
  }

  return (
    <div className="flex items-center justify-center gap-1 h-32 w-full max-w-md mx-auto">
      {bars.map((index) => (
        <motion.div
          key={index}
          className="w-2 rounded-full bg-gradient-to-t from-purple-500 via-pink-500 to-red-500"
          animate={{
            height: isRecording ? getBarHeight(index) : 4,
            opacity: isRecording ? 1 : 0.3
          }}
          transition={{
            duration: 0.05,
            ease: 'easeOut'
          }}
        />
      ))}
    </div>
  )
}
