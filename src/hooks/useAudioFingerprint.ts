'use client'

import { useCallback, useRef } from 'react'
import { 
  detectPeaksFromSlices,
  generateHashPairs,
  serializeFingerprint,
  applyBandpassFilter,
  normalizeFrequencyData,
  calculateDynamicThreshold,
  type Peak,
  type HashPair,
  TARGET_SAMPLE_RATE,
  FFT_SIZE,
  FREQ_BANDS,
  BASE_THRESHOLD,
  BANDPASS_LOW,
  BANDPASS_HIGH
} from '@/lib/fingerprint'

export interface AudioCharacteristics {
  dominantFreqs: number[]
  avgEnergy: number
  tempo: number | null
  freqRange: string
}

export function useAudioFingerprint() {
  const frequencySlicesRef = useRef<Array<{ data: Uint8Array; time: number }>>([])

  const resetBuffer = useCallback(() => {
    frequencySlicesRef.current = []
  }, [])

  /**
   * Process a frequency data slice from the analyser
   * Applies bandpass filtering (300-4000 Hz) and normalization
   */
  const processFrequencyData = useCallback((
    frequencyData: Uint8Array,
    timeOffset: number,
    _sampleRate: number = TARGET_SAMPLE_RATE,
    _fftSize: number = FFT_SIZE
  ) => {
    // Step 1: Apply bandpass filter (300-4000 Hz)
    let processedData = applyBandpassFilter(frequencyData, TARGET_SAMPLE_RATE, FFT_SIZE)
    
    // Step 2: Normalize (Peak Normalization)
    processedData = normalizeFrequencyData(processedData)
    
    frequencySlicesRef.current.push({
      data: processedData,
      time: timeOffset
    })
  }, [])

  /**
   * Generate fingerprint from all collected frequency slices
   * Uses Dynamic Threshold for peak detection
   */
  const getFingerprint = useCallback((): HashPair[] => {
    const slices = frequencySlicesRef.current
    
    if (slices.length === 0) {
      return []
    }

    // Detect peaks with Dynamic Threshold
    const peaks = detectPeaksFromSlices(slices, TARGET_SAMPLE_RATE, FFT_SIZE)
    
    if (peaks.length === 0) {
      return []
    }

    // Generate hash pairs
    const hashes = generateHashPairs(peaks)
    
    return hashes
  }, [])

  /**
   * Get serialized fingerprint for API transmission
   */
  const getSerializedFingerprint = useCallback((): string => {
    const hashes = getFingerprint()
    return serializeFingerprint(hashes)
  }, [getFingerprint])

  /**
   * Get audio characteristics (for display/debugging)
   */
  const getAudioCharacteristics = useCallback((): AudioCharacteristics => {
    const slices = frequencySlicesRef.current
    
    if (slices.length === 0) {
      return {
        dominantFreqs: [],
        avgEnergy: 0,
        tempo: null,
        freqRange: 'unknown'
      }
    }

    let totalEnergy = 0
    const bandEnergies = new Array(FREQ_BANDS.length).fill(0)
    
    for (const slice of slices) {
      for (let i = 0; i < slice.data.length; i++) {
        const magnitude = slice.data[i] / 255
        totalEnergy += magnitude
        
        // Determine which band this bin belongs to
        const freqHz = (i * TARGET_SAMPLE_RATE) / FFT_SIZE
        for (let b = 0; b < FREQ_BANDS.length; b++) {
          if (freqHz >= FREQ_BANDS[b].low && freqHz < FREQ_BANDS[b].high) {
            bandEnergies[b] += magnitude
            break
          }
        }
      }
    }
    
    const avgEnergy = totalEnergy / (slices.length * slices[0].data.length)
    
    // Get dominant frequency bands
    const bandIndices = bandEnergies
      .map((energy, idx) => ({ energy, band: idx }))
      .sort((a, b) => b.energy - a.energy)
      .slice(0, 5)
      .map(item => FREQ_BANDS[item.band].low)
    
    // Get peaks for tempo estimation
    const peaks = detectPeaksFromSlices(slices, TARGET_SAMPLE_RATE, FFT_SIZE)
    let tempo: number | null = null
    
    if (peaks.length >= 4) {
      const intervals: number[] = []
      for (let i = 1; i < peaks.length; i++) {
        intervals.push(peaks[i].time - peaks[i - 1].time)
      }
      const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length
      if (avgInterval > 0) {
        tempo = Math.round(60 / avgInterval)
      }
    }

    return {
      dominantFreqs: bandIndices,
      avgEnergy: parseFloat(avgEnergy.toFixed(3)),
      tempo: tempo && tempo > 30 && tempo < 300 ? tempo : null,
      freqRange: `${BANDPASS_LOW}-${BANDPASS_HIGH} Hz`
    }
  }, [])

  /**
   * Get peak count (for debugging)
   */
  const getPeakCount = useCallback((): number => {
    const slices = frequencySlicesRef.current
    if (slices.length === 0) return 0
    return detectPeaksFromSlices(slices, TARGET_SAMPLE_RATE, FFT_SIZE).length
  }, [])

  /**
   * Get hash count (for debugging)
   */
  const getHashCount = useCallback((): number => {
    return getFingerprint().length
  }, [getFingerprint])

  /**
   * Get dynamic threshold for current audio (for debugging)
   */
  const getCurrentThreshold = useCallback((): number => {
    const slices = frequencySlicesRef.current
    if (slices.length === 0) return BASE_THRESHOLD
    const lastSlice = slices[slices.length - 1]
    return calculateDynamicThreshold(lastSlice.data, 0, lastSlice.data.length - 1)
  }, [])

  return {
    processFrequencyData,
    getFingerprint,
    getSerializedFingerprint,
    getAudioCharacteristics,
    getPeakCount,
    getHashCount,
    getCurrentThreshold,
    resetBuffer,
    // Export constants for use in components
    SAMPLE_RATE: TARGET_SAMPLE_RATE,
    FFT_SIZE,
    FREQ_BANDS,
    BASE_THRESHOLD,
    BANDPASS_LOW,
    BANDPASS_HIGH
  }
}
