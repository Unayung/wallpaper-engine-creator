import { useRef, useEffect, useState, useCallback } from 'react'
import type { EditorLayer } from '@/lib/wallpaper-schema'

interface LayerCanvasProps {
  layers: EditorLayer[]
  canvasWidth: number
  canvasHeight: number
  bgColor: string
  selectedLayerId: string | null
  onSelectLayer: (id: string | null) => void
  onUpdateLayer: (layer: EditorLayer) => void
}

type DragMode = 'move' | 'resize-br' | null

export function LayerCanvas({
  layers,
  canvasWidth,
  canvasHeight,
  bgColor,
  selectedLayerId,
  onSelectLayer,
  onUpdateLayer,
}: LayerCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const imagesRef = useRef<Map<string, HTMLImageElement>>(new Map())
  const [scale, setScale] = useState(1)
  const [dragMode, setDragMode] = useState<DragMode>(null)
  const dragStartRef = useRef({ x: 0, y: 0, layerX: 0, layerY: 0, layerW: 0, layerH: 0 })

  // Calculate scale to fit container
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect()
      const scaleX = rect.width / canvasWidth
      const scaleY = rect.height / canvasHeight
      setScale(Math.min(scaleX, scaleY, 1))
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [canvasWidth, canvasHeight])

  // Load images
  useEffect(() => {
    for (const layer of layers) {
      if (!imagesRef.current.has(layer.id)) {
        const img = new Image()
        img.src = layer.imageUrl
        img.onload = () => {
          imagesRef.current.set(layer.id, img)
          draw()
        }
        imagesRef.current.set(layer.id, img)
      }
    }
    // Clean up removed layers
    const layerIds = new Set(layers.map(l => l.id))
    for (const [id] of imagesRef.current) {
      if (!layerIds.has(id)) imagesRef.current.delete(id)
    }
  }, [layers])

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvasWidth, canvasHeight)

    // Background
    ctx.fillStyle = bgColor
    ctx.fillRect(0, 0, canvasWidth, canvasHeight)

    // Draw layers in z-order
    const sorted = [...layers].sort((a, b) => a.zIndex - b.zIndex)
    for (const layer of sorted) {
      if (!layer.visible) continue
      const img = imagesRef.current.get(layer.id)
      if (!img || !img.complete || !img.naturalWidth) continue

      ctx.save()
      ctx.globalAlpha = layer.alpha

      if (layer.blendMode === 'additive') {
        ctx.globalCompositeOperation = 'lighter'
      }

      ctx.drawImage(img, layer.x, layer.y, layer.width, layer.height)
      ctx.restore()
    }

    // Selection outline
    if (selectedLayerId) {
      const selected = layers.find(l => l.id === selectedLayerId)
      if (selected) {
        ctx.save()
        ctx.strokeStyle = '#3b82f6'
        ctx.lineWidth = 2 / scale
        ctx.setLineDash([6 / scale, 4 / scale])
        ctx.strokeRect(selected.x, selected.y, selected.width, selected.height)

        // Resize handle (bottom-right)
        const handleSize = 8 / scale
        ctx.fillStyle = '#3b82f6'
        ctx.setLineDash([])
        ctx.fillRect(
          selected.x + selected.width - handleSize / 2,
          selected.y + selected.height - handleSize / 2,
          handleSize,
          handleSize,
        )
        ctx.restore()
      }
    }
  }, [layers, canvasWidth, canvasHeight, bgColor, selectedLayerId, scale])

  useEffect(() => {
    draw()
  }, [draw])

  const getCanvasCoords = (e: React.MouseEvent): { cx: number; cy: number } => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    const cx = (e.clientX - rect.left) / scale
    const cy = (e.clientY - rect.top) / scale
    return { cx, cy }
  }

  const handleMouseDown = (e: React.MouseEvent) => {
    const { cx, cy } = getCanvasCoords(e)

    // Check resize handle first
    if (selectedLayerId) {
      const selected = layers.find(l => l.id === selectedLayerId)
      if (selected) {
        const handleSize = 12 / scale
        const hx = selected.x + selected.width
        const hy = selected.y + selected.height
        if (Math.abs(cx - hx) < handleSize && Math.abs(cy - hy) < handleSize) {
          setDragMode('resize-br')
          dragStartRef.current = { x: cx, y: cy, layerX: selected.x, layerY: selected.y, layerW: selected.width, layerH: selected.height }
          return
        }
      }
    }

    // Hit test layers (top to bottom in visual order)
    const sorted = [...layers].filter(l => l.visible).sort((a, b) => b.zIndex - a.zIndex)
    for (const layer of sorted) {
      if (cx >= layer.x && cx <= layer.x + layer.width && cy >= layer.y && cy <= layer.y + layer.height) {
        onSelectLayer(layer.id)
        setDragMode('move')
        dragStartRef.current = { x: cx, y: cy, layerX: layer.x, layerY: layer.y, layerW: layer.width, layerH: layer.height }
        return
      }
    }

    onSelectLayer(null)
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragMode || !selectedLayerId) return
    const { cx, cy } = getCanvasCoords(e)
    const start = dragStartRef.current
    const layer = layers.find(l => l.id === selectedLayerId)
    if (!layer) return

    if (dragMode === 'move') {
      onUpdateLayer({
        ...layer,
        x: start.layerX + (cx - start.x),
        y: start.layerY + (cy - start.y),
      })
    } else if (dragMode === 'resize-br') {
      const newW = Math.max(20, start.layerW + (cx - start.x))
      const newH = Math.max(20, start.layerH + (cy - start.y))
      onUpdateLayer({ ...layer, width: newW, height: newH })
    }
  }

  const handleMouseUp = () => {
    setDragMode(null)
  }

  return (
    <div
      ref={containerRef}
      className="w-full max-h-[50vh] bg-muted/30 rounded-lg flex items-center justify-center overflow-hidden"
      style={{ aspectRatio: `${canvasWidth}/${canvasHeight}` }}
    >
      <canvas
        ref={canvasRef}
        width={canvasWidth}
        height={canvasHeight}
        style={{
          width: canvasWidth * scale,
          height: canvasHeight * scale,
          cursor: dragMode ? 'grabbing' : 'default',
        }}
        className="border border-border shadow-sm"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
    </div>
  )
}
