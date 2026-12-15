<script setup lang="ts">
import { formatDate, formatTime, isOurs, displayTeam } from '~/composables/useSnapshot'
import { tournamentBySlug, type TournamentView } from '~/composables/useTournaments'
import type { Game } from '~/composables/useSnapshot'

const route = useRoute()
const tournament = tournamentBySlug(String(route.params.slug))

if (!tournament) {
  throw createError({ statusCode: 404, statusMessage: 'Tournament not found', fatal: true })
}

const page = tournament as TournamentView

useHead({ title: page.name })

const dates = [...new Set(page.games.map(game => game.date))]
const first = dates[0]
const last = dates[dates.length - 1]

function notesOf (games: Game[]) {
  const notes: string[] = []
  for (const game of games) {
    const note = game.tournament?.notes
    if (note && !notes.includes(note)) notes.push(note)
  }
  return notes
}

const poolNotes = notesOf(page.games).filter(note => note.startsWith('Pool ')).sort()
const bracketNotes = notesOf(page.games).filter(note => !note.startsWith('Pool '))
const firstPool = page.games.find(game => game.tournament?.notes?.startsWith('Pool '))
const earlyNotes = bracketNotes.filter(note => {
  const game = gamesFor(note)[0]
  if (!game || !firstPool) return false
  return (game.date + (game.startTime ?? '')) <= (firstPool.date + (firstPool.startTime ?? ''))
})
const laterNotes = bracketNotes.filter(note => !earlyNotes.includes(note))

function gamesFor (note: string) {
  return page.games.filter(game => game.tournament?.notes === note)
}

function teamsFor (note: string) {
  const names: string[] = []
  for (const game of gamesFor(note)) {
    for (const name of [game.team1.name, game.team2.name]) {
      if (!names.includes(name)) names.push(name)
    }
  }
  return names
}

function byDate (games: Game[]) {
  const groups: { date: string, games: Game[] }[] = []
  for (const game of games) {
    const group = groups.find(item => item.date === game.date)
    if (group) group.games.push(game)
    else groups.push({ date: game.date, games: [game] })
  }
  return groups
}

function points (game: Game, side: 1 | 2) {
  const score = side === 1 ? game.team1.score : game.team2.score
  const other = side === 1 ? game.team2.score : game.team1.score
  if (game.resultOnly && score != null && other != null && score !== other) {
    return score > other ? 'W' : 'L'
  }
  return score == null ? '—' : String(score)
}

function leading (game: Game, side: 1 | 2) {
  const a = game.team1.score
  const b = game.team2.score
  if (a == null || b == null || a === b) return false
  return side === 1 ? a > b : b > a
}

function nameOf (name: string) {
  return displayTeam(name, page.games[0]?.season, page.league)
}
</script>

<template>
  <div>
    <p class="crumb">
      <NuxtLink to="/calendar">Calendar</NuxtLink>
      <span aria-hidden="true">/</span>
      <span>Tournament</span>
    </p>

    <div class="section__head">
      <h1>{{ page.name }}</h1>
      <NuxtLink to="/2026-27/basketball">Ratings</NuxtLink>
    </div>
    <p class="muted small lead">
      <template v-if="page.league">{{ page.league }}.</template>
      <template v-if="page.host"> Hosted by {{ page.host }}.</template>
      <template v-if="page.venue"> {{ page.venue }}.</template>
      <template v-if="first && last">
        {{ formatDate(first, { year: 'numeric' }) }}<template v-if="last !== first"> – {{ formatDate(last, { year: 'numeric' }) }}</template>.
      </template>
      Home team is listed first. A dash is a game waiting on a score. W and L mark a result whose point total is not listed. A reported score counts in the ratings.
    </p>

    <section v-for="note in earlyNotes" :key="note" class="section">
      <div class="section__head"><h2>{{ note }}</h2></div>
      <div class="card">
        <template v-for="day in byDate(gamesFor(note))" :key="day.date">
          <p class="daybar">{{ formatDate(day.date) }}</p>
          <ul class="list">
            <li v-for="game in day.games" :key="game.id" class="game">
              <span class="game__time">{{ formatTime(game.startTime) }}</span>
              <span class="game__sides">
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team1.name), winner: leading(game, 1) }">{{ nameOf(game.team1.name) }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 1) }">{{ points(game, 1) }}</span>
                </span>
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team2.name), winner: leading(game, 2) }">{{ nameOf(game.team2.name) }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 2) }">{{ points(game, 2) }}</span>
                </span>
              </span>
            </li>
          </ul>
        </template>
      </div>
    </section>

    <section v-for="note in poolNotes" :key="note" class="section">
      <div class="section__head"><h2>{{ note }}</h2></div>
      <p class="muted small teams">{{ teamsFor(note).map(nameOf).join(' · ') }}</p>
      <div class="card">
        <template v-for="day in byDate(gamesFor(note))" :key="day.date">
          <p class="daybar">{{ formatDate(day.date) }}</p>
          <ul class="list">
            <li v-for="game in day.games" :key="game.id" class="game">
              <span class="game__time">{{ formatTime(game.startTime) }}</span>
              <span class="game__sides">
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team1.name), winner: leading(game, 1) }">{{ nameOf(game.team1.name) }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 1) }">{{ points(game, 1) }}</span>
                </span>
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team2.name), winner: leading(game, 2) }">{{ nameOf(game.team2.name) }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 2) }">{{ points(game, 2) }}</span>
                </span>
              </span>
            </li>
          </ul>
        </template>
      </div>
    </section>

    <section v-for="note in laterNotes" :key="note" class="section">
      <div class="section__head"><h2>{{ note }}</h2></div>
      <div class="card">
        <template v-for="day in byDate(gamesFor(note))" :key="day.date">
          <p class="daybar">{{ formatDate(day.date) }}</p>
          <ul class="list">
            <li v-for="game in day.games" :key="game.id" class="game">
              <span class="game__time">{{ formatTime(game.startTime) }}</span>
              <span class="game__sides">
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team1.name), winner: leading(game, 1) }">{{ nameOf(game.team1.name) }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 1) }">{{ points(game, 1) }}</span>
                </span>
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team2.name), winner: leading(game, 2) }">{{ nameOf(game.team2.name) }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 2) }">{{ points(game, 2) }}</span>
                </span>
              </span>
            </li>
          </ul>
        </template>
      </div>
    </section>
  </div>
</template>

<style scoped>
.crumb {
  display: flex; flex-wrap: wrap; gap: 6px; align-items: center;
  margin: 0 0 10px;
  font-family: var(--font-cond); font-weight: 600; font-size: .92rem;
  letter-spacing: .1em; text-transform: uppercase; color: var(--muted);
}
.crumb a { color: inherit; text-decoration: none; }
.crumb a:hover { color: var(--navy); }
@media (prefers-color-scheme: dark) { .crumb a:hover { color: var(--gold); } }
.lead { margin: 0 0 22px; max-width: 70ch; }
.teams { margin: -4px 0 10px; }
.list { list-style: none; margin: 0; padding: 0; }
.game {
  display: grid;
  grid-template-columns: 5.5rem minmax(0, 1fr);
  gap: 8px 12px;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
}
.game:last-child { border-bottom: 0; }
.game__time {
  font-family: var(--font-cond); font-weight: 600; color: var(--muted);
  letter-spacing: .04em;
}
.game__sides { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.side {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 2.75rem;
  gap: 12px;
  align-items: baseline;
}
.side__name {
  font-family: var(--font-cond); font-weight: 700; font-size: 1.05rem;
  letter-spacing: .03em; text-transform: uppercase; line-height: 1.25;
}
.side__pts {
  font-family: var(--font-display); font-size: 1.15rem; letter-spacing: .03em;
  font-variant-numeric: tabular-nums; text-align: right; color: var(--muted);
}
.ours { color: var(--navy); }
.winner { color: var(--text); }
.side__pts.winner { color: var(--text); }
@media (prefers-color-scheme: dark) { .ours { color: var(--gold); } }
</style>
