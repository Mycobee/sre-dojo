<script setup>
import { computed, nextTick, onActivated, ref } from "vue";
import { S, CURRICULUM, status, concept, claude, md } from "../store.js";
import { TIERS } from "../curriculum.js";
import { lessonSystem } from "../prompts.js";
import StatusBadge from "./StatusBadge.vue";

const active = ref(null);
const busy = ref(false);
const error = ref("");
const input = ref("");
const chatEl = ref(null);

const messages = computed(() => (active.value ? S.lessons[active.value] || [] : []));
const phase = computed(() => S.lessonPhase[active.value] || {});
const chips = computed(() => {
  const p = phase.value;
  if (busy.value || error.value || p.phase === "quiz") return [];
  if (p.phase === "done") return ["Go deeper", "Quiz me again", "Start over"];
  if (p.part && p.parts && p.part >= p.parts) return ["Quiz me", "Explain that more simply", "Go deeper"];
  return ["Next part", "Explain that more simply", "Go deeper", "Quiz me now"];
});
const strip = (t) => t.replace(/<progress>[\s\S]*?<\/progress>/g, "").trim();

function open(id) {
  active.value = id;
  S.last = id;
  error.value = "";
  const msgs = S.lessons[id];
  if (!msgs?.length) begin(id);
  else if (msgs.at(-1).role === "user") turn();
  else scroll();
}
// Other views open a lesson by setting S.last and switching tabs.
onActivated(() => S.last && S.last !== active.value && open(S.last));

function begin(id) {
  S.lessons[id] = [{ role: "user", content: "Begin the lesson.", hidden: true }];
  delete S.lessonPhase[id];
  turn();
}

async function turn() {
  const id = active.value;
  busy.value = true;
  error.value = "";
  scroll();
  try {
    const reply = await claude(lessonSystem(id), S.lessons[id].map(({ role, content }) => ({ role, content })));
    S.lessons[id].push({ role: "assistant", content: reply });
    const m = reply.match(/<progress>([\s\S]*?)<\/progress>/);
    if (m) {
      try {
        const p = JSON.parse(m[1]);
        S.lessonPhase[id] = { phase: p.phase || "teach", part: p.part, parts: p.parts };
        if (p.status && p.status !== "new") S.concepts[id] = { status: p.status, note: p.note || "" };
      } catch { /* malformed tag: keep the reply, skip the progress update */ }
    }
  } catch (e) {
    error.value = e.message;
  }
  busy.value = false;
  scroll();
}

function send(text = input.value) {
  const v = text.trim();
  if (!v || busy.value) return;
  if (v === "Start over") return begin(active.value);
  if (text === input.value) input.value = "";
  S.lessons[active.value].push({ role: "user", content: v });
  turn();
}

async function scroll() {
  await nextTick();
  if (chatEl.value) chatEl.value.scrollTop = chatEl.value.scrollHeight;
}
</script>

<template>
  <div class="grid h-[calc(100vh-7rem)] grid-cols-[18rem_1fr] gap-6">
    <aside class="overflow-y-auto pr-2">
      <details v-for="(dom, d) in CURRICULUM" :key="d" class="mb-2" :open="active?.startsWith(d + '-')">
        <summary class="cursor-pointer py-1 font-semibold">{{ dom.name }}</summary>
        <div v-for="(items, t) in dom.tiers" :key="t" class="ml-2">
          <p class="mt-2 text-xs uppercase tracking-wide text-slate-400">{{ TIERS[t] }}</p>
          <button v-for="(name, i) in items" :key="i" @click="open(`${d}-${t}-${i}`)"
            :class="['flex w-full items-center justify-between gap-2 rounded px-2 py-1 text-left text-sm hover:bg-stone-100',
              active === `${d}-${t}-${i}` && 'bg-stone-200']">
            <span>{{ name }}</span>
            <StatusBadge v-if="status(`${d}-${t}-${i}`) !== 'new'" :status="status(`${d}-${t}-${i}`)" />
          </button>
        </div>
      </details>
    </aside>

    <section v-if="!active" class="flex items-center justify-center text-slate-500">
      Pick a concept on the left to start a lesson.
    </section>

    <section v-else class="flex min-h-0 flex-col rounded-lg border border-stone-200 bg-white">
      <div class="flex items-center justify-between border-b border-stone-200 px-4 py-3">
        <div>
          <h2 class="font-semibold">{{ concept(active).name }}</h2>
          <p class="text-xs text-slate-500">
            {{ concept(active).domain }}, {{ concept(active).tier }}
            <template v-if="phase.phase === 'teach' && phase.parts">· Part {{ Math.min(phase.part, phase.parts) }} of {{ phase.parts }}</template>
            <template v-else-if="phase.phase === 'quiz'">· Quiz</template>
          </p>
        </div>
        <StatusBadge :status="status(active)" />
      </div>

      <div ref="chatEl" class="flex-1 space-y-3 overflow-y-auto p-4">
        <template v-for="(m, i) in messages" :key="i">
          <div v-if="m.role === 'user' && !m.hidden" class="ml-auto max-w-[75%] whitespace-pre-wrap rounded-lg bg-slate-900 px-3 py-2 text-white">{{ m.content }}</div>
          <div v-else-if="m.role === 'assistant'" class="prose-chat max-w-[85%] rounded-lg border border-stone-200 bg-stone-50 px-3 py-2" v-html="md(strip(m.content))" />
        </template>
        <p v-if="busy" class="animate-pulse text-slate-400">Thinking…</p>
        <div v-if="error" class="flex items-center justify-between gap-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{{ error }}</span>
          <button class="rounded border border-red-300 px-2 py-1" @click="turn">Try again</button>
        </div>
      </div>

      <div class="space-y-2 border-t border-stone-200 p-3">
        <div v-if="chips.length" class="flex flex-wrap gap-2">
          <button v-for="c in chips" :key="c" class="rounded-full border border-stone-300 px-3 py-1 text-sm hover:bg-stone-100" @click="send(c)">{{ c }}</button>
        </div>
        <form class="flex gap-2" @submit.prevent="send()">
          <input v-model="input" class="flex-1 rounded-md border border-stone-300 px-3 py-2" placeholder="Ask a question, or reply" />
          <button class="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-50" :disabled="busy">Send</button>
        </form>
      </div>
    </section>
  </div>
</template>
