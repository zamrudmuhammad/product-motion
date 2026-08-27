import { useState } from 'react'
import {
  Clock,
  Folder,
  FolderOpen,
  FolderPlus,
  MagnifyingGlass,
  Plus,
  Star,
  Trash,
  VideoCamera,
} from '@phosphor-icons/react'
import { Button } from '@product-show/ui/components/button'

interface ProjectFolder {
  id: string
  name: string
  color?: string
}

interface ProjectItem {
  id: string
  title: string
  folderId?: string
  lastModified: string
  template: string
  duration: string
  aspectRatio: string
  starred?: boolean
}

export function ProjectsView() {
  const [search, setSearch] = useState('')
  const [selectedFolderId, setSelectedFolderId] = useState<string | 'all' | 'starred'>('all')
  const [newFolderName, setNewFolderName] = useState('')
  const [isCreatingFolder, setIsCreatingFolder] = useState(false)

  const [folders, setFolders] = useState<ProjectFolder[]>([
    { id: 'f-1', name: 'Summer Campaign' },
    { id: 'f-2', name: 'Product Launches' },
    { id: 'f-3', name: 'Social Media Reels' },
  ])

  const [projects, setProjects] = useState<ProjectItem[]>([
    {
      id: '1',
      title: 'Summer Lookbook 2026',
      folderId: 'f-1',
      lastModified: '2 mins ago',
      template: 'Bento reveal',
      duration: '6s',
      aspectRatio: '9:16',
      starred: true,
    },
    {
      id: '2',
      title: 'Sneaker Drop Promo #04',
      folderId: 'f-2',
      lastModified: 'Yesterday',
      template: 'Floating product',
      duration: '8s',
      aspectRatio: '16:9',
      starred: false,
    },
    {
      id: '3',
      title: 'Minimalist Watch Showcase',
      folderId: 'f-2',
      lastModified: '3 days ago',
      template: 'Cinematic zoom',
      duration: '10s',
      aspectRatio: '1:1',
      starred: false,
    },
    {
      id: '4',
      title: 'Hoodie Streetwear Teaser',
      folderId: 'f-3',
      lastModified: 'Last week',
      template: 'Typography focus',
      duration: '5s',
      aspectRatio: '9:16',
      starred: false,
    },
    {
      id: '5',
      title: 'Quick Promo Draft',
      lastModified: '2 weeks ago',
      template: 'Quick loop',
      duration: '4s',
      aspectRatio: '9:16',
      starred: false,
    },
  ])

  const toggleStar = (id: string) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, starred: !p.starred } : p))
    )
  }

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newFolderName.trim()) return
    const newFolder: ProjectFolder = {
      id: `f-${Date.now()}`,
      name: newFolderName.trim(),
    }
    setFolders((prev) => [...prev, newFolder])
    setNewFolderName('')
    setIsCreatingFolder(false)
    setSelectedFolderId(newFolder.id)
  }

  const handleDeleteFolder = (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setFolders((prev) => prev.filter((f) => f.id !== folderId))
    setProjects((prev) =>
      prev.map((p) => (p.folderId === folderId ? { ...p, folderId: undefined } : p))
    )
    if (selectedFolderId === folderId) setSelectedFolderId('all')
  }

  const moveProjectToFolder = (projectId: string, targetFolderId: string | undefined) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === projectId ? { ...p, folderId: targetFolderId } : p))
    )
  }

  const filtered = projects.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(search.toLowerCase())
    if (!matchesSearch) return false

    if (selectedFolderId === 'all') return true
    if (selectedFolderId === 'starred') return p.starred
    return p.folderId === selectedFolderId
  })

  const currentFolder = folders.find((f) => f.id === selectedFolderId)

  return (
    <div className="flex flex-1 overflow-hidden rounded-lg bg-white">
      {/* Folder Sub-sidebar */}
      <aside className="flex w-52 shrink-0 flex-col border-r border-border/40 bg-muted/20 p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Folders
          </span>
          <button
            type="button"
            onClick={() => setIsCreatingFolder(true)}
            title="New folder"
            className="flex size-6 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <FolderPlus className="size-4" />
          </button>
        </div>

        {/* Create Folder inline form */}
        {isCreatingFolder && (
          <form onSubmit={handleCreateFolder} className="mb-2 space-y-1.5">
            <input
              type="text"
              autoFocus
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              className="h-7 w-full rounded border border-border bg-white px-2 text-xs outline-none focus:border-foreground"
            />
            <div className="flex items-center gap-1.5">
              <Button size="xs" type="submit" className="h-6 flex-1 text-[11px]">
                Create
              </Button>
              <Button
                size="xs"
                variant="ghost"
                type="button"
                onClick={() => {
                  setIsCreatingFolder(false)
                  setNewFolderName('')
                }}
                className="h-6 text-[11px]"
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {/* Folder List */}
        <div className="space-y-0.5 overflow-y-auto">
          <button
            type="button"
            onClick={() => setSelectedFolderId('all')}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              selectedFolderId === 'all'
                ? 'bg-black/10 text-foreground font-semibold'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <span className="flex items-center gap-2">
              <FolderOpen className="size-4" />
              All Projects
            </span>
            <span className="text-[11px] tabular-nums opacity-70">{projects.length}</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedFolderId('starred')}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              selectedFolderId === 'starred'
                ? 'bg-black/10 text-foreground font-semibold'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground'
            }`}
          >
            <span className="flex items-center gap-2">
              <Star className="size-4 text-amber-500" weight="fill" />
              Starred
            </span>
            <span className="text-[11px] tabular-nums opacity-70">
              {projects.filter((p) => p.starred).length}
            </span>
          </button>

          <div className="my-2 border-t border-border/40" />

          {folders.map((folder) => {
            const count = projects.filter((p) => p.folderId === folder.id).length
            const isSelected = selectedFolderId === folder.id

            return (
              <div
                key={folder.id}
                onClick={() => setSelectedFolderId(folder.id)}
                className={`group flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-black/10 text-foreground font-semibold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Folder className="size-4 shrink-0" />
                  <span className="truncate">{folder.name}</span>
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] tabular-nums opacity-70">{count}</span>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteFolder(folder.id, e)}
                    className="opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                    title="Delete folder"
                  >
                    <Trash className="size-3" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-y-auto p-5">
        {/* Header */}
        <div className="mb-4 flex items-center justify-between border-b border-border/40 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold text-foreground">
                {selectedFolderId === 'all'
                  ? 'All Projects'
                  : selectedFolderId === 'starred'
                  ? 'Starred Projects'
                  : currentFolder?.name || 'Projects'}
              </h2>
            </div>
            <p className="text-xs text-muted-foreground">
              {selectedFolderId === 'all'
                ? 'Semua video dan template draft di workspace'
                : selectedFolderId === 'starred'
                ? 'Project favorit yang disematkan'
                : `Folder ${currentFolder?.name} • ${filtered.length} project`}
            </p>
          </div>
          <Button size="sm" className="gap-1.5">
            <Plus className="size-4" />
            New Project
          </Button>
        </div>

        {/* Filter / Search Bar */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="relative max-w-sm flex-1">
            <MagnifyingGlass className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search in folder..."
              className="h-8 w-full rounded-lg border border-border bg-white pl-8 pr-3 text-xs outline-none focus:border-foreground"
            />
          </div>
        </div>

        {/* Project Cards Grid (2 Columns on container) */}
        {filtered.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center py-16 text-center text-muted-foreground">
            <FolderOpen className="size-10 stroke-[1.2] opacity-40" />
            <p className="mt-2 text-sm font-medium">Belum ada project di folder ini</p>
            <p className="text-xs">Klik "New Project" untuk mulai membuat draft baru.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {filtered.map((proj) => (
              <div
                key={proj.id}
                className="group flex flex-col justify-between rounded-xl border border-border/70 bg-card p-3.5 transition-all hover:border-foreground/30 hover:shadow-sm"
              >
                {/* Top row */}
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                        <VideoCamera className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-xs font-semibold text-foreground" title={proj.title}>
                          {proj.title}
                        </h3>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Clock className="size-3" />
                            {proj.lastModified}
                          </span>
                          <span>•</span>
                          <span className="rounded bg-muted px-1 py-0.2 font-mono text-[9px]">
                            {proj.aspectRatio}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleStar(proj.id)}
                      className={`shrink-0 rounded p-1 transition-colors ${
                        proj.starred
                          ? 'text-amber-500 hover:text-amber-600'
                          : 'text-muted-foreground/50 hover:text-foreground'
                      }`}
                      aria-label="Star project"
                    >
                      <Star
                        className="size-3.5"
                        weight={proj.starred ? 'fill' : 'regular'}
                      />
                    </button>
                  </div>

                  {/* Folder Selector & Template Info */}
                  <div className="mt-3 flex items-center justify-between border-t border-border/40 pt-2.5 text-[11px]">
                    <span className="text-muted-foreground truncate max-w-[140px]">
                      {proj.template}
                    </span>

                    <select
                      value={proj.folderId || ''}
                      onChange={(e) =>
                        moveProjectToFolder(
                          proj.id,
                          e.target.value ? e.target.value : undefined
                        )
                      }
                      className="max-w-[120px] truncate rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground outline-none hover:text-foreground focus:border-foreground"
                    >
                      <option value="">No folder</option>
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          📁 {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="mt-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    className="flex-1 rounded-md bg-muted py-1.5 text-center text-[11px] font-medium text-foreground transition-colors hover:bg-muted/80"
                  >
                    Open in Editor
                  </button>
                  <button
                    type="button"
                    className="flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-destructive"
                    aria-label="Delete project"
                  >
                    <Trash className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
