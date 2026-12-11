import { UpdateCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../../shared/dynamodb.js';
import { requireAdmin } from '../../shared/auth.js';
import { updateFeedbackSchema, sanitizeText } from '../../shared/validation.js';
import { success, error } from '../../shared/response.js';

export const handler = async (event) => {
  try {
    const auth = requireAdmin(event);
    if (!auth.authorized) {
      return error(auth.message, auth.statusCode);
    }

    const feedbackId = event?.pathParameters?.id;
    if (!feedbackId) {
      return error('Feedback ID is required', 400);
    }

    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const parsed = updateFeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return error('Validation failed', 400, parsed.error.flatten().fieldErrors);
    }

    const updates = [];
    const names = {};
    const values = { ':updatedAt': new Date().toISOString() };

    if (parsed.data.subject !== undefined) {
      updates.push('#subject = :subject');
      names['#subject'] = 'subject';
      values[':subject'] = sanitizeText(parsed.data.subject);
    }
    if (parsed.data.faculty !== undefined) {
      updates.push('#faculty = :faculty');
      names['#faculty'] = 'faculty';
      values[':faculty'] = sanitizeText(parsed.data.faculty);
    }
    if (parsed.data.rating !== undefined) {
      updates.push('#rating = :rating');
      names['#rating'] = 'rating';
      values[':rating'] = parsed.data.rating;
    }
    if (parsed.data.comments !== undefined) {
      updates.push('#comments = :comments');
      names['#comments'] = 'comments';
      values[':comments'] = sanitizeText(parsed.data.comments);
    }
    updates.push('#updatedAt = :updatedAt');
    names['#updatedAt'] = 'updatedAt';

    const result = await docClient.send(
      new UpdateCommand({
        TableName: TABLE_NAME,
        Key: { feedbackId },
        UpdateExpression: `SET ${updates.join(', ')}`,
        ExpressionAttributeNames: names,
        ExpressionAttributeValues: values,
        ConditionExpression: 'attribute_exists(feedbackId)',
        ReturnValues: 'ALL_NEW',
      })
    );

    return success(result.Attributes);
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      return error('Feedback not found', 404);
    }
    if (err instanceof SyntaxError) {
      return error('Invalid JSON request body', 400);
    }
    console.error('UpdateFeedback error:', err.message);
    return error('Internal server error', 500);
  }
};

