import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { VideoCreator } from '@/components/video/VideoCreator'
import { WebCreator } from '@/components/web/WebCreator'
import { SceneCreator } from '@/components/scene/SceneCreator'
import { Film, Globe, Layers } from 'lucide-react'

export default function App() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-6 py-4">
        <h1 className="text-xl font-semibold">Wallpaper Creator</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Create wallpaper packages for Open Wallpaper Engine
        </p>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-6">
        <Tabs defaultValue="video">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="video" className="gap-2">
              <Film className="h-4 w-4" /> Video
            </TabsTrigger>
            <TabsTrigger value="web" className="gap-2">
              <Globe className="h-4 w-4" /> Web
            </TabsTrigger>
            <TabsTrigger value="scene" className="gap-2">
              <Layers className="h-4 w-4" /> Scene
            </TabsTrigger>
          </TabsList>

          <TabsContent value="video">
            <VideoCreator />
          </TabsContent>
          <TabsContent value="web">
            <WebCreator />
          </TabsContent>
          <TabsContent value="scene">
            <SceneCreator />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
