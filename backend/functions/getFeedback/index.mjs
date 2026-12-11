import { GetCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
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
    if (feedbackId) {
      const result = await docClient.send(
        new GetCommand({
          TableName: TABLE_NAME,
          Key: { feedbackId },
        })
      );
      if (!result.Item) {
        return error('Feedback not found', 404);
      }
      return success(result.Item);
    }

    const queryParams = event?.queryStringParameters || {};
    const limit = Math.min(Math.max(Number(queryParams.limit) || 20, 1), 100);
    const exclusiveStartKey = queryParams.nextToken
      ? JSON.parse(Buffer.from(queryParams.nextToken, 'base64url').toString('utf8'))
      : undefined;

    const subject = queryParams.subject?.trim();
    const command = subject
      ? new QueryCommand({
          TableName: TABLE_NAME,
          IndexName: 'SubjectCreatedAtIndex',
          KeyConditionExpression: 'subject = :subject',
          ExpressionAttributeValues: { ':subject': subject },
          ScanIndexForward: false,
          Limit: limit,
          ExclusiveStartKey: exclusiveStartKey,
        })
      : new QueryCommand({
          TableName: TABLE_NAME,
          IndexName: 'EntityTypeCreatedAtIndex',
          KeyConditionExpression: 'entityType = :entityType',
          ExpressionAttributeValues: { ':entityType': 'FEEDBACK' },
          ScanIndexForward: false,
          Limit: limit,
          ExclusiveStartKey: exclusiveStartKey,
        });

    const result = await docClient.send(command);
    const nextToken = result.LastEvaluatedKey
      ? Buffer.from(JSON.stringify(result.LastEvaluatedKey)).toString('base64url')
      : null;

    return success({
      items: result.Items || [],
      nextToken,
      count: result.Items?.length || 0,
    });
  } catch (err) {
    console.error('GetFeedback error:', err.message);
    return error('Internal server error', 500);
  }
};

