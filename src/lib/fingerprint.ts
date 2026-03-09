/**
 * Audio Fingerprinting Algorithm - Shazam-like Implementation
 * 
 * Optimized Parameters based on research:
 * - SAMPLE_RATE: 16000 Hz (downsampled from 44100)
 * - FFT_SIZE: 2048 (optimal for music)
 * - BANDPASS: 300-4000 Hz (music characteristics range)
 * - HISTOGRAM_BIN_WIDTH: 0.1s (for time drift tolerance)
 * 
 * Processing Pipeline:
 * 1. Mono Conversion (stereo to mono)
 * 2. Downsampling (44100 → 16000 Hz)
 * 3. Bandpass Filtering (300-4000 Hz)
 * 4. Peak Normalization
 * 5. Dynamic Threshold (Local Mean Energy)
 */

// ============================================================================
// Types
// ============================================================================

export interface SpectrogramPoint {
  time: number
  freq: number
  magnitude: number
}

export interface Peak {
  time: number
  freq: number      // Frequency BAND INDEX (0-6)
  freqHz: number
  magnitude: number
}

export interface HashPair {
  hash: string
  anchorTime: number
}

export interface MatchResult {
  songId: string
  score: number
  confidence: number
  offset: number
}

export interface HistogramEntry {
  offset: number
  count: number
}

// ============================================================================
// Constants - OPTIMIZED PARAMETERS
// ============================================================================

// Target Sample Rate (downsampled)
export const TARGET_SAMPLE_RATE = 16000    // Down from 44100 Hz
export const ORIGINAL_SAMPLE_RATE = 44100  // Web Audio API default

// FFT Parameters - Optimized for 16kHz
export const FFT_SIZE = 2048               // Optimal for music at 16kHz
export const HOP_SIZE = FFT_SIZE / 4       // 75% overlap

// Audio Pre-processing Parameters
export const BANDPASS_LOW = 300            // Hz - Cut frequencies below this
export const BANDPASS_HIGH = 4000          // Hz - Cut frequencies above this

// Frequency bands for peak detection - Optimized for 300-4000 Hz range
export const FREQ_BANDS = [
  { low: 300, high: 500 },      // Bass
  { low: 500, high: 800 },      // Low-mid
  { low: 800, high: 1200 },     // Mid
  { low: 1200, high: 1800 },    // Upper-mid
  { low: 1800, high: 2500 },    // Presence
  { low: 2500, high: 3200 },    // High
  { low: 3200, high: 4000 }     // Brilliance
]

// Dynamic threshold parameters
export const BASE_THRESHOLD = 0.1           // Minimum threshold
export const DYNAMIC_THRESHOLD_FACTOR = 1.5 // α factor: Threshold = α × LocalMeanEnergy
export const LOCAL_WINDOW_SIZE = 5          // Window size for local energy calculation

// Peak detection parameters
export const NEIGHBORHOOD_SIZE = 2          // Smaller neighborhood for denser peaks

// Target Zone for hashing
export const TARGET_ZONE_SIZE = 15          // Number of target points
export const TARGET_ZONE_DELAY_MIN = 1      // Minimum frame delay
export const TARGET_ZONE_DELAY_MAX = 15     // Maximum frame delay

// Time Alignment Parameters - OPTIMIZED
export const HISTOGRAM_BIN_WIDTH = 0.1      // Bin width in seconds (from 0.3s)
export const ALIGNMENT_TOLERANCE = 0.2      // Tolerance for grouping

// Confidence thresholds
export const MIN_CONFIDENCE_THRESHOLD = 0.05  // Lowered from 0.15 for better noise tolerance

// ============================================================================
// Helper Functions
// ============================================================================

export function binToFrequency(binIndex: number, sampleRate: number, fftSize: number): number {
  return (binIndex * sampleRate) / fftSize
}

export function frequencyToBin(freqHz: number, sampleRate: number, fftSize: number): number {
  return Math.round((freqHz * fftSize) / sampleRate)
}

/**
 * Convert frequency in Hz to BAND INDEX (0-6)
 */
export function frequencyToBandIndex(freqHz: number): number {
  for (let i = 0; i < FREQ_BANDS.length; i++) {
    if (freqHz >= FREQ_BANDS[i].low && freqHz < FREQ_BANDS[i].high) {
      return i
    }
  }
  if (freqHz < FREQ_BANDS[0].low) return 0
  return FREQ_BANDS.length - 1
}

export function getFrequencyBandIndices(sampleRate: number, fftSize: number): Array<{ low: number; high: number }> {
  return FREQ_BANDS.map(band => ({
    low: frequencyToBin(band.low, sampleRate, fftSize),
    high: frequencyToBin(band.high, sampleRate, fftSize)
  }))
}

// ============================================================================
// Step 1: Audio Pre-processing
// ============================================================================

/**
 * Convert stereo to mono by averaging left and right channels
 * x_mono[n] = (x_left[n] + x_right[n]) / 2
 */
export function stereoToMono(leftChannel: Float32Array, rightChannel: Float32Array): Float32Array {
  const mono = new Float32Array(leftChannel.length)
  for (let i = 0; i < leftChannel.length; i++) {
    mono[i] = (leftChannel[i] + rightChannel[i]) / 2
  }
  return mono
}

/**
 * Downsample audio from original sample rate to target sample rate
 * Uses linear interpolation for simplicity
 */
export function downsample(audioData: Float32Array, originalRate: number, targetRate: number): Float32Array {
  if (originalRate <= targetRate) {
    return audioData
  }
  
  const ratio = originalRate / targetRate
  const newLength = Math.floor(audioData.length / ratio)
  const downsampled = new Float32Array(newLength)
  
  for (let i = 0; i < newLength; i++) {
    const srcIndex = i * ratio
    const srcIndexFloor = Math.floor(srcIndex)
    const srcIndexCeil = Math.min(srcIndexFloor + 1, audioData.length - 1)
    const fraction = srcIndex - srcIndexFloor
    
    // Linear interpolation
    downsampled[i] = audioData[srcIndexFloor] * (1 - fraction) + 
                     audioData[srcIndexCeil] * fraction
  }
  
  return downsampled
}

/**
 * Apply simple bandpass filter using frequency domain
 * Removes frequencies below lowCutoff and above highCutoff
 */
export function applyBandpassFilter(
  frequencyData: Uint8Array,
  sampleRate: number,
  fftSize: number
): Uint8Array {
  const filtered = new Uint8Array(frequencyData.length)
  const lowBin = frequencyToBin(BANDPASS_LOW, sampleRate, fftSize)
  const highBin = frequencyToBin(BANDPASS_HIGH, sampleRate, fftSize)
  
  for (let i = 0; i < frequencyData.length; i++) {
    if (i >= lowBin && i <= highBin) {
      filtered[i] = frequencyData[i]
    } else {
      filtered[i] = 0
    }
  }
  
  return filtered
}

/**
 * Peak Normalization
 * x_norm[n] = x[n] / max(|x[n]|)
 * Scales audio so the peak amplitude is 1.0
 */
export function normalizeAudio(audioData: Float32Array): Float32Array {
  let maxAbs = 0
  
  // Find maximum absolute value
  for (let i = 0; i < audioData.length; i++) {
    const abs = Math.abs(audioData[i])
    if (abs > maxAbs) {
      maxAbs = abs
    }
  }
  
  // Avoid division by zero
  if (maxAbs === 0) {
    return audioData
  }
  
  // Normalize
  const normalized = new Float32Array(audioData.length)
  for (let i = 0; i < audioData.length; i++) {
    normalized[i] = audioData[i] / maxAbs
  }
  
  return normalized
}

/**
 * Normalize frequency data (for processed frequency slices)
 * Enhances peaks relative to noise floor
 */
export function normalizeFrequencyData(frequencyData: Uint8Array): Uint8Array {
  let max = 0
  
  for (let i = 0; i < frequencyData.length; i++) {
    if (frequencyData[i] > max) {
      max = frequencyData[i]
    }
  }
  
  if (max === 0) return frequencyData
  
  const normalized = new Uint8Array(frequencyData.length)
  for (let i = 0; i < frequencyData.length; i++) {
    normalized[i] = Math.round((frequencyData[i] / max) * 255)
  }
  
  return normalized
}

/**
 * Calculate Local Mean Energy for Dynamic Threshold
 * Threshold(m, ω) = α × μ_local(m, ω)
 * 
 * Uses a window around each point to calculate local energy
 */
export function calculateLocalMeanEnergy(
  spectrogram: number[][],  // [time][freq] magnitude values (0-1)
  timeIndex: number,
  freqIndex: number
): number {
  const halfWindow = Math.floor(LOCAL_WINDOW_SIZE / 2)
  let sum = 0
  let count = 0
  
  const timeStart = Math.max(0, timeIndex - halfWindow)
  const timeEnd = Math.min(spectrogram.length - 1, timeIndex + halfWindow)
  
  for (let t = timeStart; t <= timeEnd; t++) {
    const freqStart = Math.max(0, freqIndex - halfWindow)
    const freqEnd = Math.min(spectrogram[t].length - 1, freqIndex + halfWindow)
    
    for (let f = freqStart; f <= freqEnd; f++) {
      sum += spectrogram[t][f]
      count++
    }
  }
  
  return count > 0 ? sum / count : BASE_THRESHOLD
}

/**
 * Calculate Dynamic Threshold for a frequency slice
 * Based on local energy with minimum floor
 */
export function calculateDynamicThreshold(
  frequencyData: Uint8Array,
  bandLow: number,
  bandHigh: number
): number {
  let sum = 0
  let count = 0
  
  // Calculate average energy in the band
  for (let i = bandLow; i <= bandHigh && i < frequencyData.length; i++) {
    const magnitude = frequencyData[i] / 255
    sum += magnitude
    count++
  }
  
  const localMeanEnergy = count > 0 ? sum / count : BASE_THRESHOLD
  
  // Threshold = α × LocalMeanEnergy, with minimum floor
  const threshold = Math.max(BASE_THRESHOLD, localMeanEnergy * DYNAMIC_THRESHOLD_FACTOR)
  
  return threshold
}

// ============================================================================
// Step 2: Spectrogram Generation & Peak Detection
// ============================================================================

/**
 * Process a frequency data slice from the analyser
 * Applies bandpass filtering and normalization
 */
export function processFrequencySlice(
  frequencyData: Uint8Array,
  timeOffset: number,
  sampleRate: number = TARGET_SAMPLE_RATE,
  fftSize: number = FFT_SIZE
): SpectrogramPoint[] {
  const points: SpectrogramPoint[] = []
  
  // Apply bandpass filter
  const filtered = applyBandpassFilter(frequencyData, sampleRate, fftSize)
  
  // Normalize
  const normalized = normalizeFrequencyData(filtered)
  
  for (let i = 0; i < normalized.length; i++) {
    const magnitude = normalized[i] / 255
    const freqHz = binToFrequency(i, sampleRate, fftSize)
    
    // Skip frequencies outside our bandpass range
    if (freqHz < BANDPASS_LOW || freqHz > BANDPASS_HIGH) continue
    
    points.push({
      time: timeOffset,
      freq: i,
      freqHz,
      magnitude
    })
  }
  
  return points
}

/**
 * Detect peaks from frequency data slices with Dynamic Threshold
 * Uses local mean energy for adaptive thresholding
 */
export function detectPeaksFromSlices(
  frequencySlices: Array<{ data: Uint8Array; time: number }>,
  sampleRate: number = TARGET_SAMPLE_RATE,
  fftSize: number = FFT_SIZE
): Peak[] {
  const bands = getFrequencyBandIndices(sampleRate, fftSize)
  const peaks: Peak[] = []
  
  // Pre-process all slices: bandpass + normalize
  const processedSlices = frequencySlices.map(slice => ({
    data: normalizeFrequencyData(applyBandpassFilter(slice.data, sampleRate, fftSize)),
    time: slice.time
  }))
  
  for (const slice of processedSlices) {
    const frame = slice.data
    
    // Find peaks in each frequency band using Dynamic Threshold
    for (let bandIdx = 0; bandIdx < bands.length; bandIdx++) {
      const band = bands[bandIdx]
      
      // Calculate dynamic threshold for this band
      const dynamicThreshold = calculateDynamicThreshold(frame, band.low, band.high)
      
      let maxMagnitude = 0
      let maxBin = -1
      
      // Find maximum in band that exceeds threshold
      for (let bin = band.low; bin <= band.high && bin < frame.length; bin++) {
        const magnitude = frame[bin] / 255
        
        if (magnitude > maxMagnitude && magnitude > dynamicThreshold) {
          // Check local maximum with small neighborhood
          const neighborhoodStart = Math.max(0, bin - NEIGHBORHOOD_SIZE)
          const neighborhoodEnd = Math.min(frame.length - 1, bin + NEIGHBORHOOD_SIZE)
          let isLocalMax = true
          
          for (let n = neighborhoodStart; n <= neighborhoodEnd; n++) {
            if (n !== bin && frame[n] / 255 > magnitude) {
              isLocalMax = false
              break
            }
          }
          
          if (isLocalMax) {
            maxMagnitude = magnitude
            maxBin = bin
          }
        }
      }
      
      if (maxBin >= 0) {
        peaks.push({
          time: slice.time,
          freq: bandIdx,  // BAND INDEX (0-6)
          freqHz: binToFrequency(maxBin, sampleRate, fftSize),
          magnitude: maxMagnitude
        })
      }
    }
  }
  
  return peaks.sort((a, b) => a.time - b.time)
}

// ============================================================================
// Step 3: Combinatorial Hashing (Anchor-Target Pairs)
// ============================================================================

/**
 * Create a 32-bit hash from anchor-target pair
 * Hash = [anchor_band : target_band : Δt]
 */
export function createHash(
  anchorFreq: number,  // BAND INDEX (0-6)
  targetFreq: number,  // BAND INDEX (0-6)
  timeDelta: number,
  _anchorTime?: number
): string {
  // Quantize time delta to 50ms resolution for tolerance
  const quantizedDelta = Math.min(32767, Math.round(timeDelta * 20))
  
  // Combine into 32-bit hash
  const hash = ((anchorFreq & 0xFF) << 24) | 
               ((targetFreq & 0xFF) << 16) |
               (quantizedDelta & 0xFFFF)
  
  return hash.toString(16).padStart(8, '0')
}

/**
 * Generate hash pairs from peaks with expanded target zone
 */
export function generateHashPairs(peaks: Peak[]): HashPair[] {
  const hashPairs: HashPair[] = []
  
  if (peaks.length < 2) return hashPairs
  
  const sortedPeaks = [...peaks].sort((a, b) => a.time - b.time)
  
  for (let i = 0; i < sortedPeaks.length; i++) {
    const anchor = sortedPeaks[i]
    
    // Look at targets in the zone
    for (let j = 1; j <= TARGET_ZONE_SIZE && i + j < sortedPeaks.length; j++) {
      const target = sortedPeaks[i + j]
      const timeDelta = target.time - anchor.time
      
      // Skip if outside time delta range (in seconds)
      const minDelta = TARGET_ZONE_DELAY_MIN * 0.05  // 50ms per frame
      const maxDelta = TARGET_ZONE_DELAY_MAX * 0.05
      
      if (timeDelta < minDelta || timeDelta > maxDelta) {
        continue
      }
      
      // Use frequency BAND INDICES (0-6) for hash
      const hash = createHash(anchor.freq, target.freq, timeDelta)
      
      hashPairs.push({
        hash,
        anchorTime: anchor.time
      })
    }
  }
  
  return hashPairs
}

// ============================================================================
// Step 4: Database Searching & Time Alignment
// ============================================================================

export function findMatches(
  queryHashes: HashPair[],
  storedFingerprints: Array<{ songId: string; hash: string; anchorTime: number }>
): Map<string, Array<{ songId: string; offset: number; hashMatches: number }>> {
  const hashMap = new Map<string, Array<{ songId: string; anchorTime: number }>>()
  
  // Build hash lookup table
  for (const fp of storedFingerprints) {
    if (!hashMap.has(fp.hash)) {
      hashMap.set(fp.hash, [])
    }
    hashMap.get(fp.hash)!.push({
      songId: fp.songId,
      anchorTime: fp.anchorTime
    })
  }
  
  const candidatesBySong = new Map<string, Array<{ songId: string; offset: number; hashMatches: number }>>()
  
  // Find matching hashes
  for (const queryHash of queryHashes) {
    const matches = hashMap.get(queryHash.hash)
    
    if (matches) {
      for (const match of matches) {
        // Calculate time offset
        const offset = Math.round((match.anchorTime - queryHash.anchorTime) * 1000) / 1000
        
        const key = match.songId
        if (!candidatesBySong.has(key)) {
          candidatesBySong.set(key, [])
        }
        
        candidatesBySong.get(key)!.push({
          songId: match.songId,
          offset,
          hashMatches: 1
        })
      }
    }
  }
  
  return candidatesBySong
}

/**
 * Create histogram with optimized bin width (0.1s)
 */
export function createHistogram(candidates: Array<{ offset: number; hashMatches: number }>): HistogramEntry[] {
  const offsetCounts = new Map<number, number>()
  
  for (const candidate of candidates) {
    // Use optimized bin width
    const roundedOffset = Math.round(candidate.offset / HISTOGRAM_BIN_WIDTH) * HISTOGRAM_BIN_WIDTH
    const count = offsetCounts.get(roundedOffset) || 0
    offsetCounts.set(roundedOffset, count + 1)
  }
  
  const histogram: HistogramEntry[] = []
  for (const [offset, count] of offsetCounts) {
    histogram.push({ offset, count })
  }
  
  return histogram.sort((a, b) => b.count - a.count)
}

/**
 * Calculate match score with optimized alignment tolerance
 */
export function calculateMatchScore(candidates: Array<{ offset: number; hashMatches: number }>): { score: number; bestOffset: number } {
  if (candidates.length === 0) {
    return { score: 0, bestOffset: 0 }
  }
  
  const histogram = createHistogram(candidates)
  
  if (histogram.length === 0) {
    return { score: 0, bestOffset: 0 }
  }
  
  const peak = histogram[0]
  
  // Group aligned matches within tolerance
  let alignedMatches = 0
  for (const entry of histogram) {
    if (Math.abs(entry.offset - peak.offset) <= ALIGNMENT_TOLERANCE) {
      alignedMatches += entry.count
    }
  }
  
  const totalCandidates = candidates.length
  const score = alignedMatches / Math.max(1, totalCandidates)
  
  return {
    score,
    bestOffset: peak.offset
  }
}

/**
 * Match song with improved confidence calculation
 */
export function matchSong(
  queryHashes: HashPair[],
  storedFingerprints: Array<{ songId: string; hash: string; anchorTime: number }>
): MatchResult | null {
  if (queryHashes.length === 0) {
    return null
  }
  
  const candidatesBySong = findMatches(queryHashes, storedFingerprints)
  
  if (candidatesBySong.size === 0) {
    return null
  }
  
  let bestMatch: MatchResult | null = null
  
  for (const [songId, candidates] of candidatesBySong) {
    const { score, bestOffset } = calculateMatchScore(candidates)
    
    // Count candidates aligned at the best offset
    const alignedCandidates = candidates.filter(c => Math.abs(c.offset - bestOffset) <= ALIGNMENT_TOLERANCE)
    
    // Calculate metrics
    const alignedCount = alignedCandidates.length
    const hashMatchRatio = alignedCount / queryHashes.length
    
    // Calculate unique hash matches
    const uniqueHashes = new Set(queryHashes.map(h => h.hash)).size
    const matchedUniqueHashes = new Set(
      queryHashes
        .filter(qh => storedFingerprints.some(sf => sf.hash === qh.hash))
        .map(h => h.hash)
    ).size
    const uniqueMatchRatio = uniqueHashes > 0 ? matchedUniqueHashes / uniqueHashes : 0
    
    // Combined confidence: weighted factors
    const alignmentScore = score
    const coverageScore = Math.min(1, hashMatchRatio * 2)
    
    // Weighted combination
    const confidence = (alignmentScore * 0.5) + (coverageScore * 0.3) + (uniqueMatchRatio * 0.2)
    
    if (!bestMatch || confidence > bestMatch.confidence) {
      bestMatch = {
        songId,
        score,
        confidence,
        offset: bestOffset
      }
    }
  }
  
  // Return match if confidence exceeds minimum threshold
  if (bestMatch && bestMatch.confidence > MIN_CONFIDENCE_THRESHOLD) {
    return bestMatch
  }
  
  return null
}

// ============================================================================
// Utility Functions
// ============================================================================

export function serializeFingerprint(hashes: HashPair[]): string {
  return JSON.stringify(hashes)
}

export function deserializeFingerprint(data: string): HashPair[] {
  try {
    return JSON.parse(data)
  } catch {
    return []
  }
}

/**
 * Create complete fingerprint from frequency data slices
 */
export function createCompleteFingerprint(
  frequencySlices: Array<{ data: Uint8Array; time: number }>,
  sampleRate: number = TARGET_SAMPLE_RATE,
  fftSize: number = FFT_SIZE
): HashPair[] {
  const peaks = detectPeaksFromSlices(frequencySlices, sampleRate, fftSize)
  const hashes = generateHashPairs(peaks)
  return hashes
}

export type StoredFingerprint = {
  hash: string
  anchorTime: number
}

export function generateFingerprintForStorage(peaks: Peak[]): StoredFingerprint[] {
  return generateHashPairs(peaks).map(pair => ({
    hash: pair.hash,
    anchorTime: pair.anchorTime
  }))
}
