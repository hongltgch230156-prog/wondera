// backend/middleware/rateLimit.js
// Giới hạn tần suất THEO TÀI KHOẢN cho các API tốn tiền nhưng KHÔNG trừ credits
// (chatbot, STT/TTS, meme, SAM3 / Magic Wand preview, tái tạo ảnh 2D...).
// Phải đặt SAU requireAuth để có req.user. Các API đã trừ credits (create-task, magic-wand/create)
// tự bị giới hạn bởi số credits nên không cần limiter ở đây.
const rateLimit = require('express-rate-limit');
// Viết kiểu này (không destructure lúc nạp) để file vẫn chạy khi các test mock 'express-rate-limit'.
const ipKeyGenerator = rateLimit.ipKeyGenerator || ((ip) => ip);

const MIN = 60 * 1000;
const HOUR = 60 * MIN;

// Hạn mức cơ sở N, mặc định 20.
// Khi TEST: đặt RATE_LIMIT_MAX=1 trong backend/.env (xong thì xoá dòng đó hoặc đặt lại 20) rồi khởi động lại server.
const parsed = parseInt(process.env.RATE_LIMIT_MAX, 10);
const N = Number.isFinite(parsed) && parsed > 0 ? parsed : 20;

// Khoá theo tài khoản. Nếu vì lý do gì chưa có req.user thì rơi về IP (đã xử lý IPv6).
const byUser = (req) => (req.user && req.user._id ? `u:${req.user._id}` : `ip:${ipKeyGenerator(req.ip)}`);

function make({ windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    keyGenerator: byUser,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      const reset = req.rateLimit && req.rateLimit.resetTime ? req.rateLimit.resetTime.getTime() - Date.now() : windowMs;
      const retryAfter = Math.max(1, Math.ceil(reset / 1000));
      res.set('Retry-After', String(retryAfter));
      res.status(429).json({ error: message, code: 'RATE_LIMITED', retryAfter });
    },
  });
}

// Lưới chặn phụ theo IP cho toàn bộ /api (đặt TRƯỚC requireAuth): chống bắn hàng loạt token rác / flood.
// Rộng tay (300 / phút) vì nhiều người dùng mạng di động có thể dùng chung một IP. Không đặt header
// để không đè header RateLimit của limiter đăng nhập.
const ipBackstop = rateLimit({
  windowMs: MIN,
  limit: 300,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  standardHeaders: false,
  legacyHeaders: false,
  message: { error: 'Too many requests from this network. Please slow down.', code: 'RATE_LIMITED' },
});

// ----- Hạn mức theo tài khoản (N = 20 khi chạy thật) -----
const chatLimiter = make({ windowMs: MIN, limit: N, message: 'You are sending messages too fast. Please wait a moment.' });
const voiceLimiter = make({ windowMs: MIN, limit: N, message: 'Too many voice requests. Please wait a moment.' }); // dùng chung cho /stt và /tts
const memeLimiter = make({ windowMs: 10 * MIN, limit: N, message: 'Too many meme searches. Please try again in a few minutes.' });
// SAM3 (magic-wand) và tái tạo 2D (Nano Banana) dùng chung bộ đếm; thêm trần theo ngày vì đây là các API đắt nhất
const imageAiLimiter = make({ windowMs: 10 * MIN, limit: N, message: 'Too many image requests. Please try again in a few minutes.' });
const imageAiDailyLimiter = make({ windowMs: 24 * HOUR, limit: N * 5, message: 'Daily limit reached. Please try again tomorrow.' });
// Frontend hỏi trạng thái định kỳ (polling) nên cho rộng hơn nhiều
const taskStatusLimiter = make({ windowMs: MIN, limit: N * 6, message: 'Checking status too often. Please slow down.' });

const chatDailyLimiter = make({
  windowMs: 24 * HOUR,
  limit: N * 10,
  message: 'Daily chat limit reached. Please try again tomorrow.',
});

module.exports = {
  N,
  ipBackstop,
  chatLimiter,
  chatDailyLimiter,
  voiceLimiter,
  memeLimiter,
  imageAiLimiter,
  imageAiDailyLimiter,
  taskStatusLimiter,
};