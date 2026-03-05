import JSZip from 'jszip'
import type {
  WallpaperMetadata,
  EditorLayer,
} from './wallpaper-schema'
import {
  createProjectJson,
  createSceneJson,
  createMaterialJson,
  createModelJson,
  sanitizeName,
} from './wallpaper-schema'

export async function buildVideoZip(
  metadata: WallpaperMetadata,
  videoFile: File,
  previewBlob: Blob,
): Promise<Blob> {
  const zip = new JSZip()
  const folder = zip.folder(metadata.title)!

  folder.file('project.json', JSON.stringify(createProjectJson(metadata, 'video', 'video.mp4'), null, 2))
  folder.file('preview.jpg', previewBlob)
  folder.file('video.mp4', videoFile)

  return zip.generateAsync({ type: 'blob' })
}

export async function buildWebZip(
  metadata: WallpaperMetadata,
  files: File[],
  entryFile: string,
  previewBlob: Blob,
): Promise<Blob> {
  const zip = new JSZip()
  const folder = zip.folder(metadata.title)!

  folder.file('project.json', JSON.stringify(createProjectJson(metadata, 'web', entryFile), null, 2))
  folder.file('preview.jpg', previewBlob)

  for (const file of files) {
    const path = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
    // Strip leading folder name if present (from folder upload)
    const parts = path.split('/')
    const relativePath = parts.length > 1 ? parts.slice(1).join('/') : path
    folder.file(relativePath, file)
  }

  return zip.generateAsync({ type: 'blob' })
}

export async function buildWebUrlZip(
  metadata: WallpaperMetadata,
  url: string,
  previewBlob: Blob,
): Promise<Blob> {
  const zip = new JSZip()
  const folder = zip.folder(metadata.title)!

  folder.file('project.json', JSON.stringify(createProjectJson(metadata, 'web', 'index.html'), null, 2))
  folder.file('preview.jpg', previewBlob)
  folder.file('index.html', generateUrlHtml(url))

  return zip.generateAsync({ type: 'blob' })
}

function generateUrlHtml(url: string): string {
  // YouTube: use IFrame Player API for proper autoplay/loop in WKWebView
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/)
  if (ytMatch) {
    return generateYouTubeHtml(ytMatch[1])
  }

  // Vimeo: use Player SDK
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
  if (vimeoMatch) {
    return generateVimeoHtml(vimeoMatch[1])
  }

  // Generic URL: redirect
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0;url=${escapeHtml(url)}">
<style>* { margin: 0; padding: 0; } html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }</style>
</head>
<body>
<script>window.location.replace(${JSON.stringify(url)});</script>
</body>
</html>`
}

function generateYouTubeHtml(videoId: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
  #player { position: absolute; top: 0; left: 0; width: 100%; height: 100%; }
</style>
</head>
<body>
<div id="player"></div>
<script>
  var tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);

  var player;
  function onYouTubeIframeAPIReady() {
    player = new YT.Player('player', {
      width: '100%',
      height: '100%',
      videoId: '${videoId}',
      playerVars: {
        autoplay: 1,
        mute: 1,
        loop: 1,
        playlist: '${videoId}',
        controls: 0,
        disablekb: 1,
        fs: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        rel: 0,
        playsinline: 1
      },
      events: {
        onReady: function(e) { e.target.playVideo(); },
        onStateChange: function(e) {
          if (e.data === YT.PlayerState.ENDED) { player.playVideo(); }
        },
        onError: function(e) {
          // Retry on error
          setTimeout(function() { player.loadVideoById('${videoId}'); }, 2000);
        }
      }
    });
  }
</script>
</body>
</html>`
}

function generateVimeoHtml(videoId: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  * { margin: 0; padding: 0; }
  html, body { width: 100%; height: 100%; overflow: hidden; background: #000; }
  iframe { position: absolute; top: 0; left: 0; width: 100%; height: 100%; border: none; }
</style>
</head>
<body>
<iframe src="https://player.vimeo.com/video/${videoId}?autoplay=1&loop=1&muted=1&background=1&quality=1080p"
  allow="autoplay; fullscreen" allowfullscreen></iframe>
</body>
</html>`
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function toEmbedUrl(url: string): string {
  const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/)
  if (ytMatch) {
    return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&loop=1&mute=1&playlist=${ytMatch[1]}&controls=0&rel=0`
  }

  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/)
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1&loop=1&muted=1&background=1`
  }

  return url
}

export async function buildSceneZip(
  metadata: WallpaperMetadata,
  layers: EditorLayer[],
  canvasWidth: number,
  canvasHeight: number,
  bgColor: string,
  previewBlob: Blob,
): Promise<Blob> {
  const zip = new JSZip()
  const folder = zip.folder(metadata.title)!
  const materialsFolder = folder.folder('materials')!
  const modelsFolder = folder.folder('models')!

  const scene = createSceneJson(layers, canvasWidth, canvasHeight, bgColor)
  folder.file('project.json', JSON.stringify(createProjectJson(metadata, 'scene', 'scene.json'), null, 2))
  folder.file('preview.jpg', previewBlob)
  folder.file('scene.json', JSON.stringify(scene, null, 2))

  for (const layer of layers.filter(l => l.visible)) {
    const name = sanitizeName(layer.name)
    materialsFolder.file(`${name}.json`, JSON.stringify(createMaterialJson(name, layer.blendMode), null, 2))
    modelsFolder.file(`${name}.json`, JSON.stringify(createModelJson(`materials/${name}.json`), null, 2))

    // Add image file with sanitized name, preserving extension
    const ext = layer.file.name.split('.').pop() || 'png'
    const imageData = await layer.file.arrayBuffer()
    folder.file(`${name}.${ext}`, imageData)
  }

  return zip.generateAsync({ type: 'blob' })
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
