# Wallpaper Creator

A web-based tool for creating wallpaper packages compatible with [Open Wallpaper Engine](https://github.com/Unayung/wallpaper-engine-mac). Build custom wallpapers from videos, websites, or layered images — no coding required.

## Screenshots

### Video Wallpaper
Drop a video file, set metadata, and export a ready-to-use wallpaper package.

![Video tab](screenshots/video-tab.png)

### Web Wallpaper
Paste a YouTube/Vimeo URL or upload your own HTML/CSS/JS files.

![Web tab](screenshots/web-tab.png)

### Scene Wallpaper
Compose layered images on a canvas with positioning, transparency, and blend modes.

![Scene tab](screenshots/scene-tab.png)

## Wallpaper Types

| Type | Input | Best For |
|------|-------|----------|
| **Video** | MP4, WebM, MOV | Looping video backgrounds |
| **Web** | URL or HTML/CSS/JS files | Interactive or animated wallpapers, YouTube/Vimeo streams |
| **Scene** | Image layers (PNG, JPG) | Static or multi-layer compositions with transparency and blend effects |

## How It Works

1. **Choose a wallpaper type** — Video, Web, or Scene
2. **Add your content** — drop a video, paste a URL, or add image layers
3. **Set metadata** — title, tags, content rating, and preview image
4. **Download** — exports a `.zip` containing a ready-to-import wallpaper folder

### What's Inside the Zip

The downloaded zip contains a folder structured for Open Wallpaper Engine:

```
My Wallpaper/
  project.json          # Wallpaper metadata (title, type, file reference)
  preview.jpg           # Thumbnail shown in the wallpaper browser
  video.mp4             # (Video type) The video file
  index.html            # (Web type) Entry point HTML
  scene.json            # (Scene type) Layer composition data
  materials/            # (Scene type) Material definitions per layer
  models/               # (Scene type) Model references per layer
  layer_name.png        # (Scene type) Image assets
```

### Importing Into Open Wallpaper Engine

1. Download the wallpaper package from the creator
2. Unzip the file
3. Move the extracted folder to:
   ```
   ~/Documents/wallpaper-engine-mac/
   ```
4. The wallpaper appears automatically in Open Wallpaper Engine's browser

Alternatively, drag and drop the folder directly onto the Open Wallpaper Engine window.

## Development

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build
```

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- shadcn/ui components
- JSZip for package generation
