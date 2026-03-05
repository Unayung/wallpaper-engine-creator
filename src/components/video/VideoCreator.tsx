import { useState, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { MetadataForm } from '@/components/shared/MetadataForm'
import { PreviewPicker } from '@/components/shared/PreviewPicker'
import { useFileDrop } from '@/hooks/use-file-drop'
import { buildVideoZip, downloadBlob } from '@/lib/zip-builder'
import type { WallpaperMetadata } from '@/lib/wallpaper-schema'
import { Upload, Download, Film } from 'lucide-react'

export function VideoCreator() {
  const [metadata, setMetadata] = useState<WallpaperMetadata>({
    title: '',
    tags: [],
    contentRating: 'Everyone',
  })
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [videoUrl, setVideoUrl] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const handleFiles = useCallback((files: File[]) => {
    const file = files[0]
    if (!file) return

    if (videoUrl) URL.revokeObjectURL(videoUrl)
    const url = URL.createObjectURL(file)
    setVideoFile(file)
    setVideoUrl(url)

    if (!metadata.title) {
      const name = file.name.replace(/\.[^.]+$/, '')
      setMetadata(m => ({ ...m, title: name }))
    }
  }, [videoUrl, metadata.title])

  const { isDragging, handleDragOver, handleDragLeave, handleDrop, openFilePicker } = useFileDrop({
    accept: ['.mp4', '.webm', '.mov'],
    onFiles: handleFiles,
  })

  const handleLoadedMetadata = () => {
    const video = videoRef.current
    if (!video) return
    setDuration(video.duration)
    // Auto-capture first frame as preview
    video.currentTime = 0
  }

  const handleSeeked = () => {
    captureFrame()
  }

  const captureFrame = () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas) return

    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(video, 0, 0)

    canvas.toBlob(
      (blob) => {
        if (blob) {
          if (previewUrl) URL.revokeObjectURL(previewUrl)
          const url = URL.createObjectURL(blob)
          setPreviewBlob(blob)
          setPreviewUrl(url)
        }
      },
      'image/jpeg',
      0.85,
    )
  }

  const handleScrub = (value: number[]) => {
    const time = value[0]
    setCurrentTime(time)
    if (videoRef.current) {
      videoRef.current.currentTime = time
    }
  }

  const handleManualPreview = (blob: Blob, url: string) => {
    setPreviewBlob(blob)
    setPreviewUrl(url)
  }

  const canDownload = metadata.title.trim() && videoFile && previewBlob

  const handleDownload = async () => {
    if (!canDownload) return
    setIsGenerating(true)
    try {
      const zip = await buildVideoZip(metadata, videoFile, previewBlob)
      downloadBlob(zip, `${metadata.title}.zip`)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Video + Scrubber */}
      <div className="space-y-4">
        {!videoUrl ? (
          <div
            className={`border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-12 cursor-pointer transition-colors ${
              isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={openFilePicker}
          >
            <Film className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm font-medium mb-1">Drop video file here</p>
            <p className="text-xs text-muted-foreground">MP4, WebM, or MOV</p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative rounded-lg overflow-hidden bg-black">
              <video
                ref={videoRef}
                src={videoUrl}
                className="w-full"
                onLoadedMetadata={handleLoadedMetadata}
                onSeeked={handleSeeked}
                muted
              />
            </div>

            {duration > 0 && (
              <div className="space-y-2">
                <Label>Preview Frame — {formatTime(currentTime)} / {formatTime(duration)}</Label>
                <Slider
                  min={0}
                  max={duration}
                  step={0.1}
                  value={[currentTime]}
                  onValueChange={handleScrub}
                />
              </div>
            )}

            <Button variant="outline" size="sm" onClick={openFilePicker}>
              <Upload className="h-4 w-4 mr-2" /> Replace Video
            </Button>
          </div>
        )}

        <canvas ref={canvasRef} className="hidden" />
      </div>

      {/* Right: Metadata + Preview + Download */}
      <div className="space-y-6">
        <MetadataForm metadata={metadata} onChange={setMetadata} />

        <PreviewPicker
          previewUrl={previewUrl}
          onPreviewChange={handleManualPreview}
          label="Preview Image (auto-captured from scrubber)"
        />

        <Button
          className="w-full"
          size="lg"
          disabled={!canDownload || isGenerating}
          onClick={handleDownload}
        >
          <Download className="h-4 w-4 mr-2" />
          {isGenerating ? 'Generating...' : 'Download Wallpaper Package'}
        </Button>
      </div>
    </div>
  )
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${s.toString().padStart(2, '0')}`
}
