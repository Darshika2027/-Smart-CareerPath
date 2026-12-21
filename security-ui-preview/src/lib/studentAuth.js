import {
  requireSupabase
} from './supabaseClient';

// Register a student using existing Supabase Auth.
// The team's database already has an auth.users trigger.
// Do not manually create a duplicate profile.

export async function registerStudent(email, password) {
  const sb = requireSupabase();

  const { data, error } = await sb.auth.signUp({
    email: email.trim(),
    password
  });

  if (error) throw error;

  return {
    ...data,
    needsEmailConfirmation: !data.session
  };
}

// Login

export async function loginStudent(email, password) {
  const sb = requireSupabase();

  const { data, error } =
    await sb.auth.signInWithPassword({
      email: email.trim(),
      password
    });

  if (error) throw error;

  return data;
}

// Logout

export async function logoutStudent() {
  const sb = requireSupabase();

  const { error } = await sb.auth.signOut();

  if (error) throw error;
}

// Get trusted current user from Supabase Auth

export async function getCurrentUser() {
  const sb = requireSupabase();

  const { data, error } = await sb.auth.getUser();

  if (error) throw error;

  return data.user;
}

// Current session, useful for React UI state.
// Never use the frontend session alone as authorization.

export async function getCurrentSession() {
  const sb = requireSupabase();

  const { data, error } = await sb.auth.getSession();

  if (error) throw error;

  return data.session;
}

// Listen for login/logout changes

export function subscribeToAuthChanges(callback) {
  const sb = requireSupabase();

  const { data } = sb.auth.onAuthStateChange(
    (event, session) => {
      callback(event, session);
    }
  );

  return () => data.subscription.unsubscribe();
}

// Require login before loading private data

export async function requireAuthenticatedUser() {
  const user = await getCurrentUser();

  if (!user) {
    throw new Error('You must log in first.');
  }

  return user;
}

// Read existing Student profile.
// Uses the existing profiles.id ownership model.
// Database RLS remains the real security enforcement.

export async function getMyProfile() {
  const sb = requireSupabase();
  const user = await requireAuthenticatedUser();

  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

// Read current Student role.
// Never use this function as the only admin protection.

export async function getMyRole() {
  const profile = await getMyProfile();

  return profile?.role ?? 'student';
}

// Change the career goal.
// This field was confirmed in the existing database.
// The database must permit the update.

export async function updateMyCareerGoal(careerPathId) {
  const sb = requireSupabase();
  const user = await requireAuthenticatedUser();

  if (
    careerPathId !== null &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
      .test(careerPathId)
  ) {
    throw new Error('Invalid career path ID.');
  }

  const { data, error } = await sb
    .from('profiles')
    .update({
      preferred_career_path_id: careerPathId
    })
    .eq('id', user.id)
    .select()
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    throw new Error(
      'Profile update was not permitted or profile was not found.'
    );
  }

  return data;
}

// Refresh profile after login

export async function loadStudentDashboardData() {
  const user = await requireAuthenticatedUser();
  const profile = await getMyProfile();

  if (!profile) {
    throw new Error(
      'No Student profile found. Check the signup trigger.'
    );
  }

  return {
    userId: user.id,
    email: user.email,
    profile
  };
}
