
export function getInternshipRecommendations(
  internships,
  studentSkillIds,
  careerGoalId
) {
  if (!careerGoalId) {
    return [];
  }

  const studentSkills = new Set(studentSkillIds);

  const recommendations = internships
    .filter(
      (internship) =>
        internship.listing_status === "Published" &&
        internship.career_path_id === careerGoalId
    )
    .map((internship) => {
      const requiredSkills = [...new Set(internship.required_skills || [])];

      if (requiredSkills.length === 0) {
        return {
          ...internship,
          matchScore: null,
          matchLabel: "N/A",
        };
      }

      const matchedCount = requiredSkills.filter((skillId) =>
        studentSkills.has(skillId)
      ).length;

      const score = Math.round(
        (matchedCount / requiredSkills.length) * 100
      );

      return {
        ...internship,
        matchScore: score,
        matchLabel: `${score}%`,
      };
    });

  return recommendations.sort((a, b) => {
    // Numeric scores first; N/A results last
    if (a.matchScore === null && b.matchScore !== null) return 1;
    if (a.matchScore !== null && b.matchScore === null) return -1;

    // Highest score first
    if (a.matchScore !== b.matchScore) {
      return (b.matchScore ?? 0) - (a.matchScore ?? 0);
    }

    // Alphabetical title order
    const titleComparison = a.title.localeCompare(b.title);
    if (titleComparison !== 0) return titleComparison;

    // Unique ID as final tie-breaker
    return a.id.localeCompare(b.id);
  });
}
