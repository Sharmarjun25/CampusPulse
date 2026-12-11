import { QueryCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../../shared/dynamodb.js';
import { requireAdmin } from '../../shared/auth.js';
import { success, error } from '../../shared/response.js';

export function computeAnalytics(items) {
  const totalFeedback = items.length;
  const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const bySubject = {};
  const byFaculty = {};
  let ratingSum = 0;

  for (const item of items) {
    const rating = Number(item.rating) || 0;
    ratingSum += rating;
    if (ratingDistribution[rating] !== undefined) {
      ratingDistribution[rating] += 1;
    }

    if (item.subject) {
      if (!bySubject[item.subject]) bySubject[item.subject] = { count: 0, sum: 0 };
      bySubject[item.subject].count += 1;
      bySubject[item.subject].sum += rating;
    }

    if (item.faculty) {
      if (!byFaculty[item.faculty]) byFaculty[item.faculty] = { count: 0, sum: 0 };
      byFaculty[item.faculty].count += 1;
      byFaculty[item.faculty].sum += rating;
    }
  }

  for (const key of Object.keys(bySubject)) {
    bySubject[key].averageRating = Number((bySubject[key].sum / bySubject[key].count).toFixed(2));
    delete bySubject[key].sum;
  }

  for (const key of Object.keys(byFaculty)) {
    byFaculty[key].averageRating = Number((byFaculty[key].sum / byFaculty[key].count).toFixed(2));
    delete byFaculty[key].sum;
  }

  return {
    totalFeedback,
    averageRating: totalFeedback > 0 ? Number((ratingSum / totalFeedback).toFixed(2)) : 0,
    ratingDistribution,
    bySubject,
    byFaculty,
  };
}

export const handler = async (event) => {
  try {
    const auth = requireAdmin(event);
    if (!auth.authorized) {
      return error(auth.message, auth.statusCode);
    }

    const items = [];
    let lastKey;
    do {
      const result = await docClient.send(
        new QueryCommand({
          TableName: TABLE_NAME,
          IndexName: 'EntityTypeCreatedAtIndex',
          KeyConditionExpression: 'entityType = :entityType',
          ExpressionAttributeValues: { ':entityType': 'FEEDBACK' },
          ExclusiveStartKey: lastKey,
        })
      );
      if (result.Items) items.push(...result.Items);
      lastKey = result.LastEvaluatedKey;
    } while (lastKey);

    return success(computeAnalytics(items));
  } catch (err) {
    console.error('GetAnalytics error:', err.message);
    return error('Internal server error', 500);
  }
};

