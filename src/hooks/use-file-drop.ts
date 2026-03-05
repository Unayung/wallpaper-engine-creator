import { useState, useCallback, type DragEvent } from 'react'

interface UseFileDropOptions {
  accept?: string[]
  multiple?: boolean
  onFiles: (files: File[]) => void
}

export function useFileDrop({ accept, multiple = false, onFiles }: UseFileDropOptions) {
  const [isDragging, setIsDragging] = useState(false)

  const handleDragOver = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const items = Array.from(e.dataTransfer.files)
    const filtered = accept
      ? items.filter(f => accept.some(ext => f.name.toLowerCase().endsWith(ext)))
      : items

    if (filtered.length > 0) {
      onFiles(multiple ? filtered : [filtered[0]])
    }
  }, [accept, multiple, onFiles])

  const openFilePicker = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.multiple = multiple
    if (accept) {
      input.accept = accept.join(',')
    }
    input.onchange = () => {
      const files = Array.from(input.files || [])
      if (files.length > 0) {
        onFiles(files)
      }
    }
    input.click()
  }, [accept, multiple, onFiles])

  return {
    isDragging,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    openFilePicker,
  }
}
