// Giới hạn tần suất THEO TÀI KHOẢN cho API không trừ credits (express-rate-limit KHÔNG bị mock).
process.env.RATE_LIMIT_MAX = '2'; // phải đặt TRƯỚC khi require server: middleware đọc biến này lúc nạp
const request = require('supertest');
const app = require('../../server');
const { connectDb, clearDb, disconnectDb, makeUser } = require('../helpers/db');

beforeAll(connectDb);
afterAll(disconnectDb);
beforeEach(clearDb);

// Body rỗng => /api/chat trả 400 ngay (không gọi fal, không tốn tiền) nhưng vẫn bị tính vào hạn mức.
const chat = (auth, ip = '203.0.113.10') =>
  request(app).post('/api/chat').set(auth).set('X-Forwarded-For', ip).send({});

describe('chatLimiter: 2 request / phút / tài khoản (khi RATE_LIMIT_MAX=2)', () => {
  test('2 request đầu qua, request thứ 3 bị 429 kèm code RATE_LIMITED', async () => {
    const { auth } = await makeUser();
    expect((await chat(auth)).status).toBe(400);
    expect((await chat(auth)).status).toBe(400);
    const r = await chat(auth);
    expect(r.status).toBe(429);
    expect(r.body.code).toBe('RATE_LIMITED');
    expect(r.body.retryAfter).toBeGreaterThan(0);
    expect(r.headers).toHaveProperty('retry-after');
  });

  test('tính theo TÀI KHOẢN: user khác dùng chung IP không bị ảnh hưởng', async () => {
    const a = await makeUser();
    const b = await makeUser();
    await chat(a.auth);
    await chat(a.auth);
    expect((await chat(a.auth)).status).toBe(429);
    expect((await chat(b.auth)).status).toBe(400);
  });

  test('đổi IP không né được giới hạn của cùng một tài khoản', async () => {
    const { auth } = await makeUser();
    await chat(auth, '203.0.113.20');
    await chat(auth, '203.0.113.21');
    expect((await chat(auth, '203.0.113.22')).status).toBe(429);
  });

  test('chưa đăng nhập vẫn bị 401 (limiter không thay thế xác thực)', async () => {
    const r = await request(app).post('/api/chat').send({});
    expect(r.status).toBe(401);
  });
});