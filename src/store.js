import { reactive, ref, watch } from "vue";
import text from "../curriculum.md?raw";
import { parseCurriculum, TIERS } from "./curriculum.js";

export const CURRICULUM = parseCurriculum(text);

const KEY = "sre-dojo-v2";
const fresh = () => ({ concepts: {}, lessons: {}, lessonPhase: {}, matches: {}, last: null });
export const S = reactive({ ...fresh(), ...JSON.parse(localStorage.getItem(KEY) || "{}") });
watch(S, () => localStorage.setItem(KEY, JSON.stringify(S)), { deep: true });
export const resetProgress = () => Object.assign(S, fresh());

export const status = (id) => S.concepts[id]?.status || "new";
export function concept(id) {
  const [d, t, i] = id.split("-").map(Number);
  return { id, name: CURRICULUM[d].tiers[t][i], domain: CURRICULUM[d].name, tier: TIERS[t] };
}

// Kept apart from progress so "Reset progress" and progress exports never touch it.
export const apiKey = ref(localStorage.getItem("sre-dojo-key") || "");
watch(apiKey, (k) => (k ? localStorage.setItem("sre-dojo-key", k) : localStorage.removeItem("sre-dojo-key")));

export async function claude(system, messages) {
  const body = JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 2000, system, messages });
  // With their own key a user talks to Anthropic directly; otherwise the server adds the shared key.
  const r = apiKey.value
    ? await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey.value,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body,
      })
    : await fetch("/api/messages", { method: "POST", headers: { "Content-Type": "application/json" }, body });
  if (!r.ok) throw new Error(`Claude request failed (${r.status}): ${(await r.text()).slice(0, 200)}`);
  const data = await r.json();
  return data.content.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim();
}

export function parseJSON(text) {
  const a = text.indexOf("{"), b = text.lastIndexOf("}");
  if (a < 0 || b < a) throw new Error("No JSON in reply");
  return JSON.parse(text.slice(a, b + 1));
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const inline = (s) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
// Tiny markdown: code fences, bullet lists, paragraphs, inline code and bold. Input is escaped first.
export function md(src) {
  return src.split("```").map((part, i) => {
    if (i % 2) return `<pre>${esc(part.replace(/^[\w-]*\n/, "").replace(/\n$/, ""))}</pre>`;
    return part.trim().split(/\n{2,}/).filter(Boolean).map((block) => {
      const lines = block.split("\n");
      if (lines.every((l) => /^\s*[-*] /.test(l))) return "<ul>" + lines.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ""))}</li>`).join("") + "</ul>";
      return `<p>${lines.map(inline).join("<br>")}</p>`;
    }).join("");
  }).join("");
}
