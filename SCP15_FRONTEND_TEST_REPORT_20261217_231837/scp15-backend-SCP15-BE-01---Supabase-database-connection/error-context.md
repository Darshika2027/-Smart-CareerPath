# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: scp15-backend.spec.js >> SCP15-BE-01 - Supabase database connection
- Location: tests\scp15-backend.spec.js:107:1

# Error details

```
AuthApiError: Invalid login credentials
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { createClient } from '@supabase/supabase-js';
  3   | 
  4   | test.describe.configure({ mode: 'serial' });
  5   | 
  6   | const supabaseUrl = process.env.SUPABASE_URL;
  7   | const anonKey = process.env.SUPABASE_ANON_KEY;
  8   | const adminEmail = process.env.SCP15_TEST_ADMIN_EMAIL;
  9   | const adminPassword = process.env.SCP15_TEST_ADMIN_PASSWORD;
  10  | 
  11  | let adminClient;
  12  | let anonymousClient;
  13  | let careerPathId;
  14  | let skillId;
  15  | let internshipId;
  16  | let testTitle;
  17  | 
  18  | test.beforeAll(async () => {
  19  |   if (!supabaseUrl || !anonKey || !adminEmail || !adminPassword) {
  20  |     throw new Error('Missing Supabase test environment variables.');
  21  |   }
  22  | 
  23  |   adminClient = createClient(supabaseUrl, anonKey, {
  24  |     auth: {
  25  |       persistSession: false,
  26  |       autoRefreshToken: false,
  27  |     },
  28  |   });
  29  | 
  30  |   anonymousClient = createClient(supabaseUrl, anonKey, {
  31  |     auth: {
  32  |       persistSession: false,
  33  |       autoRefreshToken: false,
  34  |     },
  35  |   });
  36  | 
  37  |   // Authenticate the dedicated test administrator.
  38  |   const { data: authData, error: authError } =
> 39  |     await adminClient.auth.signInWithPassword({
      |     ^ AuthApiError: Invalid login credentials
  40  |       email: adminEmail,
  41  |       password: adminPassword,
  42  |     });
  43  | 
  44  |   if (authError) throw authError;
  45  | 
  46  |   expect(authData.user).toBeTruthy();
  47  | 
  48  |   // Verify administrator role.
  49  |   const { data: profile, error: profileError } = await adminClient
  50  |     .from('profiles')
  51  |     .select('id, role')
  52  |     .eq('id', authData.user.id)
  53  |     .maybeSingle();
  54  | 
  55  |   if (profileError) throw profileError;
  56  | 
  57  |   expect(
  58  |     String(profile?.role || '').toLowerCase()
  59  |   ).toMatch(/^(admin|administrator)$/);
  60  | 
  61  |   // Find existing active career path.
  62  |   const { data: careers, error: careerError } = await adminClient
  63  |     .from('career_paths')
  64  |     .select('id, name')
  65  |     .eq('is_active', true)
  66  |     .limit(1);
  67  | 
  68  |   if (careerError) throw careerError;
  69  | 
  70  |   expect(careers.length).toBeGreaterThan(0);
  71  |   careerPathId = careers[0].id;
  72  | 
  73  |   // Find existing active skill.
  74  |   const { data: skills, error: skillError } = await adminClient
  75  |     .from('skills')
  76  |     .select('id, name')
  77  |     .eq('is_active', true)
  78  |     .limit(1);
  79  | 
  80  |   if (skillError) throw skillError;
  81  | 
  82  |   expect(skills.length).toBeGreaterThan(0);
  83  |   skillId = skills[0].id;
  84  | 
  85  |   testTitle = `SCP15 BACKEND TEST ${Date.now()}`;
  86  | });
  87  | 
  88  | test.afterAll(async () => {
  89  |   // Clean up only the temporary test record.
  90  |   if (adminClient && internshipId) {
  91  |     await adminClient
  92  |       .from('internship_skills')
  93  |       .delete()
  94  |       .eq('internship_id', internshipId);
  95  | 
  96  |     await adminClient
  97  |       .from('internships')
  98  |       .delete()
  99  |       .eq('id', internshipId);
  100 |   }
  101 | 
  102 |   if (adminClient) {
  103 |     await adminClient.auth.signOut();
  104 |   }
  105 | });
  106 | 
  107 | test('SCP15-BE-01 - Supabase database connection', async () => {
  108 |   const { data, error } = await adminClient
  109 |     .from('career_paths')
  110 |     .select('id')
  111 |     .limit(1);
  112 | 
  113 |   expect(error).toBeNull();
  114 |   expect(Array.isArray(data)).toBeTruthy();
  115 | });
  116 | 
  117 | test('SCP15-BE-02 - Administrator role verification', async () => {
  118 |   const { data: authData, error: authError } =
  119 |     await adminClient.auth.getUser();
  120 | 
  121 |   expect(authError).toBeNull();
  122 |   expect(authData.user).toBeTruthy();
  123 | 
  124 |   const { data: profile, error } = await adminClient
  125 |     .from('profiles')
  126 |     .select('role')
  127 |     .eq('id', authData.user.id)
  128 |     .single();
  129 | 
  130 |   expect(error).toBeNull();
  131 |   expect(String(profile.role).toLowerCase())
  132 |     .toMatch(/^(admin|administrator)$/);
  133 | });
  134 | 
  135 | test('SCP15-BE-03 - Create internship record', async () => {
  136 |   const { data, error } = await adminClient
  137 |     .from('internships')
  138 |     .insert({
  139 |       title: testTitle,
```