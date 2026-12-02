---
kernelspec:
  name: python3
  display_name: Python 3
---
# 1.3 Metadata và lịch sử phiên bản

```{code-cell} python
:tags: [remove-cell]
import sys
from pathlib import Path
import pandas as pd
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m1 = unified.load_json("m1_final_corpus")
OWNERS = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
```

Sau khi đã có danh sách bài báo (mục 1.2), nhóm lấy metadata của từng bài: tiêu đề, danh sách tác giả, nơi công bố và ngày nộp của từng phiên bản. Danh sách phiên bản thu được ở bước này cũng quyết định nhóm sẽ tải nguồn TeX của những phiên bản nào ở mục 1.4.

## 1. Nguồn dữ liệu: OAI-PMH định dạng `arXivRaw`

arXiv cung cấp hai cách đọc metadata bằng máy: Atom API (`export.arxiv.org/api/query`) và giao thức OAI-PMH. Nhóm chọn OAI-PMH với định dạng `arXivRaw` vì những khác biệt sau.

| Tiêu chí | Atom API | OAI-PMH `arXivRaw` |
|---|---|---|
| Ngày nộp v1 | Có (`published`) | Có |
| Ngày nộp v2, v3, … | Không, chỉ có ngày cập nhật cuối (`updated`) | Có, mỗi thẻ `<version>` kèm `<date>` riêng |
| Số phiên bản | Chỉ biết phiên bản mới nhất | Liệt kê đủ v1…vN |
| Nơi công bố | `journal_ref` | `journal-ref` |
| Bài đã bị xóa | Không rõ ràng | Header có `status="deleted"` |

Đề yêu cầu bảng `papers` có cả `submission_date` và `revised_dates`, tức ngày của mọi phiên bản sửa đổi. Atom API chỉ cho biết ngày v1 và ngày của phiên bản cuối, nên không biết được ngày của các phiên bản ở giữa. `arXivRaw` liệt kê từng phiên bản với ngày riêng, vì vậy đây là nguồn có đủ thông tin.

Mỗi bài cần đúng một request `GetRecord`:

```text
https://oaipmh.arxiv.org/oai?verb=GetRecord&metadataPrefix=arXivRaw&identifier=oai:arXiv.org:<arxiv_id>
```

Phần lõi của một phản hồi có dạng (rút gọn, minh họa):

```xml
<arXivRaw>
  <id>2409.03594</id>
  <title>...</title>
  <authors>A. Nguyen (1), B. Tran (1 and 2) ((1) Univ X, (2) Lab Y)</authors>
  <journal-ref>...</journal-ref>
  <version version="v1"><date>Thu, 5 Sep 2024 17:59:59 GMT</date></version>
  <version version="v2"><date>Tue, 1 Oct 2024 08:00:00 GMT</date></version>
</arXivRaw>
```

Theo điều khoản sử dụng API của arXiv, hai request cách nhau tối thiểu 3 giây. Mỗi bài được thử tối đa 3 lần, thời gian chờ giữa các lần tăng dần (3 rồi 6 giây), và nếu arXiv gửi kèm thời gian yêu cầu chờ (`Retry-After`) thì nhóm chờ đúng thời gian đó. Các lỗi tạm thời như máy chủ quá tải (HTTP 429, 503) hay mất kết nối được thử lại; lỗi do bản thân phản hồi sai thì không.

## 2. Kiểm tra phản hồi trước khi dùng

Một phản hồi chỉ được dùng khi chắc chắn nó nói về đúng bài đang hỏi:

- Phản hồi rỗng, lớn hơn 16 MiB, có khai báo DTD hoặc `<!ENTITY>` (để chống tấn công XML), hoặc không phải XML hợp lệ thì bị loại.
- Phần tử `<request>` và header của record phải nêu đúng `oai:arXiv.org:<arxiv_id>`, và `<id>` trong `arXivRaw` phải trùng với ID được hỏi.
- Khi OAI trả lỗi `idDoesNotExist` cho đúng ID được hỏi, hoặc record có `status="deleted"`, bài được ghi nhận là không tồn tại.
- Một trường xuất hiện hai lần (ví dụ hai `<title>`), một phiên bản có hai `<date>`, nhãn phiên bản không đúng dạng `vN` hoặc một phiên bản bị lặp đều khiến phản hồi bị loại.

## 3. Các trường lấy được

| Trường | Lấy từ `arXivRaw` | Ghi chú |
|---|---|---|
| `arxiv_id` | `<id>` | Đã đối chiếu với ID được hỏi |
| `title` | `<title>` | Gộp khoảng trắng; rỗng thì để trống |
| `authors` | `<authors>` | Danh sách tên, theo quy tắc tách ở dưới |
| `submission_date` | `<date>` của v1 | Chuẩn ISO 8601 UTC, ví dụ `2024-09-05T17:59:59Z` |
| `revised_dates` | `<date>` của v2…vN | Theo thứ tự phiên bản |
| `venue` | `<journal-ref>` | Để trống nếu bài chưa đăng ở đâu |
| Danh sách phiên bản | mọi `<version>` | Số phiên bản kèm ngày nộp, sắp theo số phiên bản |

Ngày dạng `Thu, 5 Sep 2024 17:59:59 GMT` được đổi sang UTC. Ngày không đọc được hoặc không có múi giờ được để trống; nhóm không tự gán múi giờ.

## 4. Quy tắc tách tác giả

Trường `<authors>` của arXiv là chuỗi tự do do tác giả nhập, nên nhóm tách tên theo các quy tắc sau:

1. Dấu phẩy và chữ ` and ` dùng để tách các tên.
2. Phần trong ngoặc tròn là đơn vị công tác và bị bỏ, kể cả ngoặc lồng nhau. Ví dụ `A (1), B (1 and 2), C (2) ((1) Univ X, (2) Lab Y)` cho ra `["A", "B", "C"]`.
3. Dấu phẩy nằm trong nhóm LaTeX `{...}` không tách tên.
4. Hậu tố `Jr.`, `Sr.`, `II`, `III`, `IV`… được nối vào tên đứng trước (`Smith, Jr.` là một người), để không làm tăng số tác giả.
5. Tên nhóm hợp tác, như `ATLAS Collaboration: A, B` hay `A, B, for the ATLAS Collaboration`, được giữ thành một mục riêng.
6. Danh sách tác giả được để trống (không biết) thay vì ghi một danh sách sai khi trường rỗng, ngoặc không cân, có dấu `;` hoặc `:` không thuộc tên, hoặc danh sách bị cắt bằng `et al.`.

Nhóm ưu tiên ghi thiếu hơn ghi sai: một danh sách tác giả để trống được đếm là thiếu trường và xuất hiện trong thống kê, còn một danh sách sai thì không ai phát hiện được.

## 5. Kết quả của mỗi bài

| Kết quả | Điều kiện | Dữ liệu |
|---|---|---|
| Thành công | Phân tích được, đủ trường bắt buộc và lịch sử phiên bản đầy đủ | Đầy đủ |
| Thiếu một phần | Phân tích được nhưng thiếu trường hoặc lịch sử phiên bản chưa đủ | Có, kèm danh sách trường thiếu |
| Không tồn tại | arXiv xác nhận không có bài (`idDoesNotExist` hoặc `deleted`) | Không có |
| Lỗi | Mọi lỗi còn lại: mạng, máy chủ quá tải, phản hồi không hợp lệ | Không có |

Lỗi mạng không bao giờ được ghi thành "không tồn tại"; chỉ khi arXiv trả lời rõ ràng rằng bài không có thì mới kết luận như vậy. Các trường bắt buộc là tiêu đề, tác giả, ngày nộp, ngày của từng phiên bản và dãy phiên bản. `venue` không bắt buộc vì nhiều bài chưa được đăng tạp chí. Chỉ kết quả thành công hoặc thiếu một phần được đưa vào dữ liệu; những bài bị lỗi được thử lại ở lần chạy sau.

### 5.1. Kết quả chốt trên 25,000 bài

Sau khi cả năm thành viên hoàn tất dải ID của mình, corpus chốt có 25,000 bài với 40,896 phiên bản đã khai báo (trung bình 1.6358 phiên bản mỗi bài). Số bài có metadata đầy đủ là 24,994 / 25,000; sáu bài còn lại thiếu một số trường bắt buộc. [](#tbl-1-3-owner) tách số liệu theo từng thành viên.

```{code-cell} python
:tags: [remove-input]
:label: tbl-1-3-owner
:caption: Metadata và phiên bản theo từng thành viên
rows = []
for o in OWNERS:
    d = m1["by_owner"][o]
    s = d["colab_statistics_snapshot"]
    rows.append({
        "Thành viên": o,
        "Dải ID": d["range"]["id_range"],
        "Số bài": d["papers"],
        "Metadata đầy đủ": s["metadata_complete_papers"],
        "Số phiên bản": d["declared_versions"],
        "TB phiên bản/bài": d["mean_versions_per_paper"],
        "Tỷ lệ có venue (%)": round(d["venue_rate"] * 100, 2),
    })
tot = {
    "Thành viên": "Tổng",
    "Dải ID": "",
    "Số bài": m1["total_papers"],
    "Metadata đầy đủ": sum(r["Metadata đầy đủ"] for r in rows),
    "Số phiên bản": m1["total_declared_versions"],
    "TB phiên bản/bài": m1["mean_versions_per_paper"],
    "Tỷ lệ có venue (%)": round(m1["venue_rate"] * 100, 2),
}
pd.DataFrame(rows + [tot])
```

## 6. Lịch sử phiên bản

Lịch sử phiên bản là đầu vào của bước tải nguồn: nhóm chỉ tải nguồn của những phiên bản đã được metadata xác nhận, và coi là lỗi nếu có nguồn của một phiên bản không có trong danh sách ([mục 1.7](07-chat-luong.md)). Vì vậy lịch sử phiên bản của một bài chỉ được coi là đầy đủ khi thỏa cả ba điều kiện:

1. Liên tục: các phiên bản là đúng 1, 2, …, N, không thiếu v1 và không có khoảng trống. Nhóm không bao giờ tự thêm một phiên bản mà arXiv không liệt kê.
2. Đủ ngày: mọi phiên bản đều có ngày nộp.
3. Ngày đúng thứ tự: xét theo số phiên bản, ngày của phiên bản sau không được sớm hơn phiên bản trước; ngày bằng nhau được chấp nhận. Khi thứ tự bất thường, dữ liệu gốc được giữ nguyên thứ tự, kèm ghi chú để kiểm tra.

Trên corpus chốt, 14,341 bài (57.36%) chỉ có một phiên bản và 10,659 bài (42.64%) có từ hai phiên bản trở lên; bài nhiều phiên bản nhất có 13 phiên bản. Có 4,284 bài (17.14%) ghi `venue` ([](#fig-1-3-versions)).

```{code-cell} python
:tags: [remove-input]
:label: fig-1-3-versions
:caption: Phân bố số phiên bản mỗi bài trên 25,000 bài (trục dọc thang log)
dist = m1["version_count_distribution"]
xs = [f"v{k}" for k in dist]
ys = list(dist.values())
fig = go.Figure(go.Bar(x=xs, y=ys, text=[f"{y:,}" for y in ys], textposition="outside"))
fig.update_layout(
    xaxis_title="Số phiên bản của bài",
    yaxis_title="Số bài (log)",
    yaxis_type="log",
    yaxis=dict(range=[0, 4.7]),
    margin=dict(t=45, b=40),
)
unified.render_plotly(fig, height=360)
```

## 7. Nguồn gốc dữ liệu

Với mỗi bài, nhóm lưu lại URL request đã gửi tới OAI-PMH và đường dẫn trang tóm tắt `arxiv.org/abs/<id>`. Nhờ vậy, mọi giá trị trong bảng `papers` ([mục 1.7](07-chat-luong.md)) đều truy ngược được về đúng request đã tạo ra nó.

## 8. Tài liệu tham khảo

- arXiv. *arXiv OAI-PMH Interface*. https://info.arxiv.org/help/oa/index.html
- arXiv. *Terms of Use for arXiv APIs*. https://info.arxiv.org/help/api/tou.html
- Open Archives Initiative. *The Open Archives Initiative Protocol for Metadata Harvesting, Version 2.0*. https://www.openarchives.org/OAI/openarchivesprotocol.html
