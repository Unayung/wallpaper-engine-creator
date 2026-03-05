import { useState, useCallback, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { MetadataForm } from '@/components/shared/MetadataForm'
import { PreviewPicker } from '@/components/shared/PreviewPicker'
import { buildWebZip, buildWebUrlZip, downloadBlob, toEmbedUrl } from '@/lib/zip-builder'
import type { WallpaperMetadata } from '@/lib/wallpaper-schema'
import { Upload, Download, Globe, FolderOpen, Link } from 'lucide-react'

type WebMode = 'files' | 'url'

export function WebCreator() {
  const [metadata, setMetadata] = useState<WallpaperMetadata>({
    title: '',
    tags: [],
    contentRating: 'Everyone',
  })
  const [mode, setMode] = useState<WebMode>('url')
  const [url, setUrl] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [entryFile, setEntryFile] = useState('index.html')
  const [previewBlob, setPreviewBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)

  const folderInputRef = useRef<HTMLInputElement>(null)
  const filesInputRef = useRef<HTMLInputElement>(null)

  const handleFiles = useCallback((newFiles: File[]) => {
    setFiles(newFiles)

    const htmlFiles = newFiles.filter(f => f.name.endsWith('.html'))
    const indexFile = htmlFiles.find(f => {
      const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
      const name = path.split('/').pop() || ''
      return name === 'index.html'
    })
    if (indexFile) {
      setEntryFile('index.html')
    } else if (htmlFiles.length > 0) {
      setEntryFile(htmlFiles[0].name)
    }

    if (!metadata.title && newFiles.length > 0) {
      const firstPath = (newFiles[0] as File & { webkitRelativePath?: string }).webkitRelativePath
      if (firstPath) {
        const folderName = firstPath.split('/')[0]
        setMetadata(m => ({ ...m, title: folderName }))
      }
    }
  }, [metadata.title])

  const handleFolderInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || [])
    if (fileList.length > 0) handleFiles(fileList)
  }

  const handleFilesInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || [])
    if (fileList.length > 0) handleFiles(fileList)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()

    const items = Array.from(e.dataTransfer.items)
    const allFiles: File[] = []

    for (const item of items) {
      if (item.kind === 'file') {
        const entry = item.webkitGetAsEntry?.()
        if (entry?.isDirectory) {
          await traverseDirectory(entry as FileSystemDirectoryEntry, allFiles)
        } else {
          const file = item.getAsFile()
          if (file) allFiles.push(file)
        }
      }
    }

    if (allFiles.length > 0) handleFiles(allFiles)
  }

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl)
    // Auto-set title from URL
    if (!metadata.title && newUrl) {
      try {
        const parsed = new URL(newUrl)
        // YouTube: use "YouTube" or extract video title hint
        const ytMatch = newUrl.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/)
        if (ytMatch) {
          setMetadata(m => ({ ...m, title: `YouTube ${ytMatch[1]}` }))
        } else {
          setMetadata(m => ({ ...m, title: parsed.hostname.replace('www.', '') }))
        }
      } catch {
        // not a valid URL yet
      }
    }
  }

  const htmlFiles = files.filter(f => {
    const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
    return path.endsWith('.html')
  })

  const isValidUrl = (s: string) => {
    try {
      new URL(s)
      return true
    } catch {
      return false
    }
  }

  const canDownload = mode === 'url'
    ? metadata.title.trim() && isValidUrl(url) && previewBlob
    : metadata.title.trim() && files.length > 0 && previewBlob

  const handleDownload = async () => {
    if (!canDownload || !previewBlob) return
    setIsGenerating(true)
    try {
      const zip = mode === 'url'
        ? await buildWebUrlZip(metadata, url, previewBlob)
        : await buildWebZip(metadata, files, entryFile, previewBlob)
      downloadBlob(zip, `${metadata.title}.zip`)
    } finally {
      setIsGenerating(false)
    }
  }

  const detectedType = (() => {
    if (!url) return null
    if (url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)/)) return 'YouTube'
    if (url.match(/vimeo\.com\/\d+/)) return 'Vimeo'
    return 'Website'
  })()

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Left: Mode toggle + content */}
      <div className="space-y-4">
        <div className="flex gap-2">
          <Button
            variant={mode === 'url' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMode('url')}
          >
            <Link className="h-4 w-4 mr-2" /> From URL
          </Button>
          <Button
            variant={mode === 'files' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setMode('files')}
          >
            <FolderOpen className="h-4 w-4 mr-2" /> From Files
          </Button>
        </div>

        {mode === 'url' ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="web-url">Website URL</Label>
              <Input
                id="web-url"
                placeholder="https://www.youtube.com/watch?v=..."
                value={url}
                onChange={e => handleUrlChange(e.target.value)}
              />
              {detectedType && (
                <p className="text-xs text-muted-foreground">
                  Detected: <span className="font-medium">{detectedType}</span>
                  {detectedType === 'YouTube' && ' — will embed with autoplay, loop, and no controls'}
                  {detectedType === 'Vimeo' && ' — will embed with autoplay and loop'}
                </p>
              )}
            </div>

            {isValidUrl(url) && (
              <div className="border rounded-lg overflow-hidden bg-black" style={{ aspectRatio: '16/9' }}>
                <iframe
                  src={toEmbedUrl(url)}
                  className="w-full h-full"
                  sandbox="allow-scripts allow-same-origin allow-popups"
                  allow="autoplay; fullscreen; encrypted-media"
                  title="Preview"
                />
              </div>
            )}

            <p className="text-xs text-muted-foreground">
              Generates an <code className="bg-muted px-1 rounded">index.html</code> with a fullscreen iframe embedding the URL.
              Supports YouTube, Vimeo, and any website.
            </p>
          </div>
        ) : (
          <>
            <div
              className="border-2 border-dashed rounded-lg flex flex-col items-center justify-center p-12 cursor-pointer hover:border-primary/50 transition-colors border-border"
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => folderInputRef.current?.click()}
            >
              <Globe className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-sm font-medium mb-1">Drop folder or files here</p>
              <p className="text-xs text-muted-foreground">HTML, CSS, JS, and assets</p>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => folderInputRef.current?.click()}>
                <FolderOpen className="h-4 w-4 mr-2" /> Pick Folder
              </Button>
              <Button variant="outline" size="sm" onClick={() => filesInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" /> Pick Files
              </Button>
            </div>

            <input
              ref={folderInputRef}
              type="file"
              className="hidden"
              onChange={handleFolderInput}
              {...{ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>}
            />
            <input
              ref={filesInputRef}
              type="file"
              className="hidden"
              multiple
              accept=".html,.htm,.css,.js,.json,.png,.jpg,.jpeg,.gif,.svg,.webp,.woff,.woff2,.ttf"
              onChange={handleFilesInput}
            />

            {files.length > 0 && (
              <div className="space-y-2">
                <Label>Files ({files.length})</Label>
                <div className="border rounded-lg max-h-48 overflow-y-auto p-2 text-sm font-mono">
                  {files.map((f, i) => {
                    const path = (f as File & { webkitRelativePath?: string }).webkitRelativePath || f.name
                    const parts = path.split('/')
                    const display = parts.length > 1 ? parts.slice(1).join('/') : path
                    return (
                      <div key={i} className="py-0.5 text-muted-foreground truncate">
                        {display}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {htmlFiles.length > 1 && (
              <div className="space-y-2">
                <Label>Entry File</Label>
                <Select value={entryFile} onValueChange={setEntryFile}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {htmlFiles.map(f => (
                      <SelectItem key={f.name} value={f.name}>
                        {f.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </>
        )}
      </div>

      {/* Right: Metadata + Preview + Download */}
      <div className="space-y-6">
        <MetadataForm metadata={metadata} onChange={setMetadata} />

        <PreviewPicker
          previewUrl={previewUrl}
          onPreviewChange={(blob, url) => {
            setPreviewBlob(blob)
            setPreviewUrl(url)
          }}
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

async function traverseDirectory(entry: FileSystemDirectoryEntry, files: File[]): Promise<void> {
  const reader = entry.createReader()
  const entries = await new Promise<FileSystemEntry[]>((resolve) => {
    reader.readEntries((entries) => resolve(Array.from(entries)))
  })

  for (const child of entries) {
    if (child.isFile) {
      const file = await new Promise<File>((resolve) => {
        (child as FileSystemFileEntry).file(resolve)
      })
      files.push(file)
    } else if (child.isDirectory) {
      await traverseDirectory(child as FileSystemDirectoryEntry, files)
    }
  }
}
