<script setup lang="ts">
import ratings from '~~/data/ratings/2026-27-boys-basketball.json'
import { formatDate, formatTime, isOurs } from '~/composables/useSnapshot'
import { tournamentList } from '~/composables/useTournaments'

const tournaments = tournamentList()

useHead({
  title: 'Basketball ratings',
  meta: [{ key: 'robots', name: 'robots', content: 'noindex, nofollow' }]
})

interface RatedTeam {
  id: string
  rank: number
  school: string
  name: string
  league: string
  tier: string | null
  division: string | null
  pool: number
  baseline: number
  /** Starting rating was set by hand instead of the pool formula. */
  manual?: boolean
  rating: number
  delta: number
  record: string
  sos: number | null
}

interface Band {
  id: string
  label: string
  leagues: string[]
  teams: number
  games: number
  rankings: RatedTeam[]
}

interface CadetGame {
  id: string
  date: string
  startTime: string | null
  venue: string | null
  tournament: string | null
  team1: string
  score1: number | null
  result1?: 'W' | 'L' | null
  team2: string
  score2: number | null
  result2?: 'W' | 'L' | null
}

const file = ratings as unknown as {
  generatedAt: string
  season: string
  model: { scale: string; slices: string; update: string; sos: string }
  bands: Band[]
  cadetASchedule?: CadetGame[]
}

const bands = file.bands
const bandId = ref(bands.find(b => b.id === 'Cadet')?.id ?? bands[0]?.id ?? '')
const league = ref('all')
const query = ref('')

watch(bandId, () => { league.value = 'all' })

const band = computed(() => bands.find(b => b.id === bandId.value) ?? bands[0])
const { sortKey, sortDir, toggle, sortBy } = useColumnSort('rating', 'desc')

const rows = computed(() => {
  const q = query.value.trim().toLowerCase()
  const inLeague = (band.value?.rankings ?? []).filter(team =>
    league.value === 'all' || team.league === league.value)
  const ranked = league.value === 'all'
    ? inLeague
    : inLeague.map((team, i) => ({ ...team, rank: i + 1 }))
  if (!q) return ranked
  return ranked.filter(team =>
    team.name.toLowerCase().includes(q) || team.school.toLowerCase().includes(q))
})

const sortedRows = computed(() => sortBy(rows.value, team => {
  switch (sortKey.value) {
    case 'rank': return team.rank
    case 'name': return team.name
    case 'league': return team.league
    case 'division': return team.division
    case 'record': return recordScore(team.record)
    case 'rating': return team.rating
    case 'sos': return team.sos
    case 'baseline': return team.baseline
    default: return team.rating
  }
}))

const updated = computed(() =>
  new Date(file.generatedAt).toLocaleString('en-US', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Indiana/Indianapolis'
  }))

const cadetSchedule = file.cadetASchedule ?? []
const scoreTeam = ref('')
const cadetTeams = [...new Set(cadetSchedule.flatMap(game => [game.team1, game.team2]))].sort((a, b) => a.localeCompare(b))
const filteredGames = computed(() => {
  const name = scoreTeam.value
  if (!name) return cadetSchedule
  return cadetSchedule.filter(game => game.team1 === name || game.team2 === name)
})
const scoreDays = computed(() => {
  const groups: { date: string, games: CadetGame[] }[] = []
  for (const game of filteredGames.value) {
    const group = groups.find(item => item.date === game.date)
    if (group) group.games.push(game)
    else groups.push({ date: game.date, games: [game] })
  }
  return groups
})

function points (game: CadetGame, side: 1 | 2) {
  const result = side === 1 ? game.result1 : game.result2
  if (result) return result
  const score = side === 1 ? game.score1 : game.score2
  return score == null ? '—' : String(score)
}

function leading (game: CadetGame, side: 1 | 2) {
  const result = side === 1 ? game.result1 : game.result2
  if (result) return result === 'W'
  const a = game.score1
  const b = game.score2
  if (a == null || b == null || a === b) return false
  return side === 1 ? a > b : b > a
}

function leagueShort (leagueName: string) {
  return leagueName.replace(/ Boys$/, '')
}

function ratingText (n: number) {
  return Math.round(n).toString()
}
</script>

<template>
  <div>
    <div class="section__head">
      <h1>Basketball ratings</h1>
      <NuxtLink to="/ratings">All ratings</NuxtLink>
    </div>
    <p class="muted small lead">
      {{ file.season }}. {{ file.model.scale }} {{ file.model.slices }} {{ file.model.update }}
      {{ file.model.sos }}
      Lourdes and East Side are highlighted. A star is a starting rating set by hand.
      Updated {{ updated }}.
    </p>
    <p v-if="tournaments.length" class="muted small tourneys">
      Tournaments:
      <NuxtLink
        v-for="tournament in tournaments"
        :key="tournament.slug"
        class="tourney-link"
        :to="`/tournaments/${tournament.slug}`"
      >{{ tournament.name }}</NuxtLink>
    </p>

    <div class="grades" role="tablist" aria-label="Grade">
      <button
        v-for="b in bands" :key="b.id" type="button" role="tab"
        :aria-selected="bandId === b.id"
        :class="{ on: bandId === b.id }"
        @click="bandId = b.id"
      >
        {{ b.label }}
      </button>
    </div>

    <p v-if="bandId === 'Cadet'" class="muted small lead">
      Across this season’s cadet games, about 11 rating points have lined up with 1 point of final margin.
    </p>

    <div class="filters">
      <select v-if="(band?.leagues.length ?? 0) > 1" v-model="league" aria-label="League">
        <option value="all">All leagues</option>
        <option v-for="name in band?.leagues" :key="name" :value="name">{{ leagueShort(name) }}</option>
      </select>
      <input v-model="query" type="search" placeholder="School or team" aria-label="Filter by school or team">
      <p class="muted small count">{{ rows.length }} of {{ band?.teams ?? 0 }}</p>
    </div>

    <div v-if="rows.length" class="card table-wrap">
      <table>
        <thead>
          <tr>
            <SortTh class="rank" label="#" column="rank" :current="sortKey" :dir="sortDir" @sort="toggle('rank', 'asc')" />
            <SortTh label="Team" column="name" :current="sortKey" :dir="sortDir" @sort="toggle('name', 'asc')" />
            <SortTh label="League" column="league" :current="sortKey" :dir="sortDir" @sort="toggle('league', 'asc')" />
            <SortTh class="col-div" label="Div" column="division" :current="sortKey" :dir="sortDir" @sort="toggle('division', 'asc')" />
            <SortTh label="Record" column="record" numeric :current="sortKey" :dir="sortDir" @sort="toggle('record', 'desc')" />
            <SortTh label="Rating" column="rating" numeric :current="sortKey" :dir="sortDir" @sort="toggle('rating', 'desc')" />
            <SortTh label="SOS" column="sos" numeric :current="sortKey" :dir="sortDir" title="Average final rating of opponents played" @sort="toggle('sos', 'desc')" />
            <SortTh class="col-start" label="Start" column="baseline" numeric :current="sortKey" :dir="sortDir" @sort="toggle('baseline', 'desc')" />
          </tr>
        </thead>
        <tbody>
          <tr v-for="team in sortedRows" :key="team.id" :class="{ 'is-ours': isOurs(team.name) }">
            <td class="rank">{{ team.rank }}</td>
            <td>
              <NuxtLink
                v-if="team.id === 'cadet-a-boys--ol-lourdes-blue'"
                class="team-link"
                to="/ratings/basketball/cadet/oll"
              >
                {{ team.name }} <span class="stats-mark">Stats</span>
              </NuxtLink>
              <template v-else>{{ team.name }}</template>
              <abbr v-if="team.manual" class="manual" title="Altered. Starting rating set by hand">★</abbr>
            </td>
            <td>{{ leagueShort(team.league) }}</td>
            <td class="col-div">{{ team.division }}</td>
            <td class="num">{{ team.record }}</td>
            <td class="num">{{ ratingText(team.rating) }}</td>
            <td class="num">{{ team.sos == null ? '—' : ratingText(team.sos) }}</td>
            <td class="num col-start muted">{{ ratingText(team.baseline) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <p v-if="!rows.length" class="card empty">No teams match</p>

    <section v-if="bandId === 'Cadet'" class="scores">
      <div class="section__head">
        <h2>Cadet A scores</h2>
      </div>
      <p class="muted small lead">
        Every Cadet A game, league and holiday tournament, including games still waiting on a score.
        A dash has no score yet. W and L mark a result whose point total is not listed. Holiday games are marked.
      </p>
      <div class="filters">
        <select v-model="scoreTeam" aria-label="Filter scores by team">
          <option value="">All teams</option>
          <option v-for="name in cadetTeams" :key="name" :value="name">{{ name }}</option>
        </select>
        <p class="muted small count">{{ filteredGames.length }} games</p>
      </div>
      <div v-if="scoreDays.length" class="card">
        <template v-for="day in scoreDays" :key="day.date">
          <p class="daybar">{{ formatDate(day.date) }}</p>
          <ul class="list">
            <li v-for="game in day.games" :key="game.id" class="game">
              <span class="game__time">
                {{ formatTime(game.startTime) }}
                <span v-if="game.tournament" class="tag">{{ game.tournament }}</span>
              </span>
              <span class="game__sides">
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team1), winner: leading(game, 1) }">{{ game.team1 }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 1) }">{{ points(game, 1) }}</span>
                </span>
                <span class="side">
                  <span class="side__name" :class="{ ours: isOurs(game.team2), winner: leading(game, 2) }">{{ game.team2 }}</span>
                  <span class="side__pts" :class="{ winner: leading(game, 2) }">{{ points(game, 2) }}</span>
                </span>
              </span>
            </li>
          </ul>
        </template>
      </div>
      <p v-else class="card empty">No games match</p>
    </section>
  </div>
</template>

<style scoped>
.lead { margin: 0 0 8px; max-width: 70ch; }
.tourneys { margin: 0 0 18px; }
.tourney-link {
  margin-left: 8px;
  color: var(--navy);
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.tourney-link:hover { color: var(--navy); }
@media (prefers-color-scheme: dark) {
  .tourney-link, .tourney-link:hover { color: var(--gold); }
}
th, td { white-space: nowrap; }
.grades { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.grades button {
  appearance: none; border: 2px solid var(--navy); background: var(--surface);
  color: var(--navy); cursor: pointer; border-radius: 3px;
  font-family: var(--font-cond); font-weight: 700; font-size: 1rem;
  letter-spacing: .08em; text-transform: uppercase; padding: 8px 14px;
}
.grades button.on { background: var(--navy); color: #fff; }
.grades button:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
.filters {
  display: flex; flex-wrap: wrap; gap: 10px; align-items: center; margin-bottom: 14px;
}
.filters input {
  flex: 1; min-width: 12rem;
  font: inherit; color: var(--text); background: var(--surface);
  border: 2px solid var(--navy); border-radius: 3px; padding: 8px 10px;
}
.count { margin: 0; }
.team-link {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--navy);
  text-underline-offset: 3px;
}
.team-link:hover { color: var(--navy); }
.team-link:focus-visible { outline: 2px solid var(--navy); outline-offset: 2px; }
.stats-mark {
  margin-left: 4px;
  font-family: var(--font-cond);
  font-size: .72rem;
  font-weight: 700;
  letter-spacing: .1em;
  text-transform: uppercase;
  color: var(--navy);
}
.manual {
  margin-left: 4px;
  border: 0;
  text-decoration: none;
  color: var(--gold);
  font-size: .95rem;
  cursor: help;
}
@media (prefers-color-scheme: dark) {
  .team-link { text-decoration-color: var(--gold); }
  .team-link:hover, .stats-mark { color: var(--gold); }
  .team-link:focus-visible { outline-color: var(--gold); }
}
.scores { margin-top: 28px; }
.scores .lead { margin-bottom: 14px; }
.list { list-style: none; margin: 0; padding: 0; }
.game {
  display: grid;
  grid-template-columns: 7.5rem minmax(0, 1fr);
  gap: 8px 12px;
  align-items: center;
  padding: 10px 14px;
  border-bottom: 1px solid var(--border);
}
.game:last-child { border-bottom: 0; }
.game__time {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-family: var(--font-cond);
  font-weight: 600;
  color: var(--muted);
  letter-spacing: .04em;
}
.tag {
  font-size: .72rem;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: var(--navy);
}
.game__sides { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.side {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 2.75rem;
  gap: 12px;
  align-items: baseline;
}
.side__name {
  font-family: var(--font-cond);
  font-weight: 700;
  font-size: 1.05rem;
  letter-spacing: .03em;
  text-transform: uppercase;
  line-height: 1.25;
}
.side__pts {
  font-family: var(--font-display);
  font-size: 1.15rem;
  letter-spacing: .03em;
  font-variant-numeric: tabular-nums;
  text-align: right;
  color: var(--muted);
}
.ours { color: var(--navy); }
.winner { color: var(--text); }
.side__pts.winner { color: var(--text); }
@media (max-width: 640px) {
  .col-start, .col-div { display: none; }
  .game { grid-template-columns: 5.5rem minmax(0, 1fr); }
}
@media (prefers-color-scheme: dark) {
  .grades button { border-color: var(--border); color: var(--text); }
  .grades button.on { background: var(--gold); color: var(--navy); border-color: var(--gold); }
  .filters input { border-color: var(--border); }
  .ours, .tag { color: var(--gold); }
}
</style>
