export const SUPPORTED_CAREERS = ['Frontend Developer', 'UI/UX Designer', 'QA Engineer'];

export function validateRoadmap(values, careers, roadmaps, editingId = null) {
  const errors = {};
  if (!values.title?.trim()) errors.title = 'Roadmap title is required.';
  const career = careers.find((item) => item.id === values.career_path_id);
  if (!career || !SUPPORTED_CAREERS.includes(career.name)) {
    errors.career_path_id = 'Select a supported career path.';
  } else if (!career.is_active && (!editingId || values.is_active)) {
    errors.career_path_id = 'Select an active career path.';
  }
  if (typeof values.is_active !== 'boolean') errors.is_active = 'Select a valid status.';
  if (values.is_active && roadmaps.some((item) =>
    item.career_path_id === values.career_path_id && item.is_active && item.id !== editingId
  )) {
    errors.is_active = 'This career already has an active roadmap. Save this roadmap as inactive, or deactivate the existing roadmap first.';
  }
  return errors;
}

export function validateStep(values, stepCount, editing = false) {
  const errors = {};
  if (!values.title?.trim()) errors.title = 'Step title is required.';
  const max = editing ? stepCount : stepCount + 1;
  const pos = Number(values.step_order);
  if (String(values.step_order ?? '').trim() === '' || !Number.isSafeInteger(pos) || pos < 1 || pos > max) {
    errors.step_order = 'Enter a whole-number position from 1 to ' + max + '.';
  }
  if (typeof values.is_active !== 'boolean') errors.is_active = 'Select a valid status.';
  return errors;
}

export function orderSteps(steps) {
  return [...steps].sort((a, b) => a.step_order - b.step_order);
}

// Return the adjacent position using the complete sequence, including inactive steps.
export function adjacentPosition(steps, id, direction) {
  const ordered = orderSteps(steps);
  const index = ordered.findIndex(s => s.id === id);
  if (index < 0 || ![-1, 1].includes(direction)) return null;
  return ordered[index + direction]?.step_order ?? null;
}
