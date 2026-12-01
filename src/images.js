const endpoint = 'https://api.arasaac.org/v1/pictograms/es/search/'
const cache = new Map()

/** @typedef {{ search: (keyword: string) => Promise<Array<{id: number, url: string, label: string}>> }} ImageProvider */
/** @type {ImageProvider} */
export const imageProvider = {
  search(keyword) {
    const key = keyword.trim().toLowerCase()
    if (!key) return Promise.resolve([])
    if (!cache.has(key)) {
      cache.set(key, fetch(endpoint + encodeURIComponent(key), { signal: AbortSignal.timeout(7000) })
        .then(async response => {
          if (response.status === 404) return []
          if (!response.ok) throw new Error('Pictogram search is temporarily unavailable.')
          const items = await response.json()
          return items.slice(0, 16).map(item => ({
            id: item._id, url: 'https://static.arasaac.org/pictograms/' + item._id + '/' + item._id + '_300.png',
            label: item.keywords?.[0]?.keyword ?? key,
          }))
        }).catch(error => {
          cache.delete(key)
          throw error
        }))
    }
    return cache.get(key)
  },
}
