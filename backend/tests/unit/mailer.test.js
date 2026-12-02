jest.mock('nodemailer', () => ({
  createTransport: jest.fn(),
}));

describe('sendResetCode', () => {
  let nodemailer;
  let sendResetCode;
  let sendMail;

  beforeEach(() => {
    jest.resetModules();
    nodemailer = require('nodemailer');
    ({ sendResetCode } = require('../../utils/mailer'));
    sendMail = jest.fn().mockResolvedValue({ accepted: ['recipient@example.com'] });
    nodemailer.createTransport.mockReturnValue({ sendMail });
  });

  test('creates the Gmail SMTP transporter once', async () => {
    await sendResetCode('recipient@example.com', '123456');

    expect(nodemailer.createTransport).toHaveBeenCalledTimes(1);
    expect(nodemailer.createTransport).toHaveBeenCalledWith({
      host: 'smtp.gmail.com',
      port: 465,
      secure: true,
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    });
  });

  test('reuses the transporter for multiple reset emails', async () => {
    await sendResetCode('one@example.com', '111111');
    await sendResetCode('two@example.com', '222222');

    expect(nodemailer.createTransport).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledTimes(2);
  });

  test('uses MAIL_FROM as the sender when configured', async () => {
    process.env.MAIL_FROM = 'verified@example.com';

    await sendResetCode('recipient@example.com', '123456');

    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      from: 'verified@example.com',
      to: 'recipient@example.com',
    }));
  });

  test('falls back to MAIL_USER as the sender', async () => {
    delete process.env.MAIL_FROM;

    await sendResetCode('recipient@example.com', '654321');

    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      from: process.env.MAIL_USER,
    }));

    process.env.MAIL_FROM = 'test@example.com';
  });

  test('sends the reset code in the subject and text content', async () => {
    await sendResetCode('recipient@example.com', '789012');

    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      subject: '789012 là mã đặt lại mật khẩu Wondera của bạn',
      text: expect.stringContaining('Mã xác nhận của bạn là: 789012'),
    }));
  });

  test('states that the code is valid for 10 minutes in text and HTML', async () => {
    await sendResetCode('recipient@example.com', '246810');

    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      text: expect.stringContaining('Mã có hiệu lực trong 10 phút'),
      html: expect.stringContaining('Mã có hiệu lực trong 10 phút'),
    }));
  });

  test('includes the reset code in the HTML content', async () => {
    await sendResetCode('recipient@example.com', '135790');

    expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({
      html: expect.stringContaining('135790'),
    }));
  });

  test('propagates sendMail errors', async () => {
    const error = new Error('SMTP unavailable');
    sendMail = jest.fn().mockRejectedValue(error);
    nodemailer.createTransport.mockReturnValue({ sendMail });

    await expect(sendResetCode('recipient@example.com', '123456')).rejects.toBe(error);
  });
});
