import 'dotenv/config';
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

test.describe.configure({ mode: 'serial' });

const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const adminEmail = process.env.SCP15_TEST_ADMIN_EMAIL || process.env.SCP15_ADMIN_EMAIL;
const adminPassword = process.env.SCP15_TEST_ADMIN_PASSWORD || process.env.SCP15_ADMIN_PASSWORD;

let adminClient;
let anonymousClient;
let careerPathId;
let skillId;
let internshipId;
let testTitle;

test.beforeAll(async () => {
  if (!supabaseUrl || !anonKey || !adminEmail || !adminPassword) {
    throw new Error('Missing Supabase test environment variables.');
  }

  adminClient = createClient(supabaseUrl, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  anonymousClient = createClient(supabaseUrl, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // Authenticate the dedicated test administrator.
  const { data: authData, error: authError } =
    await adminClient.auth.signInWithPassword({
      email: adminEmail,
      password: adminPassword,
    });

  if (authError) throw authError;

  expect(authData.user).toBeTruthy();

  // Verify administrator role.
  const { data: profile, error: profileError } = await adminClient
    .from('profiles')
    .select('id, role')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError) throw profileError;

  expect(
    String(profile?.role || '').toLowerCase()
  ).toMatch(/^(admin|administrator)$/);

  // Find existing active career path.
  const { data: careers, error: careerError } = await adminClient
    .from('career_paths')
    .select('id, name')
    .eq('is_active', true)
    .limit(1);

  if (careerError) throw careerError;

  expect(careers.length).toBeGreaterThan(0);
  careerPathId = careers[0].id;

  // Find existing active skill.
  const { data: skills, error: skillError } = await adminClient
    .from('skills')
    .select('id, name')
    .eq('is_active', true)
    .limit(1);

  if (skillError) throw skillError;

  expect(skills.length).toBeGreaterThan(0);
  skillId = skills[0].id;

  testTitle = `SCP15 BACKEND TEST ${Date.now()}`;
});

test.afterAll(async () => {
  // Clean up only the temporary test record.
  if (adminClient && internshipId) {
    await adminClient
      .from('internship_skills')
      .delete()
      .eq('internship_id', internshipId);

    await adminClient
      .from('internships')
      .delete()
      .eq('id', internshipId);
  }

  if (adminClient) {
    await adminClient.auth.signOut();
  }
});

test('SCP15-BE-01 - Supabase database connection', async () => {
  const { data, error } = await adminClient
    .from('career_paths')
    .select('id')
    .limit(1);

  expect(error).toBeNull();
  expect(Array.isArray(data)).toBeTruthy();
});

test('SCP15-BE-02 - Administrator role verification', async () => {
  const { data: authData, error: authError } =
    await adminClient.auth.getUser();

  expect(authError).toBeNull();
  expect(authData.user).toBeTruthy();

  const { data: profile, error } = await adminClient
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single();

  expect(error).toBeNull();
  expect(String(profile.role).toLowerCase())
    .toMatch(/^(admin|administrator)$/);
});

test('SCP15-BE-03 - Create internship record', async () => {
  const { data, error } = await adminClient
    .from('internships')
    .insert({
      title: testTitle,
      company_name: 'SCP15 Backend Test Company',
      career_path_id: careerPathId,
      description: 'Temporary backend integration test record.',
      eligibility_notes: 'Created automatically for testing.',
      listing_type: 'Demo',
      listing_status: 'Draft',
    })
    .select('id, title, listing_type, listing_status')
    .single();

  expect(error).toBeNull();
  expect(data).toBeTruthy();

  internshipId = data.id;

  expect(data.title).toBe(testTitle);
  expect(data.listing_type).toBe('Demo');
  expect(data.listing_status).toBe('Draft');
});

test('SCP15-BE-04 - Retrieve created internship', async () => {
  expect(internshipId).toBeTruthy();

  const { data, error } = await adminClient
    .from('internships')
    .select('id, title, company_name, career_path_id')
    .eq('id', internshipId)
    .single();

  expect(error).toBeNull();
  expect(data.title).toBe(testTitle);
  expect(data.career_path_id).toBe(careerPathId);
});

test('SCP15-BE-05 - Update internship record', async () => {
  const updatedTitle = `${testTitle} UPDATED`;

  const { data, error } = await adminClient
    .from('internships')
    .update({
      title: updatedTitle,
      company_name: 'Updated SCP15 Test Company',
    })
    .eq('id', internshipId)
    .select('id, title, company_name')
    .single();

  expect(error).toBeNull();
  expect(data.title).toBe(updatedTitle);
  expect(data.company_name).toBe('Updated SCP15 Test Company');
});

test('SCP15-BE-06 - Save required technical skill', async () => {
  const { data, error } = await adminClient
    .from('internship_skills')
    .insert({
      internship_id: internshipId,
      skill_id: skillId,
    })
    .select('internship_id, skill_id')
    .single();

  expect(error).toBeNull();
  expect(data.internship_id).toBe(internshipId);
  expect(data.skill_id).toBe(skillId);
});

test('SCP15-BE-07 - Retrieve required technical skills', async () => {
  const { data, error } = await adminClient
    .from('internship_skills')
    .select('skill_id')
    .eq('internship_id', internshipId);

  expect(error).toBeNull();
  expect(data.some(item => item.skill_id === skillId)).toBeTruthy();
});

test('SCP15-BE-08 - Publish internship with required skill', async () => {
  const { data, error } = await adminClient
    .from('internships')
    .update({ listing_status: 'Published' })
    .eq('id', internshipId)
    .select('id, listing_status')
    .single();

  expect(error).toBeNull();
  expect(data.listing_status).toBe('Published');
});

test('SCP15-BE-09 - Archive internship', async () => {
  const { data, error } = await adminClient
    .from('internships')
    .update({ listing_status: 'Archived' })
    .eq('id', internshipId)
    .select('id, listing_status')
    .single();

  expect(error).toBeNull();
  expect(data.listing_status).toBe('Archived');
});

test('SCP15-BE-10 - Reject unauthenticated internship creation', async () => {
  const { data, error } = await anonymousClient
    .from('internships')
    .insert({
      title: `UNAUTHORIZED SCP15 TEST ${Date.now()}`,
      company_name: 'Unauthorized Test',
      career_path_id: careerPathId,
      description: 'This insert must be rejected by RLS.',
      listing_type: 'Demo',
      listing_status: 'Draft',
    })
    .select('id');

  expect(error).toBeTruthy();
  expect(data || []).toHaveLength(0);
});

test('SCP15-BE-11 - Reject invalid publication status', async () => {
  const { error } = await adminClient
    .from('internships')
    .update({ listing_status: 'InvalidStatus' })
    .eq('id', internshipId);

  // Database should reject an unsupported status.
  expect(error).toBeTruthy();
});


