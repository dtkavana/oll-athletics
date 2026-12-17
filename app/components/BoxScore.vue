<script setup lang="ts">
import { shotPct, formatPm, toSec, formatMin, type PlayerLine, type SeasonLine } from '~/composables/useBoxScore'

const props = defineProps<{
  mode: 'game' | 'season'
  players: PlayerLine[] | SeasonLine[]
  teamGames?: number
}>()

const rows = computed(() => {
  const list = props.players as SeasonLine[]
  return season.value ? list.filter(row => row.name !== 'Team') : list
})
const season = computed(() => props.mode === 'season')
const teamGames = computed(() => {
  if (props.teamGames) return props.teamGames
  return Math.max(1, ...rows.value.map(row => row.gp || 1))
})

const totals = computed(() => {
  const sec = props.players.reduce((sum, p) => sum + toSec(p.min), 0)
  const add = (key: keyof PlayerLine) => props.players.reduce((sum, p) => sum + Number(p[key] || 0), 0)
  return {
    min: formatMin(sec),
    pts: add('pts'),
    reb: add('reb'),
    ast: add('ast'),
    pf: add('pf'),
    fgm: add('fgm'),
    fga: add('fga'),
    tpm: add('tpm'),
    tpa: add('tpa'),
    ftm: add('ftm'),
    fta: add('fta'),
    oreb: add('oreb'),
    dreb: add('dreb'),
    stl: add('stl'),
    blk: add('blk'),
    to: add('to')
  }
})

function gsText (row: SeasonLine) {
  if (season.value) return String(row.starts)
  return row.gs ? 'Y' : 'N'
}

function avg (value: number, games: number) {
  return (Math.round((value / Math.max(games, 1) + Number.EPSILON) * 10) / 10).toFixed(1)
}

function count (value: number, games: number) {
  return season.value ? avg(value, games) : String(value)
}

function pair (made: number, attempted: number, games: number) {
  return season.value ? `${avg(made, games)}-${avg(attempted, games)}` : `${made}-${attempted}`
}

function minutes (value: string, games: number) {
  if (!season.value) return value
  return formatMin(Math.round(toSec(value) / Math.max(games, 1)))
}

function plusMinus (value: number, games: number) {
  if (!season.value) return formatPm(value)
  const rounded = Number(avg(value, games))
  if (rounded > 0) return `+${avg(value, games)}`
  return avg(value, games)
}
</script>

<template>
  <div class="card table-wrap">
    <table class="box">
      <thead>
        <tr>
          <th class="num">#</th>
          <th>Name</th>
          <th v-if="mode === 'season'" class="num">GP</th>
          <th class="num">GS</th>
          <th class="num">MIN</th>
          <th class="num">PTS</th>
          <th class="num">REB</th>
          <th class="num">AST</th>
          <th class="num">PF</th>
          <th class="num">FG</th>
          <th class="num">FG%</th>
          <th class="num">3P</th>
          <th class="num">3P%</th>
          <th class="num">FT</th>
          <th class="num">FT%</th>
          <th class="num">OREB</th>
          <th class="num">DREB</th>
          <th class="num">STL</th>
          <th class="num">BLK</th>
          <th class="num">TO</th>
          <th class="num">+/-</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="`${row.num}-${row.name}`">
          <td class="num">{{ row.num }}</td>
          <td class="name">{{ row.name }}</td>
          <td v-if="mode === 'season'" class="num">{{ row.gp }}</td>
          <td class="num">{{ row.name === 'Team' ? '' : gsText(row) }}</td>
          <td class="num">{{ row.name === 'Team' ? '' : minutes(row.min, row.gp) }}</td>
          <td class="num">{{ count(row.pts, row.gp) }}</td>
          <td class="num">{{ count(row.reb, row.gp) }}</td>
          <td class="num">{{ count(row.ast, row.gp) }}</td>
          <td class="num">{{ count(row.pf, row.gp) }}</td>
          <td class="num">{{ pair(row.fgm, row.fga, row.gp) }}</td>
          <td class="num">{{ shotPct(row.fgm, row.fga) }}</td>
          <td class="num">{{ pair(row.tpm, row.tpa, row.gp) }}</td>
          <td class="num">{{ shotPct(row.tpm, row.tpa) }}</td>
          <td class="num">{{ pair(row.ftm, row.fta, row.gp) }}</td>
          <td class="num">{{ shotPct(row.ftm, row.fta) }}</td>
          <td class="num">{{ count(row.oreb, row.gp) }}</td>
          <td class="num">{{ count(row.dreb, row.gp) }}</td>
          <td class="num">{{ count(row.stl, row.gp) }}</td>
          <td class="num">{{ count(row.blk, row.gp) }}</td>
          <td class="num">{{ count(row.to, row.gp) }}</td>
          <td class="num">{{ row.name === 'Team' ? '' : plusMinus(row.pm, row.gp) }}</td>
        </tr>
        <tr class="totals">
          <td class="num" />
          <td class="name">{{ season ? 'Per game' : 'Totals' }}</td>
          <td v-if="mode === 'season'" class="num">{{ teamGames }}</td>
          <td class="num" />
          <td class="num">{{ minutes(totals.min, teamGames) }}</td>
          <td class="num">{{ count(totals.pts, teamGames) }}</td>
          <td class="num">{{ count(totals.reb, teamGames) }}</td>
          <td class="num">{{ count(totals.ast, teamGames) }}</td>
          <td class="num">{{ count(totals.pf, teamGames) }}</td>
          <td class="num">{{ pair(totals.fgm, totals.fga, teamGames) }}</td>
          <td class="num">{{ shotPct(totals.fgm, totals.fga) }}</td>
          <td class="num">{{ pair(totals.tpm, totals.tpa, teamGames) }}</td>
          <td class="num">{{ shotPct(totals.tpm, totals.tpa) }}</td>
          <td class="num">{{ pair(totals.ftm, totals.fta, teamGames) }}</td>
          <td class="num">{{ shotPct(totals.ftm, totals.fta) }}</td>
          <td class="num">{{ count(totals.oreb, teamGames) }}</td>
          <td class="num">{{ count(totals.dreb, teamGames) }}</td>
          <td class="num">{{ count(totals.stl, teamGames) }}</td>
          <td class="num">{{ count(totals.blk, teamGames) }}</td>
          <td class="num">{{ count(totals.to, teamGames) }}</td>
          <td class="num" />
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.box { font-variant-numeric: tabular-nums; }
.box th, .box td { white-space: nowrap; }
.box .name { font-weight: 600; }
.totals td {
  background: var(--navy);
  color: #fff;
  font-weight: 700;
  border-bottom: 0;
}
@media (max-width: 899px) {
  .box {
    border-collapse: separate;
    border-spacing: 0;
  }
  .box th:first-child,
  .box td:first-child,
  .box th:nth-child(2),
  .box td:nth-child(2) {
    position: sticky;
    z-index: 1;
  }
  .box th:first-child,
  .box td:first-child {
    left: 0;
    width: 2.75rem;
    min-width: 2.75rem;
    max-width: 2.75rem;
    padding-inline: 8px;
  }
  .box th:nth-child(2),
  .box td:nth-child(2) {
    left: 2.75rem;
    box-shadow: 6px 0 8px -6px rgba(0, 27, 60, .45);
  }
  .box thead th:first-child,
  .box thead th:nth-child(2) {
    background: var(--navy);
    z-index: 2;
  }
  .box tbody td:first-child,
  .box tbody td:nth-child(2) {
    background: var(--surface);
  }
  .box .totals td:first-child,
  .box .totals td:nth-child(2) {
    background: var(--navy);
  }
}
@media (prefers-color-scheme: dark) {
  .totals td { background: var(--navy-mid); }
}
@media (max-width: 899px) and (prefers-color-scheme: dark) {
  .box .totals td:first-child,
  .box .totals td:nth-child(2) { background: var(--navy-mid); }
}
</style>
