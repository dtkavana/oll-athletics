<script setup lang="ts">
import type { PlayerLine, ShotMark } from '~/composables/useBoxScore'

const props = defineProps<{
  shots: ShotMark[]
  players: Pick<PlayerLine, 'num' | 'name'>[]
}>()

const preferred = ['2', '3', '13', '24', '45']
const filters = computed(() => {
  const have = new Set(props.shots.map(shot => shot.num))
  const ranked = [
    ...preferred.filter(num => have.has(num)),
    ...props.players.map(player => player.num).filter(num => have.has(num) && !preferred.includes(num))
  ]
  return ranked.flatMap(num => {
    const player = props.players.find(row => row.num === num)
    return player ? [{ num, name: player.name }] : []
  })
})
const who = ref('all')
const shown = computed(() =>
  who.value === 'all' ? props.shots : props.shots.filter(shot => shot.num === who.value))
const makes = computed(() => shown.value.filter(shot => shot.made).length)
</script>

<template>
  <div>
    <div class="grades" role="tablist" aria-label="Shot chart">
      <button type="button" role="tab" :aria-selected="who === 'all'" :class="{ on: who === 'all' }" @click="who = 'all'">All</button>
      <button
        v-for="filter in filters" :key="filter.num" type="button" role="tab"
        :aria-selected="who === filter.num" :class="{ on: who === filter.num }"
        @click="who = filter.num"
      >{{ filter.name }}</button>
    </div>
    <div class="card chart">
      <ShotCourt :shots="shown" />
      <p class="chart__key">
        <span><i class="swatch swatch--make" /> Make</span>
        <span><i class="swatch swatch--miss" /> Miss</span>
        <span class="muted">{{ makes }} made · {{ shown.length - makes }} missed</span>
      </p>
    </div>
  </div>
</template>

<style scoped>
.grades { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
.grades button {
  appearance: none; border: 2px solid var(--navy); background: var(--surface);
  color: var(--navy); cursor: pointer; border-radius: 3px;
  font-family: var(--font-cond); font-weight: 700; font-size: 1rem;
  letter-spacing: .06em; text-transform: uppercase; padding: 8px 14px;
}
.grades button.on { background: var(--navy); color: #fff; }
.grades button:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px; }
.chart { overflow: hidden; }
.chart__key {
  display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center;
  margin: 0; padding: 8px 12px;
  font-family: var(--font-cond); font-weight: 700; letter-spacing: .08em; text-transform: uppercase;
}
.chart__key span { display: inline-flex; align-items: center; gap: 6px; }
.swatch {
  width: 12px; height: 12px; border-radius: 50%; box-sizing: border-box;
}
.swatch--make { background: #DDB426; border: 2px solid #fff; }
.swatch--miss { background: transparent; border: 2px solid var(--text); }
@media (prefers-color-scheme: dark) {
  .grades button { border-color: var(--border); color: var(--text); }
  .grades button.on { background: var(--gold); color: var(--navy); border-color: var(--gold); }
}
</style>
