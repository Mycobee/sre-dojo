<script setup>
import { ref } from "vue";
import Lessons from "./views/Lessons.vue";
import Katas from "./views/Katas.vue";
import Sparring from "./views/Sparring.vue";
import { apiKey, resetProgress } from "./store.js";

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
      <input v-model.trim="apiKey" type="password" autocomplete="off" placeholder="Anthropic API key (sk-ant-...)"
        aria-label="Anthropic API key" class="ml-auto w-64 rounded-md border border-stone-300 px-2 py-1 text-xs" />
      <button v-if="apiKey" class="text-xs text-slate-400 hover:text-slate-700" @click="apiKey = ''">Forget key</button>
      <button class="text-xs text-slate-400 hover:text-slate-700" @click="reset">Reset progress</button>
    </div>
  </header>
  <main class="mx-auto max-w-6xl px-6 py-6">
    <KeepAlive><component :is="views[tab]" @open-lesson="tab = 'Lessons'" /></KeepAlive>
  </main>
</template>
