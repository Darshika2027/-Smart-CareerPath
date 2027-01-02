
import { supabase } from "../lib/supabaseClient";

// Get the logged-in student's roadmap and progress
export const getRoadmapProgress = async () => {
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError) throw userError;

  const user = userData.user;

  if (!user) {
    throw new Error("User not logged in");
  }

  // Get student's preferred career path
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("preferred_career_path_id")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;

  if (!profile.preferred_career_path_id) {
    return { steps: [], studentId: user.id };
  }

  // Get active roadmap
  const { data: roadmap, error: roadmapError } = await supabase
    .from("roadmaps")
    .select("id, title, description")
    .eq("career_path_id", profile.preferred_career_path_id)
    .eq("is_active", true)
    .maybeSingle();

  if (roadmapError) throw roadmapError;

  if (!roadmap) {
    return { steps: [], studentId: user.id };
  }

  // Get active roadmap steps
  const { data: steps, error: stepsError } = await supabase
    .from("roadmap_steps")
    .select("id, title, description, step_order")
    .eq("roadmap_id", roadmap.id)
    .eq("is_active", true)
    .order("step_order", { ascending: true });

  if (stepsError) throw stepsError;

  // Get this student's saved progress
  const { data: progress, error: progressError } = await supabase
    .from("student_progress")
    .select("roadmap_step_id, is_completed")
    .eq("student_id", user.id);

  if (progressError) throw progressError;

  const progressMap = new Map(
    progress.map((item) => [
      item.roadmap_step_id,
      item.is_completed,
    ])
  );

  const stepsWithProgress = steps.map((step) => ({
    ...step,
    is_completed: progressMap.get(step.id) ?? false,
  }));

  return {
    roadmap,
    steps: stepsWithProgress,
    studentId: user.id,
  };
};

// Update a roadmap step's completion status
export const updateStepProgress = async (stepId, isCompleted) => {
  const { data: userData, error: userError } =
    await supabase.auth.getUser();

  if (userError) throw userError;

  const user = userData.user;

  if (!user) {
    throw new Error("User not logged in");
  }

  // Get student's selected career path
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("preferred_career_path_id")
    .eq("id", user.id)
    .single();

  if (profileError) throw profileError;

  if (!profile.preferred_career_path_id) {
    throw new Error("Please select a career path first");
  }

  // Verify step belongs to student's active roadmap
  const { data: step, error: stepError } = await supabase
    .from("roadmap_steps")
    .select("id, roadmaps!inner(is_active, career_path_id)")
    .eq("id", stepId)
    .eq("is_active", true)
    .eq("roadmaps.is_active", true)
    .eq(
      "roadmaps.career_path_id",
      profile.preferred_career_path_id
    )
    .maybeSingle();

  if (stepError) throw stepError;

  if (!step) {
    throw new Error("Invalid or inactive roadmap step");
  }

  // Save progress
  // Database trigger manages completed_at and updated_at
  const { error: saveError } = await supabase
    .from("student_progress")
    .upsert(
      {
        student_id: user.id,
        roadmap_step_id: stepId,
        is_completed: isCompleted,
      },
      {
        onConflict: "student_id,roadmap_step_id",
      }
    );

  if (saveError) throw saveError;
};
