<script setup lang="ts">
/**
 * @file 示例海报视觉组件，用于静态展示，不承担真实作品保存。
 */

import type { DesignTemplate } from '../data';
defineProps<{ item: DesignTemplate; compact?: boolean }>();
</script>
<template>
  <div class="poster-art" :class="[item.theme, { compact }]" aria-hidden="true">
    <div class="poster-top"><span>绘作 / 灵感设计</span><span>2026</span></div>
    <div class="poster-title">{{ item.headline }}</div>
    <div class="poster-subtitle">{{ item.subtitle }}</div>
    <svg class="poster-illustration" viewBox="0 0 280 260" fill="none">
      <g v-if="item.motif === 'flower'" fill="currentColor">
        <path
          d="M140 143c-94-126-136 8-36 16-117 49-11 139 36 45 42 102 152 10 36-45 111-9 56-139-36-16Z"
          opacity=".85"
        />
        <circle cx="140" cy="165" r="23" fill="var(--paper)" />
        <path d="M143 197v62" stroke="currentColor" stroke-width="5" />
        <path d="M141 240c-33-45-59-22-30-7z" />
      </g>
      <g v-else-if="item.motif === 'mountain'">
        <circle cx="210" cy="52" r="27" fill="currentColor" opacity=".65" />
        <path d="M-20 251 98 38l152 222Z" fill="currentColor" opacity=".18" />
        <path d="m70 260 109-167 122 167" fill="currentColor" opacity=".45" />
        <path
          d="m64 99 34-61 48 70-39-19-11 15-16-18z"
          fill="white"
          opacity=".85"
        />
        <path d="M-20 243q90-53 190-1t150-17v45H-20z" fill="var(--paper)" />
      </g>
      <g v-else-if="item.motif === 'tree'">
        <path
          d="M140 16 80 95h32l-55 72h38l-53 69h196l-53-69h38l-55-72h32z"
          fill="currentColor"
        />
        <path
          d="M140 0 145 13l14 1-11 9 4 14-12-8-12 8 4-14-11-9 14-1z"
          fill="#efc972"
        />
        <g fill="#efc972">
          <circle cx="133" cy="82" r="7" />
          <circle cx="159" cy="132" r="7" />
          <circle cx="106" cy="179" r="7" />
          <circle cx="182" cy="206" r="7" />
        </g>
        <path d="M129 235h22v25h-22" fill="#9c4d39" />
      </g>
      <g v-else-if="item.motif === 'cup'">
        <ellipse
          cx="143"
          cy="224"
          rx="110"
          ry="18"
          fill="currentColor"
          opacity=".13"
        />
        <path
          d="M197 103h19c60 0 45 79-12 75"
          stroke="currentColor"
          stroke-width="15"
        />
        <path d="m60 83 14 111c5 40 111 40 118 0l14-111" fill="currentColor" />
        <ellipse
          cx="133"
          cy="83"
          rx="73"
          ry="19"
          fill="var(--paper)"
          stroke="currentColor"
          stroke-width="9"
        />
        <path
          d="M111 50c-27-29 24-25 0-49 M150 50c-25-28 22-26 0-49"
          stroke="currentColor"
          stroke-width="4"
          opacity=".5"
        />
        <path
          d="M99 142h69 M112 155h43"
          stroke="var(--paper)"
          stroke-width="3"
          opacity=".8"
        />
      </g>
      <g v-else-if="item.motif === 'sun'">
        <circle cx="140" cy="150" r="85" fill="currentColor" opacity=".85" />
        <circle
          cx="140"
          cy="150"
          r="65"
          stroke="var(--paper)"
          stroke-width="2"
        />
        <path
          d="m140 86 0 128 M77 150h126 M95 105l90 90 M95 195l90-90"
          stroke="var(--paper)"
          stroke-width="3"
        />
        <path d="M140 65q10-66 61-38-8 43-61 38" fill="currentColor" />
      </g>
      <g v-else fill="currentColor">
        <path
          d="m140 10 18 66 54-43-21 66 70-1-57 40 57 40-70-1 21 66-54-43-18 66-18-66-54 43 21-66-70 1 57-40-57-40 70 1-21-66 54 43Z"
          opacity=".85"
        />
        <circle cx="140" cy="138" r="37" fill="var(--paper)" />
      </g>
    </svg>
    <div class="poster-bottom">
      <span>为每一份灵感而设计</span><span>✦</span>
    </div>
  </div>
</template>

<style scoped>
.poster-art {
  --paper: #f5ead5;
  --ink: #a32827;
  background: var(--paper);
  color: var(--ink);
  position: relative;
  overflow: hidden;
  aspect-ratio: 3/4;
  padding: 8%;
  display: flex;
  flex-direction: column;
  text-align: center;
  isolation: isolate;
}
.poster-art::after {
  content: '';
  position: absolute;
  inset: 12px;
  border: 1px solid currentColor;
  opacity: 0.15;
  pointer-events: none;
}
.poster-top,
.poster-bottom {
  display: flex;
  justify-content: space-between;
  font-size: 8px;
  letter-spacing: 1px;
  position: relative;
  z-index: 1;
}
.poster-title {
  white-space: pre-line;
  font-family: 'STSong', 'SimSun', serif;
  font-size: clamp(22px, 2.9vw, 52px);
  line-height: 1.17;
  font-weight: 900;
  margin-top: 19%;
  letter-spacing: 3px;
  position: relative;
  z-index: 1;
}
.poster-subtitle {
  font-size: 8px;
  letter-spacing: 1px;
  margin-top: 12px;
  z-index: 1;
}
.poster-illustration {
  width: 100%;
  height: 54%;
  position: absolute;
  bottom: 9%;
  left: 0;
  z-index: 0;
}
.poster-bottom {
  margin-top: auto;
}
.snow {
  --paper: #e7edf2;
  --ink: #3b6484;
}
.snow .poster-title {
  font-size: clamp(44px, 5.5vw, 78px);
  letter-spacing: 14px;
}
.christmas {
  --paper: #f7f1df;
  --ink: #306549;
}
.sale {
  --paper: #ff4145;
  --ink: #fff0d4;
}
.sale .poster-title,
.blue .poster-title {
  font-family: inherit;
  font-weight: 950;
  transform: rotate(-7deg);
  font-size: clamp(28px, 3.5vw, 60px);
}
.pink {
  --paper: #f8dce2;
  --ink: #bc4862;
}
.coffee {
  --paper: #dfc8a5;
  --ink: #55392b;
}
.winter {
  --paper: #f6ebd6;
  --ink: #ad412c;
}
.nature {
  --paper: #d7dfcf;
  --ink: #3d614f;
}
.blue {
  --paper: #2859ec;
  --ink: #eef3ff;
}
.orange {
  --paper: #fcf0d1;
  --ink: #e78021;
}
.purple {
  --paper: #e8e0f7;
  --ink: #7456ad;
}
.lime {
  --paper: #e3ebbb;
  --ink: #4f6637;
}
.compact {
  height: 100%;
  width: 100%;
  aspect-ratio: auto;
  padding: 9%;
}
.compact .poster-title {
  font-size: 23px;
  letter-spacing: 1px;
  margin-top: 21%;
}
.compact.snow .poster-title {
  font-size: 40px;
}
.compact .poster-top,
.compact .poster-bottom {
  font-size: 4px;
  letter-spacing: 0;
}
.compact .poster-subtitle {
  font-size: 4px;
  margin-top: 6px;
}
.compact::after {
  inset: 6px;
}
</style>
