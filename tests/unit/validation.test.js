import test from 'node:test';
import assert from 'node:assert/strict';
import { createFeedbackSchema, updateFeedbackSchema, sanitizeText } from '../../backend/shared/validation.js';

test('createFeedbackSchema accepts valid feedback', () => {
  const result = createFeedbackSchema.safeParse({
    subject: 'Cloud Computing',
    faculty: 'Dr. Ananya Sharma',
    rating: 5,
    comments: 'Great hands-on labs and clear explanations.',
  });
  assert.equal(result.success, true);
});

test('createFeedbackSchema rejects invalid rating and short comments', () => {
  const result = createFeedbackSchema.safeParse({
    subject: 'Cloud Computing',
    faculty: 'Dr. Ananya Sharma',
    rating: 6,
    comments: 'Too short',
  });
  assert.equal(result.success, false);
  assert.ok(result.error.flatten().fieldErrors.rating);
  assert.ok(result.error.flatten().fieldErrors.comments);
});

test('updateFeedbackSchema rejects empty object', () => {
  const result = updateFeedbackSchema.safeParse({});
  assert.equal(result.success, false);
});

test('sanitizeText strips angle brackets and trims whitespace', () => {
  assert.equal(sanitizeText('  <script>alert(1)</script> Hello  '), 'scriptalert(1)/script Hello');
});

