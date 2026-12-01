<script setup lang="ts">
/**
 * @file 内置 SVG 路径图标集合，统一站点图标尺寸和描边风格。
 */

withDefaults(defineProps<{ name: string; size?: number }>(), { size: 22 });
const paths: Record<string, string> = {
  undo: 'M8 4 3 9l5 5 M3 9h10a7 7 0 0 1 7 7v3',
  redo: 'm16 4 5 5-5 5 M21 9H11a7 7 0 0 0-7 7v3',
  pointer: 'm5 3 14 10-7 1-3 7z',
  hand: 'M8 12V6a2 2 0 0 1 4 0v5-7a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v9c0 4-3 6-7 6-3 0-4-2-6-5l-3-4c-1-3 2-4 4-1',
  square: 'M4 4h16v16H4z',
  download: 'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5',
  folder: 'M3 6h7l2 2h9v12H3z M3 6V4h7l2 2',
  home: 'm3 10 9-7 9 7v10H3z M9 20v-7h6v7',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M16 8l-3 5-5 3 3-5z',
  user: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M6 19v-2c0-4 12-4 12 0v2',
  plus: 'M12 5v14 M5 12h14',
  search: 'M19 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0 M16 16l5 5',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  image: 'M3 4h18v16H3z M3 16l5-5 5 5 3-3 5 5 M15 8h.01',
  crop: 'M6 2v16h16 M2 6h16v16',
  cut: 'M9 7l11 13 M9 17 20 4 M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  layers: 'm12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  arrow: 'm9 5 7 7-7 7',
  close: 'm6 6 12 12 M6 18 18 6',
  help: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M9 9a3 3 0 1 1 5 2c-2 1-2 1-2 3 M12 17h.01',
  upload: 'M12 16V3 M7 8l5-5 5 5 M4 15v6h16v-6',
  heart: 'M12 21 3 12C-2 4 7 0 12 7c5-7 14-3 9 5z',
};
</script>
<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.65"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="paths[name] || paths.image" />
  </svg>
</template>
