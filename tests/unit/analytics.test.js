import test from 'node:test';
import assert from 'node:assert/strict';
import { computeAnalytics } from '../../backend/functions/getAnalytics/index.mjs';

test('computeAnalytics handles empty array', () => {
  const res = computeAnalytics([]);
  assert.equal(res.totalFeedback, 0);
  assert.equal(res.averageRating, 0);
  assert.deepEqual(res.ratingDistribution, { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 });
});

test('computeAnalytics calculates averages and distributions', () => {
  const res = computeAnalytics([
    { subject: 'Cloud', faculty: 'Dr. A', rating: 5 },
    { subject: 'Cloud', faculty: 'Dr. A', rating: 3 },
    { subject: 'DBMS', faculty: 'Prof. B', rating: 4 },
  ]);

  assert.equal(res.totalFeedback, 3);
  assert.equal(res.averageRating, 4);
  assert.equal(res.ratingDistribution[5], 1);
  assert.equal(res.ratingDistribution[4], 1);
  assert.equal(res.ratingDistribution[3], 1);
  assert.equal(res.bySubject.Cloud.averageRating, 4);
  assert.equal(res.byFaculty['Prof. B'].count, 1);
});

