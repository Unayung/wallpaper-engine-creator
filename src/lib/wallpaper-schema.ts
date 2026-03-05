// project.json types matching WEProject.swift
export interface WallpaperProject {
  title: string
  type: 'video' | 'web' | 'scene'
  file: string
  preview: string
  tags?: string[]
  contentrating?: string
  description?: string
  general?: {
    properties?: Record<string, WallpaperProperty>
  }
}

export interface WallpaperProperty {
  text?: string
  type?: string
  value?: string | number | boolean
  options?: Array<{ label: string; value: string }>
  condition?: string
}

// Scene types matching SceneModels.swift
export interface SceneConfig {
  camera: SceneCamera
  general: SceneGeneral
  objects: SceneObject[]
}

export interface SceneCamera {
  center: string       // "x y z"
  eye: string          // "x y z"
  up: string           // "0 1 0"
}

export interface SceneGeneral {
  clearcolor: string   // "r g b"
  orthogonalprojection: SceneProjection
}

export interface SceneProjection {
  width: number
  height: number
}

export interface SceneObject {
  image: string        // path to texture e.g. "layer0"
  model: string        // path to model json e.g. "models/layer0.json"
  name: string
  origin: string       // "x y z"
  scale: string        // "x y z"
  angles: string       // "0 0 0"
  size: string         // "width height"
  alpha: number
  brightness: number
  colorBlendMode: number
  color: string        // "r g b"
  visible: boolean
  parallaxDepth: string // "0 0"
}

// Material format
export interface MaterialConfig {
  passes: Array<{
    textures: string[]
    blending: string
  }>
}

// Model format
export interface ModelConfig {
  material: string
}

// Layer state in the editor
export interface EditorLayer {
  id: string
  name: string
  file: File
  imageUrl: string
  x: number
  y: number
  width: number
  height: number
  naturalWidth: number
  naturalHeight: number
  alpha: number
  blendMode: 'normal' | 'additive'
  color: string   // hex color for tint
  zIndex: number
  visible: boolean
}

// Shared metadata across all creator tabs
export interface WallpaperMetadata {
  title: string
  tags: string[]
  contentRating: 'Everyone' | 'Questionable' | 'Mature'
}

export function createProjectJson(
  metadata: WallpaperMetadata,
  type: WallpaperProject['type'],
  file: string,
): WallpaperProject {
  return {
    title: metadata.title,
    type,
    file,
    preview: 'preview.jpg',
    ...(metadata.tags.length > 0 && { tags: metadata.tags }),
    ...(metadata.contentRating !== 'Everyone' && { contentrating: metadata.contentRating }),
  }
}

export function createSceneJson(
  layers: EditorLayer[],
  canvasWidth: number,
  canvasHeight: number,
  bgColor: string,
): SceneConfig {
  const [r, g, b] = hexToNormalized(bgColor)

  return {
    camera: {
      center: `0 0 0`,
      eye: `0 0 1`,
      up: `0 1 0`,
    },
    general: {
      clearcolor: `${r} ${g} ${b}`,
      orthogonalprojection: {
        width: canvasWidth,
        height: canvasHeight,
      },
    },
    objects: layers
      .filter(l => l.visible)
      .sort((a, b) => a.zIndex - b.zIndex)
      .map((layer) => {
        const name = sanitizeName(layer.name)
        const [cr, cg, cb] = hexToNormalized(layer.color)
        // Convert from screen coords (origin top-left) to scene coords (origin center, Y-up)
        const sceneX = layer.x + layer.width / 2 - canvasWidth / 2
        const sceneY = -(layer.y + layer.height / 2 - canvasHeight / 2)

        return {
          image: name,
          model: `models/${name}.json`,
          name,
          origin: `${sceneX} ${sceneY} 0`,
          scale: `${layer.width / layer.naturalWidth} ${layer.height / layer.naturalHeight} 1`,
          angles: '0 0 0',
          size: `${layer.naturalWidth} ${layer.naturalHeight}`,
          alpha: layer.alpha,
          brightness: 1,
          colorBlendMode: layer.blendMode === 'additive' ? 1 : 0,
          color: `${cr} ${cg} ${cb}`,
          visible: true,
          parallaxDepth: '0 0',
        }
      }),
  }
}

export function createMaterialJson(textureName: string, blendMode: string): MaterialConfig {
  return {
    passes: [{
      textures: [textureName],
      blending: blendMode === 'additive' ? 'additive' : 'translucent',
    }],
  }
}

export function createModelJson(materialPath: string): ModelConfig {
  return { material: materialPath }
}

function hexToNormalized(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255
  return [Math.round(r * 100) / 100, Math.round(g * 100) / 100, Math.round(b * 100) / 100]
}

export function sanitizeName(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').toLowerCase()
}
