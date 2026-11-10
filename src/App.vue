<script setup>
import { ref } from "vue";
import Lessons from "./views/Lessons.vue";
import Katas from "./views/Katas.vue";
import Sparring from "./views/Sparring.vue";
import { resetProgress } from "./store.js";

const views = { Lessons, Katas, Sparring };
const tab = ref("Lessons");
function reset() {
  if (confirm("Reset all progress?")) resetProgress();
}
</script>

<template>
  <header class="border-b border-stone-200 bg-white">
    <div class="mx-auto flex max-w-6xl items-center gap-6 px-6 py-3">
      <h1 class="text-lg font-bold">SRE Dojo</h1>
      <nav class="flex gap-1">
        <button v-for="(_, name) in views" :key="name" @click="tab = name"
          :class="['rounded-md px-3 py-1.5 text-sm', tab === name ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-stone-100']">
          {{ name }}
        </button>
      </nav>
      <button class="ml-auto text-xs text-slate-400 hover:text-slate-700" @click="reset">Reset progress</button>
    </div>
  </header>
  <main class="mx-auto max-w-6xl px-6 py-6">
    <KeepAlive><component :is="views[tab]" @open-lesson="tab = 'Lessons'" /></KeepAlive>
  </main>
</template>
