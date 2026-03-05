import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Upload, Image } from 'lucide-react'

interface PreviewPickerProps {
  previewUrl: string | null
  onPreviewChange: (blob: Blob, url: string) => void
  label?: string
}

export function PreviewPicker({ previewUrl, onPreviewChange, label = 'Preview Image' }: PreviewPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Convert to JPEG blob
    const img = new window.Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')!
      ctx.drawImage(img, 0, 0)
      canvas.toBlob(
        (blob) => {
          if (blob) {
            const previewUrl = URL.createObjectURL(blob)
            onPreviewChange(blob, previewUrl)
          }
        },
        'image/jpeg',
        0.85,
      )
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div
        className="relative border-2 border-dashed border-border rounded-lg overflow-hidden cursor-pointer hover:border-primary/50 transition-colors"
        style={{ aspectRatio: '16/9' }}
        onClick={() => inputRef.current?.click()}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Preview" className="w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
            <Image className="h-8 w-8 mb-2" />
            <span className="text-sm">Click to upload preview</span>
          </div>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleFileChange}
      />
      {previewUrl && (
        <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
          <Upload className="h-4 w-4 mr-2" /> Replace
        </Button>
      )}
    </div>
  )
}
