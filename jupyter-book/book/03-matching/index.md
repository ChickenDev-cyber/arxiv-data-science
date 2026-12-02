---
kernelspec:
  name: python3
  display_name: Python 3
---
# Chương 3: Đối sánh thực thể trích dẫn (Milestone 3: Matching)

```{code-cell} python
:tags: [remove-cell]
import sys
from pathlib import Path
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m3 = unified.load_json("m3_unified_summary")
```

Milestone 2 trích xuất được 975.674 mục tài liệu tham khảo trong bảng `bibtex`, nhưng phần lớn các mục này chỉ chứa văn bản thô do tác giả tự gõ lại trong tệp `.tex` hoặc `.bib` (tiêu đề thô, danh sách tác giả viết tắt, năm xuất bản ước lượng) và chưa mang mã định danh `arXiv ID`. Milestone 3 giải quyết bài toán liên kết các mục `bibtex` đó về đúng tài liệu arXiv đích nằm trong bảng `references` thu thập ở Milestone 1.

## Phát biểu bài toán xếp hạng và ràng buộc kỹ thuật

Với mỗi bài báo trích dẫn $p$, gọi $\mathcal{E}_p$ là tập các mục BibTeX trích xuất từ Milestone 2 và $\mathcal{R}_p$ là tập các tài liệu arXiv có trong `references` của bài $p$ từ Milestone 1. Hệ thống cần học một hàm cho điểm $s(p, e, r)$ trên tập cặp ứng viên $\mathcal{E}_p \times \mathcal{R}_p$ để sắp xếp các ứng viên $r \in \mathcal{R}_p$ theo độ tin cậy giảm dần, qua đó trả về danh sách top-5 dự đoán (`cand_1` đến `cand_5`) cho từng khóa `(arxiv_id, citation_key)`.

Quá trình thiết kế và đánh giá mô hình tuân thủ hai nguyên tắc xuyên suốt:

- **Zero External Knowledge:** mô hình chỉ khai thác dữ liệu có sẵn trong năm bảng đầu ra của Milestone 1 và Milestone 2 (`papers`, `references`, `elements`, `hierarchy`, `bibtex`). Quá trình trích xuất đặc trưng và suy luận không truy vấn thêm Semantic Scholar, arXiv API, Crossref hay sử dụng mô hình ngôn ngữ lớn bên ngoài.
- **Vận hành trên CPU thuần:** toàn bộ chuỗi kiểm kê dữ liệu, gán nhãn tự động, trích xuất đặc trưng, kiểm thử chéo 5 nếp theo nhóm bài báo (`GroupKFold`), huấn luyện và xuất bản 6 bảng hoàn tất trong 772,85 giây (12,88 phút) với mức RAM đỉnh 2.393,5 MB.

## Quy trình ba công đoạn của hệ thống

1. Chuẩn bị và kiểm kê đầu vào (Mục 3.1): kiểm tra tính nhất quán kiểu dữ liệu, toàn vẹn khóa `(arxiv_id, citation_key)` và dấu băm tệp nguồn trên toàn bộ 5 phân vùng trước khi đưa vào bước gán nhãn.
2. Gán nhãn và phân chia tập (Mục 3.2 và 3.3): kết hợp 25 bài báo được gán nhãn thủ công với 2.500 bài báo gán nhãn tự động qua bộ quy tắc ba tầng, sau đó tách ba tập `train`, `valid`, `test` theo cấp bài báo để bảo đảm các mục trích dẫn cùng một bài không xuất hiện ở cả tập huấn luyện lẫn tập đánh giá.
3. Đặc trưng, xếp hạng và kiểm định (Mục 3.4, 3.5 và 3.6): xây dựng 24 đặc trưng thuộc 5 nhóm từ cặp `(e, r)`, chọn mô hình `LogisticRegression (C=0.1)` qua Group K-Fold, đo lường MRR@5 trên 35.373 truy vấn có nhãn khớp hợp lệ và kiểm định toàn bộ dữ liệu xuất bản.

```{code-cell} python
:tags: [remove-input]
status_dist = m3["labels"]["status_distribution"]
labels = [
    "no_match<br>(không khớp arXiv)",
    "matched<br>(khớp đích hợp lệ)",
    "unreviewed<br>(chưa duyệt tay)",
    "ambiguous<br>(mơ hồ)",
]
vals = [status_dist["no_match"], status_dist["matched"], status_dist["unreviewed"], status_dist["ambiguous"]]
colors = ["#94a3b8", "#2563eb", "#cbd5e1", "#f59e0b"]

fig = go.Figure(
    go.Bar(
        x=labels,
        y=vals,
        text=[f"{v:,}" for v in vals],
        textposition="outside",
        marker_color=colors,
        hovertemplate="%{x}: %{y:,} cặp<extra></extra>",
    )
)
fig.update_layout(
    title=dict(text=f"Phân bố trạng thái nhãn trên {m3['labels']['total_rows']:,} dòng của bảng predictions", x=0.02, xanchor="left"),
    xaxis=dict(title="Trạng thái nhãn", tickangle=0),
    yaxis=dict(title="Số cặp (arxiv_id, citation_key)", range=[0, max(vals) * 1.18]),
    template="plotly_white",
    margin=dict(t=60, b=65, l=65, r=20),
)
unified.render_plotly(fig, height=360)
```

Chỉ 35.373 dòng mang trạng thái `matched` (34,87% tổng số dòng `predictions`) mới có `groundtruth_arxiv_id` để đưa vào phép đo MRR@5. Nhóm 65.816 dòng `no_match` ứng với các tài liệu tham khảo không phải bản arXiv (như sách chuyên khảo hoặc kỷ yếu hội nghị không lưu trên arXiv) hoặc chưa đủ căn cứ đối sánh tự động.

## Nội dung chi tiết trong chương

| Mục | Nội dung chính |
|---|---|
| [3.1 Chuẩn bị & Kiểm kê dữ liệu](01-data-prep.md) | Kiểm tra tính nhất quán nguồn đầu vào, chuẩn hóa khóa `(arxiv_id, citation_key)` và toàn vẹn tham chiếu 5 bảng M1, M2 |
| [3.2 Gán nhãn thủ công & tự động](02-labeling.md) | Quy trình gán nhãn tay 25 bài (1.880 cặp khớp), bộ quy tắc 3 tầng cho 2.500 bài (33.493 cặp) và kiểm toán sai số quy tắc |
| [3.3 Phân chia tập & Đóng gói xuất bản](03-splitting-export.md) | Tập mẫu 2.525 bài, chia tập `make_split` (2.505 / 10 / 10), phân tích 591 bài thiếu BibTeX và cấu trúc xuất bản Parquet |
| [3.4 Trích xuất đặc trưng & Mô hình xếp hạng](04-features-modeling.md) | 24 đặc trưng thuộc 5 nhóm, chọn mô hình qua Group K-Fold 5 nếp, thí nghiệm cắt bỏ từng nhóm đặc trưng và che 100% mã định danh |
| [3.5 Đánh giá MRR@5 & Kiểm định toàn vẹn](05-evaluation-validation.md) | Công thức MRR@5, đối chiếu baseline với `LogisticRegression (C=0.1)`, chi phí CPU và kiểm định toàn vẹn bộ xuất bản |
| [3.6 Giải phẫu lỗi & Hướng phát triển](06-error-analysis.md) | Phân tích 6 trường hợp bất đồng trên 35.373 truy vấn và đề xuất cải tiến mô hình |
