---
kernelspec:
  name: python3
  display_name: Python 3
---
# 3.3 Phân chia tập & Đóng gói xuất bản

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
pool = m3["pool_and_split"]
hf = m3["hf_export_summary"]
```

Khâu chọn mẫu và phân chia tập trong Milestone 3 quyết định tính công bằng của phép đánh giá `MRR@5`. Toàn bộ các mục BibTeX phát sinh từ cùng một bài báo phải thuộc về cùng một tập (`train`, `valid` hoặc `test`) để mô hình không học vẹt thói quen viết tắt hay kiểu trình bày tài liệu tham khảo của một tác giả cụ thể.

## Tập mẫu 2.525 bài và phân chia theo bài báo (`make_split`)

Hệ thống chọn **2.525 bài báo** phân bổ đều qua cả 5 phân vùng thời gian (505 bài mỗi phân vùng: 5 bài gán nhãn thủ công và 500 bài gán nhãn tự động, tương ứng 25 bài manual và 2.500 bài automatic trên toàn tập). Hàm `make_split` (với `seed = 42`) chia 2.525 bài này thành ba tập rời rạc theo mã `arxiv_id`:

| Tập (`partition`) | Bài manual | Bài automatic | Tổng bài trong tập mẫu | Số truy vấn có nhãn khớp (`matched`) |
|---|---:|---:|---:|---:|
| `train` | 15 (3/phân vùng) | 2.490 (498/phân vùng) | 2.505 | 34.334 |
| `valid` | 5 (1/phân vùng) | 5 (1/phân vùng) | 10 | 511 |
| `test` | 5 (1/phân vùng) | 5 (1/phân vùng) | 10 | 528 |
| **Tổng cộng** | **25** | **2.500** | **2.525** | **35.373** |

Cả `valid` và `test` đều chứa đúng 10 bài báo chia đều 2 bài cho mỗi phân vùng thời gian (1 bài manual và 1 bài automatic). Thiết kế này bảo đảm hai tập đánh giá phủ đủ 5 giai đoạn từ tháng 09/2024 đến tháng 07/2025, đồng thời giữ phần lớn truy vấn đánh giá thuộc nhóm nhãn thủ công (`435/511` ở `valid` và `431/528` ở `test`).

## Độ phủ của bảng `predictions` (1.934 / 2.525 bài)

Trong tổng số 2.525 bài của tập mẫu, bảng `predictions` xuất ra có mặt **1.934 bài báo** (101.441 dòng), còn **591 bài** không có dòng nào. Sự chênh lệch này bắt nguồn trực tiếp từ đặc tính dữ liệu đầu vào hợp lệ ở hai giai đoạn trước:

1. 201 bài không có phiên bản TeX được parse (`no_parsed_tex_versions`): các bài này chỉ có tệp PDF, Word hoặc gói nguồn lỗi không chứa tệp `.tex` hợp lệ (trên toàn bộ 25.000 bài của Milestone 2 có 2.039 bài thuộc dạng này).
2. 390 bài có mã nguồn TeX nhưng bảng `bibtex` rỗng (`has_tex_but_no_bibtex`): theo quy tắc lọc lưu trữ của Milestone 1, hệ thống chỉ giữ tệp `.tex` và `.bib`, bỏ qua các tệp phụ trợ biên dịch gồm cả `.bbl`. Do đó, các bài tách danh mục tham khảo sang tệp `.bbl` ngoài (`bbl_missing`: 3.182 bài trên toàn tập 25.000 bài) hoặc không khai báo danh mục tài liệu (`none`: 2.558 bài) không phát sinh mục BibTeX nào cho khâu đối sánh.

Tỷ lệ bài có và thiếu BibTeX phân bố khá đồng đều trên cả 5 phân vùng thời gian:

| Phân vùng (Tháng) | Tập mẫu | Bài có `predictions` | Bài thiếu BibTeX | Không có TeX parse được | Có TeX nhưng thiếu BibTeX |
|---|---:|---:|---:|---:|---:|
| `2409` (09/2024) | 505 | 395 | 110 | 42 | 68 |
| `2501` (01/2025) | 505 | 391 | 114 | 47 | 67 |
| `2503` (03/2025) | 505 | 399 | 106 | 27 | 79 |
| `2504-2505` (04-05/2025) | 505 | 378 | 127 | 43 | 84 |
| `2506-2507` (06-07/2025) | 505 | 371 | 134 | 42 | 92 |
| **Tổng cộng** | **2.525** | **1.934** | **591** | **201** | **390** |

## Đóng gói 6 bảng Parquet và xuất bản dữ liệu

Toàn bộ kết quả của 25.000 bài qua ba giai đoạn được đóng gói thành 5 kho dữ liệu chuẩn Parquet (mỗi kho ứng với một phân vùng 5.000 bài) để đăng tải lên Hugging Face Datasets. Trong các kho này, cột `split` trên Hub mang giá trị thống nhất `train` phục vụ việc tải và streaming theo chuẩn thư viện `datasets`, tách biệt với cột `partition` (`train`, `valid`, `test`) dùng cho huấn luyện và đánh giá bên trong bảng `predictions`. Hai bảng lớn là `elements` và `hierarchy` được chia nhỏ thành 9 đến 14 tệp `.parquet` mỗi phân vùng nhằm hỗ trợ đọc luồng (`streaming=True`) mà không cần tải toàn bộ dữ liệu trước.

```{code-cell} python
:tags: [remove-input]
owner_keys = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
region_labels = [
    "2409<br>(09/2024)",
    "2501<br>(01/2025)",
    "2503<br>(03/2025)",
    "2504-2505<br>(04-05/2025)",
    "2506-2507<br>(06-07/2025)",
]
tables = ["elements", "bibtex", "hierarchy", "references", "papers", "predictions"]
palette = {
    "elements": "#0f766e",
    "bibtex": "#0284c7",
    "hierarchy": "#6366f1",
    "references": "#f59e0b",
    "papers": "#475569",
    "predictions": "#94a3b8",
}
fig = go.Figure()
for t in tables:
    y_vals = [round(hf["by_owner"][o]["table_bytes"][t] / (1024 * 1024), 2) for o in owner_keys]
    fig.add_trace(
        go.Bar(
            name=t,
            x=region_labels,
            y=y_vals,
            marker_color=palette[t],
            hovertemplate=f"{t}: %{{y:.2f}} MiB<extra></extra>",
        )
    )

totals_mib = [hf["by_owner"][o]["total_mib"] for o in owner_keys]
fig.add_trace(
    go.Scatter(
        x=region_labels,
        y=[v + 7 for v in totals_mib],
        mode="text",
        text=[f"{v:.2f} MiB" for v in totals_mib],
        textfont=dict(size=12, color="#0f172a"),
        showlegend=False,
        hoverinfo="skip",
        textposition="top center",
    )
)
fig.update_layout(
    barmode="stack",
    title=dict(text="Cơ cấu dung lượng 6 bảng Parquet theo phân vùng (MiB)", x=0.02, xanchor="left"),
    xaxis=dict(title="Phân vùng thời gian (5.000 bài mỗi phân vùng)", tickangle=0),
    yaxis=dict(title="Dung lượng (MiB)", range=[0, max(totals_mib) * 1.18]),
    template="plotly_white",
    legend=dict(orientation="v", yanchor="top", y=1.0, xanchor="left", x=1.02, title_text="Bảng"),
    margin=dict(t=65, b=65, l=60, r=135),
)
unified.render_plotly(fig, height=400)
```

Cấu trúc chuẩn của mỗi bộ dữ liệu xuất bản gồm tệp `README.md` khai báo cấu hình `datasets.load_dataset()` và thư mục `data/` chứa 6 bảng:

```text
arXiv-dataset/
├── README.md                # Metadata YAML khai báo 6 configs (papers .. predictions)
└── data/
    ├── papers/              # 1 tệp Parquet (5.000 dòng)
    ├── references/          # 1 tệp Parquet (~78.6k - 108.6k dòng)
    ├── elements/            # 9 - 10 tệp Parquet (~2.17M - 2.29M dòng)
    ├── hierarchy/           # 13 - 14 tệp Parquet (~3.15M - 3.33M dòng)
    ├── bibtex/              # 1 tệp Parquet (~187k - 203k dòng)
    └── predictions/         # 1 tệp Parquet (~18.4k - 21.9k dòng)
```

Thống kê quy mô và dung lượng của 5 phân vùng xuất bản:

| Phân vùng (Tháng) | Bài M1 | Dòng `predictions` | Tổng số tệp Parquet | Tổng dung lượng (MiB) |
|---|---:|---:|---:|---:|
| `2409` (09/2024) | 5.000 | 20.363 | 26 | 233,05 |
| `2501` (01/2025) | 5.000 | 21.899 | 27 | 236,23 |
| `2503` (03/2025) | 5.000 | 20.130 | 27 | 245,94 |
| `2504-2505` (04-05/2025) | 5.000 | 20.613 | 28 | 244,32 |
| `2506-2507` (06-07/2025) | 5.000 | 18.436 | 26 | 239,92 |
| **Tổng cộng** | **25.000** | **101.441** | **134** | **1.199,45** |
