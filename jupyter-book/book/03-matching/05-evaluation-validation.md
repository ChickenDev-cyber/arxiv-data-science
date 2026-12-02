---
kernelspec:
  name: python3
  display_name: Python 3
---

# 3.5 Đánh giá MRR@5 & Kiểm định Toàn vẹn

Mục này trình bày phương pháp đánh giá mô hình đối sánh trích dẫn (Milestone 3) bằng chỉ số **Mean Reciprocal Rank tại ngưỡng cắt 5 (`MRR@5`)**, đối chiếu kết quả giữa mô hình cơ sở (Baseline) và `LogisticRegression (C=0.1)`, đo chi phí CPU/RAM, cùng kết quả kiểm tra toàn vẹn dữ liệu trước khi xuất bản.

---

## 1. Định nghĩa và phạm vi đánh giá MRR@5

### A. Công thức tính MRR@5 và Hits@k

Bài toán xếp hạng trích dẫn tìm tài liệu tham khảo đúng $y^* \in \mathcal{R}_p$ cho từng mục BibTeX $q = (p, k)$ trong danh sách top-5 ứng viên dự đoán $[\hat{c}_1, \hat{c}_2, \hat{c}_3, \hat{c}_4, \hat{c}_5]$.

Chỉ số **Reciprocal Rank (`RR`)** của một truy vấn $q$ được tính như sau:

$$\text{RR}(q) = \begin{cases} \frac{1}{\text{rank}(q)}, & 1 \le \text{rank}(q) \le 5 \\ 0, & \text{rank}(q) > 5 \text{ or not found} \end{cases}$$

Trong đó $\text{rank}(q)$ là thứ hạng của bài báo đúng trong top-5 dự đoán; nếu bài báo đúng nằm ngoài top 5 hoặc không có trong danh sách đề xuất thì $\text{RR}(q) = 0$.

Chỉ số **Mean Reciprocal Rank (`MRR@5`)** trên tập truy vấn $Q$ là trung bình cộng các giá trị `RR`:

$$\text{MRR@5} = \frac{1}{|Q|} \sum_{q \in Q} \text{RR}(q)$$

Ngoài ra, nhóm theo dõi thêm tỷ lệ bài báo đúng nằm trong top-$k$ (**`Hits@k`**):

$$\text{Hits@}k = \frac{1}{|Q|} \sum_{q \in Q} \mathbb{I}(\text{rank}(q) \le k), \quad k \in \{1, 3, 5\}$$

### B. Phân loại trạng thái nhãn và tập đánh giá

Tập mẫu Milestone 3 gồm **2,525 bài báo**, trong đó **1,934 bài** có mục BibTeX phát sinh tổng cộng **101,441 dòng** trong bảng `predictions` (`591` bài còn lại không có BibTeX nên không phát sinh truy vấn đối sánh). Theo đặc tả đánh giá của Milestone 3, chỉ những truy vấn có nhãn đích xác nhận mới được đưa vào mẫu số `MRR@5`:

1. **Khớp đích (`matched` — 35,373 truy vấn):**
   - Gồm **1,880 truy vấn gán nhãn thủ công** và **33,493 truy vấn gán nhãn tự động** qua bộ quy tắc 3 tầng.
   - Đây là tập $Q$ duy nhất có nhãn chuẩn (`groundtruth_arxiv_id` khác rỗng) dùng để tính `MRR@5` và `Hits@k`.
2. **Không có đích arXiv (`no_match` — 65,816 truy vấn):**
   - Các mục BibTeX trỏ tới sách, bài hội thảo ngoài arXiv hoặc tài liệu không có trong danh sách `references` của bài trích dẫn. Nhóm này không thuộc mẫu số xếp hạng.
3. **Chưa duyệt nhãn (`unreviewed` — 242 truy vấn):**
   - Các truy vấn trong tập kiểm toán thủ công chưa gán nhãn đích cuối cùng nên được loại khỏi phép đo `MRR@5`.
4. **Mơ hồ (`ambiguous` — 10 truy vấn):**
   - Các truy vấn ở tập tự động có nhiều ứng viên trùng tiêu đề chuẩn hóa nhưng không đủ thông tin tác giả để tách bạch, không dùng làm đích đánh giá.

---

## 2. Đối chiếu hiệu năng: Baseline vs Logistic Regression (C=0.1)

Mô hình cơ sở (**Baseline**) chấm điểm thuần túy bằng độ tương đồng `token_set_ratio` (RapidFuzz) trên tiêu đề đã chuẩn hóa. Mô hình chọn lọc (**`LogisticRegression` với $C=0.1$**) sử dụng 24 đặc trưng thuộc 5 nhóm (`id`, `title`, `author`, `year`, `group`).

| Tập phân chia (Split) | Phân loại nhãn | Số lượng truy vấn ($\lvert Q \rvert$) | Baseline MRR@5 | Model (LR C=0.1) MRR@5 | Chênh lệch ($\Delta$) | Baseline Hits@1 | Model Hits@1 |
|:---|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Validation** | Thủ công (Manual) | 435 | 0.974138 | **1.000000** | +0.025862 | 94.94% | **100.00%** |
| | Tự động (Automatic) | 76 | 1.000000 | **1.000000** | 0.000000 | 100.00% | **100.00%** |
| | **Validation Chung** | **511** | **0.977984** | **1.000000** | **+0.022016** | **95.69%** | **100.00%** |
| **Test** | Thủ công (Manual) | 431 | 0.997680 | **1.000000** | +0.002320 | 99.54% | **100.00%** |
| | Tự động (Automatic) | 97 | 1.000000 | **1.000000** | 0.000000 | 100.00% | **100.00%** |
| | **Test Chung** | **528** | **0.998106** | **1.000000** | **+0.001894** | **99.62%** | **100.00%** |
| **Train** | Thủ công (Manual) | 1,014 | 0.983399 | **1.000000** | +0.016601 | 96.75% | **100.00%** |
| | Tự động (Automatic) | 33,320 | 0.984715 | **0.999895** | +0.015180 | 97.46% | **99.98%** |
| | **Train Chung** | **34,334** | **0.984677** | **0.999898** | **+0.015221** | **97.43%** | **99.98%** |
| **TOÀN CỤC** | **Manual (Người duyệt)** | **1,880** | **0.984530** | **1.000000** | **+0.015470** | **96.97%** | **100.00%** |
| | **Automatic** | **33,493** | **0.984794** | **0.999896** | **+0.015102** | **97.47%** | **99.98%** |
| | **TỔNG HỢP TOÀN BỘ** | **35,373** | **0.984780** | **0.999901** | **+0.015121** | **97.44%** | **99.98%** |

### Nhận xét kết quả
1. **Trên tập nhãn thủ công (1,880 truy vấn):** `LogisticRegression (C=0.1)` đạt `MRR@5 = 1.000000` và `Hits@1 = 100.00%` trên cả 3 tập `train`, `valid`, `test`, xử lý hết 57 trường hợp Baseline không xếp được đích đúng lên hạng 1.
2. **Trên toàn tập 35,373 truy vấn:** Chỉ số `MRR@5` tăng từ `0.984780` (Baseline) lên `0.999901` (Mô hình). Cụ thể, Baseline có **905 truy vấn không đạt hạng 1** (`34,468 / 35,373`, gồm `777` ca ở hạng 2–5 và `128` ca lọt ngoài top 5), trong khi mô hình chỉ còn **6 trường hợp bất đồng** (`5` ca ở hạng 2 và `1` ca ngoài top 5 — xem phân tích chi tiết ở mục 3.6).

---

## 3. Trực quan hóa so sánh MRR@5

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m3 = unified.load_json("m3_unified_summary")
mb = m3["metrics_baseline"]["metrics"]
mm = m3["metrics_model"]["metrics"]

categories = [
    "Validation (Manual)",
    "Validation (Chung)",
    "Test (Manual)",
    "Test (Chung)",
    "Toàn cục (35,373 queries)"
]

base_mrr = [
    mb["valid"]["manual"]["mrr_at_5"],
    mb["valid"]["overall"]["mrr_at_5"],
    mb["test"]["manual"]["mrr_at_5"],
    mb["test"]["overall"]["mrr_at_5"],
    mb["overall"]["overall"]["mrr_at_5"]
]

model_mrr = [
    mm["valid"]["manual"]["mrr_at_5"],
    mm["valid"]["overall"]["mrr_at_5"],
    mm["test"]["manual"]["mrr_at_5"],
    mm["test"]["overall"]["mrr_at_5"],
    mm["overall"]["overall"]["mrr_at_5"]
]

fig_mrr = go.Figure(data=[
    go.Bar(
        name="Baseline (token_set_ratio)",
        x=categories,
        y=base_mrr,
        text=[f"{v:.4f}" for v in base_mrr],
        textposition="outside",
        marker_color="#EF553B"
    ),
    go.Bar(
        name="Logistic Regression (C=0.1)",
        x=categories,
        y=model_mrr,
        text=[f"{v:.6f}" for v in model_mrr],
        textposition="outside",
        marker_color="#00CC96"
    )
])

fig_mrr.update_layout(
    barmode="group",
    title="<b>So sánh chỉ số MRR@5 giữa Baseline và Logistic Regression (C=0.1)</b>",
    xaxis_title="Phân chia tập dữ liệu & Phân loại nhãn",
    yaxis_title="Điểm số MRR@5 (thang 0 – 1)",
    yaxis=dict(range=[0.96, 1.007]),
    template="plotly_white",
    height=420,
    margin=dict(t=95),
    legend=dict(orientation="h", yanchor="bottom", y=1.05, xanchor="right", x=1)
)

unified.render_plotly(fig_mrr, height=420)
```

---

## 4. Chi phí tính toán trên CPU và mức tiêu thụ RAM

Toàn bộ pipeline Milestone 3 chạy thuần trên CPU (2 vCPU Colab) theo nguyên tắc **Zero External Knowledge**:

1. **Thời gian chạy toàn luồng Milestone 3:**
   - Tổng thời gian thực thi end-to-end: **772.85 giây** (~**12.88 phút**), bao gồm kiểm kê và kiểm tra dấu băm SHA-256 cho các tệp đầu vào, gán nhãn tự động, trích xuất 24 đặc trưng, kiểm định chéo 5 nếp, đánh giá trên tập `valid`/`test` và xuất bảng `predictions`.
2. **Phân rã thời gian huấn luyện mô hình:**
   - **Tổng thời gian huấn luyện & chọn mô hình:** **476.26 giây** (~**7.94 phút**).
   - *Kiểm định chéo 5 nếp (5-fold Group CV):* `407.85` giây (`85.6%` thời gian huấn luyện).
   - *Trích xuất đặc trưng tập train (1,561,952 cặp):* `30.25` giây.
   - *Đánh giá trên tập Validation:* `16.78` giây.
   - *Nạp dữ liệu huấn luyện:* `14.36` giây.
   - *Khớp bộ biến đổi TF-IDF (109,864 cụm ký tự):* `5.10` giây.
   - *Huấn luyện mô hình cuối cùng trên toàn tập train:* **`1.81` giây**.
3. **Mức tiêu thụ bộ nhớ RAM:**
   - **RAM đỉnh:** **2,393.5 MiB** (~**2.34 GiB**), chiếm khoảng `18.45%` trong giới hạn `12.67 GiB` RAM của Colab CPU.

---

## 5. Kết quả kiểm định toàn vẹn dữ liệu xuất bản

Trước khi phát hành lên Hugging Face Hub, toàn bộ dữ liệu đầu ra được kiểm tra qua hai bước độc lập:

### A. Kiểm định bảng dự đoán (`predictions`)
- **Trạng thái kiểm định:** Đạt yêu cầu (hợp lệ).
- **Số dòng dự đoán được kiểm tra:** **101,441 dòng** (trên **1,934 bài** có BibTeX trong tổng số **2,525 bài** thuộc tập mẫu).
- **Số lỗi vi phạm schema / thiếu dữ liệu bắt buộc:** **0 lỗi**.
- **Số cảnh báo bất thường:** **0 cảnh báo**.

### B. Kiểm định toàn vẹn 6 bảng Parquet của 5 thành viên

Quá trình kiểm định rà soát cấu trúc cột, kiểu dữ liệu, khóa chính và tính nhất quán khóa ngoại trên cả 6 bảng (`papers`, `references`, `elements`, `hierarchy`, `bibtex`, `predictions`) ở 5 kho dữ liệu thành viên:

| Thành viên | Số bảng kiểm tra | Danh mục các bảng | Trạng thái | Số lỗi phát hiện |
|:---|:---:|:---|:---:|:---:|
| **Huỳnh Nhi** (`huynh-nhi`) | 6 bảng | `papers`, `references`, `elements`, `hierarchy`, `bibtex`, `predictions` | Hợp lệ | **0** |
| **Mẫn Nhi** (`man-nhi`) | 6 bảng | `papers`, `references`, `elements`, `hierarchy`, `bibtex`, `predictions` | Hợp lệ | **0** |
| **Hoàng** (`hoang`) | 6 bảng | `papers`, `references`, `elements`, `hierarchy`, `bibtex`, `predictions` | Hợp lệ | **0** |
| **Minh Trọng** (`trong`) | 6 bảng | `papers`, `references`, `elements`, `hierarchy`, `bibtex`, `predictions` | Hợp lệ | **0** |
| **Phúc Khang** (`khang`) | 6 bảng | `papers`, `references`, `elements`, `hierarchy`, `bibtex`, `predictions` | Hợp lệ | **0** |
| **Toàn nhóm (5 thành viên)** | **30 bảng Parquet** | **Đầy đủ 6 bảng chuẩn hóa theo yêu cầu** | **Đạt (30/30)** | **0** |
