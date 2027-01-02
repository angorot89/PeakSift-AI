import assert from "node:assert/strict";
import { it } from "node:test";
import { matchingProjects } from "./project-browser.ts";

const projects = [
  { name: "Épisode 10", created_at: "2026-02-01T10:00:00Z" },
  { name: "Episode 2", created_at: "2026-02-01T09:30:00-02:00" },
  { name: "مُقتطفات", created_at: "2026-02-01T12:00:00Z" },
];

it("matches localized titles and sorts numbers naturally without reordering the source", () => {
  assert.deepEqual(matchingProjects(projects, " EPISODE ", "name", "fr").map((p) => p.name), ["Episode 2","Épisode 10"]);
  assert.equal(projects[0].name, "Épisode 10");
  assert.deepEqual(matchingProjects(projects, "مقتطفات", "name", "ar"), [projects[2]]);
  assert.deepEqual(matchingProjects(projects, "absent", "name", "en"), []);
});

it("compares timestamps across offsets and preserves the order of equal times", () => {
  assert.deepEqual(matchingProjects(projects, "", "oldest", "en"), projects);
  assert.deepEqual(matchingProjects(projects, "", "newest", "en"), [...projects].reverse());
  const same = [projects[0], {...projects[0], name:"same date"}];
  assert.deepEqual(matchingProjects(same, "", "newest", "en"), same);
});
