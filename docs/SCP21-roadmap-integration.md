# SCP-21 – Roadmap management integration

## Database prerequisite
On 2 January 2027 the team owner reported that the shared Supabase migration ran successfully. The verification screenshot showed three active roadmaps and six active learning steps per roadmap. Retain the original SQL Editor migration as the database migration record. This installer does NOT execute SQL or modify Supabase.

## Shared database contract
- roadmaps(id UUID PK, career_path_id UUID FK career_paths.id, title text, description text nullable, is_active boolean, created_at timestamptz, updated_at timestamptz)
- roadmap_steps(id UUID PK, roadmap_id UUID FK roadmaps.id, title text, description text nullable, step_order integer, is_active boolean, created_at timestamptz, updated_at timestamptz)
- scp21_save_step(p_roadmap_id UUID, p_step_id UUID nullable for create, p_title text, p_description text, p_position integer, p_is_active boolean) returns UUID.
- At most one active roadmap per career path.
- Step order is positive and unique within each roadmap, including inactive steps. All editing, insertion, reordering and activation for steps uses the RPC; no direct step write grant. Neither roadmap nor step is deleted through SCP-21.
- The UI uses the existing Supabase client and public.is_scp_admin(). No service-role key or dev-preview bypass.
- Career path cannot be reassigned after roadmap creation. Title, description and active status can be edited.
- Student RLS reads only active roadmaps for their saved goal and active steps of those roadmaps. Admin can read all roadmaps and steps.
- SCP-19: retrieve current profiles.preferred_career_path_id and read the active roadmap with active steps ordered by step_order. Handle missing goal, missing roadmap, empty steps and errors distinctly.
- SCP-20: use the team-agreed student_progress table (not created by SCP-21). Keep a unique student_id + roadmap_step_id pair, refer to stable roadmap_steps.id with ON DELETE RESTRICT, and enforce owner-only progress writes. Progress = completed active steps / total active steps * 100, or N/A with zero active steps. Ignore inactive steps in current calculations; retain the historical records.
- SCP-22/23: associate resource links with roadmap_steps.id using roadmap_step_resources and resource_skills. Resource type and separate learning/certificate cost information belong in SCP-23's approved migration. Never infer certificates or auto-completion from opening a link.
- Student-facing roadmap and resource UIs are other stories, not part of SCP-21.

## Verification after installing
1. Run node --test tests/unit/scp21-roadmap.test.js and npm run build.
2. Use an authorized administrator account; verify Career Roadmaps menu from both Technical Skills and Internship Management.
3. Verify all three live cards and six initial steps in each.
4. Check missing title/invalid position validation; create an inactive test roadmap under a supported career. A duplicate active roadmap must fail; never deactivate a real roadmap simply to test in a shared project.
5. Edit the test roadmap; add several test steps, move them in both directions, edit position, deactivate and reactivate them. Refresh and verify stable UUIDs and persisted sequence. Use isolated test records and coordinate with teammates before changing shared seed content.
6. Use student and anonymous accounts to verify unauthorized mutations are rejected by RLS/RPC as well as navigation. Test database failures separately.
7. After SCP-19/20 integration, check that edits are reflected in student views and that previously saved progress survives deactivation and reordering.
8. Capture actual screenshots and test results for Jira AT-84–AT-87; do not mark validation or mocked API tests as proof of live database authorization.

The supplied unit tests cover local input validation, ordering helpers and mocked API guard/confirmation behaviour. They are not a substitute for the live acceptance/security tests. The visual design follows the supplied mockups while retaining working navigation; unfinished unrelated admin menus are not added as fake links. Descriptions are optional, matching the deployed database schema.

## Deployed database schema record

The database migration was executed successfully on 2 January 2027.
The original migration text could not be recovered.
SCP21-deployed-schema-snapshot.csv records the deployed
tables, columns, constraints, indexes, RLS policies,
functions, triggers and privileges.

This snapshot is documentation, not an executable migration.

## Testing results

- Unit tests: 15 passed.
- Live automated tests: 16 passed.
- Separate student security checks: 5 passed.
- Production build: passed.
- Manual administrator UI verification: passed.
- Sidebar horizontal scrolling defect: corrected.

Integration testing of historical student progress preservation
remains pending until SCP-20 is integrated.
