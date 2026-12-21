
import test from "node:test";
import assert from "node:assert/strict";
import { calculateMatchingScore } from "../../src/utils/matchingAlgorithm.js";

test("TC05 - Partial matching returns 67%", () => {
  const result = calculateMatchingScore(
    [1, 2, 3, 4],
    [1, 2, 3, 4, 5, 6]
  );

  assert.equal(result.score, 67);
  assert.equal(result.matchedCount, 4);
  assert.equal(result.missingCount, 2);
});

test("TC06 - Full matching returns 100%", () => {
  const result = calculateMatchingScore(
    [1, 2, 3],
    [1, 2, 3]
  );

  assert.equal(result.score, 100);
});

test("TC07 - No matching skills returns 0%", () => {
  const result = calculateMatchingScore(
    [4, 5],
    [1, 2, 3]
  );

  assert.equal(result.score, 0);
});

test("TC08 - Empty student skills returns 0%", () => {
  const result = calculateMatchingScore(
    [],
    [1, 2, 3]
  );

  assert.equal(result.score, 0);
});

test("TC09 - No required skills returns N/A", () => {
  const result = calculateMatchingScore(
    [1, 2, 3],
    []
  );

  assert.equal(result.score, null);
  assert.equal(result.displayScore, "N/A");
  assert.equal(result.isAvailable, false);
});

test("TC10 - Duplicate skills are counted once", () => {
  const result = calculateMatchingScore(
    [1, 1, 2],
    [1, 1, 2, 3, 3]
  );

  assert.equal(result.totalRequiredSkills, 3);
  assert.equal(result.matchedCount, 2);
  assert.equal(result.score, 67);
});

test("TC11 - Extra unrelated skills do not affect score", () => {
  const result = calculateMatchingScore(
    [1, 2, 7, 8, 9],
    [1, 2, 3, 4]
  );

  assert.equal(result.score, 50);
});

test("TC12 - Student skill changes recalculate score", () => {
  const required = [1, 2, 3, 4, 5, 6];

  assert.equal(
    calculateMatchingScore([1, 2, 3, 4], required).score,
    67
  );

  assert.equal(
    calculateMatchingScore([1, 2, 3], required).score,
    50
  );

  assert.equal(
    calculateMatchingScore([1, 2, 3, 4], required).score,
    67
  );
});

test("TC13 - Internship requirement changes recalculate score", () => {
  const student = [1, 2, 3];

  assert.equal(
    calculateMatchingScore(student, [1, 2, 3]).score,
    100
  );

  assert.equal(
    calculateMatchingScore(student, [1, 2, 3, 4]).score,
    75
  );
});

test("TC14 - Invalid inputs are rejected", () => {
  assert.throws(() =>
    calculateMatchingScore(null, [1, 2])
  );

  assert.throws(() =>
    calculateMatchingScore([1, null], [1, 2])
  );

  assert.throws(() =>
    calculateMatchingScore([1, 2], [""])
  );
});
