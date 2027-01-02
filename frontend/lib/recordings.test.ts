import assert from "node:assert/strict";
import { it } from "node:test";
import { matchingRecordings, recordingHref, recordingState, selectedRecording, type Recording } from "./recordings.ts";

const video: Recording = {
  project_id: "p1", video_id: "v1", project_name: "Épisode 2", filename: "notes.mp4", duration_seconds: 100,
  video_status: "ready", transcript_status: "completed", speech: "available",
};
const silent: Recording = { ...video, project_id: "p2", video_id: "v2", filename: "مُقتطفات.mp4", speech: "none" };

it("only opens search for a current, ready video with enough speech", () => {
  assert.equal(recordingHref(video), "/home/find-clips?video=v1");
  assert.equal(selectedRecording([video, silent], "v1"), video);
  for (const id of [null, "", "v2", "replaced", "foreign"]) {
    assert.equal(selectedRecording([video, silent], id), undefined);
  }
});

it("unavailable recordings lead to their own source with the right explanation", () => {
  const cases: [Partial<Recording>, string][] = [
    [{ video_status: "failed" }, "unreadable"],
    [{ video_status: "processing_metadata" }, "preparing"],
    [{ transcript_status: "queued" }, "transcribing"],
    [{ transcript_status: "transcribing" }, "transcribing"],
    [{ transcript_status: "failed" }, "failed"],
    [{ transcript_status: null }, "missing"],
    [{ speech: "none" }, "silent"],
    [{ speech: "short" }, "short"],
    [{ speech: "review" }, "review"],
  ];
  for (const [change, expected] of cases) {
    const source = { ...video, ...change };
    assert.equal(recordingState(source), expected);
    assert.equal(recordingHref(source), "/projects/p1/source");
    assert.equal(selectedRecording([source], "v1"), undefined);
  }
});

it("matches project and file names across scripts and puts searchable recordings first", () => {
  const older = { ...video, project_name: "Session", video_id: "v3" };
  const sources = [silent, video, older];
  assert.deepEqual(matchingRecordings(sources, " EPISODE ", false), [video, silent]);
  assert.deepEqual(matchingRecordings(sources, "مقتطفات", false), [silent]);
  assert.deepEqual(matchingRecordings(sources, "مقتطفات", true), []);
  assert.deepEqual(matchingRecordings(sources, "NOTES", true), [video, older]);
  assert.deepEqual(matchingRecordings(sources, "", false), [video, older, silent]);
  assert.equal(sources[0], silent);
});
