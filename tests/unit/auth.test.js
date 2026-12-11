import test from 'node:test';
import assert from 'node:assert/strict';
import { requireAdmin } from '../../backend/shared/auth.js';

test('requireAdmin returns 401 when claims are missing', () => {
  const res = requireAdmin({});
  assert.equal(res.authorized, false);
  assert.equal(res.statusCode, 401);
});

test('requireAdmin returns 403 when user is not in Admin group', () => {
  const res = requireAdmin({
    requestContext: {
      authorizer: {
        claims: { sub: 'u1', email: 'student@uni.edu', 'cognito:groups': 'Students' },
      },
    },
  });
  assert.equal(res.authorized, false);
  assert.equal(res.statusCode, 403);
});

test('requireAdmin authorizes user in Admin group (string or array)', () => {
  const resStr = requireAdmin({
    requestContext: {
      authorizer: {
        claims: { sub: 'a1', email: 'admin@uni.edu', 'cognito:groups': 'Users, Admin' },
      },
    },
  });
  assert.equal(resStr.authorized, true);
  assert.equal(resStr.email, 'admin@uni.edu');

  const resArr = requireAdmin({
    requestContext: {
      authorizer: {
        claims: { sub: 'a2', email: 'admin2@uni.edu', 'cognito:groups': ['Admin'] },
      },
    },
  });
  assert.equal(resArr.authorized, true);
});

