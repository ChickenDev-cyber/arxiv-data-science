# 1.9 Hạn chế và cơ chế khôi phục tiến độ

## 1. Hạn chế của nguồn dữ liệu và quá trình thu thập

1. **Phụ thuộc dịch vụ bên ngoài.** Discovery và ngày nộp `v1` phụ thuộc arXiv Atom API; metadata phụ thuộc OAI-PMH; references phụ thuộc Semantic Scholar. Lỗi mạng, `HTTP 429`, lỗi máy chủ hoặc phản hồi không đúng cấu trúc có thể làm một tác vụ chuyển sang `partial` hoặc `failed`.
2. **Nguồn references không bảo đảm độ bao phủ đầy đủ.** T4 chỉ thu được những mục Semantic Scholar trả về tại thời điểm truy vấn. Số mục có arXiv ID là tập con của `raw_references`; không nên diễn giải số này thành tổng số trích dẫn của bài báo.
3. **Siêu dữ liệu đa nguồn có thể bị thiếu.** Ở T2 (Mục 1.3), `6 / 25,000` bài thiếu trường bắt buộc (`24,994 / 25,000` bài đầy đủ) và các chuỗi `<authors>` chứa `et al.` hoặc ngoặc không cân bị để trống thay vì suy đoán. Ở T4 (Mục 1.5), ngày nộp `v1` của một trích dẫn chỉ được bổ sung khi arXiv API trả về đúng ID với trường `published` hợp lệ (`465,709 / 466,763` mục đạt đủ 4 trường = `99.77%`).
4. **Hạn chế nguồn TeX/BibTeX (Mục 1.4).** Trong `40,896` phiên bản khai báo, có `2,751` phiên bản (`6.73%`) không có nguồn TeX (PDF-only, DOCX hoặc gói không chứa `.tex`) và `182` phiên bản (`0.45%`) chưa tải/giải nén thành công; mỗi gói nguồn bị giới hạn `200 MiB` khi tải và `1 GiB` sau giải nén. Ngoài ra, quy tắc chỉ giữ `.tex` và `.bib` làm mất tệp `.bbl`, khiến **`3,182` bài báo** chỉ có `.bbl` không còn thư mục tham khảo cho Milestone 2–3.
5. **Chi phí dò tìm và giới hạn phân trang API.** Discovery (Mục 1.2) phải quét tuyến tính tới `99999` với hai dải xuyên ranh giới tháng (`trong`: `83,142` ID; `khang`: `80,870` ID), đồng thời tách truy vấn đơn lẻ khi gặp phản hồi Atom thiếu phân trang hoặc lỗi payload đối với các ID chưa xác định được trạng thái. Ở T4, chế độ đơn lẻ giới hạn tối đa `50` trang mới mỗi lượt trong khi bộ lập lịch S2 vẫn chịu ràng buộc tốc độ và cửa sổ trượt.
6. **Phân mảnh phiên chạy Colab và trạng thái kiểm định (Mục 1.7–1.8).** Do giới hạn thời lượng phiên Google Colab và nhịp chờ API, nhóm cần `167` phiên ở **lần chạy 1** và `148` phiên ở đợt `S2-Batch` (từ `11` đến `51` phiên/thành viên). Trên bộ dữ liệu chốt, `268 / 25,000` bài chưa hoàn tất theo chuẩn nghiệm thu; kiểm tra độ đầy đủ chưa đạt trên 4 thành viên có ghi nhận (và chưa ghi nhận ở `man-nhi`) do tồn tại bài PDF-only/thiếu references; riêng gói bàn giao của `khang` có `1` cảnh báo cấu trúc ở trạng thái điểm phục hồi khi xuất bản.

## 2. Cơ chế phục hồi

Hệ thống quản lý trạng thái từng tác vụ bằng cơ sở dữ liệu quan hệ SQLite kèm khóa ghi an toàn. Khi khôi phục lượt chạy sau gián đoạn, bộ điều phối khôi phục trạng thái và các kết quả đã xác nhận, chỉ thực thi lại những tác vụ còn thiếu hoặc gặp lỗi có thể thử lại:

- **Ở công đoạn Discovery:** lưu kết quả phân loại theo từng lô `100` ID; khi khôi phục lượt chạy chỉ cần truy vấn lại các ID chưa xác minh (`unresolved`).
- **Ở công đoạn References:** lưu checkpoint sau mỗi trang hợp lệ, giữ lại bộ nhớ đệm ngày nộp arXiv (`DateCache`) và lịch chờ API để tiếp tục đúng từ offset kế tiếp, đồng thời báo lỗi ngay nếu checkpoint sai phạm vi thay vì bỏ qua dữ liệu lỗi.

## 3. Cải tiến đã áp dụng và hướng phát triển

- **Đã áp dụng — Truy vấn theo lô Semantic Scholar (`S2 POST batch`):** Thay cho truy vấn đơn lẻ, cơ chế gọi lô (`POST /graph/v1/paper/batch`) giúp giảm thời gian chạy toàn bộ `5,000` bài/người xuống còn **`16.57` – `22.77` giờ** (giảm **`31.69%` – `47.72%`** so với mốc `26.02` – `35.48` giờ ban đầu), tổng `74,323` lượt gọi HTTP và hoàn tất `24,732 / 25,000` bài theo chuẩn nghiệm thu (`98.93%`).
- **Đã áp dụng — Cải tiến cơ chế thử lại và đối soát trạng thái lỗi:** Theo dõi tỷ lệ `unresolved`, `partial`, `failed` theo nguồn qua nhật ký kiểm định HTTP; chỉ thực thi lại các tác vụ có lỗi tạm thời sau thời gian chờ phù hợp, không thử lại lỗi dữ liệu không hợp lệ.
- **Hướng cải tiến tương lai — Dò biên tháng bằng tìm kiếm nhị phân $O(\log K)$:** Với các dải ID xuyên ranh giới tháng (`trong`: `83,142` ID, `832` request Discovery; `khang`: `80,870` ID, `809` request thành công kèm retry), pipeline hiện tại vẫn quét tuyến tính $O(K)$ tới `99999`. Áp dụng tìm kiếm nhị phân $O(\log K)$ để xác định ID cuối tháng trong các phiên bản sau sẽ giảm đáng kể số lượt gọi Atom API.

## 4. Tình trạng xác nhận trên dữ liệu thật (25,000 bài)

Trên bộ dữ liệu Milestone 1 cuối cùng của nhóm:
- **Toàn nhóm (`25,000` bài):** Discovery hoàn tất `179,012` ứng viên $\rightarrow$ `25,000` bài; hoàn thành xử lý theo chuẩn nghiệm thu **`24,732 / 25,000` bài (`98.93%`)**; thu được `40,896` phiên bản khai báo (`37,963` phiên bản tải được TeX, `2,751` không có TeX, `182` chưa xử lý được) và `466,763` arXiv references (`99.77%` đủ metadata).
