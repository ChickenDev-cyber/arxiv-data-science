---
kernelspec:
  name: python3
  display_name: Python 3
---
# 1.5 Thu thập tài liệu tham khảo

## 1. Mục tiêu

Công đoạn T4 thu thập danh sách tài liệu tham khảo của mỗi bài báo từ Semantic Scholar Graph API, giữ lại bản ghi gốc để đối soát, chuẩn hóa các trích dẫn có arXiv ID và bổ sung ngày nộp phiên bản đầu (`v1`) từ arXiv API.

## 2. Nguồn dữ liệu

| Nguồn | Dữ liệu sử dụng | Lý do |
|---|---|---|
| Semantic Scholar Graph API | Danh sách `references`, thông tin bài được trích dẫn và chỉ số phân trang `next` (hoặc phản hồi lô `POST /paper/batch`) | Cung cấp các mục tài liệu tham khảo của bài báo |
| arXiv Atom API | Trường `published` cho các arXiv ID được trích dẫn | Xác định ngày nộp `v1` từ nguồn chính thức arXiv |

Ngày nộp được lấy trực tiếp từ arXiv API (không dùng ngày xuất bản ước lượng của Semantic Scholar và không suy đoán từ mã bài). Hệ thống chỉ gán ngày cho các ID có mặt trong phản hồi của lô đã truy vấn; ID vắng mặt không bị kết luận là không tồn tại.

## 3. Quy trình

:::{figure} ../figures/m1-references-flow.svg
:name: fig-m1-references-flow
:alt: Sơ đồ quy trình phân trang Semantic Scholar và bổ sung ngày nộp T4 References
:width: 100%

Quy trình hai giai đoạn của bước T4 References: phân trang Semantic Scholar và chuẩn hóa mã arXiv kèm tra cứu ngày nộp `v1`.
:::

### 3.1. Phân trang đơn lẻ và truy vấn theo lô Semantic Scholar

Ở chế độ phân trang từng bài (`GET /graph/v1/paper/ARXIV:<id>/references`), hệ thống gọi API với kích thước trang mặc định `100` và giới hạn tối đa `50` trang mỗi lượt. Phản hồi hợp lệ phải là JSON chứa danh sách `data` và chỉ số phân trang `next` là số nguyên lớn hơn offset hiện tại; khi không còn `next`, quá trình phân trang xem như hoàn tất.

Mỗi trang hợp lệ được lưu lại bản gốc theo đúng thứ tự nhận được (bao gồm cả mục không có arXiv ID, bài trích dẫn rỗng hoặc trùng lặp) để phân biệt số mục nguồn trả về với số mã arXiv phân biệt sau khi chuẩn hóa.

Trong đợt chạy chuẩn hóa toàn nhóm (`S2-Batch`), hệ thống bổ sung client truy vấn theo lô (`POST /graph/v1/paper/batch`, mặc định `50–100` bài mỗi lượt) với cơ chế chia nhỏ lô thích ứng (`100 → 50 → 25`) khi gặp lỗi kích thước phản hồi (`HTTP 400/413`), giúp giảm mạnh số lượt gọi API đơn lẻ. Kết quả thô từ lô vẫn được bọc về cùng định dạng bản ghi gốc trước khi qua bước chuẩn hóa và tra ngày `v1`.

### 3.2. Chuẩn hóa và khử trùng lặp

Module chỉ tạo bản ghi trong từ điển `references` cho mã arXiv hợp lệ. Quy trình chuẩn hóa mã gồm bỏ khoảng trắng, tiền tố `arXiv:` và hậu tố phiên bản `vN`; mã cũ dạng phân lớp như `math.GT/0309136v2` được chuẩn hóa về `math/0309136`. Mã không hợp lệ không đưa vào `references` nhưng vẫn được tính trong số mục nguồn thô.

Các bản ghi trùng được gộp theo mã arXiv chuẩn. Với từng trường, module giữ giá trị không thiếu đầu tiên; không ghép danh sách tác giả từ nhiều bản ghi. Các xung đột được ghi vào `provenance`. Tiêu đề và danh sách tác giả rỗng được xem là thiếu.

### 3.3. Bổ sung ngày nộp

Các mã arXiv sau chuẩn hóa được khử trùng lặp trong phạm vi bài báo (hoặc gộp chung theo lô `8` bài ở runner và `50–100` bài ở chế độ lô `S2-Batch`), đối chiếu với bộ nhớ đệm `DateCache` dùng chung xuyên bài rồi chia lô tối đa `100` ID cho mỗi truy vấn `published` tới arXiv Atom API. Ngày chỉ được chấp nhận nếu thuộc lô đã truy vấn và có định dạng ISO hợp lệ: ngày `YYYY-MM-DD` hoặc timestamp có múi giờ. Giá trị không hợp lệ được xem là thiếu và xuất hiện trong `missing_fields`.

### 3.4. Các chỉ số theo dõi

Ba chỉ số chính được ghi nhận cho mỗi bài báo:
- **Tổng mục nguồn thô:** số mục nhận được từ Semantic Scholar trước khi lọc và khử trùng lặp.
- **Số mã arXiv phân biệt:** số tài liệu tham khảo có mã arXiv hợp lệ sau chuẩn hóa và gộp trùng.
- **Số arXiv references đủ metadata:** số trích dẫn arXiv có đầy đủ 4 trường bắt buộc (`title`, `authors`, `submission_date`, `semantic_scholar_id`).

Bất biến kiểm soát chất lượng: `số đủ metadata <= số mã arXiv phân biệt <= tổng mục nguồn thô`.

## 4. Quy tắc status

| Tình huống | Status | `data.complete` | Diễn giải |
|---|---|---:|---|
| Đã hết trang, có references arXiv và mọi trường bắt buộc đầy đủ | `success` | `true` | Hoàn tất phân trang và đủ metadata |
| Đã hết trang nhưng có trường metadata thiếu | `partial` | `true` | Phân trang xong, metadata chưa đầy đủ |
| Đã hết trang, không có reference arXiv hợp lệ | `empty` | `true` | Không có mục arXiv sau chuẩn hóa |
| Lỗi ở trang sau trang đầu | `partial` | `false` | Giữ các trang đã nhận, còn thiếu trang |
| Lỗi ngay trang đầu | `failed` hoặc `not_found` | Không có data | Không có dữ liệu trang được chấp nhận |
| Đạt giới hạn 50 trang khi còn trang tiếp | `partial` | `false` | Lỗi tạm thời có thể thử lại; khôi phục lượt chạy để tiếp tục |

Lưu ý: `empty` không chứng minh bài báo không trích dẫn tài liệu nào; trạng thái này chỉ mô tả kết quả sau khi lọc về các mã arXiv hợp lệ.

## 5. Rate limit và thử lại

Client Semantic Scholar đơn lẻ mặc định chờ tối thiểu `1` giây giữa hai lần gọi, timeout `30` giây và tối đa `3` lần gửi cho một request; kết hợp với bộ lập lịch `RequestScheduler` áp dụng cửa sổ trượt tối đa `100` request trong mỗi `300` giây và thời gian chờ tăng dần `30s → 60s → 120s` khi gặp lỗi giới hạn tốc độ từ Semantic Scholar. Ở chế độ truy vấn lô (`POST /paper/batch`), client dùng timeout `45` giây, tối đa `5` lần thử, mặc định giãn cách `3.0` giây giữa các lô trên runner và thời gian chờ giới hạn từ `15s` đến `120s`. Client arXiv mặc định chờ tối thiểu `3` giây giữa hai lần gọi. Lỗi `HTTP 429` (`rate_limited`), các lỗi máy chủ `500/502/503/504` và lỗi mạng được tự động thử lại theo header `Retry-After` kết hợp cơ chế tăng thời gian chờ theo cấp số nhân.

Một lưu ý kỹ thuật quan trọng khi gửi khóa API tới Semantic Scholar: một số thư viện HTTP mặc định chuyển tên header sang dạng viết hoa chữ đầu (`x-api-key` $\rightarrow$ `X-Api-Key`), dễ bị từ chối xác thực ở các cổng kiểm tra phân biệt chữ hoa – chữ thường. Do đó, kết nối HTTPS trực tiếp (`http.client.HTTPSConnection`) được dùng để giữ nguyên header `x-api-key` viết thường trên HTTP/1.1 TLS. Ngoài ra, bộ lập lịch gọi API còn lưu thời điểm chờ vào checkpoint để tránh gửi quá sớm sau khi khởi động lại.

## 6. Cơ chế lưu điểm phục hồi và bộ nhớ đệm

Hệ thống lưu tiến độ tách biệt thành hai lớp:
- **Checkpoint phân trang:** lưu các trang đã nhận, offset hiện tại và mốc trang kế tiếp theo từng bài báo. Khi khôi phục lượt chạy sau gián đoạn, hệ thống đọc lại các trang đã lưu và tiếp tục từ offset kế tiếp.
- **Bộ nhớ đệm ngày nộp arXiv (`DateCache`):** lưu ngày nộp `v1` đã xác minh của từng arXiv ID để tái sử dụng giữa các bài trích dẫn cùng một tài liệu. Nếu dữ liệu checkpoint không khớp phạm vi hoặc sai định dạng, hệ thống báo lỗi rõ ràng thay vì bỏ qua mà không cảnh báo.

## 7. Kết quả thực nghiệm toàn nhóm

Trên toàn bộ **25,000 bài báo** ở bản chụp corpus cuối cùng, nhóm thu thập được **466,763 trích dẫn arXiv phân biệt** trên **20,878 bài có trích dẫn** (`83.51%`, trung bình `18.67` refs/bài trên toàn tập và `22.36` refs/bài trên tập có trích dẫn), trong đó **465,709** mục đủ 4 trường metadata (`99.77%`).

Trong nhật ký đợt chạy `S2-Batch` toàn nhóm, công đoạn T4 ghi nhận `20,860` lượt `success`, `4,040` lượt `empty`, `167` lượt `partial`, `187` lượt `failed` và `80` lượt `not_found`.

## 8. Biểu đồ tương tác từ dữ liệu thật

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

owners = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
refs_arxiv = [m1["by_owner"][o]["arxiv_references"] for o in owners]
refs_complete = [m1["by_owner"][o]["ref_metadata_complete"] for o in owners]

status_labels = ["success", "empty", "partial", "failed", "not_found"]
status_vals = [
    sum(m1_batch["by_owner"][o]["steps"].get(f"references|{k}", 0) for o in owners)
    for k in status_labels
]

fig = make_subplots(
    rows=1, cols=2,
    subplot_titles=(
        f"arXiv refs toàn nhóm ({m1['total_arxiv_references']:,})",
        "Trạng thái toàn nhóm (S2-Batch)",
    ),
    horizontal_spacing=0.10,
)
fig.add_trace(go.Bar(name="Tổng arXiv refs", x=owners, y=refs_arxiv, marker_color="#0ea5e9"), row=1, col=1)
fig.add_trace(go.Bar(name="Đủ metadata v1", x=owners, y=refs_complete, marker_color="#16a34a"), row=1, col=1)
fig.add_trace(
    go.Bar(name="Toàn nhóm", x=status_labels, y=status_vals, marker_color=["#16a34a", "#64748b", "#f59e0b", "#ef4444", "#dc2626"], text=[f"{v:,}" for v in status_vals], textposition="outside", showlegend=False),
    row=1, col=2,
)
fig.update_yaxes(range=[0, 24500], row=1, col=2)
fig.update_layout(
    title="Kết quả thu thập References & độ phủ metadata arXiv v1",
    barmode="group",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.22, xanchor="center", x=0.5),
    margin=dict(t=80, b=85, l=50, r=20),
)
unified.render_plotly(fig, height=420)
```
