import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config({ path: '.env.test.local' });

const env = process.env;

const required = [
  'SUPABASE_URL',
  'SUPABASE_PUBLISHABLE_KEY',
  'TEST_A_EMAIL',
  'TEST_A_PASSWORD',
  'TEST_B_EMAIL',
  'TEST_B_PASSWORD'
];

for (const name of required) {
  if (!env[name]) {
    console.error(`Missing ${name} in .env.test.local`);
    process.exit(1);
  }
}

if (env.TEST_A_EMAIL === env.TEST_B_EMAIL) {
  console.error('Use two different Student accounts.');
  process.exit(1);
}

const url = env.SUPABASE_URL;
const key = env.SUPABASE_PUBLISHABLE_KEY;

const makeClient = () => createClient(url, key, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false
  }
});

const clientA = makeClient();
const clientB = makeClient();
const anonymous = makeClient();

let passed = 0;
let failed = 0;

function check(name, condition) {
  if (condition) {
    passed++;
    console.log(`PASS: ${name}`);
  } else {
    failed++;
    console.error(`FAIL: ${name}`);
  }
}

async function login(client, email, password) {
  const { data, error } =
    await client.auth.signInWithPassword({
      email,
      password
    });

  if (error || !data?.user) {
    throw new Error(
      'Test account login failed: ' +
      (error?.message || 'No authenticated user')
    );
  }

  return data.user;
}

async function readProfile(client, userId) {
  return client
    .from('profiles')
    .select('id, role')
    .eq('id', userId);
}

try {
  console.log('Starting SCP-25 read-only security tests...');

  const userA = await login(
    clientA,
    env.TEST_A_EMAIL,
    env.TEST_A_PASSWORD
  );

  const userB = await login(
    clientB,
    env.TEST_B_EMAIL,
    env.TEST_B_PASSWORD
  );

  check('Different users', userA.id !== userB.id);

  const ownA = await readProfile(clientA, userA.id);
  const ownB = await readProfile(clientB, userB.id);

  check(
    'Student A reads own profile',
    !ownA.error &&
    ownA.data?.length === 1 &&
    ownA.data[0].id === userA.id
  );

  check(
    'Student B reads own profile',
    !ownB.error &&
    ownB.data?.length === 1 &&
    ownB.data[0].id === userB.id
  );

  const crossA = await readProfile(clientA, userB.id);
  const crossB = await readProfile(clientB, userA.id);

  check(
    'Student A cannot read Student B profile',
    Boolean(crossA.error) || crossA.data?.length === 0
  );

  check(
    'Student B cannot read Student A profile',
    Boolean(crossB.error) || crossB.data?.length === 0
  );

  const unauth = await readProfile(anonymous, userA.id);

  check(
    'Unauthenticated access is blocked',
    Boolean(unauth.error) || unauth.data?.length === 0
  );

} catch (error) {
  failed++;
  console.error('TEST ERROR:', error.message);
} finally {
  await clientA.auth.signOut().catch(() => {});
  await clientB.auth.signOut().catch(() => {});
}

console.log('');
console.log(`Results: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exitCode = 1;
}
