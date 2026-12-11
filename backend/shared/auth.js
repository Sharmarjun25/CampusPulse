/**
 * Validates that the incoming API Gateway request has a Cognito Authorizer
 * claim belonging to the "Admin" group.
 */
export function requireAdmin(event) {
  const claims = event?.requestContext?.authorizer?.claims;
  if (!claims) {
    return { authorized: false, statusCode: 401, message: 'Unauthorized: Missing authentication claims' };
  }

  const rawGroups = claims['cognito:groups'];
  const groups = Array.isArray(rawGroups)
    ? rawGroups
    : typeof rawGroups === 'string'
    ? rawGroups.split(',').map((g) => g.trim())
    : [];

  if (!groups.includes('Admin')) {
    return { authorized: false, statusCode: 403, message: 'Forbidden: Admin role required' };
  }

  return {
    authorized: true,
    userId: claims.sub,
    email: claims.email,
  };
}

