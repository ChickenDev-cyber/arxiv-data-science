---
kernelspec:
  name: python3
  display_name: Python 3
---

# 1.8 Benchmark (Colab CPU)

Mục này trình bày kết quả đo lường thời gian thực thi (wall time) và mức tiêu thụ tài nguyên phần cứng (CPU, RAM, dung lượng đĩa) của pipeline thu thập dữ liệu (Milestone 1) trên **Google Colab CPU runtime**.

Nội dung chính đối chiếu thời gian chạy và mức dùng tài nguyên giữa **lần chạy 1** (truy vấn đơn lẻ) và **đợt chạy theo lô S2-Batch**.

---

## 1. Môi trường và phương pháp đo

Toàn bộ các phiên chạy đều thực hiện trên máy ảo Google Colab tiêu chuẩn ở chế độ CPU thuần (không dùng GPU/TPU):

| Tiêu chí | Cấu hình đo đạc thực tế |
|:---|:---|
| **Hệ điều hành** | Linux kernel 6.6.159+ (Ubuntu 22.04 LTS x86_64) |
| **Vi xử lý (CPU)** | Intel(R) Xeon(R) CPU @ 2.20GHz — **2 vCPU** |
| **Dung lượng RAM hệ thống** | **12.67 GiB** (`13,605,818,368 bytes`) |
| **Môi trường Python** | CPython 3.13.18 (x86_64) |
| **Cách đo RAM** | Giám sát RSS toàn bộ cây tiến trình qua `psutil.Process.memory_info().rss` |
| **Quản lý trạng thái chạy tiếp** | Lưu trạng thái SQLite kết hợp checkpoint resume giữa các phiên Colab |
| **Cách tính Wall Time** | Tính tổng thời gian chạy thực tế của từng thành viên độc lập, không cộng dồn thời gian chạy song song giữa các máy ảo |

---

## 2. So sánh hiệu năng: Lần chạy 1 vs Đợt S2-Batch

Ở **lần chạy 1**, việc truy vấn trích dẫn qua Semantic Scholar Graph API gửi từng request GET riêng lẻ dễ gặp giới hạn tần suất (HTTP 429), khiến thời gian chạy mỗi phân dải kéo dài từ **26.02h đến 35.48h** qua `167` phiên.

Ở đợt chạy **S2-Batch**, nhóm điều chỉnh luồng xử lý theo 3 hướng:
1. Gom truy vấn Semantic Scholar thành các mẻ POST batch (tối đa `100` bài/lô theo cấu hình chạy thực tế của nhóm).
2. Truy vấn ngày nộp qua arXiv API theo lô `100` ID/request.
3. Lưu bộ đệm cục bộ để tránh đọc/ghi lặp lại không cần thiết.

Nhờ đó, thời gian chạy mỗi dải giảm xuống còn **16.57h – 22.77h**, tiết kiệm **31.69% – 47.72%** thời gian (hệ số tăng tốc **1.46x – 1.91x**), hoàn tất **24,732 / 25,000 bài** (`98.93%`).

### A. Bảng đối chiếu chi tiết theo thành viên

| Thành viên | Phiên chạy (Lần 1 $\to$ Batch) | Wall Time Lần 1 (h) | Wall Time S2-Batch (h) | Giảm thời gian | Tăng tốc (Speedup) | Số request HTTP Audit (Batch) | Số bài hoàn thành (Batch) |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Huỳnh Nhi** (`huynh-nhi`) | 35 $\to$ 14 phiên | 35.48 h | **18.55 h** | **-47.72%** | **1.91x** | 14,470 calls | 4,964 (99.28%) |
| **Mẫn Nhi** (`man-nhi`) | 39 $\to$ 51 phiên | 34.09 h | **20.71 h** | **-39.24%** | **1.65x** | 14,950 calls | 4,951 (99.02%) |
| **Hoàng** (`hoang`) | 26 $\to$ 28 phiên | 33.33 h | **22.77 h** | **-31.69%** | **1.46x** | 14,875 calls | 4,938 (98.76%) |
| **Minh Trọng** (`trong`) | 40 $\to$ 11 phiên | 29.09 h | **16.69 h** | **-42.62%** | **1.74x** | 14,919 calls | 4,941 (98.82%) |
| **Phúc Khang** (`khang`) | 27 $\to$ 44 phiên | 26.02 h | **16.57 h** | **-36.31%** | **1.57x** | 15,109 calls | 4,938 (98.76%) |
| **TOÀN NHÓM** | **167 $\to$ 148 phiên** | **26.02h – 35.48h** | **16.57h – 22.77h** | **-31.69% đến -47.72%** | **1.46x – 1.91x** | **74,323 calls** | **24,732 (98.93%)** |

*(Ghi chú: Số liệu HTTP Audit ghi nhận trong đợt chạy S2-Batch, bao gồm mã HTTP 200, 429 và các lần thử lại có kiểm soát.)*

---

## 3. Trực quan hóa so sánh thời gian thực thi

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

b6 = unified.load_json("m1_baseline_nov06")
bs = unified.load_json("m1_batch_summary")

owners = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
names = ["Huỳnh Nhi", "Mẫn Nhi", "Hoàng", "Minh Trọng", "Phúc Khang"]

nov06_hours = []
batch_hours = []
speedups = []
reductions = []

for o in owners:
    b = b6["by_owner"][o]
    vs = b["vs_s2_batch"]
    nov06_hours.append(round(b["runner_wall_sum_hours"], 2))
    batch_hours.append(round(vs["batch_active_wall_hours"], 2))
    speedups.append(round(vs["speedup_factor"], 2))
    reductions.append(round(vs["wall_time_reduction_pct"], 1))

fig_bench = go.Figure(data=[
    go.Bar(
        name="Lần chạy 1",
        x=names,
        y=nov06_hours,
        text=[f"{h}h" for h in nov06_hours],
        textposition="auto",
        marker_color="#636EFA"
    ),
    go.Bar(
        name="Đợt S2-Batch",
        x=names,
        y=batch_hours,
        text=[f"{h}h<br>(-{r}%)" for h, r in zip(batch_hours, reductions)],
        textposition="auto",
        marker_color="#00CC96"
    )
])

fig_bench.update_layout(
    barmode="group",
    title="<b>Đối chiếu thời gian thực thi (Wall Hours) giữa Lần chạy 1 và Đợt S2-Batch</b>",
    xaxis_title="Thành viên phụ trách",
    yaxis_title="Thời gian thực thi (Giờ)",
    template="plotly_white",
    height=420,
    margin=dict(t=95),
    legend=dict(orientation="h", yanchor="bottom", y=1.05, xanchor="right", x=1)
)

unified.render_plotly(fig_bench, height=420)
```

---

## 4. Mức tiêu thụ tài nguyên phần cứng

Số liệu RAM và dung lượng đĩa dưới đây tách biệt theo hai giai đoạn đo (lần chạy 1 và phiên chạy cuối của đợt S2-Batch):

1. **Bộ nhớ RAM (`RSS`):**
   - **Lần chạy 1:** RAM đỉnh dao động từ **195.15 MiB** (Hoàng) đến **1,077.38 MiB** (Mẫn Nhi) tùy theo kích thước và độ phức tạp gói `.tar.gz` xử lý trong phiên, chiếm tối đa **8.3%** trong tổng `12.67 GiB` RAM của Colab (`1,129,717,760 / 13,605,818,368` bytes). RAM trung bình theo thời gian ổn định ở mức **93.49 MiB – 144.16 MiB**, không có hiện tượng rò rỉ bộ nhớ qua nhiều giờ chạy liên tục.
   - **Đợt S2-Batch (phiên cuối mỗi dải):** RAM đỉnh dao động từ **547.72 MiB** (Phúc Khang) đến **4,487.20 MiB** (Mẫn Nhi, ~**34.6%**) và **5,183.06 MiB** (Minh Trọng, ~**39.9%** tổng RAM Colab `12.67 GiB`), không xảy ra tràn bộ nhớ (OOM) trong các phiên đo.
2. **Dung lượng đĩa cứng:**
   - **Lần chạy 1:** Mỗi phân dải `5,000` bài tạo từ **1.34 GiB** đến **3.11 GiB** dữ liệu sạch; dung lượng đĩa đỉnh tối đa đạt **3.20 GiB**.
   - **Đợt S2-Batch (phiên cuối mỗi dải):** Dung lượng đĩa đỉnh từ **2.53 GiB** đến **3.99 GiB**, nằm trong hạn mức `107.7 GiB` SSD của Colab runtime.
3. **Kiểm soát giới hạn tần suất API (HTTP Audit):**
   - Toàn nhóm ghi nhận **74,323 request HTTP** trong đợt chạy S2-Batch. Các phản hồi HTTP 429 vẫn xuất hiện trong quá trình gọi API (ví dụ phân dải Huỳnh Nhi có `90` lần `POST 429` so với `54` lần `POST 200` tới Semantic Scholar) và được thử lại bằng cơ chế **exponential backoff** (tôn trọng header `Retry-After`) để tiếp tục chạy mà không bị chặn IP.
