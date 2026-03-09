'use client'

import { useState, useRef, useCallback, useEffect } from 'react'
import { FFT_SIZE } from '@/lib/fingerprint'

export interface AudioRecorderState {
  isRecording: boolean
  isSupported: boolean
  error: string | null
  duration: number
  frequencyData: Uint8Array | null
}

/**
 * useAudioRecorder Hook
 * 
 * Captures audio from the microphone using Web Audio API.
 * 
 * Note: Web Audio API captures at the device's native sample rate
 * (usually 44100 Hz). The AnalyserNode provides frequency data based
 * on this sample rate. The fingerprint algorithm handles the 
 * bandpass filtering (300-4000 Hz) appropriately.
 * 
 * FFT_SIZE = 2048 gives us:
 * - Frequency Bin Count = 1024
 * - Frequency Resolution ≈ 43 Hz (at 44100 Hz sample rate)
 */
export function useAudioRecorder() {
  const [state, setState] = useState<AudioRecorderState>({
    isRecording: false,
    isSupported: false,
    error: null,
    duration: 0,
    frequencyData: null
  })

  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const mediaStreamRef = useRef<MediaStream | null>(null)
  const animationFrameRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)
  const durationIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const isRecordingRef = useRef<boolean>(false)
  const updateFrequencyDataRef = useRef<(() => void) | null>(null)

  // Check audio support on client side only (after hydration)
  useEffect(() => {
    const isSupported = typeof window !== 'undefined' && 
      ('AudioContext' in window || 'webkitAudioContext' in window)
    
    setState(prev => ({ ...prev, isSupported }))
  }, [])

  const stopRecording = useCallback(() => {
    // Stop animation frame
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = null
    }

    // Stop duration interval
    if (durationIntervalRef.current) {
      clearInterval(durationIntervalRef.current)
      durationIntervalRef.current = null
    }

    // Stop media stream tracks
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop())
      mediaStreamRef.current = null
    }

    // Close audio context
    if (audioContextRef.current) {
      audioContextRef.current.close()
      audioContextRef.current = null
    }

    analyserRef.current = null
    isRecordingRef.current = false

    setState(prev => ({ 
      ...prev, 
      isRecording: false,
      frequencyData: null
    }))
  }, [])

  // Create the update frequency data function
  useEffect(() => {
    updateFrequencyDataRef.current = () => {
      if (!analyserRef.current) return

      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
      analyserRef.current.getByteFrequencyData(dataArray)
      
      setState(prev => ({ ...prev, frequencyData: dataArray }))

      if (isRecordingRef.current && updateFrequencyDataRef.current) {
        animationFrameRef.current = requestAnimationFrame(updateFrequencyDataRef.current)
      }
    }
  }, [])

  const startRecording = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, error: null }))

      // Request microphone access with optimized settings
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          // Request lower sample rate if possible (helps with downsampling)
          sampleRate: 16000
        } 
      })
      
      mediaStreamRef.current = stream

      // Create audio context
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const audioContext = new AudioContextClass()
      audioContextRef.current = audioContext

      // Create analyser node with optimized FFT size
      const analyser = audioContext.createAnalyser()
      analyser.fftSize = FFT_SIZE  // 2048
      analyser.smoothingTimeConstant = 0.3  // Lower for more responsive peaks
      analyser.minDecibels = -90  // Lower threshold for quieter sounds
      analyser.maxDecibels = -10
      analyserRef.current = analyser

      // Connect stream to analyser
      const source = audioContext.createMediaStreamSource(stream)
      source.connect(analyser)

      // Log actual sample rate for debugging
      console.log('Audio Context Sample Rate:', audioContext.sampleRate)
      console.log('Analyser FFT Size:', analyser.fftSize)
      console.log('Frequency Bin Count:', analyser.frequencyBinCount)
      console.log('Frequency Resolution:', audioContext.sampleRate / analyser.fftSize, 'Hz per bin')

      startTimeRef.current = Date.now()
      isRecordingRef.current = true
      
      setState(prev => ({ 
        ...prev, 
        isRecording: true,
        duration: 0
      }))

      // Start updating frequency data
      if (updateFrequencyDataRef.current) {
        animationFrameRef.current = requestAnimationFrame(updateFrequencyDataRef.current)
      }

      // Update duration every 100ms
      durationIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - startTimeRef.current) / 1000
        setState(prev => ({ ...prev, duration: elapsed }))
      }, 100)

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to access microphone'
      setState(prev => ({ 
        ...prev, 
        error: errorMessage,
        isRecording: false 
      }))
    }
  }, [])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopRecording()
    }
  }, [stopRecording])

  const getFrequencyData = useCallback((): Uint8Array | null => {
    if (!analyserRef.current) return null
    
    const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount)
    analyserRef.current.getByteFrequencyData(dataArray)
    return dataArray
  }, [])

  /**
   * Get the actual sample rate of the audio context
   */
  const getSampleRate = useCallback((): number => {
    return audioContextRef.current?.sampleRate || 44100
  }, [])

  return {
    ...state,
    startRecording,
    stopRecording,
    getFrequencyData,
    getSampleRate
  }
}
