export interface UnsplashTopic {
  id: string
  slug: string
  title: string
  totalPhotos: number
  coverPhoto: {
    urls: { thumb: string; regular: string }
  } | null
}

export interface UnsplashPhoto {
  id: string
  description: string | null
  width: number
  height: number
  downloads: number
  urls: {
    full: string
    regular: string
    thumb: string
  }
  downloadLocation: string
  photographer: {
    name: string
    profileUrl: string
  }
}
