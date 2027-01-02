import test from 'node:test';
import assert from 'node:assert/strict';
import { validateRoadmap, validateStep, adjacentPosition, orderSteps } from '../../src/features/roadmaps/roadmapValidation.js';
import { createRoadmapService, roadmapErrorMessage } from '../../src/features/roadmaps/roadmapApi.js';

const careers = [
  { id: 'fe', name: 'Frontend Developer', is_active: true },
  { id: 'ui', name: 'UI/UX Designer', is_active: true },
  { id: 'invalid', name: 'Other', is_active: true }
];
const records = [{ id: 'r1', career_path_id: 'fe', is_active: true }];
const roadmap = { title: 'Frontend', career_path_id: 'fe', is_active: true };
const step = { title: 'React', step_order: 2, is_active: true, description: 'Components' };
const steps = [{ id: 'a', step_order: 1 }, { id: 'b', step_order: 2, is_active: false }, { id: 'c', step_order: 3 }];

test('rejects a missing roadmap title', () => assert.ok(validateRoadmap({ ...roadmap, title: '   ' }, careers, records).title));
test('rejects unsupported career paths', () => assert.ok(validateRoadmap({ ...roadmap, career_path_id: 'invalid' }, careers, records).career_path_id));
test('rejects a second active roadmap for the same career', () => assert.ok(validateRoadmap(roadmap, careers, records).is_active));
test('permits an inactive roadmap for the same career', () => assert.deepEqual(validateRoadmap({ ...roadmap, is_active: false }, careers, records), {}));
test('permits editing the existing active roadmap itself', () => assert.deepEqual(validateRoadmap(roadmap, careers, records, 'r1'), {}));
test('requires step title and whole-number positive position', () => {
  for (const position of ['', 0, -1, 1.5, 9]) {
    const e = validateStep({ ...step, title: '', step_order: position }, 6);
    assert.ok(e.title); assert.ok(e.step_order);
  }
});
test('permits adding a step at the end and rejects edit past the end', () => {
  assert.deepEqual(validateStep({ ...step, step_order: 7 }, 6), {});
  assert.ok(validateStep({ ...step, step_order: 7 }, 6, true).step_order);
});
test('reordering includes inactive items without changing ids', () => {
  assert.deepEqual(orderSteps([steps[2], steps[0], steps[1]]).map(s => s.id), ['a','b','c']);
  assert.equal(adjacentPosition(steps, 'a', -1), null);
  assert.equal(adjacentPosition(steps, 'a', 1), 2);
  assert.equal(adjacentPosition(steps, 'c', -1), 2);
});
function mockService({ user = { id: 'u1' }, allowed = true, rpcError = null, returnId = 'step-id' } = {}) {
  const calls = [];
  const service = createRoadmapService({
    auth: { getUser: async () => ({ data: { user }, error: null }) },
    rpc: async (name, args) => {
      calls.push({ name, args });
      return name === 'is_scp_admin'
        ? { data: allowed, error: null }
        : { data: returnId, error: rpcError };
    },
  });
  return { service, calls };
}
test('unauthenticated requests stop before RPC or database writes', async () => {
  const { service, calls } = mockService({ user: null });
  await assert.rejects(() => service.saveStep('r1', step), /sign in/);
  assert.equal(calls.length, 0);
});
test('non-admins are denied before mutation', async () => {
  const { service, calls } = mockService({ allowed: false });
  await assert.rejects(() => service.saveStep('r1', step), e => e.code === '42501');
  assert.deepEqual(calls.map(c => c.name), ['is_scp_admin']);
});
test('new step uses one atomic RPC with the correct position', async () => {
  const { service, calls } = mockService();
  assert.equal(await service.saveStep('r1', step), 'step-id');
  assert.deepEqual(calls[1], { name: 'scp21_save_step', args: {
    p_roadmap_id: 'r1', p_step_id: null, p_title: 'React', p_description: 'Components', p_position: 2, p_is_active: true
  }});
});
test('deactivation retains the existing step identifier', async () => {
  const { service, calls } = mockService();
  await service.saveStep('r1', { ...step, is_active: false }, 'original');
  assert.equal(calls[1].args.p_step_id, 'original');
  assert.equal(calls[1].args.p_is_active, false);
});
test('database errors are propagated instead of reporting success', async () => {
  const { service } = mockService({ rpcError: { message: 'Database unavailable', code: 'XX000' } });
  await assert.rejects(() => service.saveStep('r1', step), e => e.message === 'Database unavailable');
});
test('a missing save confirmation is treated as an error', async () => {
  const { service } = mockService({ returnId: null });
  await assert.rejects(() => service.saveStep('r1', step), /did not confirm/);
});
test('duplicate active roadmap constraint produces a helpful message', () => {
  assert.match(roadmapErrorMessage({ code: '23505', message: 'duplicate key scp21_one_active_roadmap' }), /Only one active roadmap/);
});
