<script setup lang="ts">
import ratings from '~~/data/ratings/2026-27-boys-basketball.json'
import { isOurs } from '~/composables/useSnapshot'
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

const file = ratings as unknown as {
  generatedAt: string
  season: string
  model: { scale: string; slices: string; update: string; sos: string }
  bands: Band[]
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
@media (max-width: 640px) {
  .col-start, .col-div { display: none; }
}
@media (prefers-color-scheme: dark) {
  .grades button { border-color: var(--border); color: var(--text); }
  .grades button.on { background: var(--gold); color: var(--navy); border-color: var(--gold); }
  .filters input { border-color: var(--border); }
}
</style>
