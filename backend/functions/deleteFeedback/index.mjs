import { DeleteCommand } from '@aws-sdk/lib-dynamodb';
import { docClient, TABLE_NAME } from '../../shared/dynamodb.js';
import { requireAdmin } from '../../shared/auth.js';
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

    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { feedbackId },
        ConditionExpression: 'attribute_exists(feedbackId)',
      })
    );

    return success({ deleted: true, feedbackId });
  } catch (err) {
    if (err.name === 'ConditionalCheckFailedException') {
      return error('Feedback not found', 404);
    }
    console.error('DeleteFeedback error:', err.message);
    return error('Internal server error', 500);
  }
};

