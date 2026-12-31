# Kế hoạch: Quà tặng người ấy

**Trải nghiệm chính:** bạn tạo một món quà trong vài phút, gồm gương mặt hai người, tên và một lá thư. Bạn gửi link cho người ấy. Người ấy mở link, chơi cùng bạn, và mỗi chặng vượt qua mở thêm một phần quà. Thắng chặng cuối thì lá thư mở ra.

**Hạn:** 18:00 ngày 31/12/2026, giờ Việt Nam. Ngày 31/12 chỉ để thử tổng thể và sửa lỗi.

## Nguyên tắc

- Không có máy chủ và không tốn tiền. Quà nằm trọn trong phần sau dấu `#` của link, phần này trình duyệt không gửi lên máy chủ. Quà lớn hơn thì gửi bằng tệp.
- Ảnh chỉ rời máy khi chính người tạo bấm gửi. Màn hình tạo quà phải nói rõ: ai có link thì xem được ảnh và thư.
- Không có ảnh hay lời nhắn giả. Phần chưa điền thì dùng Kitty, Doggo và ghi rõ là mẫu.
- Mỗi mục chỉ được đánh dấu xong khi cách kiểm tra đi kèm đã đạt.

## Chặng 0: nền vững (xong 28/12)

- [x] Trên điện thoại, nút "Bắt đầu" thấy ngay khi mở game. _Kiểm tra: `npm test`, khung iPhone 13 và khung 320×480._
- [x] Bảng lên cấp hiện ra giữa lúc kéo cần không bị chạm nhầm. _Kiểm tra: `npm test`._
- [x] Kỷ lục mới hiện ngay ở menu. _Kiểm tra: `npm test`._
- [x] Chữ và biểu tượng không phụ thuộc trang khác. _Kiểm tra: `npm test` báo lỗi nếu game tải gì từ trang khác._
- [x] Mỗi PR tự được kiểm tra. _Kiểm tra: mục Checks trên PR._

## Chặng 1: tạo và gửi quà (xong 28/12)

- [x] Từ menu, bấm "Tạo quà", điền tên hai người, chọn ảnh gương mặt, viết thư. _Kiểm tra: làm trọn trên khung điện thoại, không cần hướng dẫn thêm._
- [x] Cắt ảnh thành khuôn tròn, kéo và phóng để lấy đúng gương mặt. _Kiểm tra: ảnh dọc, ảnh ngang và ảnh lớn đều ra đúng khuôn._
- [x] Chơi thử món quà trước khi gửi, rồi quay lại soạn tiếp. _Kiểm tra: `npm test`._
- [x] Gửi bằng nút chia sẻ của điện thoại, hoặc sao chép link. _Kiểm tra: mở link ở một trình duyệt trống thì đúng tên, ảnh và thư._
- [x] Bản đang soạn được giữ lại khi đóng game. _Kiểm tra: tải lại trang vẫn còn._

## Chặng 2: nhận quà và chơi (xong 28/12)

- [x] Mở link thấy ngay phong bì có tên người gửi, và một nút để mở. _Kiểm tra: mở link trên khung điện thoại._
- [x] Hai người chơi mang gương mặt trong quà. _Kiểm tra: chụp màn hình trong trận._
- [x] Trận đấu có đích: vài chặng ngắn, mỗi chặng mở một phần quà, thắng Người Yêu Cũ thì thư mở ra. _Kiểm tra: máy tự chơi từ đầu tới lúc đọc thư._
- [x] Thua thì chơi tiếp từ chặng đang dở, nên ai cũng đọc được thư. _Kiểm tra: để thua ở từng chặng._
- [x] Link hỏng hoặc bị cắt thì báo rõ và chỉ cách xin lại. _Kiểm tra: cắt bớt link rồi mở._

## Chặng 3: chỉn chu (xong 28/12)

- [x] Hướng dẫn ngay trong trận đầu: đi, quét dây, ôm. Mỗi bước chỉ tắt khi hai bạn đã làm được. _Kiểm tra: `npm test`. Người chưa chơi bao giờ có hiểu ngay không thì cần người thật thử._
- [x] Âm thanh và nút tắt tiếng. _Kiểm tra: `npm test`, có tiếng khi quét, ôm, nhặt xu, lên cấp; tắt được và nhớ lựa chọn._
- [x] Đã mở một lần thì chơi được khi mất mạng, và bản mới hiện ngay ở lần mở sau. _Kiểm tra: `npm test`, tắt máy chủ rồi mở lại game trên đường dẫn giống GitHub Pages._

## 29/12: khoảnh khắc đáng nhớ

- [x] Phong bì mở ra khi bấm "Mở quà", lá thư nhô lên rồi mới tới hai nhân vật. _Kiểm tra: `npm test`, chụp màn hình trên khung điện thoại dọc, ngang và máy tính._
- [x] Hạ xong Người Yêu Cũ thì hai nhân vật chạy tới ôm nhau, rồi thư mở. _Kiểm tra: `npm test`._
- [x] Người gửi chọn khung cảnh cho món quà. _Kiểm tra: `npm test`, máy nhận hiện đúng khung cảnh đã chọn, và link cũ vẫn mở được._
- [x] Lưu lá thư thành ảnh để giữ lại. _Kiểm tra: `npm test`. Lưu vào thư viện ảnh trên điện thoại thật thì cần người thật thử._
- [x] Link gửi đi có thẻ xem trước: hình phong bì và dòng "Có một món quà cho bạn". _Kiểm tra: trang trên mạng có đủ thẻ và ảnh. Zalo và Messenger hiện thẻ ra sao thì cần gửi thật._
- [x] Tên dài, thư dài, emoji và máy quá cũ đều có cách hiện rõ ràng. _Kiểm tra: `npm test` cho máy cũ, chụp màn hình cho phần còn lại._

## 30/12: ai cũng chơi tới được lá thư

- [x] Người chơi yếu vẫn tới được lá thư, mà trận đấu vẫn hồi hộp. _Kiểm tra: `npm test` cho cặp đứng yên cả trận. Máy tự chơi với một người đứng yên và với hai người đi lung tung thì thua nhiều nhất một lần._
- [x] Phần tính toán của trận đấu nhẹ trên máy chậm. _Kiểm tra: giảm tốc độ xử lý 6 lần, 99% khung hình tính xong trong 2,3 ms, trong khi 60 hình mỗi giây cho phép 16,7 ms. Tốc độ vẽ hình thì cần điện thoại thật._
- [x] Màn hình ngang của điện thoại và giao diện tối không bị che hay khó đọc. _Kiểm tra: chụp từng màn hình._
- [x] Dùng hai ngón tay để phóng ảnh gương mặt, như trong app ảnh. _Kiểm tra: `npm test`._

## 31/12: thử tổng thể

- [x] Tạo quà có hai ảnh, gửi, mở và chơi đến hết trên bản đang chạy: khung iPhone 13 giao diện sáng, máy tính giao diện tối. _Kết quả: cả hai tới được lá thư sau khoảng 4 phút, thua một lần, không có lỗi nào hiện ra. Hai người chơi do máy điều khiển._
- [x] Chỉ sửa lỗi, không thêm tính năng. _Kết quả: không thấy lỗi mới._
- [x] README đúng với bản hiện tại, có hướng dẫn tạo quà ngắn.

## Đợt 2, từ 31/12: món quà cho cả khi người ấy ở xa

- [x] Mở quà một mình: nhân vật của người gửi tự đi cùng, quét quái và tới ôm khi cần. _Kiểm tra: `npm test`, người nhận đi lung tung vẫn tới được lá thư._
- [x] Chọn dịp tặng: năm mới, sinh nhật, Valentine, kỷ niệm. Phong bì và lời chúc đổi theo. _Kiểm tra: `npm test`, chụp từng phong bì._
- [x] Người gửi đặt tên cho trùm cuối. _Kiểm tra: `npm test`._
- [x] Nhạc nhẹ khi hiện phong bì và khi đọc thư. _Kiểm tra: `npm test`. Nghe hay không thì cần người thật._
- [x] Thử tổng thể trên bản đang chạy. _Kết quả: máy chơi một mình tới lá thư trên khung iPhone 13 (4 phút, thua một lần) và máy tính (3 phút 42 giây, không thua), không có lỗi nào hiện ra._

## Chưa thử được

- Điện thoại thật, Safari thật và hai người thật cùng chơi. Độ mượt, độ khó và độ dễ hiểu mới chỉ được đo bằng máy.
- Gửi link qua Zalo và Messenger thật, gồm cả thẻ xem trước. Hai app này có thể cắt link dài, nên luôn có cách gửi bằng tệp.
- Lưu ảnh lá thư vào thư viện ảnh của điện thoại thật.
- Nghe thử âm thanh bằng tai người.
