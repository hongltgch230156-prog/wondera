jest.mock('jsonwebtoken', () => ({
  verify: jest.fn(),
}));

jest.mock('../../models/User', () => ({
  findById: jest.fn(),
}));

const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const { requireAuth } = require('../../middleware/auth');

function makeRes() {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
}

function mockUserLookup(user) {
  const select = jest.fn().mockResolvedValue(user);
  User.findById.mockReturnValue({ select });
  return select;
}

describe('requireAuth', () => {
  beforeEach(() => {
    jwt.verify.mockReset();
    User.findById.mockReset();
  });

  test('rejects a missing Authorization header', async () => {
    const req = { headers: {} };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: '\tYou need to log in to continue.' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects an Authorization header that is not Bearer', async () => {
    const req = { headers: { authorization: 'Basic abc123' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: '\tYou need to log in to continue.' });
    expect(jwt.verify).not.toHaveBeenCalled();
  });

  test('rejects an invalid or expired JWT', async () => {
    jwt.verify.mockImplementation(() => { throw new Error('invalid token'); });
    const req = { headers: { authorization: 'Bearer bad-token' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Session has expired, please log in again.' });
    expect(next).not.toHaveBeenCalled();
  });

  test('verifies the token with JWT_SECRET', async () => {
    jwt.verify.mockImplementation(() => { throw new Error('stop'); });
    const req = { headers: { authorization: 'Bearer signed-token' } };

    await requireAuth(req, makeRes(), jest.fn());

    expect(jwt.verify).toHaveBeenCalledWith('signed-token', process.env.JWT_SECRET);
  });

  test('rejects a valid token when the account no longer exists', async () => {
    jwt.verify.mockReturnValue({ id: 'missing-id', iat: 100 });
    mockUserLookup(null);
    const req = { headers: { authorization: 'Bearer valid-token' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(User.findById).toHaveBeenCalledWith('missing-id');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Account no longer exists.' });
    expect(next).not.toHaveBeenCalled();
  });

  test('rejects a token issued before a password change', async () => {
    jwt.verify.mockReturnValue({ id: 'user-id', iat: 100 });
    const passwordChangedAt = new Date(101 * 1000);
    mockUserLookup({ _id: 'user-id', passwordChangedAt });
    const req = { headers: { authorization: 'Bearer stale-token' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Password has been changed, please log in again.' });
    expect(next).not.toHaveBeenCalled();
  });

  test('accepts a token issued after the password changed', async () => {
    jwt.verify.mockReturnValue({ id: 'user-id', iat: 102 });
    const user = { _id: 'user-id', email: 'a@example.com', passwordChangedAt: new Date(101 * 1000) };
    const select = mockUserLookup(user);
    const req = { headers: { authorization: 'Bearer current-token' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(select).toHaveBeenCalledWith('email name avatar passwordChangedAt');
    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledTimes(1);
    expect(res.status).not.toHaveBeenCalled();
  });

  test('attaches the selected user and calls next for a valid token', async () => {
    jwt.verify.mockReturnValue({ id: 'user-id', iat: 100 });
    const user = { _id: 'user-id', email: 'a@example.com', name: 'A', avatar: 'avatar.png' };
    mockUserLookup(user);
    const req = { headers: { authorization: 'Bearer valid-token' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(req.user).toBe(user);
    expect(next).toHaveBeenCalledTimes(1);
  });

  test('maps a database lookup failure to session-expired 401', async () => {
    jwt.verify.mockReturnValue({ id: 'user-id', iat: 100 });
    User.findById.mockReturnValue({
      select: jest.fn().mockRejectedValue(new Error('database unavailable')),
    });
    const req = { headers: { authorization: 'Bearer valid-token' } };
    const res = makeRes();
    const next = jest.fn();

    await requireAuth(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: 'Session has expired, please log in again.' });
    expect(next).not.toHaveBeenCalled();
  });
});
