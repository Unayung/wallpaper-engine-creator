import { useState, type KeyboardEvent } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { X } from 'lucide-react'
import type { WallpaperMetadata } from '@/lib/wallpaper-schema'

interface MetadataFormProps {
  metadata: WallpaperMetadata
  onChange: (metadata: WallpaperMetadata) => void
}

export function MetadataForm({ metadata, onChange }: MetadataFormProps) {
  const [tagInput, setTagInput] = useState('')

  const addTag = () => {
    const tag = tagInput.trim()
    if (tag && !metadata.tags.includes(tag)) {
      onChange({ ...metadata, tags: [...metadata.tags, tag] })
    }
    setTagInput('')
  }

  const removeTag = (tag: string) => {
    onChange({ ...metadata, tags: metadata.tags.filter(t => t !== tag) })
  }

  const handleTagKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addTag()
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="title">Title *</Label>
        <Input
          id="title"
          placeholder="My Wallpaper"
          value={metadata.title}
          onChange={e => onChange({ ...metadata, title: e.target.value })}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="tags">Tags</Label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {metadata.tags.map(tag => (
            <Badge key={tag} variant="secondary" className="gap-1">
              {tag}
              <button onClick={() => removeTag(tag)} className="hover:text-destructive">
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
        <Input
          id="tags"
          placeholder="Add tag and press Enter"
          value={tagInput}
          onChange={e => setTagInput(e.target.value)}
          onKeyDown={handleTagKeyDown}
          onBlur={addTag}
        />
      </div>

      <div className="space-y-2">
        <Label>Content Rating</Label>
        <Select
          value={metadata.contentRating}
          onValueChange={(v) => onChange({ ...metadata, contentRating: v as WallpaperMetadata['contentRating'] })}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Everyone">Everyone</SelectItem>
            <SelectItem value="Questionable">Questionable</SelectItem>
            <SelectItem value="Mature">Mature</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
