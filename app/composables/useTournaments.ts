import extraGamesFile from '~~/data/extra-games.json'
import type { Game } from '~/composables/useSnapshot'

export interface TournamentView {
  slug: string
  name: string
  host: string | null
  league: string | null
  venue: string | null
  games: Game[]
}

export function tournamentSlug (name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

/** Hand-entered tournaments. These are not merged into the public schedule. */
export function tournamentList (): TournamentView[] {
  const groups = new Map<string, TournamentView>()
  for (const game of (extraGamesFile as { games?: Game[] }).games ?? []) {
    const name = game.tournament?.name
    if (!name) continue
    const slug = tournamentSlug(name)
    let view = groups.get(slug)
    if (!view) {
      view = {
        slug,
        name,
        host: game.tournament?.host ?? null,
        league: game.league,
        venue: game.venue,
        games: []
      }
      groups.set(slug, view)
    }
    view.games.push(game)
  }
  for (const view of groups.values()) {
    view.games.sort((a, b) =>
      (a.date + (a.startTime ?? '')).localeCompare(b.date + (b.startTime ?? '')))
  }
  return [...groups.values()]
}

export function tournamentBySlug (slug: string) {
  return tournamentList().find(tournament => tournament.slug === slug) ?? null
}
