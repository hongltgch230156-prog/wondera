# AI_SETUP.md: Thiết lập AI/Agents cho toàn bộ dự án Wondera

> Nhãn trạng thái dùng trong file này:
> **[ĐÃ LÀM]** = có bằng chứng (ảnh chụp, commit, kết quả chạy).
> **[ĐỀ XUẤT]** = đã soạn sẵn nhưng chưa dùng; không được nói là đã dùng.
> **[CẦN ĐIỀN]** = chỗ tôi phải tự điền sự thật trước khi bảo vệ.

Cập nhật lần cuối: 03/12/2026

---

## 1. Công cụ AI đã dùng

| Công cụ | Cách dùng | Giai đoạn | Bằng chứng |
| --- | --- | --- | --- |
| Gemini (trước dùng Pro, sau dùng bản thường) | Chat hỗ trợ lập trình, sửa lỗi | Suốt quá trình phát triển | [CẦN ĐIỀN: ảnh chụp lịch sử chat nếu còn] |
| GitHub Copilot (VS Code) | Gợi ý code, chat; từ 02/12/2026 thêm file chỉ dẫn và chế độ Agent viết test | Phát triển và chuẩn bị bảo vệ | Mục 3; lịch sử chat cũ không còn hiển thị |
| Claude (chat) | Hỏi đáp, giải thích, gỡ lỗi; gửi kèm tài liệu liên quan | Một phần phát triển và viết báo cáo | [CẦN ĐIỀN: ảnh chụp lịch sử chat] |
| ChatGPT | Chỉ hỏi đáp, không dùng để viết code | Rải rác | Không cần |

Nguyên tắc (khớp phần khai báo AI trong báo cáo): không chấp nhận code của AI một cách mù quáng;
mọi đoạn code đều được đọc, chạy thử, sửa và chịu trách nhiệm bởi tôi.

## 2. Quy trình làm việc với AI

1. Xác định vấn đề. 2. Cung cấp ngữ cảnh (yêu cầu, code, lỗi, tài liệu). 3. AI đề xuất.
4. Tôi đọc, hiểu, chỉnh sửa. 5. Chạy thử và chạy test; chưa đạt thì bổ sung ngữ cảnh và lặp lại.
6. Đạt thì giữ lại.

Trước 02/12/2026, ngữ cảnh ở bước 2 do tôi đưa thủ công qua chat; dự án chưa có cấu hình dành cho AI.

## 3. Bộ cấu hình AI cho dự án

### 3.1 Cấu trúc [ĐỀ XUẤT, trừ file đã ghi rõ]

```
.github/
├── copilot-instructions.md              file chính: Wondera là gì, cấu trúc, lệnh, quy tắc, nhật ký quyết định
├── instructions/                        quy tắc theo thư mục, tự áp dụng khi AI làm việc với file khớp
│   ├── frontend.instructions.md         frontend/src/**
│   ├── backend.instructions.md          backend/**
│   ├── backend-tests.instructions.md    backend/tests/**
│   └── magic-tree.instructions.md       magic-tree-3d-qr/**
├── skills/                              quy trình theo tác vụ, AI nạp khi mô tả khớp yêu cầu
│   ├── credits-and-payments/SKILL.md    credit, thanh toán, webhook
│   ├── add-api-endpoint/SKILL.md        thêm route backend
│   ├── hand-tracking/SKILL.md           cử chỉ tay, One Euro Filter, IK, TouchDriver
│   ├── 3d-assets/SKILL.md               Blender, Draco, bản mobile, mô hình sinh ra
│   └── write-tests/SKILL.md             đề xuất ca test, chờ duyệt, viết, chạy
└── agents/
    └── test-writer.agent.md             agent chuyên viết test
```

Phân vai: file chính trả lời "dự án là gì và quy tắc chung"; `instructions/` trả lời "làm việc ở thư mục này thì
cần nhớ gì"; `skills/` trả lời "làm tác vụ này thì làm theo các bước nào".

### 3.2 Đã làm thật [ĐÃ LÀM, 02/12/2026]: phiên viết test với Copilot Agent

| Bước | Việc đã làm | Bằng chứng |
| --- | --- | --- |
| 1 | Tạo nhánh `ai-test-setup`, không làm trên `main` (push lên `main` sẽ tự triển khai lên AWS) | Thanh trạng thái VS Code |
| 2 | Tạo `.github/copilot-instructions.md` (bản đầu, ngắn) | Tab file ở VS Code |
| 3 | Copilot Chat ở chế độ Agent: yêu cầu đề xuất danh sách ca test cho `auth.js` và `mailer.js`, chờ duyệt | Ảnh chụp "Proposed unit tests for auth and mailer" |
| 4 | Duyệt danh sách, yêu cầu viết `auth.test.js`, `mailer.test.js` và chạy `npm run test:unit` | Ảnh chụp khung chat |
| 5 | Copilot hoàn thành 5 bước trong khoảng 1 phút 4 giây (+272 dòng, -23 dòng) | Ảnh chụp khung chat |
| 6 | Chạy lại `npm run test:unit` | Ảnh chụp terminal |

Kết quả theo ảnh chụp: 7/7 suite, 244/244 test đạt, 0,454 giây. Báo cáo ghi 5 suite và 227 test unit trước đó,
nên có thêm 2 suite và 17 test (17 là hiệu số tôi tự tính). Các test này nằm ở nhánh riêng, **không thuộc con số 1.032 test của báo cáo**.

Prompt đã dùng:

```text
Read backend/middleware/auth.js, backend/utils/mailer.js, backend/jest.config.js
and one existing file in backend/tests/unit.
First, list the test cases you propose and wait for my approval.
Then write unit tests in backend/tests/unit/auth.test.js and mailer.test.js.
Run npm run test:unit and report the real result.
```

Lưu ý: trước đó hai file này có thể đã được chạy gián tiếp qua test tích hợp; việc làm thêm là bổ sung unit test riêng.

### 3.3 Trạng thái từng file

| File | Trạng thái | Ghi chú |
| --- | --- | --- |
| `copilot-instructions.md` bản đầu (ngắn) | ĐÃ LÀM | Dùng trong phiên 02/12 |
| `copilot-instructions.md` bản đầy đủ | ĐỀ XUẤT | Chép đè bản ngắn khi sẵn sàng |
| `instructions/*.instructions.md` | ĐỀ XUẤT | |
| `skills/*/SKILL.md` | ĐỀ XUẤT | |
| `agents/test-writer.agent.md` | ĐỀ XUẤT | |

Chỉ đổi sang [ĐÃ LÀM] sau khi thử và chụp bằng chứng (mục 4).

## 4. Cách kiểm tra từng thành phần có hoạt động

1. Chép thư mục `.github/` vào gốc repo, mở lại VS Code, làm việc trên nhánh `ai-test-setup`.
2. Gõ `/skills` trong khung chat Copilot để xem danh sách skill được nhận.
3. Thử một yêu cầu cho từng skill, ví dụ:
   - "Thêm test cho `backend/utils/paymentHelpers.js`" (kỳ vọng dùng `write-tests`).
   - "Mô tả quy tắc khi tôi thêm tính năng tốn credit" (kỳ vọng dùng `credits-and-payments`).
4. Hỏi "Wondera có những thư mục chính nào?" để xem AI trả lời đúng theo file chính không.
5. Chụp ảnh kết quả; đổi nhãn sang [ĐÃ LÀM] khi chạy được.

Tên thư mục và chuẩn file của Copilot thay đổi theo phiên bản; đối chiếu tài liệu hiện hành:
https://code.visualstudio.com/docs/agent-customization/overview

## 5. Giới hạn và bài học

- Tôi chưa dùng agent tự động điều phối toàn bộ dự án; phần lớn quá trình là chat và gợi ý do tôi điều khiển.
- Bộ cấu hình ở mục 3 là bước chuẩn hóa ở giai đoạn chuẩn bị bảo vệ, không phải thứ đã dùng suốt dự án.
- Yêu cầu AI đề xuất ca test và chờ duyệt trước khi viết giúp tránh test "viết cho đạt".
- [CẦN ĐIỀN: những chỗ tôi đã sửa trong test AI viết; một bài học riêng của tôi]
- [CẦN ĐIỀN: thử phá có chủ đích một điều kiện trong `auth.js` rồi hoàn tác: đã làm hay chưa, kết quả]

## 6. Câu trả lời nhanh nếu thầy hỏi

- **Em dùng AI công cụ nào?** Gemini, GitHub Copilot, Claude; ChatGPT chỉ để hỏi đáp.
- **Em có dùng agent không?** Có thử Copilot ở chế độ Agent để viết test trên nhánh riêng; phần lớn dự án là chat và gợi ý do em điều khiển.
- **Em thiết lập gì cho AI?** File chỉ dẫn chính mô tả dự án và quy tắc, quy tắc theo thư mục, và các skill theo tác vụ (credit và thanh toán, thêm API, cử chỉ tay, tài nguyên 3D, viết test). Em chỉ nói là đã dùng những phần em đã thử và có ảnh chụp.
- **Em đảm bảo code AI viết đúng bằng cách nào?** Đọc, chạy thử, chạy test, và giải thích được các đoạn quan trọng.
- **Có nằm trong báo cáo không?** Không; đây là thử nghiệm bổ sung ở giai đoạn chuẩn bị bảo vệ.
