export interface ProjectFolder {
  id: string
  name: string
}

export interface ProjectItem {
  id: string
  title: string
  folderId?: string
  lastModified: string
  template: string
  duration: string
  aspectRatio: string
  starred?: boolean
}

export interface StudioState {
  currentProjectTitle: string
  currentFolderId?: string
  currentFolderName?: string
  selectedFolderView: string | 'all' | 'starred'
  folders: ProjectFolder[]
  projects: ProjectItem[]
}

export const initialStudioState: StudioState = {
  currentProjectTitle: 'Summer Lookbook 2026',
  currentFolderId: 'f-1',
  currentFolderName: 'Summer Campaign',
  selectedFolderView: 'all',
  folders: [
    { id: 'f-1', name: 'Summer Campaign' },
    { id: 'f-2', name: 'Product Launches' },
    { id: 'f-3', name: 'Social Media Reels' },
  ],
  projects: [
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
  ],
}
