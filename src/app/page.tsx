'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { History, Music, AlertCircle, Play, Activity, Radio, Database, Copy, Check, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MicrophoneButton } from '@/components/music/MicrophoneButton'
import { AudioVisualizer } from '@/components/music/AudioVisualizer'
import { LoadingState } from '@/components/music/LoadingState'
import { ResultCard } from '@/components/music/ResultCard'
import { HistoryPanel } from '@/components/music/HistoryPanel'
import { DemoMode } from '@/components/music/DemoMode'
import { useAudioRecorder } from '@/hooks/useAudioRecorder'
import { useAudioFingerprint } from '@/hooks/useAudioFingerprint'

type AppState = 'idle' | 'recording' | 'processing' | 'result' | 'setup'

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

interface HistoryItem {
  id: string
  matched: boolean
  createdAt: string
  song: Song | null
}

interface SetupInfo {
  ready: boolean
  message: string
  sql?: string
  instructions?: string[]
  dashboardUrl?: string
  songCount?: number
  needsSeeding?: boolean
}

const RECORDING_DURATION = 15 // seconds (increased for better accuracy)

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle')
  const [result, setResult] = useState<{
    matched: boolean
    song?: Song | null
    aiSuggestion?: string
    confidence?: number
  } | null>(null)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [showDemo, setShowDemo] = useState(false)
  const [demoSongs, setDemoSongs] = useState<Song[]>([])
  const [setupInfo, setSetupInfo] = useState<SetupInfo | null>(null)
  const [sqlCopied, setSqlCopied] = useState(false)
  const [debugInfo, setDebugInfo] = useState<{ peaks: number; hashes: number } | null>(null)

  const { isRecording, isSupported, error, duration, frequencyData, startRecording, stopRecording } = useAudioRecorder()
  const { 
    processFrequencyData, 
    getSerializedFingerprint, 
    getAudioCharacteristics,
    getPeakCount,
    getHashCount,
    resetBuffer 
  } = useAudioFingerprint()

  const prevIsRecording = useRef(isRecording)
  const processedRecording = useRef(false)
  const isInitialized = useRef(false)

  // Check database status on mount
  useEffect(() => {
    if (isInitialized.current) return
    isInitialized.current = true
    
    const checkStatus = async () => {
      try {
        const statusRes = await fetch('/api/status')
        const statusData = await statusRes.json()
        console.log('Status:', statusData)
        
        if (!statusData.ready) {
          setSetupInfo(statusData)
          setAppState('setup')
          return
        }
        
        setSetupInfo(statusData)
        
        if (statusData.needsSeeding) {
          const seedRes = await fetch('/api/seed')
          const seedData = await seedRes.json()
          console.log('Seed result:', seedData)
          
          if (seedData.sql) {
            setSetupInfo({
              ready: false,
              message: seedData.error || 'Tables not found',
              sql: seedData.sql
            })
            setAppState('setup')
            return
          }
        }
        
        fetch('/api/history')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setHistory(data.data)
            }
          })
          .catch(err => console.error('Failed to fetch history:', err))
        
        fetch('/api/songs')
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              setDemoSongs(data.data)
            }
          })
          .catch(err => console.error('Failed to fetch songs:', err))
          
      } catch (err) {
        console.error('Status check error:', err)
      }
    }
    
    checkStatus()
  }, [])

  // Process frequency data while recording
  useEffect(() => {
    if (isRecording && frequencyData) {
      processFrequencyData(frequencyData, duration)
      
      if (Math.floor(duration * 10) % 5 === 0) {
        setDebugInfo({
          peaks: getPeakCount(),
          hashes: getHashCount()
        })
      }
    }
  }, [isRecording, frequencyData, duration, processFrequencyData, getPeakCount, getHashCount])

  // Auto-stop recording after duration
  useEffect(() => {
    if (isRecording && duration >= RECORDING_DURATION) {
      stopRecording()
    }
  }, [isRecording, duration, stopRecording])

  // Handle recording state changes
  const handleRecordingChange = useCallback(() => {
    if (isRecording && !prevIsRecording.current) {
      setAppState('recording')
      resetBuffer()
      processedRecording.current = false
      setDebugInfo(null)
    }
    
    if (!isRecording && prevIsRecording.current && !processedRecording.current) {
      processedRecording.current = true
      setAppState('processing')
      
      const finalPeaks = getPeakCount()
      const finalHashes = getHashCount()
      setDebugInfo({ peaks: finalPeaks, hashes: finalHashes })
      
      const recognize = async () => {
        try {
          const fingerprint = getSerializedFingerprint()
          const audioCharacteristics = getAudioCharacteristics()

          console.log('Sending fingerprint:', { 
            hashCount: JSON.parse(fingerprint).length,
            peaks: finalPeaks,
            hashes: finalHashes
          })

          const res = await fetch('/api/recognize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              fingerprint,
              audioCharacteristics
            })
          })

          const data = await res.json()
          console.log('Recognition result:', data)

          if (data.success) {
            setResult({
              matched: data.matched,
              song: data.song,
              aiSuggestion: data.aiSuggestion,
              confidence: data.confidence
            })
          } else {
            setResult({ matched: false })
          }

          setAppState('result')
          
          const historyRes = await fetch('/api/history')
          const historyData = await historyRes.json()
          if (historyData.success) {
            setHistory(historyData.data)
          }
        } catch (err) {
          console.error('Recognition error:', err)
          setResult({ matched: false })
          setAppState('result')
        }
      }
      
      recognize()
    }
    
    prevIsRecording.current = isRecording
  }, [isRecording, resetBuffer, getSerializedFingerprint, getAudioCharacteristics, getPeakCount, getHashCount])

  useEffect(() => {
    handleRecordingChange()
  }, [isRecording, handleRecordingChange])

  const handleMicClick = () => {
    if (isRecording) {
      stopRecording()
    } else {
      setResult(null)
      setAppState('idle')
      startRecording()
    }
  }

  const handleReset = () => {
    setResult(null)
    setAppState('idle')
    resetBuffer()
    setDebugInfo(null)
  }

  const handleSelectHistorySong = (song: Song | null) => {
    if (song) {
      setResult({ matched: true, song, confidence: 0.85 })
      setAppState('result')
    }
    setShowHistory(false)
  }

  const handleClearHistory = async () => {
    try {
      await fetch('/api/history', { method: 'DELETE' })
      setHistory([])
    } catch (err) {
      console.error('Failed to clear history:', err)
    }
  }

  const handleDemoSelect = async (song: Song) => {
    setShowDemo(false)
    setAppState('processing')
    setDebugInfo({ peaks: 150, hashes: 500 })
    
    await new Promise(resolve => setTimeout(resolve, 1500))
    
    try {
      const res = await fetch('/api/recognize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fingerprint: '[]',
          demoSongId: song.id
        })
      })
      
      const data = await res.json()
      
      if (data.success && data.song) {
        setResult({
          matched: true,
          song: data.song,
          confidence: data.confidence || 0.95
        })
      } else {
        setResult({ matched: true, song, confidence: 0.95 })
      }
    } catch {
      setResult({ matched: true, song, confidence: 0.95 })
    }
    
    setAppState('result')
    
    fetch('/api/history')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setHistory(data.data)
        }
      })
  }

  const handleCopySql = () => {
    if (setupInfo?.sql) {
      navigator.clipboard.writeText(setupInfo.sql)
      setSqlCopied(true)
      setTimeout(() => setSqlCopied(false), 2000)
    }
  }

  const handleRetrySetup = () => {
    isInitialized.current = false
    setSetupInfo(null)
    setAppState('idle')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col">
      {/* Header */}
      <header className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
            <Music className="w-6 h-6 text-white" />
          </div>
          <div>
            <span className="text-xl font-bold text-white">TuneCatch</span>
          </div>
        </div>
        {setupInfo?.ready && (
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setShowDemo(true)}
              className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
            >
              <Radio className="w-5 h-5 mr-2" />
              Demo Mode
            </Button>
            <Button
              onClick={() => setShowHistory(true)}
              variant="ghost"
              className="text-white/60 hover:text-white hover:bg-white/10"
            >
              <History className="w-5 h-5 mr-2" />
              ประวัติ
            </Button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center p-4">
        <AnimatePresence mode="wait">
          {/* Setup State */}
          {appState === 'setup' && setupInfo && (
            <motion.div
              key="setup"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="max-w-2xl w-full"
            >
              <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 border border-white/20">
                <div className="flex items-center gap-3 mb-4">
                  <Database className="w-8 h-8 text-yellow-400" />
                  <h2 className="text-2xl font-bold text-white">ตั้งค่าฐานข้อมูล</h2>
                </div>
                
                <p className="text-white/70 mb-4">{setupInfo.message}</p>
                
                {setupInfo.instructions && (
                  <div className="bg-white/5 rounded-lg p-4 mb-4">
                    <ol className="list-decimal list-inside space-y-2 text-white/80">
                      {setupInfo.instructions.map((instruction, i) => (
                        <li key={i}>{instruction}</li>
                      ))}
                    </ol>
                  </div>
                )}
                
                {setupInfo.sql && (
                  <div className="relative">
                    <pre className="bg-slate-900/50 rounded-lg p-4 overflow-x-auto text-sm text-green-400 font-mono max-h-64 overflow-y-auto">
                      {setupInfo.sql}
                    </pre>
                    <Button
                      onClick={handleCopySql}
                      className="absolute top-2 right-2 bg-white/20 hover:bg-white/30 text-white"
                      size="sm"
                    >
                      {sqlCopied ? (
                        <>
                          <Check className="w-4 h-4 mr-1" />
                          คัดลอกแล้ว
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-1" />
                          คัดลอก SQL
                        </>
                      )}
                    </Button>
                  </div>
                )}
                
                <div className="mt-6 flex flex-wrap gap-3">
                  {setupInfo.dashboardUrl && (
                    <Button
                      onClick={() => window.open(setupInfo.dashboardUrl, '_blank')}
                      className="bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white"
                    >
                      <ExternalLink className="w-4 h-4 mr-2" />
                      เปิด Supabase SQL Editor
                    </Button>
                  )}
                  <Button
                    onClick={handleRetrySetup}
                    variant="outline"
                    className="border-white/20 text-white hover:bg-white/10"
                  >
                    ตรวจสอบอีกครั้ง
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Idle State */}
          {appState === 'idle' && setupInfo?.ready && (
            <motion.div
              key="idle"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-8"
            >
              <div className="text-center mb-4">
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
                  ค้นหาเพลง
                </h1>
                <p className="text-white/60 text-lg">
                  แตะเพื่อเริ่มบันทึกเสียง
                </p>
              </div>

              <MicrophoneButton
                isRecording={false}
                onClick={handleMicClick}
                disabled={!isSupported}
              />

              {!isSupported && (
                <div className="flex items-center gap-2 text-yellow-400">
                  <AlertCircle className="w-5 h-5" />
                  <span>เบราว์เซอร์ของคุณไม่รองรับ Web Audio API</span>
                </div>
              )}

              {error && (
                <div className="flex items-center gap-2 text-red-400 bg-red-400/10 px-4 py-2 rounded-lg">
                  <AlertCircle className="w-5 h-5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="text-center space-y-4">
                <div className="bg-white/5 rounded-xl p-4 max-w-sm">
                  <p className="text-white/60 text-sm mb-2">
                    💡 <strong className="text-white">Demo Mode</strong> - ทดสอบระบบโดยเลือกเพลงจากรายการ
                  </p>
                  <Button
                    onClick={() => setShowDemo(true)}
                    variant="outline"
                    className="border-purple-500 text-purple-400 hover:bg-purple-500/20"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    เปิด Demo Mode
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Recording State */}
          {appState === 'recording' && (
            <motion.div
              key="recording"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center gap-6 w-full max-w-md"
            >
              <div className="text-center">
                <h2 className="text-2xl font-bold text-white mb-1">กำลังฟัง...</h2>
                <p className="text-white/60">
                  {duration.toFixed(1)}s / {RECORDING_DURATION}s
                </p>
              </div>

              <MicrophoneButton
                isRecording={true}
                onClick={handleMicClick}
              />

              <AudioVisualizer
                frequencyData={frequencyData}
                isRecording={isRecording}
              />

              <div className="w-full max-w-xs bg-white/10 rounded-full h-2 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-purple-500 to-pink-500"
                  initial={{ width: '0%' }}
                  animate={{ width: `${(duration / RECORDING_DURATION) * 100}%` }}
                  transition={{ duration: 0.1 }}
                />
              </div>

              {debugInfo && (
                <div className="flex items-center gap-4 text-white/40 text-xs">
                  <div className="flex items-center gap-1">
                    <Activity className="w-3 h-3" />
                    <span>Peaks: {debugInfo.peaks}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span>Hashes: {debugInfo.hashes}</span>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* Processing State */}
          {appState === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center gap-4"
            >
              <LoadingState />
              {debugInfo && (
                <div className="text-white/40 text-sm text-center">
                  <p>กำลังจับคู่ {debugInfo.hashes} hashes กับฐานข้อมูล...</p>
                </div>
              )}
            </motion.div>
          )}

          {/* Result State */}
          {appState === 'result' && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <ResultCard
                matched={result.matched}
                song={result.song}
                aiSuggestion={result.aiSuggestion}
                confidence={result.confidence}
                onReset={handleReset}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-white/40 text-sm">
        <p>Powered by Supabase • STFT • Constellation Map • Combinatorial Hashing</p>
      </footer>

      {/* History Panel */}
      <HistoryPanel
        isOpen={showHistory}
        onClose={() => setShowHistory(false)}
        history={history}
        onSelectSong={handleSelectHistorySong}
        onClearHistory={handleClearHistory}
      />

      {/* Demo Mode Panel */}
      <DemoMode
        isOpen={showDemo}
        onClose={() => setShowDemo(false)}
        songs={demoSongs}
        onSelectSong={handleDemoSelect}
      />
    </div>
  )
}
