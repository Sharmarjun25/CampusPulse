const CORS_HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGIN || '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
};

export function jsonResponse(statusCode, body) {
  return {
    statusCode,
    headers: CORS_HEADERS,
    body: JSON.stringify(body),
  };
}

export function success(data, statusCode = 200) {
  return jsonResponse(statusCode, { success: true, data });
}

export function error(message, statusCode = 400, details = undefined) {
  const payload = { success: false, message };
  if (details !== undefined) {
    payload.details = details;
  }
  return jsonResponse(statusCode, payload);
}

