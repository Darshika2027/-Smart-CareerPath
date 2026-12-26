import test from "node:test";
import assert from "node:assert/strict";
import {
  getInternshipRecommendations
} from "../../src/utils/recommendationAlgorithm.js";

const internship = (id, skills, extra = {}) => ({
  id,
  title: `Internship ${id}`,
  listing_status: "Published",
  career_path_id: 1,
  required_skills: skills,
  ...extra,
});

test("AT-01: No career goal returns no recommendations", () => {
  assert.deepEqual(
    getInternshipRecommendations([internship("a", [1])], [1], null),
    []
  );
});

test("AT-02: Only published internships are recommended", () => {
  const result = getInternshipRecommendations([
    internship("a", [1]),
    internship("b", [1], { listing_status: "Draft" })
  ], [1], 1);

  assert.deepEqual(result.map(x => x.id), ["a"]);
});

test("AT-03: Only matching career category is included", () => {
  const result = getInternshipRecommendations([
    internship("a", [1]),
    internship("b", [1], { career_path_id: 2 })
  ], [1], 1);

  assert.deepEqual(result.map(x => x.id), ["a"]);
});

test("AT-04: Partial skill coverage is 67 percent", () => {
  const result = getInternshipRecommendations([
    internship("a", [1, 2, 3])
  ], [1, 2], 1);

  assert.equal(result[0].matchScore, 67);
});

test("AT-05: Full skill coverage is 100 percent", () => {
  const result = getInternshipRecommendations([
    internship("a", [1, 2])
  ], [1, 2], 1);

  assert.equal(result[0].matchScore, 100);
});

test("AT-06: No matched skills produces zero percent", () => {
  const result = getInternshipRecommendations([
    internship("a", [1, 2])
  ], [3], 1);

  assert.equal(result[0].matchScore, 0);
});

test("AT-07: No required skills produces N/A", () => {
  const result = getInternshipRecommendations([
    internship("a", [])
  ], [1], 1);

  assert.equal(result[0].matchScore, null);
  assert.equal(result[0].matchLabel, "N/A");
});

test("AT-08: Duplicate required skills count only once", () => {
  const result = getInternshipRecommendations([
    internship("a", [1, 1, 2])
  ], [1], 1);

  assert.equal(result[0].matchScore, 50);
});

test("AT-09: Highest score first and N/A last", () => {
  const result = getInternshipRecommendations([
    internship("a", []),
    internship("b", [3]),
    internship("c", [1, 2, 3]),
    internship("d", [1, 2])
  ], [1, 2], 1);

  assert.deepEqual(
    result.map(x => x.matchScore),
    [100, 67, 0, null]
  );
});

test("AT-10: Equal scores are sorted alphabetically", () => {
  const result = getInternshipRecommendations([
    internship("a", [1], { title: "Zeta Intern" }),
    internship("b", [1], { title: "Alpha Intern" })
  ], [1], 1);

  assert.deepEqual(
    result.map(x => x.title),
    ["Alpha Intern", "Zeta Intern"]
  );
});
