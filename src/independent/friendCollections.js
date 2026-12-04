import { request } from './client'

export async function loadFriends(signal) {
  const friends = []
  for (let offset = 0; ; offset += 30) {
    const { people } = await request('/api/collection/social/connections?offset=' + offset, signal)
    friends.push(...people.filter(person => person.relationship === 'accepted'))
    if (people.length < 30) return friends
  }
}

export async function loadFriendItems(friends, signal, recentOnly = false) {
  const items = []
  for (const friend of friends) {
    for (let offset = 0; ; offset += 30) {
      const params = new URLSearchParams({ user_id: friend.id, offset, limit: recentOnly ? 3 : 30 })
      try {
        const { items: page } = await request('/api/collection/social/items?' + params, signal)
        items.push(...page.map(item => ({ ...item, owner: friend })))
        if (recentOnly || page.length < 30) break
      } catch (error) {
        if (![403, 404].includes(error.status)) throw error
        break
      }
    }
  }
  return items
}
