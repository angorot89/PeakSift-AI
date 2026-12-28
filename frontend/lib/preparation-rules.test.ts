import assert from "node:assert/strict";
import { it } from "node:test";
import { eligibleMoments, selection, timelineChanges, type Preparation } from "./preparation-rules.ts";

it("only submits visible, available moments once and in ranked order", () => {
  const items = ["a","b","c","d"].map((id) => ({id, decision: id === "c" ? "dismissed" : "saved"}));
  const jobs = [
    { candidate_id: "a", stage: "analysis" },
    { candidate_id: "b", stage: "ready" },
    { candidate_id: "d", stage: "failed" },
  ] as Preparation[];
  assert.deepEqual(selection(["d","d","gone","b","a","c"],eligibleMoments(items,jobs)),["b","d"]);
  const many = Array.from({length: 13}, (_,i) => ({ id: String(i) }));
  assert.equal(selection(many.map((m) => m.id),many).length,10);
});

it("reports only the cuts and zooms that landed on the timeline", () => {
  assert.deepEqual(timelineChanges(null),{cuts:0,zoom:false});
  assert.deepEqual(timelineChanges({cuts:{removed:[[1,2],[4,5]]}, effects:{items:[{kind:"zoom"}]}}),{cuts:2,zoom:true});
  assert.equal(timelineChanges({effects:{items:[{kind:"shake"}]}}).zoom,false);
});
