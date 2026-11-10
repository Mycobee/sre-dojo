export const TIERS = ["Intro", "Intermediate", "Advanced"];

// Concept ids are `domain-tier-index`, so reordering curriculum.md shifts saved progress.
export function parseCurriculum(text) {
  const domains = [];
  let current = null, tier = null;
  for (const line of text.split("\n")) {
    const heading = line.match(/^## \d+\. (.+)/);
    const tierIdx = TIERS.indexOf(line.trim().replace(/^\*\*|\*\*$/g, ""));
    if (heading) {
      current = { name: heading[1].trim(), tiers: [[], [], []] };
      domains.push(current);
      tier = null;
    } else if (tierIdx >= 0 && line.trim().startsWith("**")) {
      tier = tierIdx;
    } else if (line.startsWith("- ") && current && tier !== null) {
      current.tiers[tier].push(line.slice(2).trim());
    }
  }
  return domains;
}
