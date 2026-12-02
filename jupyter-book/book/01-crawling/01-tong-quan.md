---
kernelspec:
  name: python3
  display_name: Python 3
---
# 1.1 Tổng quan và kiến trúc pipeline

## 1. Mục tiêu

Milestone 1 xây dựng pipeline thu thập thông tin bài báo arXiv và các dữ liệu liên quan. Theo cấu trúc mã nguồn hiện tại, pipeline gồm bốn công đoạn nghiệp vụ và một lớp điều phối:

1. **Discovery (T1):** tạo ID ứng viên trong dải được giao, xác minh ID bằng arXiv API và tạo danh sách bài tìm được.
2. **Metadata (T2):** lấy tiêu đề, tác giả, ngày nộp lần đầu, lịch sử phiên bản và venue từ OAI-PMH `arXivRaw`.
3. **Sources (T3):** tải gói nguồn của từng phiên bản, nhận diện định dạng, giải nén và lọc các tệp TeX/BibTeX theo quy tắc của module.
4. **References (T4):** lấy danh sách tài liệu tham khảo từ Semantic Scholar, chuẩn hóa ID arXiv và bổ sung ngày nộp từ arXiv API.

T5 không phải một nguồn dữ liệu thứ năm. Đây là lớp điều phối các công đoạn, quản lý tác vụ, trạng thái, điểm phục hồi (`checkpoint`), khôi phục tiến độ và xuất kết quả.

### Phân công vai trò thành viên trong Milestone 1

| Thành viên | Vai trò kỹ thuật chính |
|---|---|
| **Phạm Minh Trọng** (`@ChickenDev-cyber`) | Thiết kế đặc tả cấu trúc dữ liệu liên module, bộ điều phối `runner` (T5), lưu điểm phục hồi/rate-limit liên tục và dò tìm mã bài xuyên ranh giới tháng (T1). |
| **Trịnh Nguyễn Huỳnh Nhi** (`@TrinhNhi3011`) | Phát triển công đoạn Metadata qua OAI-PMH `arXivRaw` (T2), thiết kế kiểm định cấu trúc/độ đầy đủ và ánh xạ lược đồ bảng `papers`, `references`. |
| **Nguyễn Phúc Khang** (`@khang1108`) | Phát triển công đoạn tải gói nguồn toàn văn, nhận diện định dạng, giải nén an toàn và lọc tệp hình ảnh/nhị phân (T3). |
| **Ngô Mẫn Nhi** (`@NhiNgo49`) | Phát triển công đoạn thu thập tham chiếu qua Semantic Scholar, chuẩn hóa mã arXiv và tra cứu ngày nộp `v1` (T4). |
| **Huỳnh Huy Hoàng** (`huynhhuyhoang2006@gmail.com`) | Tổng hợp thống kê 5 chỉ số bắt buộc toàn nhóm và đo lường hiệu năng trên Google Colab CPU. |

## 2. Kiến trúc tổng thể

:::{figure} ../figures/m1-architecture-flow.svg
:name: fig-m1-architecture
:alt: Sơ đồ kiến trúc tổng thể các công đoạn thu thập dữ liệu Milestone 1
:width: 100%

Kiến trúc tổng thể và luồng điều phối các công đoạn T1–T5 trong Milestone 1.
:::

Sơ đồ trên thể hiện quan hệ chức năng giữa các công đoạn: Discovery luôn chạy trước để xác định danh sách bài báo, sau đó tầng điều phối thực thi thu thập Metadata (T2), Sources (T3) và References (T4), kiểm định tính hợp lệ rồi mới ghi nhận vào kho dữ liệu đầu ra.

## 3. Công nghệ và thư viện

| Thành phần | Vai trò trong dự án | Cách sử dụng |
|---|---|---|
| Python 3.10+ | Ngôn ngữ triển khai pipeline | Triển khai toàn bộ pipeline thu thập và chuẩn hóa |
| arXiv Atom API | Xác minh ID ứng viên ở T1; lấy ngày nộp v1 ở T4 | Gửi HTTP request và phân tích Atom XML |
| OAI-PMH `arXivRaw` | Lấy metadata và ngày của từng phiên bản ở T2 | `GetRecord` với `metadataPrefix=arXivRaw` |
| arXiv source endpoint | Tải gói nguồn của từng phiên bản ở T3 | Tải, giải nén và lọc các định dạng mã nguồn được hỗ trợ |
| Semantic Scholar Graph API | Lấy references ở T4 | Phân trang từng bài và truy vấn theo lô `POST /paper/batch` |
| Thư viện chuẩn Python | HTTP, XML, JSON và thao tác tệp | Sử dụng `urllib`, `http.client`, `xml.etree.ElementTree`, `json`, `pathlib` |
| SQLite | Lưu trạng thái và điểm phục hồi | Theo dõi tiến độ và khôi phục khi gián đoạn |

## 4. Cấu trúc các thành phần xử lý

| Thành phần | Trách nhiệm chính |
|---|---|
| Đặc tả cấu trúc dữ liệu dùng chung | Chuẩn hóa cấu trúc kết quả, tác vụ bài báo, phạm vi và số liệu thống kê dùng chung |
| Discovery | Sinh danh sách ID ứng viên, chia lô, xác minh Atom feed |
| Metadata | Đọc OAI-PMH, kiểm tra trường siêu dữ liệu và lịch sử phiên bản |
| Sources | Tải gói nguồn, nhận diện định dạng, giải nén và lọc tệp hình ảnh/nhị phân |
| References | Phân trang hoặc truy vấn lô Semantic Scholar, chuẩn hóa mã arXiv, tra cứu ngày nộp `v1` và khôi phục tiến độ sau gián đoạn |
| Điều phối & Kiểm định | Điều phối các giai đoạn, lưu trạng thái, phục hồi và kiểm tra chất lượng đầu ra |

## 5. Cấu trúc kết quả đầu ra

Mỗi bản ghi kết quả giữa các công đoạn tuân theo một cấu trúc thống nhất gồm:

- **Định danh & phạm vi:** mã lượt chạy, thành viên phụ trách, công đoạn, mã bài báo và phiên bản.
- **Trạng thái xử lý:** phân loại rõ `success` (đầy đủ), `partial` (còn thiếu một phần dữ liệu/trang), `empty` (không có mục hợp lệ sau lọc), `unsupported` (không có mã nguồn TeX), `not_found` hoặc `failed`.
- **Nội dung & truy vết:** dữ liệu thu được, danh sách trường còn thiếu, thông tin lỗi, nguồn gốc dữ liệu và thời gian thực thi.

Các trạng thái được giữ tách biệt thay vì gộp chung: trạng thái `partial` cho biết đã lấy được một phần dữ liệu nhưng vẫn cần bổ sung, còn `empty` ở công đoạn tài liệu tham khảo nghĩa là bài không có trích dẫn arXiv hợp lệ sau chuẩn hóa, không đồng nghĩa với lỗi truy cập.

## 6. Kết quả dữ liệu thật toàn nhóm (25,000 bài báo)

Bảng dưới đây tổng hợp kết quả từ bộ dữ liệu Parquet cuối cùng của Milestone 1 của cả 5 thành viên (**25,000 bài báo** và **40,896 phiên bản** khai báo, trung bình `1.636` phiên bản/bài; `42.64%` bài có $\ge 2$ phiên bản):

| Owner | Dải ID | Số bài | Phiên bản khai báo | Bài có venue | Bài có arXiv refs | Tổng arXiv refs | Refs đủ metadata |
|---|---|---:|---:|---:|---:|---:|---:|
| `hoang` | `2503.06914` – `2503.11913` | 5,000 | 8,384 | 820 (16.40%) | 4,384 (87.68%) | 108,616 | 107,756 (99.21%) |
| `huynh-nhi` | `2409.03594` – `2409.08593` | 5,000 | 8,268 | 960 (19.20%) | 4,306 (86.12%) | 91,161 | 91,031 (99.86%) |
| `khang` | `2506.20788` – `2507.01658` | 5,000 | 7,933 | 767 (15.34%) | 4,325 (86.50%) | 96,537 | 96,537 (100.00%) |
| `man-nhi` | `2501.12642` – `2501.17641` | 5,000 | 8,251 | 918 (18.36%) | 3,538 (70.76%) | 78,635 | 78,635 (100.00%) |
| `trong` | `2504.17523` – `2505.00665` | 5,000 | 8,060 | 819 (16.38%) | 4,325 (86.50%) | 91,814 | 91,750 (99.93%) |
| **Toàn nhóm** | **5 dải** | **25,000** | **40,896** | **4,284 (17.14%)** | **20,878 (83.51%)** | **466,763** | **465,709 (99.77%)** |

*(Lưu ý nguồn dữ liệu: bảng trên và biểu đồ bên trái lấy từ dữ liệu corpus Parquet cuối cùng; biểu đồ bên phải và mục 6.1 lấy từ nhật ký đợt chạy `S2-Batch`, vốn ghi nhận `41,002` phiên bản khai báo và `466,881` trích dẫn arXiv trước khi hợp nhất kho Parquet xuất bản.)*

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go
from plotly.subplots import make_subplots

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m1 = unified.load_json("m1_final_corpus")
m1_batch = unified.load_json("m1_batch_summary")

owners = ["hoang", "huynh-nhi", "khang", "man-nhi", "trong"]
versions = [m1["by_owner"][o]["declared_versions"] for o in owners]
refs_total = [m1["by_owner"][o]["arxiv_references"] for o in owners]
wall_hours = [m1_batch["by_owner"][o]["active_wall_hours"] for o in owners]

fig = make_subplots(
    rows=1, cols=2,
    subplot_titles=("Phiên bản & arXiv refs", "Thời gian S2-Batch (giờ)"),
    horizontal_spacing=0.10,
)
fig.add_trace(go.Bar(name="Phiên bản khai báo", x=owners, y=versions, marker_color="#0ea5e9"), row=1, col=1)
fig.add_trace(go.Bar(name="arXiv references", x=owners, y=refs_total, marker_color="#2563eb"), row=1, col=1)
fig.add_trace(
    go.Bar(name="Active wall (h)", x=owners, y=wall_hours, marker_color="#10b981", text=[f"{h:.2f}h" for h in wall_hours], textposition="outside"),
    row=1, col=2,
)
fig.update_yaxes(range=[0, 27], row=1, col=2)
fig.update_layout(
    title="Tổng hợp kết quả Milestone 1 toàn nhóm (25,000 bài báo)",
    barmode="group",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.22, xanchor="center", x=0.5),
    margin=dict(t=80, b=85, l=50, r=20),
)
unified.render_plotly(fig, height=420)
```

### 6.1. Kết quả đợt chạy cải tiến truy vấn theo lô (`S2-Batch`)

Trên đợt chạy chuẩn hóa toàn nhóm sử dụng truy vấn theo lô tới Semantic Scholar:
- **Thời gian thực thi hoạt động:** `16.57` – `22.77` giờ/thành viên (giảm `31.69%` – `47.72%` so với mốc `26.02` – `35.48` giờ ban đầu).
- **Tổng lượt gọi HTTP được ghi nhận:** `74,323` lượt trên toàn nhóm (`14,470` – `15,109` lượt/người).
- **Tỷ lệ bài đã xử lý xong theo chuẩn nghiệm thu:** `24,732 / 25,000` bài (`98.93%`, dao động `98.76%` – `99.28%` giữa 5 phân dải).
