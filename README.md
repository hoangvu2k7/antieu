# Finio — Tài chính trong tầm tay

Ứng dụng web quản lý chi tiêu cá nhân bằng tiếng Việt, xây dựng với React 19, TypeScript, Vite, Recharts và Lucide. Giao diện sáng/tối, thích ứng với điện thoại, máy tính bảng và máy tính.

## Chạy ứng dụng

Yêu cầu Node.js 22.18+ hoặc Node.js 24+.

```sh
npm install
npm run dev
```

Mở URL được Vite hiển thị trong terminal (mặc định http://localhost:5173).

```sh
npm test        # Kiểm thử tính toán tài chính, CSV, lưu trữ và sao lưu
npm run build  # Kiểm tra TypeScript và tạo bản production trong dist/
npm run preview
```

## Đưa lên GitHub Pages

Dự án có sẵn workflow `.github/workflows/deploy-pages.yml`. Bạn không cần máy chủ riêng.

1. Tạo repository GitHub và đưa mã nguồn lên nhánh `main`, bao gồm thư mục `.github` và `package-lock.json`. Không đưa `node_modules`, dữ liệu sao lưu cá nhân hoặc tệp `.env` lên repository.
2. Trong repository, vào **Settings → Pages → Build and deployment → Source**, chọn **GitHub Actions**.
3. Vào **Actions → Deploy Finio to GitHub Pages → Run workflow**, chọn nhánh `main`. Các lần đẩy mã lên `main` tiếp theo tự triển khai lại.
4. Sau khi workflow thành công, mở đường dẫn trong trang **Settings → Pages** hoặc mục deployment `github-pages`.

Workflow tự cài thư viện, chạy kiểm thử, build và triển khai thư mục `dist`. Đường dẫn tài nguyên được lấy từ cấu hình Pages, hỗ trợ cả repository con, website `username.github.io` và tên miền tùy chỉnh đã thiết lập trong GitHub Pages. Điều hướng dùng hash nên tải lại từng trang không cần cấu hình chuyển hướng.

Dữ liệu trên localhost không tự chuyển sang website đã xuất bản. Hãy tải bản sao lưu JSON trên localhost rồi phục hồi trên website mới. Mỗi trình duyệt/thiết bị vẫn có dữ liệu riêng; đưa website lên GitHub Pages không bổ sung đồng bộ đám mây.

## Tính năng

- Tổng quan số dư, thu nhập, chi tiêu, tích lũy, dòng tiền 6 tháng và chi tiêu theo danh mục.
- Thêm, sửa, xóa giao dịch; tìm kiếm, lọc theo loại, danh mục, tài khoản, tháng hoặc mọi thời gian; phân trang.
- Quản lý tài khoản ngân hàng, ví điện tử và tiền mặt. Số dư được tính từ số dư ban đầu cùng các giao dịch.
- Ngân sách định kỳ theo danh mục, tiến độ và cảnh báo trong ứng dụng khi dùng từ 80% hạn mức.
- Mục tiêu tiết kiệm với ngày hoàn thành, số tiền đã dành riêng và tiến độ.
- Báo cáo thu chi, tỷ lệ tiết kiệm, trung bình mỗi khoản chi và danh mục chi nhiều nhất.
- Xuất/nhập CSV có BOM UTF-8, hỗ trợ ghi chú có dấu phẩy, dấu ngoặc kép và nhiều dòng.
- Sao lưu/khôi phục toàn bộ dữ liệu bằng JSON, bao gồm tài khoản, giao dịch, ngân sách, mục tiêu và cài đặt.
- Tùy chỉnh tên hiển thị, giao diện sáng/tối, thông báo ngân sách; phím tắt Ctrl/Cmd + K để tìm kiếm.
- Hộp thoại hỗ trợ bàn phím, giữ tiêu điểm trong hộp thoại và đóng bằng Escape.

## Bắt đầu sử dụng

Ứng dụng lần đầu có dữ liệu mẫu 6 tháng với hồ sơ Minh Anh. Bạn có thể đổi tên trong **Cài đặt**. Để ghi chép số liệu thật, chọn **Cài đặt → Xóa dữ liệu**, sau đó tạo tài khoản với số dư ban đầu và thêm các khoản thu chi.

Số tiền sử dụng VND nguyên. Ngân sách áp dụng lặp lại mỗi tháng. Chọn tháng để xem thu chi, ngân sách và báo cáo tương ứng. Tổng số dư tài khoản là số dư hiện tại của toàn bộ giao dịch đã ghi nhận, độc lập với tháng đang chọn.

Tích lũy mục tiêu là số tiền bạn tự khai báo đã dành riêng; thao tác này không tự tạo giao dịch hoặc trừ tiền khỏi tài khoản.

## Dữ liệu và giới hạn

Dữ liệu lưu trong `localStorage` của trình duyệt với khóa `finio-personal-finance-v1`. Ứng dụng hiện chạy trên thiết bị, không có máy chủ, đăng nhập, đồng bộ đám mây hoặc liên kết ngân hàng. Xóa dữ liệu trình duyệt sẽ xóa dữ liệu ứng dụng; nên tải bản sao lưu JSON định kỳ. Google Fonts được tải từ CDN; khi không có kết nối ứng dụng dùng phông sans-serif của thiết bị.

CSV dùng để trao đổi **giao dịch**, không chứa số dư ban đầu, ngân sách hay mục tiêu. Nhập CSV cần tài khoản với ID tương ứng đã tồn tại; tệp xuất của Finio cung cấp các cột `id,type,amount,category,note,date,accountId,accountName`. Giao dịch nhập có ID đã tồn tại sẽ cập nhật giao dịch đó. Dùng bản sao lưu JSON khi chuyển sang trình duyệt/thiết bị khác hoặc khôi phục đầy đủ.

Khôi phục JSON thay thế dữ liệu hiện tại và cần xác nhận trong ứng dụng. Tài khoản có giao dịch không thể bị xóa trước khi chuyển hoặc xóa các giao dịch liên quan.
