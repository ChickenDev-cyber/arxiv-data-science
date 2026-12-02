---
kernelspec:
  name: python3
  display_name: Python 3
---

# 1.6 Thống kê

Mục này tổng hợp các chỉ số thống kê của pipeline thu thập dữ liệu (Milestone 1) trên **25,000 bài báo** thuộc 5 phân dải của nhóm, gồm độ bao phủ, phân bố số phiên bản, mạng lưới trích dẫn và hiệu quả lọc mã nguồn TeX.

---

## 1. Bảng 5 chỉ số bắt buộc theo yêu cầu đề bài

Các chỉ số dưới đây được tính từ bộ dữ liệu chuẩn hóa của 5 thành viên (`huynh-nhi`, `man-nhi`, `hoang`, `trong`, `khang`), áp dụng nhất quán đơn vị SI (`1 MB = 10⁶ B`, `1 KB = 10³ B`):

| STT | Chỉ số bắt buộc theo đề | Giá trị tính toán toàn nhóm | Ghi chú & Phương pháp tính toán |
|:---:|:---|:---:|:---|
| **1** | **Số bài crawl thành công** | **24,732 / 25,000 bài** (Tỷ lệ: **98.93%**) | Số bài hoàn thành thu thập theo chuẩn nghiệm thu của đề bài (bao gồm bài TeX hoàn chỉnh và các bài `pdf_only`/`unsupported` được ghi nhận đúng chuẩn arXiv) |
| **2** | **Kích thước trung bình mỗi bài (Trước lọc)** | **5.54 MB / version** (5,543,702 B)<br>Tích lũy bài: **~7.56 – 11.49 MB / bài** | Trung bình trọng số trên 37,963 mẫu phiên bản nguồn tải từ `export.arxiv.org`. Khi cộng dồn các phiên bản theo từng bài, dung lượng thô đạt ~7.56 – 11.49 MB/bài (*xem Mục 2*) |
| | **Kích thước trung bình mỗi bài (Sau lọc)** | **322.04 KB / version** (322,043 B)<br>Tích lũy bài: **~359 – 684 KB / bài** | Giảm **94.19%** dung lượng lưu trữ nhờ loại bỏ hình ảnh (`.png`, `.jpg`, `.pdf`, `.eps`) và file nhị phân, bảo toàn 100% mã nguồn `.tex` và `.bib` |
| **3** | **Số reference trung bình mỗi bài** | **18.67 refs / bài** (Toàn bộ 25,000 bài)<br>**22.36 refs / bài** (20,878 bài có trích dẫn) | Tổng cộng **466,763 trích dẫn arXiv** được thu thập từ Semantic Scholar Graph API. Tỷ lệ bài báo có ít nhất một trích dẫn arXiv đạt **83.51%** |
| **4** | **Tỷ lệ thành công crawl Reference Metadata** | **99.77%** (465,709 / 466,763 refs) | Tỷ lệ trích xuất thành công siêu dữ liệu (ngày nộp, tiêu đề, tác giả) qua arXiv API trên tổng số trích dẫn arXiv |
| **5** | **Phạm vi khảo sát** | **25,000 bài** (179,012 ID ứng viên) | 5 dải ID được cung cấp |

---

## 2. Phương pháp tính toán và phân biệt hai thước đo lưu trữ

### A. Đo theo từng phiên bản vs cộng dồn theo bài báo
1. **Đo theo từng phiên bản:**
   Mỗi lần tải từ `export.arxiv.org` là một gói nén `.tar.gz` của một phiên bản cụ thể ($v_1, v_2, \dots$). Trung bình trọng số trên `37,963` phiên bản TeX có số đo đạt:
   $$\overline{\text{Size}}_{\text{version}} = \frac{1}{|\mathcal{V}|} \sum_{v \in \mathcal{V}} S_{\text{raw}}(v) = 5.54 \text{ MB} \xrightarrow{\text{filter}} 322.04 \text{ KB} \quad (-94.19\%)$$
2. **Đo cộng dồn toàn bộ phiên bản theo bài:**
   Một bài báo khoa học trên arXiv thường trải qua nhiều lần chỉnh sửa. Tổng dung lượng của một bài là tổng dung lượng của toàn bộ các phiên bản thuộc bài báo đó:
   $$\text{RawBytes}(P_i) = \sum_{v \in \text{Versions}(P_i)} S_{\text{raw}}(v)$$
   Theo góc nhìn này, mỗi bài báo có dung lượng trung bình trước lọc từ **7.56 MB** đến **11.49 MB**, và sau lọc còn **359 KB** đến **684 KB** (tỷ lệ giảm dung lượng từ **93.43%** đến **95.25%**).

### B. Tính đồng nhất trong đối chiếu kích thước lưu trữ
- Chỉ số **cộng dồn theo bài** phản ánh toàn bộ lịch sử các phiên bản của một bài báo và được đo đầy đủ trên **22,707 bài báo có nguồn TeX đo được** của cả 5 phân dải (trung bình trọng số toàn nhóm đạt **9.19 MB** trước lọc $\to$ **533 KB** sau lọc, giảm **94.20%**; trung bình cộng 5 phân dải đạt **9.18 MB** $\to$ **532 KB**, giảm **94.24%**).
- Đối với thước đo **từng phiên bản riêng lẻ**, số liệu từ cả 5 phân dải (`37,963` phiên bản có nguồn TeX) ghi nhận dung lượng từ **4.71 MB** đến **6.79 MB** trước lọc và **228 KB** đến **408 KB** sau lọc, đạt trung bình trọng số toàn nhóm **5.54 MB** $\to$ **322.04 KB** (giảm **94.19%**).

---

## 3. Trực quan hóa dữ liệu tương tác (Plotly)

### A. Phân bố số lượng phiên bản của 25,000 bài báo

Trong tổng số 25,000 bài báo, nhóm ghi nhận tổng cộng **40,896 phiên bản khai báo** (trung bình **1.6358 phiên bản/bài**):
- **14,341 bài báo** (tỷ lệ **57.36%**) chỉ có 1 phiên bản duy nhất ($v_1$).
- **10,659 bài báo** (tỷ lệ **42.64%**) là bài đa phiên bản (từ $v_2$ đến $v_{13}$).
- **4,284 bài báo** (tỷ lệ **17.14%**) có thông tin nơi công bố tại hội nghị hoặc tạp chí.

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

fc = unified.load_json("m1_final_corpus")
v_dist = fc["version_count_distribution"]

labels = [f"v{k}" for k in range(1, 11)] + ["v11+"]
counts = [v_dist.get(str(k), 0) for k in range(1, 11)]
v11_plus = sum(v for k, v in v_dist.items() if int(k) > 10)
counts.append(v11_plus)

fig_versions = go.Figure(data=[
    go.Bar(
        x=labels,
        y=counts,
        text=[f"{c:,}<br>({c/25000:.1%})" for c in counts],
        textposition="outside",
        marker=dict(
            color=counts,
            colorscale="Blues",
            showscale=False
        )
    )
])

fig_versions.update_layout(
    title="<b>Phân bố số lượng phiên bản trên 25,000 bài báo (Milestone 1)</b>",
    xaxis_title="Số lượng phiên bản",
    yaxis_title="Số lượng bài báo",
    template="plotly_white",
    height=400,
    yaxis=dict(range=[0, 16500])
)

unified.render_plotly(fig_versions, height=400)
```

### B. Hiệu quả lọc mã nguồn TeX theo từng thành viên

Việc loại bỏ các tệp hình ảnh và nhị phân giúp tiết kiệm băng thông và dung lượng lưu trữ trên Google Drive/Colab mà không làm mất thông tin cấu trúc cho Milestone 2. Biểu đồ dưới đây đối chiếu dung lượng trung bình trước và sau lọc trên từng phân dải:

```{code-cell} python
:tags: [remove-input]
import plotly.graph_objects as go
from book.lib import unified

fc = unified.load_json("m1_final_corpus")
owners = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
display_names = ["Huỳnh Nhi", "Mẫn Nhi", "Hoàng", "Minh Trọng", "Phúc Khang"]

before_mb = []
after_mb = []
reductions = []

for o in owners:
    snap = fc["by_owner"][o]["colab_statistics_snapshot"]
    b = snap["mean_extracted_bytes_before_filter"] / 1_000_000
    a = snap["mean_retained_source_bytes"] / 1_000_000
    r = snap["source_filter_reduction_rate"] * 100
    before_mb.append(round(b, 2))
    after_mb.append(round(a, 2))
    reductions.append(round(r, 2))

wt = fc["colab_source_filter_summary"]
display_names.append("Toàn nhóm (TB trọng số)")
before_mb.append(round(wt["weighted_mean_before_filter_bytes"] / 1_000_000, 2))
after_mb.append(round(wt["weighted_mean_retained_bytes"] / 1_000_000, 2))
reductions.append(round(wt["weighted_reduction_rate"] * 100, 2))

fig_filter = go.Figure(data=[
    go.Bar(
        name="Trước lọc (Thô)",
        x=display_names,
        y=before_mb,
        text=[f"{v} MB" for v in before_mb],
        textposition="auto",
        marker_color="#ef553b"
    ),
    go.Bar(
        name="Sau lọc (TeX/BibTeX)",
        x=display_names,
        y=after_mb,
        text=[f"{v} MB" for v in after_mb],
        textposition="auto",
        marker_color="#00cc96"
    )
])

fig_filter.update_layout(
    barmode="group",
    title="<b>Dung lượng trung bình mỗi phiên bản trước và sau lọc nguồn TeX (MB)</b>",
    xaxis_title="Thành viên phụ trách (Owner)",
    yaxis_title="Dung lượng trung bình (MB)",
    template="plotly_white",
    height=420,
    margin=dict(t=95),
    legend=dict(orientation="h", yanchor="bottom", y=1.05, xanchor="right", x=1)
)

unified.render_plotly(fig_filter, height=420)
```

---

## 4. Bảng thống kê chi tiết theo 5 phân dải thành viên

Bảng dưới đây tổng hợp chi tiết số liệu thu thập trên 5 phân dải (`5,000` bài báo/người):

| Thành viên | Dải arXiv ID | Số bài hoàn thành | Phiên bản khai báo | Có Venue | arXiv Refs | Tỷ lệ Ref Complete | TB trước lọc (Per-version) | TB sau lọc (Per-version) | TB trước lọc (Per-paper) | TB sau lọc (Per-paper) | Tỷ lệ giảm |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Huỳnh Nhi** (`huynh-nhi`) | `2409.03594 – 2409.08593` | 4,964 (99.28%) | 8,268 | 960 (19.20%) | 91,161 | 99.86% | 5.55 MB | 310 KB | 9.34 MB | 525 KB | **94.38%** |
| **Mẫn Nhi** (`man-nhi`) | `2501.12642 – 2501.17641` | 4,951 (99.02%) | 8,251 | 918 (18.36%) | 78,635 | 100.00% | 5.24 MB | 343 KB | 8.82 MB | 579 KB | **93.43%** |
| **Hoàng** (`hoang`) | `2503.06914 – 2503.11913` | 4,938 (98.76%) | 8,384 | 820 (16.40%) | 108,616 | 99.21% | 6.79 MB | 408 KB | 11.49 MB | 684 KB | **94.05%** |
| **Minh Trọng** (`trong`) | `2504.17523 – 2505.00665` | 4,941 (98.82%) | 8,060 | 819 (16.38%) | 91,814 | 99.93% | 5.35 MB | 314 KB | 8.71 MB | 515 KB | **94.09%** |
| **Phúc Khang** (`khang`) | `2506.20788 – 2507.01658` | 4,938 (98.76%) | 7,933 | 767 (15.34%) | 96,537 | 100.00% | 4.71 MB | 228 KB | 7.56 MB | 359 KB | **95.25%** |
| **TOÀN NHÓM** | **25,000 bài** | **24,732 (98.93%)** | **40,896** | **4,284 (17.14%)** | **466,763** | **99.77%** | **5.54 MB** | **322 KB** | **9.19 MB** | **533 KB** | **94.20%** |

*Ghi chú: Đơn vị theo hệ SI (1 MB = 10⁶ B); cột Per-paper tính trên 22,707 bài có nguồn TeX đo được.*
