<script setup>
import { computed, nextTick, onUnmounted, ref } from "vue";
import { S, status, claude, parseJSON } from "../store.js";
import { SCENARIOS } from "../scenarios.js";
import { sparSystem } from "../prompts.js";

const activeId = ref(null);
const busy = ref(false);
const error = ref("");
const input = ref("");
const now = ref(Date.now());
const chatEl = ref(null);
const tick = setInterval(() => (now.value = Date.now()), 1000);
onUnmounted(() => clearInterval(tick));

const sc = computed(() => SCENARIOS.find((s) => s.id === activeId.value));
const M = computed(() => S.matches[activeId.value]);
const parse = (text) => { try { return parseJSON(text); } catch { return { say: text }; } };
const turns = computed(() => M.value.messages.map((m) => (m.role === "user" ? m : { role: "assistant", ...parse(m.content) })));
const hypotheses = computed(() => [...turns.value].reverse().find((t) => Array.isArray(t.hypotheses))?.hypotheses || []);
const elapsed = computed(() => {
  const s = Math.floor((now.value - M.value.startedAt) / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
});
const userLabel = (c) => (c.startsWith("MITIGATION:") ? "Mitigate: " + c.slice(11).trim() : c === "END MATCH" ? "End the match" : c);
const hypStyle = { open: "bg-amber-100 text-amber-800", ruled_out: "bg-stone-100 text-stone-500", confirmed: "bg-emerald-100 text-emerald-800" };

function open(id) {
  activeId.value = id;
  error.value = "";
  if (!S.matches[id]) S.matches[id] = { messages: [], startedAt: Date.now(), ended: false, debrief: null };
  const m = S.matches[id];
  if (!m.ended && m.messages.at(-1)?.role === "user") turn();
  else scroll();
}
function restart() { delete S.matches[activeId.value]; open(activeId.value); }

function send(kind) {
  const v = input.value.trim();
  if (busy.value || (kind !== "end" && !v)) return;
  input.value = "";
  M.value.messages.push({ role: "user", content: kind === "end" ? "END MATCH" : kind === "mitigate" ? `MITIGATION: ${v}` : v });
  turn();
}

async function turn() {
  const m = M.value, s = sc.value;
  busy.value = true;
  error.value = "";
  scroll();
  try {
    const reply = await claude(sparSystem(s), m.messages.map(({ role, content }) => ({ role, content })));
    m.messages.push({ role: "assistant", content: reply });
    const r = parse(reply);
    if (r.ended) {
      m.ended = true;
      m.debrief = r.debrief || { result: "loss", summary: "Match ended." };
      // Misses feed back into katas.
      (m.debrief.shaky || []).filter((id) => s.concepts.includes(id) && status(id) !== "shaky")
        .forEach((id) => (S.concepts[id] = { status: "shaky", note: `Missed in sparring: ${s.title}` }));
    }
  } catch (e) {
    error.value = e.message;
  }
  busy.value = false;
  scroll();
}

async function scroll() {
  await nextTick();
  if (chatEl.value) chatEl.value.scrollTop = chatEl.value.scrollHeight;
}
</script>

<template>
  <div v-if="!sc" class="mx-auto max-w-3xl">
    <h2 class="mb-2 text-xl font-semibold">Sparring</h2>
    <p class="mb-4 text-slate-500">Incident simulations. Describe what you'd check or do, in plain words or commands, and the dojo plays the system.</p>
    <button v-for="s in SCENARIOS" :key="s.id" @click="open(s.id)"
      class="mb-3 block w-full rounded-lg border border-stone-200 bg-white p-4 text-left hover:border-slate-400">
      <div class="flex items-center gap-2">
        <span class="rounded bg-orange-700 px-1.5 py-0.5 text-xs font-bold text-white">{{ s.sev }}</span>
        <h3 class="font-semibold">{{ s.title }}</h3>
        <span v-if="S.matches[s.id]?.debrief?.result === 'win'" class="ml-auto rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800">Mitigated</span>
        <span v-else-if="S.matches[s.id] && !S.matches[s.id].ended" class="ml-auto rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-600">In progress</span>
      </div>
      <p class="mt-1 text-slate-600">{{ s.blurb }}</p>
      <div class="mt-2 flex gap-1"><span v-for="t in s.tags" :key="t" class="rounded-full border border-stone-200 px-2 text-xs text-slate-500">{{ t }}</span></div>
    </button>
  </div>

  <div v-else class="grid h-[calc(100vh-7rem)] grid-cols-[1fr_18rem] gap-6">
    <section class="flex min-h-0 flex-col rounded-lg border border-stone-200 bg-white">
      <div class="flex items-center gap-3 border-b border-stone-200 px-4 py-3">
        <button class="text-sm text-slate-500 hover:text-slate-900" @click="activeId = null">← Scenarios</button>
        <h2 class="font-semibold">{{ sc.title }}</h2>
        <span class="ml-auto font-mono text-sm text-slate-500">{{ M.ended ? (M.debrief?.result === "win" ? "Mitigated" : "Match over") : elapsed }}</span>
      </div>

      <div ref="chatEl" class="flex-1 space-y-3 overflow-y-auto p-4">
        <div class="rounded border border-orange-300 bg-orange-50 px-3 py-2" v-html="sc.alert" />
        <template v-for="(t, i) in turns" :key="i">
          <div v-if="t.role === 'user'" class="ml-auto max-w-[75%] whitespace-pre-wrap rounded-lg bg-slate-900 px-3 py-2 text-white">{{ userLabel(t.content) }}</div>
          <template v-else>
            <p v-if="t.ran" class="text-xs text-slate-500">Ran: <code class="font-mono">{{ t.ran }}</code></p>
            <pre v-if="t.output" class="overflow-x-auto whitespace-pre-wrap rounded-md bg-slate-800 p-3 font-mono text-sm text-slate-100">{{ t.output }}</pre>
            <p v-if="t.say" class="text-slate-600">{{ t.say }}</p>
          </template>
        </template>
        <p v-if="busy" class="animate-pulse text-slate-400">The system is responding…</p>
        <div v-if="error" class="flex items-center justify-between gap-3 rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
          <span>{{ error }}</span>
          <button class="rounded border border-red-300 px-2 py-1" @click="turn">Try again</button>
        </div>

        <div v-if="M.debrief" class="rounded-lg border border-stone-200 bg-stone-50 p-4">
          <h3 class="mb-1 font-semibold">{{ M.debrief.result === "win" ? "Mitigated." : "Match lost." }}</h3>
          <p>{{ M.debrief.summary }}</p>
          <template v-if="M.debrief.strong?.length">
            <p class="mt-3 font-semibold">What went well</p>
            <ul class="list-disc pl-5"><li v-for="x in M.debrief.strong" :key="x">{{ x }}</li></ul>
          </template>
          <template v-if="M.debrief.missed?.length">
            <p class="mt-3 font-semibold">What to sharpen</p>
            <ul class="list-disc pl-5"><li v-for="x in M.debrief.missed" :key="x">{{ x }}</li></ul>
          </template>
          <template v-if="M.debrief.lesson">
            <p class="mt-3 font-semibold">Long-term fix</p>
            <p>{{ M.debrief.lesson }}</p>
          </template>
        </div>
      </div>

      <div class="border-t border-stone-200 p-3">
        <button v-if="M.ended" class="w-full rounded-md bg-slate-900 py-2 text-white" @click="restart">Start this match over</button>
        <form v-else class="flex gap-2" @submit.prevent="send('check')">
          <input v-model="input" class="flex-1 rounded-md border border-stone-300 px-3 py-2" placeholder="What do you check or do?" />
          <button class="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-50" :disabled="busy">Send</button>
          <button type="button" class="rounded-md border border-stone-300 px-4 py-2 disabled:opacity-50" :disabled="busy" @click="send('mitigate')">Mitigate</button>
          <button type="button" class="rounded-md px-3 py-2 text-sm text-slate-500 hover:text-slate-900 disabled:opacity-50" :disabled="busy" @click="send('end')">End</button>
        </form>
      </div>
    </section>

    <aside class="rounded-lg border border-stone-200 bg-white p-4">
      <h3 class="mb-2 font-semibold">Your hypotheses</h3>
      <p v-if="!hypotheses.length" class="text-sm text-slate-500">Say what you suspect and it'll be tracked here.</p>
      <ul class="space-y-2">
        <li v-for="h in hypotheses" :key="h.text" class="flex items-start justify-between gap-2 text-sm">
          <span>{{ h.text }}</span>
          <span :class="['shrink-0 rounded-full px-2 py-0.5 text-xs', hypStyle[h.state]]">{{ h.state.replace("_", " ") }}</span>
        </li>
      </ul>
    </aside>
  </div>
</template>
