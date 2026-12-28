# Kế hoạch: Quà tặng người ấy

**Trải nghiệm chính:** bạn tạo một món quà trong vài phút, gồm gương mặt hai người, tên và một lá thư. Bạn gửi link cho người ấy. Người ấy mở link, chơi cùng bạn, và mỗi chặng vượt qua mở thêm một phần quà. Thắng chặng cuối thì lá thư mở ra.

**Hạn:** chưa có. Khi có hạn, mỗi chặng bên dưới được gắn ngày, và ngày cuối chỉ để thử tổng thể và sửa lỗi.

## Nguyên tắc

- Không có máy chủ và không tốn tiền. Quà nằm trọn trong phần sau dấu `#` của link, phần này trình duyệt không gửi lên máy chủ. Quà lớn hơn thì gửi bằng tệp.
- Ảnh chỉ rời máy khi chính người tạo bấm gửi. Màn hình tạo quà phải nói rõ: ai có link thì xem được ảnh và thư.
- Không có ảnh hay lời nhắn giả. Phần chưa điền thì dùng Kitty, Doggo và ghi rõ là mẫu.
- Mỗi mục chỉ được đánh dấu xong khi cách kiểm tra đi kèm đã đạt.

## Chặng 0: nền vững

- [x] Trên điện thoại, nút "Bắt đầu" thấy ngay khi mở game. *Kiểm tra: `npm test`, khung iPhone 13 và khung 320×480.*
- [x] Bảng lên cấp hiện ra giữa lúc kéo cần không bị chạm nhầm. *Kiểm tra: `npm test`.*
- [x] Kỷ lục mới hiện ngay ở menu. *Kiểm tra: `npm test`.*
- [x] Chữ và biểu tượng không phụ thuộc trang khác. *Kiểm tra: `npm test` báo lỗi nếu game tải gì từ trang khác.*
- [x] Mỗi PR tự được kiểm tra. *Kiểm tra: mục Checks trên PR.*

## Chặng 1: tạo và gửi quà

- [ ] Từ menu, bấm "Tạo quà", điền tên hai người, chọn ảnh gương mặt, viết thư. *Kiểm tra: làm trọn trên khung điện thoại, không cần hướng dẫn thêm.*
- [ ] Cắt ảnh thành khuôn tròn, kéo và phóng để lấy đúng gương mặt. *Kiểm tra: ảnh dọc, ảnh ngang và ảnh lớn đều ra đúng khuôn.*
- [ ] Xem trước quà như người nhận sẽ thấy. *Kiểm tra: bản xem trước giống bản mở từ link.*
- [ ] Gửi bằng nút chia sẻ của điện thoại, hoặc sao chép link. *Kiểm tra: mở link ở một trình duyệt trống thì đúng tên, ảnh và thư.*
- [ ] Bản đang soạn được giữ lại khi đóng game. *Kiểm tra: tải lại trang vẫn còn.*

## Chặng 2: nhận quà và chơi

- [ ] Mở link thấy ngay phong bì có tên người gửi, và một nút để mở. *Kiểm tra: mở link trên khung điện thoại.*
- [ ] Hai người chơi mang gương mặt trong quà. *Kiểm tra: chụp màn hình trong trận.*
- [ ] Trận đấu có đích: vài chặng ngắn, mỗi chặng mở một phần quà, thắng Người Yêu Cũ thì thư mở ra. *Kiểm tra: máy tự chơi từ đầu tới lúc đọc thư.*
- [ ] Thua thì chơi tiếp từ chặng đang dở, nên ai cũng đọc được thư. *Kiểm tra: để thua ở từng chặng.*
- [ ] Link hỏng hoặc bị cắt thì báo rõ và chỉ cách xin lại. *Kiểm tra: cắt bớt link rồi mở.*

## Chặng 3: chỉn chu

- [ ] Hướng dẫn ngay trong trận đầu: đi, quét dây, ôm. *Kiểm tra: người chưa chơi biết làm ba việc này trong phút đầu.*
- [x] Âm thanh và nút tắt tiếng. *Kiểm tra: `npm test`, có tiếng khi quét, ôm, nhặt xu, lên cấp; tắt được và nhớ lựa chọn.*
- [x] Đã mở một lần thì chơi được khi mất mạng, và bản mới hiện ngay ở lần mở sau. *Kiểm tra: `npm test`, tắt máy chủ rồi mở lại game trên đường dẫn giống GitHub Pages.*

## Ngày cuối: thử tổng thể

- [ ] Tạo quà, gửi, mở và chơi đến hết trên máy tính và khung điện thoại, giao diện sáng và tối.
- [ ] Chỉ sửa lỗi, không thêm tính năng.
- [ ] Cập nhật README và viết hướng dẫn trải nghiệm ngắn.

## Chưa thử được

- Điện thoại thật và hai người thật cùng chơi.
- Gửi link qua Zalo và Messenger thật. Hai app này có thể cắt link dài, nên quà cần nhỏ và luôn có cách gửi bằng tệp.
