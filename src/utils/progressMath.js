
export const calculateProgress = (completedSteps, totalSteps) => {
  if (totalSteps === 0) {
    return null;
  }

  return Math.round((completedSteps / totalSteps) * 100);
};

export const countCompletedSteps = (steps) => {
  return steps.filter((step) => step.is_completed).length;
};
