<script setup>
import { ref } from "vue";
import { S, status, concept, claude, parseJSON } from "../store.js";
import { kataQuestionSystem, kataCheckSystem } from "../prompts.js";
import StatusBadge from "./StatusBadge.vue";

const emit = defineEmits(["open-lesson"]);
const K = ref(null); // { queue, i, question, answer, result, busy, error }

function pool() {
  const all = Object.entries(S.concepts);
  const shaky = all.filter(([, c]) => c.status === "shaky").map(([id]) => id);
  const solid = all.filter(([, c]) => c.status === "solid").map(([id]) => id).sort(() => Math.random() - 0.5);
  return [...shaky, ...solid].slice(0, 5);
}

async function ask() {
  const k = K.value, id = k.queue[k.i];
  Object.assign(k, { question: null, answer: "", result: null, error: "", busy: true });
  try {
    k.question = parseJSON(await claude(kataQuestionSystem(id), [{ role: "user", content: "Write the kata." }])).question;
  } catch (e) { k.error = e.message; }
  k.busy = false;
}

async function check() {
  const k = K.value, id = k.queue[k.i];
  if (!k.answer.trim()) return;
  Object.assign(k, { busy: true, error: "" });
  try {
    const r = parseJSON(await claude(kataCheckSystem(id), [{ role: "user", content: `Kata: ${k.question}\n\nAnswer: ${k.answer}` }]));
    k.result = r;
    S.concepts[id] = { status: r.status === "solid" ? "solid" : "shaky", note: r.note || "" };
  } catch (e) { k.error = e.message; }
  k.busy = false;
}

function start() { K.value = { queue: pool(), i: 0 }; ask(); }
function next() { K.value.i++; if (K.value.i < K.value.queue.length) ask(); }
function openLesson(id) { S.last = id; emit("open-lesson"); }
</script>

<template>
  <div class="mx-auto max-w-2xl">
    <template v-if="!K">
      <h2 class="mb-2 text-xl font-semibold">Katas</h2>
      <p v-if="!pool().length" class="text-slate-500">Katas come from concepts you've practiced. Finish a lesson quiz and the concept shows up here.</p>
      <template v-else>
        <p class="text-slate-500">Short scenario questions on concepts you've practiced. Shaky ones come first.</p>
        <ul class="my-4 divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white">
          <li v-for="id in pool()" :key="id" class="flex justify-between px-4 py-2"><span>{{ concept(id).name }}</span><StatusBadge :status="status(id)" /></li>
        </ul>
        <button class="rounded-md bg-slate-900 px-4 py-2 text-white" @click="start">Begin practice</button>
      </template>
    </template>

    <div v-else-if="K.i >= K.queue.length" class="text-center">
      <p class="mb-4">That's the set. {{ K.queue.filter((id) => status(id) === "solid").length }} of {{ K.queue.length }} came out solid.</p>
      <button class="rounded-md bg-slate-900 px-4 py-2 text-white" @click="K = null">Back to katas</button>
    </div>

    <div v-else class="rounded-lg border border-stone-200 bg-white p-5">
      <div class="mb-3 flex items-center justify-between text-sm text-slate-500">
        <span>Kata {{ K.i + 1 }} of {{ K.queue.length }} · {{ concept(K.queue[K.i]).domain }}: {{ concept(K.queue[K.i]).name }}</span>
        <button class="hover:text-slate-900" @click="K = null">Stop</button>
      </div>
      <p v-if="K.busy && !K.question" class="animate-pulse text-slate-400">Writing a kata…</p>
      <template v-if="K.question">
        <p class="mb-3 text-lg">{{ K.question }}</p>
        <textarea v-model="K.answer" :disabled="!!K.result || K.busy" rows="5" placeholder="Explain it in your own words"
          class="w-full rounded-md border border-stone-300 p-3 disabled:bg-stone-50" />
        <div v-if="!K.result" class="mt-3 text-right">
          <button class="rounded-md bg-slate-900 px-4 py-2 text-white disabled:opacity-50" :disabled="K.busy" @click="check">{{ K.busy ? "Checking…" : "Check" }}</button>
        </div>
      </template>
      <div v-if="K.error" class="mt-3 flex items-center justify-between rounded border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
        <span>{{ K.error }}</span>
        <button class="rounded border border-red-300 px-2 py-1" @click="K.question ? check() : ask()">Try again</button>
      </div>
      <div v-if="K.result" class="mt-4 rounded-md border border-stone-200 bg-stone-50 p-4">
        <StatusBadge :status="K.result.status === 'solid' ? 'solid' : 'shaky'" />
        <p class="mt-2">{{ K.result.feedback }}</p>
        <div class="mt-3 flex justify-end gap-2">
          <button class="rounded-md border border-stone-300 px-4 py-2" @click="openLesson(K.queue[K.i])">Open lesson</button>
          <button class="rounded-md bg-slate-900 px-4 py-2 text-white" @click="next">Next kata</button>
        </div>
      </div>
    </div>
  </div>
</template>
