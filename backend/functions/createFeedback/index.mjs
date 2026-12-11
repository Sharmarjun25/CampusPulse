import { randomUUID } from 'node:crypto';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../../shared/dynamodb.js';
import { createFeedbackSchema, sanitizeText } from '../../shared/validation.js';
import { success, error } from '../../shared/response.js';

export const handler = async (event) => {
  try {
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const parsed = createFeedbackSchema.safeParse(body);

    if (!parsed.success) {
      return error('Validation failed', 400, parsed.error.flatten().fieldErrors);
    }

    const now = new Date().toISOString();
    const item = {
      feedbackId: randomUUID(),
      entityType: 'FEEDBACK',
      subject: sanitizeText(parsed.data.subject),
      faculty: sanitizeText(parsed.data.faculty),
      rating: parsed.data.rating,
      comments: sanitizeText(parsed.data.comments),
      ...(parsed.data.studentId ? { studentId: sanitizeText(parsed.data.studentId) } : {}),
      createdAt: now,
      updatedAt: now,
    };

    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: item,
      })
    );

    return success(item, 201);
  } catch (err) {
    console.error('CreateFeedback error:', err.message);
    if (err instanceof SyntaxError) {
      return error('Invalid JSON request body', 400);
    }
    return error('Internal server error', 500);
  }
};

