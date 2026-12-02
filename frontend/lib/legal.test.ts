import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { LEGAL_SETTINGS, legalFrom } from "./legal.ts";

const COMPLETE = {
  LEGAL_ENTITY: "Example Media SARL",
  LEGAL_CONTACT_EMAIL: "privacy@example.com",
  LEGAL_POSTAL_ADDRESS: "1 Example Street, Casablanca",
  LEGAL_COUNTRY: "Morocco",
  LEGAL_COURTS: "Casablanca",
  LEGAL_MINIMUM_AGE: "16",
  LEGAL_LIABILITY_CAP: "the amount you paid in the last 12 months, or 100 EUR",
  LEGAL_BACKUP_DAYS: "30",
  LEGAL_HOSTING_PROVIDER: "Example Cloud",
  LEGAL_STORAGE_PROVIDER: "Example Storage",
  LEGAL_AI_PROVIDERS: "none outside our servers",
};

describe("legal details", () => {
  it("shows every missing fact as a labelled placeholder and names its setting", () => {
    const legal = legalFrom({});
    assert.equal(legal.text.entity, "[PeakSift legal entity]");
    assert.equal(legal.text.contactEmail, "[contact email]");
    assert.deepEqual(legal.missing, Object.values(LEGAL_SETTINGS));
    assert.equal(legal.reviewed, false);
  });

  it("uses the operator's facts when they are complete and usable", () => {
    const legal = legalFrom({ ...COMPLETE, LEGAL_REVIEWED: "true", LEGAL_UPDATED: "1 January 2027" });
    assert.deepEqual(legal.missing, []);
    assert.equal(legal.text.entity, "Example Media SARL");
    assert.equal(legal.reviewed, true);
    assert.equal(legal.updated, "1 January 2027");
  });

  it("refuses facts that cannot be right, and never marks an incomplete text reviewed", () => {
    const legal = legalFrom({ ...COMPLETE, LEGAL_CONTACT_EMAIL: "not an email", LEGAL_MINIMUM_AGE: "9", LEGAL_BACKUP_DAYS: "a month", LEGAL_REVIEWED: "true" });
    assert.deepEqual(legal.missing, ["LEGAL_CONTACT_EMAIL", "LEGAL_MINIMUM_AGE", "LEGAL_BACKUP_DAYS"]);
    assert.equal(legal.text.minimumAge, "[minimum age]");
    assert.equal(legal.reviewed, false);
  });

  it("tidies whitespace", () => {
    assert.equal(legalFrom({ ...COMPLETE, LEGAL_ENTITY: "  Example   Media  " }).text.entity, "Example Media");
  });
});
