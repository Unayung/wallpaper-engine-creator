import { useState, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MetadataForm } from '@/components/shared/MetadataForm'
import { PreviewPicker } from '@/components/shared/PreviewPicker'
import { LayerCanvas } from './LayerCanvas'
import { LayerProperties } from './LayerProperties'
import { buildSceneZip, downloadBlob } from '@/lib/zip-builder'
import type { WallpaperMetadata, EditorLayer } from '@/lib/wallpaper-schema'
import { Download, Plus, Image } from 'lucide-react'

let layerCounter = 0

export function SceneCreator() {
  const [metadata, setMetadata] = useState<WallpaperMetadata>({
    title: '',
    tags: [],
    contentRating: 'Everyone',
  })
  const [layers, setLayers] = useState<EditorLayer[]>([])
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(null)
  const [canvasWidth, setCanvasWidth] = useState(1920)
  const [canvasHeight, setCanvasHeight] = useState(1080)
  const [bgColor, setBgColor] = useState('#000000')
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const addLayer = useCallback((files: FileList | null) => {
    if (!files) return

    Array.from(files).forEach(file => {
      if (!file.type.startsWith('image/')) return

      const url = URL.createObjectURL(file)
      const img = new window.Image()
      img.onload = () => {
        const id = `layer-${++layerCounter}`
        // Scale image to fit canvas if larger
        let w = img.naturalWidth
        let h = img.naturalHeight
        if (w > canvasWidth || h > canvasHeight) {
          const ratio = Math.min(canvasWidth / w, canvasHeight / h)
          w = w * ratio
          h = h * ratio
        }
        // Center on canvas
        const x = (canvasWidth - w) / 2
        const y = (canvasHeight - h) / 2

        const layer: EditorLayer = {
          id,
          name: file.name,
          file,
          imageUrl: url,
          x,
          y,
          width: w,
          height: h,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          alpha: 1,
          blendMode: 'normal',
          color: '#ffffff',
          zIndex: layers.length,
          visible: true,
        }

        setLayers(prev => [...prev, layer])
        setSelectedLayerId(id)
      }
      img.src = url
    })
  }, [canvasWidth, canvasHeight, layers.length])

  const updateLayer = useCallback((updated: EditorLayer) => {
    setLayers(prev => prev.map(l => l.id === updated.id ? updated : l))
  }, [])

  const deleteLayer = useCallback((id: string) => {
    setLayers(prev => {
      const layer = prev.find(l => l.id === id)
      if (layer) URL.revokeObjectURL(layer.imageUrl)
      return prev.filter(l => l.id !== id)
    })
    if (selectedLayerId === id) setSelectedLayerId(null)
  }, [selectedLayerId])

  const moveLayer = useCallback((id: string, direction: 'up' | 'down') => {
    setLayers(prev => {
      const sorted = [...prev].sort((a, b) => a.zIndex - b.zIndex)
      const idx = sorted.findIndex(l => l.id === id)
      if (idx === -1) return prev
      const swapIdx = direction === 'up' ? idx + 1 : idx - 1
      if (swapIdx < 0 || swapIdx >= sorted.length) return prev

      const newLayers = [...sorted]
      const tmpZ = newLayers[idx].zIndex
      newLayers[idx] = { ...newLayers[idx], zIndex: newLayers[swapIdx].zIndex }
      newLayers[swapIdx] = { ...newLayers[swapIdx], zIndex: tmpZ }
      return newLayers
    })
  }, [])

  const captureCanvasPreview = useCallback(() => {
    // Find the canvas element and capture it
    const canvas = document.querySelector('canvas') as HTMLCanvasElement
    if (!canvas) return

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
  }, [previewUrl])

  const sortedLayers = [...layers].sort((a, b) => b.zIndex - a.zIndex)

  const canDownload = metadata.title.trim() && layers.length > 0 && previewBlob

  const handleDownload = async () => {
    if (!canDownload) return
    setIsGenerating(true)
    try {
      const zip = await buildSceneZip(metadata, layers, canvasWidth, canvasHeight, bgColor, previewBlob)
      downloadBlob(zip, `${metadata.title}.zip`)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Canvas area */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-4">
        <div className="space-y-3">
          <LayerCanvas
            layers={layers}
            canvasWidth={canvasWidth}
            canvasHeight={canvasHeight}
            bgColor={bgColor}
            selectedLayerId={selectedLayerId}
            onSelectLayer={setSelectedLayerId}
            onUpdateLayer={updateLayer}
          />

          <div className="flex gap-2 flex-wrap items-center">
            <Button size="sm" onClick={() => fileInputRef.current?.click()}>
              <Plus className="h-4 w-4 mr-1" /> Add Layer
            </Button>
            <Button size="sm" variant="outline" onClick={captureCanvasPreview}>
              <Image className="h-4 w-4 mr-1" /> Capture Preview
            </Button>

            <div className="flex items-center gap-1.5 ml-auto">
              <Label className="text-xs whitespace-nowrap">Canvas:</Label>
              <Input
                type="number"
                value={canvasWidth}
                onChange={e => setCanvasWidth(Number(e.target.value) || 1920)}
                className="h-8 w-20 text-sm"
              />
              <span className="text-xs text-muted-foreground">x</span>
              <Input
                type="number"
                value={canvasHeight}
                onChange={e => setCanvasHeight(Number(e.target.value) || 1080)}
                className="h-8 w-20 text-sm"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <Label className="text-xs">BG:</Label>
              <input
                type="color"
                value={bgColor}
                onChange={e => setBgColor(e.target.value)}
                className="w-8 h-8 rounded border cursor-pointer"
              />
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={e => addLayer(e.target.files)}
          />
        </div>

        {/* Layer panel */}
        <div className="space-y-3 max-h-[500px] overflow-y-auto">
          <Label className="text-sm font-medium">Layers ({layers.length})</Label>
          {sortedLayers.length === 0 && (
            <p className="text-sm text-muted-foreground py-8 text-center">
              No layers yet. Click "Add Layer" to add images.
            </p>
          )}
          {sortedLayers.map((layer) => (
            <div
              key={layer.id}
              className={`cursor-pointer ${selectedLayerId === layer.id ? 'ring-2 ring-primary rounded-lg' : ''}`}
              onClick={() => setSelectedLayerId(layer.id)}
            >
              <LayerProperties
                layer={layer}
                onChange={updateLayer}
                onDelete={() => deleteLayer(layer.id)}
                onMoveUp={() => moveLayer(layer.id, 'up')}
                onMoveDown={() => moveLayer(layer.id, 'down')}
                isFirst={layer.zIndex === Math.max(...layers.map(l => l.zIndex))}
                isLast={layer.zIndex === Math.min(...layers.map(l => l.zIndex))}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Metadata + Preview + Download */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MetadataForm metadata={metadata} onChange={setMetadata} />

        <div className="space-y-6">
          <PreviewPicker
            previewUrl={previewUrl}
            onPreviewChange={(blob, url) => {
              setPreviewBlob(blob)
              setPreviewUrl(url)
            }}
            label="Preview Image (use 'Capture Preview' or upload)"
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
    </div>
  )
}
