---
kernelspec:
  name: python3
  display_name: Python 3
---
# 1.2 Dò tìm danh sách bài báo

## 1. Mục tiêu

Discovery tạo danh sách ID ứng viên theo dải được giao, gửi các ID đến arXiv API để xác minh bài tồn tại và phân loại từng ID thành:

- **Found:** API trả về entry có ID nằm trong batch được yêu cầu.
- **Excluded:** phản hồi Atom hợp lệ và đầy đủ xác nhận ID không xuất hiện trong feed.
- **Unresolved:** chưa đủ bằng chứng để kết luận, thường do lỗi request hoặc phản hồi không đầy đủ.

Việc phân biệt `excluded` và `unresolved` quan trọng: timeout, lỗi mạng hoặc phản hồi hỏng không được xem là bằng chứng một bài không tồn tại.

## 2. Cấu hình dải ID

Năm dải mã arXiv được phân công cho năm thành viên:

| Thành viên | Bắt đầu | Kết thúc |
|---|---:|---:|
| `khang` | 2025-06, ID 20788 | 2025-07, ID 1658 |
| `trong` | 2025-04, ID 17523 | 2025-05, ID 665 |
| `hoang` | 2025-03, ID 6914 | 2025-03, ID 11913 |
| `man-nhi` | 2025-01, ID 12642 | 2025-01, ID 17641 |
| `huynh-nhi` | 2024-09, ID 3594 | 2024-09, ID 8593 |

Các mốc được tính gộp cả hai đầu (`inclusive`). Bộ sinh ID tạo mã theo tháng với phần số thứ tự gồm năm chữ số, ví dụ `2501.12642`. Nếu dải đi qua tháng tiếp theo, hệ thống tăng tháng, quét đến hết `99999` của tháng trước rồi đặt lại số thứ tự từ `00001` cho đến mốc kết thúc đã cấu hình của tháng sau. Không thể suy luận số bài thực tế từ tổng số ID ứng viên vì nhiều ID cuối tháng không tồn tại.

## 3. Quy trình xử lý

:::{figure} ../figures/m1-discovery-flow.svg
:name: fig-m1-discovery-flow
:alt: Sơ đồ quy trình dò tìm và xác minh bài báo T1 Discovery
:width: 100%

Quy trình sinh ID ứng viên, kiểm tra lô qua Atom API và phân loại trạng thái `found` / `excluded` / `unresolved`.
:::

### 3.1. Sinh ID và chia batch

Hệ thống duyệt từng tháng trong cấu hình để sinh danh sách ID ứng viên và chia thành các lô kích thước mặc định `100` ID (giới hạn tối đa cho mỗi truy vấn `id_list` của arXiv API). Khi chạy thử nghiệm giới hạn số lượng ứng viên, kết quả được đánh dấu `partial` kể cả khi mọi ID trong phạm vi thử đã được xác minh.

### 3.2. Gửi request và kiểm tra phản hồi

Hệ thống gửi danh sách ID tới arXiv Atom API và kiểm tra tính hợp lệ của XML, các entry lỗi, ID trả về ngoài danh sách truy vấn và tính đầy đủ của phân trang. Phản hồi HTTP 200 không tự động đồng nghĩa với thành công nếu nội dung Atom feed bị cắt xén hoặc thiếu mục.

Client áp dụng timeout 30 giây, tối đa 3 lần thử cho mỗi request và thời gian chờ tối thiểu 3 giây giữa hai lần gọi. Các lỗi mạng, HTTP 429 và lỗi máy chủ (500, 502, 503, 504) được tự động thử lại, đồng thời tuân thủ thời gian chờ quy định trong header `Retry-After` nếu có.

### 3.3. Xác minh từng ID chưa đủ căn cứ phân loại

Nếu một lô nhiều ID nhận phản hồi XML hợp lệ nhưng thiếu thông tin phân trang đầy đủ hoặc lỗi payload (`invalid_payload`), hệ thống giữ lại các ID đã xác nhận trong lô rồi truy vấn riêng từng ID còn thiếu. Ngược lại, nếu lô gặp lỗi `rate_limited` (HTTP 429), lỗi máy chủ 5xx hoặc lỗi mạng, hệ thống đánh dấu ngay các ID chưa xác định thành `unresolved` để không làm gia tăng lưu lượng request. Một ID chỉ được đưa vào `excluded` khi phản hồi đơn lẻ hợp lệ và đầy đủ nhưng không chứa entry tương ứng.

### 3.4. Lưu điểm phục hồi và tiếp tục thực thi

Kết quả phân loại Discovery được lưu checkpoint theo từng lô. Các lô đã xác minh được tái sử dụng khi khôi phục lượt chạy; chỉ những ID ở trạng thái `unresolved` mới cần truy vấn lại, đồng thời đối chiếu thông tin dải ID và danh sách lô để tránh dùng nhầm dữ liệu của phạm vi khác.

## 4. Trạng thái kết quả

| Điều kiện | Trạng thái | Ý nghĩa |
|---|---|---|
| Duyệt hết dải và không còn ID `unresolved` | `success` | Discovery hoàn tất |
| Bị giới hạn số lượng hoặc còn ID `unresolved` nhưng có kết quả | `partial` | Có dữ liệu nhưng chưa hoàn tất |
| Không xác minh được dữ liệu hữu ích | `failed` | Không có kết quả đủ tin cậy |

Đầu ra lưu danh sách bài tìm thấy (`found`), các ID bị loại (`excluded`), các ID chưa xác minh (`unresolved`) kèm thông tin truy vết nguồn API và số lượng ứng viên đã kiểm tra.

## 5. Lựa chọn nguồn dữ liệu

Hệ thống sử dụng **arXiv Atom API** cho công đoạn Discovery (xác định danh sách ID tồn tại theo lô `id_list`), tách biệt với giao thức **OAI-PMH `arXivRaw`** dùng ở công đoạn Metadata để khai thác toàn bộ lịch sử phiên bản và chi tiết tác giả.

## 6. Dữ liệu và biểu đồ từ kết quả thực nghiệm

Toàn nhóm đã rà soát tổng cộng **179,012 ID ứng viên** để thu được đúng **25,000 bài báo hợp lệ** (`5,000` bài/thành viên). Hai dải bắc ngang ranh giới tháng (`trong`: `2504.17523–2505.00665` quét `83,142` ID; `khang`: `2506.20788–2507.01658` quét `80,870` ID) phải quét cạn tới `99999` của tháng đầu trước khi chuyển tháng mới, trong khi 3 dải nội tháng (`hoang`, `man-nhi`, `huynh-nhi`) quét đúng `5,000` ID.

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m1 = unified.load_json("m1_final_corpus")
owners = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
candidates = [m1["by_owner"][o]["range"]["discovery_candidates"] for o in owners]
found = [m1["by_owner"][o]["papers"] for o in owners]

fig = go.Figure(data=[
    go.Bar(name="ID ứng viên đã quét", x=owners, y=candidates, marker_color="#94a3b8", text=[f"{v:,}" for v in candidates], textposition="outside"),
    go.Bar(name="Bài hợp lệ tìm thấy", x=owners, y=found, marker_color="#2563eb", text=[f"{v:,}" for v in found], textposition="outside"),
])
fig.update_layout(
    title=f"Discovery toàn nhóm: {m1['total_discovery_candidates']:,} ứng viên → {m1['total_papers']:,} bài báo",
    yaxis=dict(
        title="Số lượng ID (thang log)",
        type="log",
        range=[3.0, 5.2],
        tickvals=[1000, 5000, 10000, 50000, 100000],
        ticktext=["1,000", "5,000", "10,000", "50,000", "100,000"],
    ),
    barmode="group",
    template="plotly_white",
)
unified.render_plotly(fig, height=380)
```
