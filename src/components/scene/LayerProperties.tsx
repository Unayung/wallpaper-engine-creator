import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Trash2, Eye, EyeOff, ArrowUp, ArrowDown } from 'lucide-react'
import type { EditorLayer } from '@/lib/wallpaper-schema'

interface LayerPropertiesProps {
  layer: EditorLayer
  onChange: (layer: EditorLayer) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  isFirst: boolean
  isLast: boolean
}

export function LayerProperties({
  layer,
  onChange,
  onDelete,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}: LayerPropertiesProps) {
  return (
    <div className="space-y-3 p-3 border rounded-lg">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium truncate flex-1">{layer.name}</span>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onChange({ ...layer, visible: !layer.visible })}
          >
            {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={isFirst} onClick={onMoveUp}>
            <ArrowUp className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7" disabled={isLast} onClick={onMoveDown}>
            <ArrowDown className="h-3.5 w-3.5" />
          </Button>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label className="text-xs">X</Label>
          <Input
            type="number"
            value={Math.round(layer.x)}
            onChange={e => onChange({ ...layer, x: Number(e.target.value) })}
            className="h-8 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Y</Label>
          <Input
            type="number"
            value={Math.round(layer.y)}
            onChange={e => onChange({ ...layer, y: Number(e.target.value) })}
            className="h-8 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Width</Label>
          <Input
            type="number"
            value={Math.round(layer.width)}
            onChange={e => onChange({ ...layer, width: Number(e.target.value) })}
            className="h-8 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Height</Label>
          <Input
            type="number"
            value={Math.round(layer.height)}
            onChange={e => onChange({ ...layer, height: Number(e.target.value) })}
            className="h-8 text-sm"
          />
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Alpha — {Math.round(layer.alpha * 100)}%</Label>
        <Slider
          min={0}
          max={1}
          step={0.01}
          value={[layer.alpha]}
          onValueChange={([v]) => onChange({ ...layer, alpha: v })}
        />
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Blend Mode</Label>
        <Select
          value={layer.blendMode}
          onValueChange={(v) => onChange({ ...layer, blendMode: v as EditorLayer['blendMode'] })}
        >
          <SelectTrigger className="h-8 text-sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="normal">Normal</SelectItem>
            <SelectItem value="additive">Additive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1">
        <Label className="text-xs">Color Tint</Label>
        <div className="flex gap-2 items-center">
          <input
            type="color"
            value={layer.color}
            onChange={e => onChange({ ...layer, color: e.target.value })}
            className="w-8 h-8 rounded border cursor-pointer"
          />
          <Input
            value={layer.color}
            onChange={e => onChange({ ...layer, color: e.target.value })}
            className="h-8 text-sm font-mono flex-1"
          />
        </div>
      </div>
    </div>
  )
}
