function validateSkillIds(ids, name) {
  if (!Array.isArray(ids)) {
    throw new Error(`${name} must be an array.`);
  }

  for (const id of ids) {
    const valid =
      (typeof id === "string" && id.trim() !== "") ||
      (typeof id === "number" && Number.isSafeInteger(id));

    if (!valid) {
      throw new Error(`Invalid skill identifier in ${name}.`);
    }
  }
}

export function calculateMatchingScore(
  studentSkillIds,
  requiredSkillIds
) {
  validateSkillIds(studentSkillIds, "Student skills");
  validateSkillIds(requiredSkillIds, "Required skills");

  const studentSkills = new Set(studentSkillIds);
  const requiredSkills = [...new Set(requiredSkillIds)];

  const matchedSkillIds = requiredSkills.filter(
    id => studentSkills.has(id)
  );

  const missingSkillIds = requiredSkills.filter(
    id => !studentSkills.has(id)
  );

  const totalRequiredSkills = requiredSkills.length;
  const matchedCount = matchedSkillIds.length;
  const missingCount = missingSkillIds.length;

  const score = totalRequiredSkills === 0
    ? null
    : Math.round(
        (matchedCount / totalRequiredSkills) * 100
      );

  return {
    score,
    displayScore: score === null ? "N/A" : `${score}%`,
    totalRequiredSkills,
    matchedCount,
    missingCount,
    matchedSkillIds,
    missingSkillIds,
    isAvailable: score !== null
  };
}
