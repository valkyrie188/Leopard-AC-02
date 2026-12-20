# Leopard AC-02

Ứng dụng Windows x64 để tùy biến màn hình USB 5,5 inch 960 × 480. Chạy độc lập, không cần bộ phần mềm đi kèm màn hình. Mã nguồn Leopard AC-02 dùng giấy phép MIT.

## Cài trên máy mới

[**Tải bộ cài Windows x64**](https://github.com/valkyrie188/Leopard-AC-02/releases/latest/download/Leopard-AC-02-Setup-x64.exe) · [Bản Portable](https://github.com/valkyrie188/Leopard-AC-02/releases/latest/download/Leopard-AC-02-Portable-x64.zip) · [Tất cả bản phát hành](https://github.com/valkyrie188/Leopard-AC-02/releases)

Tải **Leopard-AC-02-Setup-x64.exe**. Chạy tệp, xác nhận quyền quản trị và chọn **Cài đặt**. Dùng Windows 10 x64 từ 21H2 hoặc Windows 11 x64. Kết nối Internet khi cần tải thành phần còn thiếu. Không cần cài Git, Python hay công cụ lập trình.

| Thành phần | Bộ cài xử lý thế nào |
| --- | --- |
| .NET Framework 4.8 | Kiểm tra phiên bản [có sẵn trong Windows](https://learn.microsoft.com/dotnet/framework/install/on-windows-10). Nếu Windows bị thiếu thành phần hệ thống, cần sửa qua Windows Update. |
| [Microsoft Edge WebView2](https://learn.microsoft.com/microsoft-edge/webview2/concepts/distribution) | Tự cài bằng Evergreen Bootstrapper của Microsoft nếu chưa có bản dùng chung cho máy. |
| [PawnIO 2.2](https://pawnio.eu/) | Tải và cài khi thiếu để đọc cảm biến CPU. Có thể bỏ chọn. |
| [Parsec VDD 0.45](https://support.parsec.app/hc/en-us/articles/32361359271444-VDD-Advanced-Configuration) | Tải và cài khi thiếu để dùng màn hình mở rộng. Khi cài driver mới sẽ thêm 1440 × 720 ở 60 Hz nếu có ô trống. Có thể bỏ chọn. |
| WebView2 SDK, LibreHardwareMonitor và thư viện phụ trợ | Đã kèm trong cả hai gói Windows. |

Hai tùy chọn driver được chọn sẵn trên máy mới. Bộ cài kiểm tra SHA-256 trước khi chạy từng driver. Nếu tải không thành công, hãy kiểm tra mạng hoặc quay lại bỏ chọn tính năng đó. Dùng driver đồ họa do nhà sản xuất GPU cung cấp để đọc dữ liệu NVIDIA. Khởi động lại nếu Windows yêu cầu. Gỡ Leopard AC-02 trong **Cài đặt → Ứng dụng** sẽ giữ các driver dùng chung và mẫu đã lưu.

Bản phát hành cộng đồng chưa có chữ ký số cho ứng dụng và bộ cài. So sánh kết quả `Get-FileHash .\Leopard-AC-02-Setup-x64.exe` với **SHA256SUMS.txt** đi kèm bản phát hành. Chỉ tải từ kho bạn tin cậy.

## Sử dụng

1. Mở Leopard AC-02 từ Start. Nếu dùng bản **Portable**, giải nén toàn bộ ZIP vào một thư mục riêng và cài trước các thành phần cần dùng ở trên.
2. Mở **Leopard AC-02.exe**. Chọn **Thư viện** để xem tất cả 12 mẫu hoặc chọn mẫu ngay dưới khung xem trước. Bấm **Phát lên màn hình**. Chỉ một ứng dụng có thể giữ cổng USB tại một thời điểm.
3. Chọn **Ổ đĩa** để thêm ổ vào bố cục. Kiểu **Thu gọn** mặc định chỉ rộng 174 px ở cỡ 100%, cho biết dung lượng còn trống và một thanh thể hiện tỷ lệ đã dùng. Chọn **Chi tiết** nếu muốn xem cả tổng dung lượng. Kiểu **Tinh thể** dành cho chỉ số CPU, GPU, RAM. Bấm vào một thẻ trên màn hình để đổi ổ, chọn phần trăm, dung lượng còn trống, đã dùng hoặc tổng, chọn đơn vị và đổi kiểu hiển thị.
4. Kéo để di chuyển. Dùng phím mũi tên để chỉnh từng pixel, Shift cùng mũi tên để dịch 10 pixel. Ctrl+Z và Ctrl+Y để hoàn tác và làm lại. Ctrl+S để lưu mẫu. Nút mắt để ẩn, Delete để xóa thành phần.
5. Thu nhỏ để chạy dưới khay hệ thống. Nhấp biểu tượng một lần để mở lại trên màn hình chính. Chạy lại tệp exe cũng khôi phục cửa sổ hiện có. Đóng cửa sổ để ngừng phát và thoát.

## Dùng AC-02 làm màn hình phụ

Chọn nguồn ở góc trên trái khung xem trước, sau đó bấm **Bắt đầu**. Khi chuyển sang nguồn mới, bấm **Bắt đầu** để xác nhận chia sẻ.

- **Màn hình mở rộng** dùng [Parsec VDD 0.45 cho Windows x64](https://builds.parsec.app/vdd/parsec-vdd-0.45.0.0.exe) với quyền quản trị khi cài driver. Dùng Windows 10 21H2 trở lên. Kiểm tra chữ ký Parsec Cloud, Inc. trước khi chạy. Không cần cài ứng dụng truy cập từ xa. Đóng phiên Parsec có màn hình ảo khác trước khi dùng. Kéo cửa sổ sang màn hình thứ hai hoặc chọn cửa sổ, nhấn Windows + Shift + phím mũi tên về phía màn hình phụ. Có thể đổi vị trí trong Cài đặt hiển thị của Windows. App ưu tiên 1440 × 720, rồi 960 × 480 và 1280 × 720 ở 60 Hz nếu driver cung cấp. Để khớp tỷ lệ 2:1 của AC-02, bạn có thể thêm 1440 × 720 ở 60 Hz theo [hướng dẫn cấu hình Parsec](https://support.parsec.app/hc/en-us/articles/32361359271444-VDD-Advanced-Configuration). App không tự thay đổi cấu hình driver. Màn hình ảo sẽ được thu hồi khi dừng chia sẻ.
- **Phản chiếu màn hình** gửi toàn bộ màn hình chính kèm chuột và thông báo. Có thể thu ứng dụng xuống khay. Không hiện bản xem trước lặp lại trong cửa sổ điều khiển.
- **Cửa sổ ứng dụng** chỉ lấy cửa sổ đã chọn qua Windows Graphics Capture. Dùng nút làm mới nếu vừa mở cửa sổ. Không thu nhỏ hoặc đóng cửa sổ nguồn khi đang chia sẻ. Nội dung được bảo vệ có thể hiện màu đen. Windows có thể viền vàng cửa sổ đang được chụp.
- **Dừng chia sẻ**, **Về bố cục** hoặc nhấp chuột phải biểu tượng khay và chọn **Về bố cục cảm biến** để quay lại thiết kế cũ. Không tự chia sẻ khi đăng nhập. Khi khóa phiên Windows, ứng dụng dừng chia sẻ. Không lưu ảnh màn hình vào mẫu hoặc tệp nhật ký. Nếu USB bị rút, hình cuối cùng có thể còn trên thiết bị.
- Trong **Thiết bị → Khung hình**, chọn **Phủ kín, không cắt** cho màn hình mở rộng hoặc phản chiếu. Ảnh 2:1 lấp đầy 960 × 480 mà giữ đúng tỷ lệ. Ảnh 16:9 sẽ giãn ngang nhẹ. **Giữ đúng tỷ lệ** có thể để lại viền đen. Chế độ cửa sổ luôn giữ tỷ lệ.
- **Giảm rung khi chia sẻ** được bật mặc định, giới hạn mức gửi ở 20 FPS, giãn các lần ghi liên tiếp và giữ khung hình tĩnh nếu nội dung không đổi. Khi cần ưu tiên chuyển động, tắt tùy chọn này để dùng tới 30 FPS. Tần số quét của Windows độc lập với tốc độ gửi qua USB. Phù hợp theo dõi thông tin, có độ trễ với video và trò chơi. Không truyền âm thanh.
- Kiểm thử tùy chọn bằng `tests\projection.ps1` trong phiên Windows có một màn hình vật lý và Parsec VDD. Bài thử dùng cửa sổ màu, đọc khung hình trong bộ nhớ và tạm thời mở rộng desktop.

## Khởi động cùng Windows

- Trong **Thiết bị → Khởi động**, bật **Khởi động cùng Windows**. Bạn cũng có thể bật hoặc tắt bằng menu chuột phải của biểu tượng khay. Thiết lập này dành cho tài khoản Windows hiện tại.
- Khi đăng nhập, ứng dụng chạy ẩn, chờ USB và tự phát bố cục gần nhất. Nhấp biểu tượng khay hoặc chạy lại tệp exe để mở trình chỉnh sửa. Nút thu nhỏ đưa cửa sổ về khay. Nút X hoặc **Dừng phát và thoát** kết thúc phiên nhưng giữ cấu hình cho lần đăng nhập sau.
- **Bật cảm biến CPU khi đăng nhập** là tùy chọn riêng. Mặc định tắt để tránh lời nhắc quyền quản trị. Nếu bật, Windows hỏi quyền khi bố cục có hiển thị nhiệt độ hoặc xung CPU. Từ chối quyền không ngăn việc phát các chỉ số khác.
- Chế độ đăng nhập dùng `"Leopard AC-02.exe" --tray --live` trong mục Run của tài khoản hiện tại. Tắt khởi động cùng Windows trước khi di chuyển app, sau đó bật lại từ vị trí mới. Giữ nguyên thư mục ứng dụng và hồ sơ OpenPanel cũ để dùng lại bố cục.

## Thêm và chia sẻ mẫu

- Mở **Thư viện** để tìm theo tên có hoặc không có dấu, lọc **Có sẵn** hoặc **Đã lưu** và chọn mẫu. Bảy mẫu mới gồm Đường đua, Sakura, Viễn tinh, Trạm lệnh, Công xưởng, Cực quang và Địa hình. Lăn chuột trên hàng mẫu để cuộn ngang.
- Chọn **Mẫu trống** để bắt đầu từ nền trơn. Thêm thành phần, đổi nền rồi nhấn Ctrl+S để lưu. Ctrl+Z quay lại bố cục trước.
- **Xuất mẫu** lưu bố cục đang chỉnh sửa vào tệp .openpanel. Nếu đang dùng ảnh hoặc video làm nền, tệp sẽ chứa cả nội dung đó. Hãy kiểm tra chữ, ký tự ổ đĩa và nội dung nền trước khi chia sẻ. Tệp không chứa chỉ số cảm biến hiện thời, đường dẫn gốc hay thông tin cổng USB.
- Thư mục **examples** có ba mẫu nhập thử, gồm Mạch đêm, Sóng nhiệt và Ánh trăng. Mạch đêm mặc định chọn ổ C. Bạn có thể đổi ổ sau khi nhập.
- Từ phiên bản 1.4, cách khởi chạy `& '.\Leopard AC-02.exe' --live '--import=C:\Templates\demo.openpanel'` hỗ trợ nhập và áp dụng một mẫu cục bộ khi app chưa chạy. Bản nháp chưa lưu được thêm vào Đã lưu trước khi chuyển mẫu. Nếu app đang mở, dùng nút Nhập mẫu trong thư viện. Mẫu có kiểu Thu gọn hoặc Tinh thể cần bản 1.4 trở lên.
- **Nhập mẫu** cho phép chọn nhiều tệp .openpanel hoặc JSON đúng định dạng OpenPanel phiên bản 1. Tên trùng sẽ có hậu tố (2), (3)… Mở **Đã lưu** rồi chọn mẫu vừa nhập để áp dụng. Ổ đĩa vắng mặt sẽ hiển thị ngoại tuyến cho tới khi bạn chọn lại ổ phù hợp.
- Mẫu không có ảnh hoặc video là JSON UTF-8 chứa format bằng OpenPanel, version bằng 1 và layout. Mẫu mang theo nền bắt đầu bằng OPL1, tiếp theo là độ dài JSON 32-bit little-endian, JSON UTF-8 và nội dung tệp nền. Mỗi mẫu hỗ trợ tối đa 128 thành phần khi nhập hoặc xuất. Các định dạng mẫu độc quyền khác chưa được hỗ trợ.

## Cảm biến

- Mẫu **Lưu trữ** hiển thị thanh ổ đĩa và bốn chỉ số mới. Trong **Bố cục → Ổ đĩa / Thanh cuộn**, chọn **Tất cả ổ đĩa** để tự cập nhật các ổ đang kết nối. Khi các thẻ vừa khung, hàng đứng yên. Khi không đủ chỗ, hàng tự cuộn ngang lặp lại. Chọn hàng để chỉnh chiều rộng, tốc độ (px/s), cỡ thẻ, đơn vị và chỉ số. Các thẻ ổ lẻ vẫn gắn với ký tự ổ trên Windows. Có thể thêm nhiều thẻ cho cùng ổ. Khi cần thêm thẻ riêng cho ổ mới, dùng **Ổ đĩa / Thanh cuộn**. Ký tự bị gán lại sẽ trỏ tới ổ mới.
- Windows cung cấp dung lượng phân vùng HDD, SSD và ổ rời sẵn sàng. Không gộp các phân vùng thành ổ vật lý. Không quét nội dung tệp hay ổ mạng. Dữ liệu cập nhật mỗi 5 giây. Thanh hoặc vòng tròn luôn cho biết phần đã dùng. Từ 90% trở lên, thanh chuyển sang màu cam. Ổ không sẵn sàng hiện “Ngoại tuyến”.
- Tự động dùng GiB hoặc TiB theo hệ nhị phân. GB và TB theo hệ thập phân cũng có thể chọn thủ công.
- Dùng **Bố cục → Thêm** để chọn **Xung CPU**, **Xung GPU**, **Xung RAM** hoặc **VRAM đã dùng**. Chọn thành phần để đổi đơn vị, kiểu và cỡ hiển thị. Mẫu lưu với các thành phần mới và thanh cuộn cần bản 1.5 trở lên.
- **Xung CPU** là xung trung bình các nhân, đọc qua cùng bộ cảm biến với nhiệt độ. **Xung GPU** là xung đồ họa NVIDIA. Cả hai hỗ trợ MHz và GHz. **VRAM đã dùng** là dung lượng toàn GPU, chọn GiB, MiB hoặc tỷ lệ trên tổng VRAM. Các thông số GPU lấy từ NVML. Nếu chọn kiểu có thanh hoặc vòng, thang tham chiếu xung CPU, GPU và tốc độ RAM lần lượt là 6000 MHz, 3500 MHz và 8000 MT/s.
- **Xung RAM** mặc định hiển thị tốc độ truyền đã cấu hình (MT/s) do Windows báo khi khởi động app. Với DDR, tùy chọn MHz ước tính xung bằng một nửa tốc độ truyền. Đây là thông số cấu hình. Nếu Windows không cung cấp hoặc báo các thanh RAM khác tốc độ, app hiện dấu gạch ngang.
- **Nhiệt độ CPU** dùng [LibreHardwareMonitor 0.9.6](https://github.com/LibreHardwareMonitor/LibreHardwareMonitor/releases/tag/v0.9.6). Trên máy chưa có [PawnIO](https://pawnio.eu/), hãy dùng bản chính thức có chữ ký nếu cần tính năng này. Bộ cài Windows hỗ trợ tự cài PawnIO. Nút **Nhiệt độ CPU** mở bộ đọc riêng Leopard AC-02.Cpu.exe với quyền quản trị. Nếu từ chối, phần chỉnh sửa, ổ đĩa và phát USB vẫn hoạt động. Dấu gạch ngang là chưa có số đo. Tắt bộ đọc trong **Thiết bị** hoặc thoát ứng dụng.
- Chạy `"Leopard AC-02.exe" --live --cpu` để tự phát và bật nhiệt độ CPU. Windows vẫn hỏi cấp quyền cho bộ đọc. Chạy `"Leopard AC-02.exe" --live` nếu chỉ muốn phát. Chế độ này ghi vài dòng kiểm tra vào `%LOCALAPPDATA%\OpenPanel\live.log`.

## Bố cục và dữ liệu

Trong **Bố cục → Thành phần**, các mục cùng loại được gom vào menu con khi có từ hai mục trở lên. Bấm tên nhóm để mở hoặc thu gọn. Con số bên cạnh là số thành phần trong nhóm, gồm cả những mục đang ẩn. Chọn trực tiếp trên hình xem trước để mở đúng nhóm. Nút con mắt chỉ ẩn hoặc hiện dòng tương ứng trên màn hình. Thu gọn menu không làm thay đổi hình đang phát.

Chọn ảnh PNG, JPG, GIF, WebP hoặc video MP4 H.264, WebM ở tab **Nền**. Video phát lặp, tắt tiếng. Xuất PNG 960 × 480 để lưu ảnh tĩnh. Mẫu, bản nháp và bản sao tệp nền nằm trong hồ sơ WebView2 tại %LOCALAPPDATA%\OpenPanel\Profile. Dùng thư mục app cố định. Ứng dụng không tải các tệp này lên mạng. Không tự nhập dữ liệu từ ứng dụng khác.

Tùy chọn dòng lệnh `--live --extend` mở màn hình phụ ở lần kết nối đầu của phiên. Thêm `--fps=20` để đặt và lưu tốc độ gửi. Các tùy chọn này không được thêm vào lệnh khởi động Windows mặc định.

## Phần cứng

Nhận diện USB VID 33C3 và PID 7788. Xác nhận model TXW818-ST7701S-5.5inch-hor, độ phân giải 960 × 480 và firmware 2.7 trước khi phát JPEG. Chỉ hỗ trợ một màn hình phù hợp cùng lúc. Trong **Thiết bị → Tốc độ gửi**, chọn 2, 5, 10, 15, 20, 24 hoặc 30 FPS. Bộ đếm USB dưới bản xem trước cho biết số khung hình mới ghi thành công mỗi giây và mức mục tiêu. Số đo lấy trung bình trong khoảng 2 giây, không tính các lần gửi lại để giữ kết nối. Thiết bị không báo số khung đã hiển thị. Khi USB bận, app giữ khung mới nhất và bỏ khung chờ cũ để giảm trễ. Chọn mức thấp hơn nếu hình nhiều chi tiết hoặc máy đang bận. Chọn 0° hoặc 180° trong **Thiết bị**. Phát trực tiếp từ PC, không ghi flash hoặc thay firmware.

## Biên dịch và kiểm thử

Mở PowerShell 7 ở thư mục gốc dự án trên Windows x64 có .NET Framework 4.8 và WebView2 Runtime.

```powershell
.\build.ps1
.\tests\run.ps1
& '.\dist\Leopard AC-02.exe'
```

Lần build đầu tải các tệp phụ thuộc từ GitHub và NuGet vào .cache, kiểm tra SHA-256 và tạo thư mục dist. Không cần Microsoft Office, Visual Studio hoặc SDK .NET mới. Các lần sau có thể build từ cache. Kiểm thử chạy ở hồ sơ riêng, không mở cổng USB hay yêu cầu quyền đọc CPU. Kiểm tra gói lệnh, JPEG, chọn ổ, ổ ngoại tuyến, bố cục, lưu mẫu, PNG, GIF, MP4 và WebM. Dùng `tests\sensor.ps1` để kiểm tra riêng ba số đo nhiệt độ với UAC.

## Tạo bộ cài

Chạy `.\installer\build.ps1 -TestInstall` trong PowerShell 7. Lệnh tạo bản dựng mới trong **.cache**, tải Inno Setup 7.1.1 portable, kiểm tra chữ ký Microsoft của WebView2 Bootstrapper, rồi tạo bộ cài x64, ZIP portable và **SHA256SUMS.txt** trong **release**. Inno Setup có [điều khoản riêng](https://jrsoftware.org/isinfo.php) cho việc sử dụng thương mại. Thử nghiệm dùng thư mục tạm, không thực thi trình cài driver. Kiểm tra cài đặt đầy đủ trên máy ảo Windows sạch trước khi triển khai hàng loạt.

## Phát triển

- src/ProjectionController.cs điều khiển nguồn. src/Projector.cs thu hình và nén JPEG. src/WindowCapture.cs dùng Windows Graphics Capture. src/VirtualScreen.cs quản lý màn hình Parsec VDD.
- src/Panel.cs quản lý USB và giới hạn 50 KiB mỗi khung hình.
- src/Volumes.cs đọc dung lượng trên luồng nền. src/Sensors.cs đọc chỉ số hệ thống.
- src/reader/Reader.cs chỉ chạy cho CPU. src/Temperature.cs nhận kết quả qua vùng nhớ chia sẻ với thời hạn 5 giây.
- src/ui chứa trình chỉnh sửa, mẫu, bộ vẽ Canvas và bản xem trước.
- Xem [LICENSE](LICENSE) và [THIRD-PARTY.md](THIRD-PARTY.md) trước khi phân phối. Chỉ đưa mã nguồn lên GitHub. Không đưa cache, hồ sơ cá nhân, log, bản dựng hoặc kết quả thử lên kho mã.
