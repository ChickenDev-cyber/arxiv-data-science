---
kernelspec:
  name: python3
  display_name: Python 3
---

# 2.4 Đo lường Hiệu năng

Mục này trình bày kết quả đo lường hiệu năng thực tế của pipeline phân tích cú pháp (Milestone 2) trên **Google Colab CPU** (cho lượt chạy chính thức `25,000` bài) kết hợp phép đo đối chiếu 4 bộ tách câu trên **máy CPU cục bộ** để làm rõ cơ sở lựa chọn kiến trúc triển khai.

Nội dung gồm hai phần:
1. **Kết quả vận hành chính thức trên `25,000` bài báo** của 5 thành viên trên Google Colab CPU sử dụng bộ tách câu dựa trên luật (`backend: "rule"`).
2. **Thử nghiệm đối chiếu 4 bộ tách câu** (`rule`, `punkt`, `spacy`, `sat`) trên tập chẩn đoán `11` bài và mẫu mở rộng `100` bài trên CPU cục bộ (`Intel Core i5-8365U @ 1.60GHz`), giải thích căn cứ kỹ thuật cho quyết định lựa chọn bộ tách câu chạy hàng loạt.

---

## 1. Môi trường thử nghiệm chính thức trên Google Colab CPU

Toàn bộ lượt chạy chính thức trên `25,000` bài báo của 5 thành viên ở Mục 2 và Mục 3 được thực thi trực tiếp trên máy ảo Google Colab CPU tiêu chuẩn:

| Tiêu chí | Cấu hình máy ảo Google Colab |
|:---|:---|
| **Bộ vi xử lý** | Intel(R) Xeon(R) CPU @ 2.20GHz — **2 vCPU** |
| **Dung lượng RAM hệ thống** | **12.67 GiB** (`13,605,818,368` bytes) |
| **Hệ điều hành & Môi trường** | Linux kernel 6.6.159+ (Ubuntu 22.04 LTS x86_64), CPython 3.13.18 |
| **Các thư viện chính** | `pyarrow==23.0.1`, `psutil==5.9.5`, `spacy==3.8.18` (`wtpsplit`: chưa cài đặt trên Colab) |
| **Phương pháp giám sát RAM** | Giám sát RSS thực tế của tiến trình qua `psutil.Process.memory_info().rss` |
| **Cơ chế nạp & giải phóng** | Đọc cuốn chiếu từng bài báo (`per-publication streaming`), giải phóng cấu trúc cây ngay sau khi ghi xong |

---

## 2. Kết quả đo lường thực tế toàn nhóm trên 25,000 bài báo (`backend: "rule"`)

Khi triển khai chính thức, cả 5 thành viên đều chạy đồng nhất bộ tách câu **`rule`** trên 5 phân dải `5,000` bài độc lập. Kết quả đo lường thực tế được tổng hợp dưới đây:

| STT | Chỉ số đo lường theo đề bài | Kết quả thực nghiệm trên Colab CPU | Đánh giá kỹ thuật |
|:---:|:---|:---:|:---|
| **I** | **THỜI GIAN THỰC THI** | | |
| **1** | **Thời gian chạy mỗi phân dải `5,000` bài** | **1.06h – 1.72h** (`3,807.28s – 6,203.72s`) | Hoàn thành toàn bộ `5,000` bài/người trong một phiên chạy liên tục |
| **2** | **Thời gian trung bình mỗi bài báo** | **0.76s – 1.24s / bài** | Tính trên `5,000` bài/người (gồm giải nén TeX, mở rộng `\input`, tách câu, dựng cây, khử trùng lặp và ghi Parquet) |
| **3** | **Thời gian trung bình mỗi phiên bản TeX** | **495.29 – 809.17 ms / version** | Đo trên `37,967` phiên bản có TeX dựng cây (TB trọng số `719.52 ms`; nếu chia trên `40,896` phiên bản khai báo là `460.48 – 747.83 ms`, TB `667.99 ms`) |
| **II** | **MỨC TIÊU THỤ BỘ NHỚ** | | |
| **4** | **Bộ nhớ RAM đỉnh (`peak_rss_mib`)** | **674.16 – 701.77 MiB** | Chiếm dưới **5.5%** tổng RAM `12.67 GiB` của Colab; không xảy ra tràn bộ nhớ (`OOM`) |
| **5** | **Bộ nhớ RAM trung bình (`mean_rss_mib`)** | **130.04 – 200.72 MiB** | Mức tiêu thụ ổn định, cho thấy cơ chế đọc cuốn chiếu giải phóng bộ nhớ hiệu quả |
| **III**| **DUNG LƯỢNG LƯU TRỮ PARQUET M2** | | |
| **6** | **Tổng kích thước 3 bảng Parquet M2** | **1,117.27 MiB** (`1.091 GiB`) | Nén Snappy (`elements`: `902.35 MiB`, `hierarchy`: `88.50 MiB`, `bibtex`: `126.41 MiB`) |
| **7** | **Dung lượng mỗi phân dải** | **217.22 – 227.95 MiB / người** | Phân bổ tương đối đồng đều giữa 5 thành viên (trung bình `223.45 MiB / người`) |

### Bảng chi tiết hiệu năng theo 5 thành viên

| Thành viên | Số bài xử lý | Thời gian thực thi | Tốc độ trung bình (`s/bài`) | RAM đỉnh (`peak_rss_mib`) | RAM trung bình (`mean_rss_mib`) | Trạng thái (`exit_code`) |
|:---|:---:|:---:|:---:|:---:|:---:|:---:|
| **Huỳnh Nhi** (`huynh-nhi`) | `5,000` bài | **1.06 h** (`3,807.28 s`) | `0.76 s / bài` | `693.34 MiB` | `161.22 MiB` | `complete` (`0`) |
| **Mẫn Nhi** (`man-nhi`) | `5,000` bài | **1.63 h** (`5,863.15 s`) | `1.17 s / bài` | `674.16 MiB` | `157.37 MiB` | `complete` (`0`) |
| **Hoàng** (`hoang`) | `5,000` bài | **1.72 h** (`6,203.72 s`) | `1.24 s / bài` | `701.77 MiB` | `200.72 MiB` | `complete` (`0`) |
| **Minh Trọng** (`trong`) | `5,000` bài | **1.67 h** (`6,027.53 s`) | `1.21 s / bài` | `676.53 MiB` | `165.11 MiB` | `complete` (`0`) |
| **Phúc Khang** (`khang`) | `5,000` bài | **1.50 h** (`5,416.48 s`) | `1.08 s / bài` | `689.44 MiB` | `130.04 MiB` | `complete` (`0`) |
| **TOÀN NHÓM** | **`25,000` bài** | **`1.06h – 1.72h / dải`** | **`1.09 s / bài` (TB)** | **`674.16 – 701.77 MiB`** | **`130.04 – 200.72 MiB`** | **`5/5` Thành công** |

---

## 3. Trực quan hóa thời gian thực thi

```{code-cell} python
:tags: [remove-input]
import sys
from pathlib import Path
import plotly.graph_objects as go

root = next(p for p in [Path.cwd(), *Path.cwd().parents] if (p / "myst.yml").exists())
if str(root) not in sys.path:
    sys.path.insert(0, str(root))

from book.lib import unified

m2 = unified.load_json("m2_unified_summary")

owners = ["huynh-nhi", "man-nhi", "hoang", "trong", "khang"]
names = ["Huỳnh Nhi", "Mẫn Nhi", "Hoàng", "Minh Trọng", "Phúc Khang"]
wall_h = [round(m2["by_owner"][o]["benchmark"]["wall_hours"], 2) for o in owners]
speed_s = [round(m2["by_owner"][o]["benchmark"]["mean_seconds_per_processed_publication"], 2) for o in owners]

fig_m2_bench = go.Figure(data=[
    go.Bar(
        x=names,
        y=wall_h,
        text=[f"{h}h ({s}s/bài)" for h, s in zip(wall_h, speed_s)],
        textposition="outside",
        marker_color="#1f77b4"
    )
])

fig_m2_bench.update_layout(
    title="<b>Thời gian chạy thực tế Milestone 2 trên Colab 2 vCPU theo từng phân dải (bộ tách câu rule)</b>",
    xaxis_title="Thành viên phụ trách",
    yaxis_title="Thời gian thực thi (Giờ)",
    yaxis=dict(range=[0, 2.2]),
    template="plotly_white",
    height=400
)

unified.render_plotly(fig_m2_bench, height=400)
```

---

## 4. Nghiên cứu đối chiếu 4 bộ tách câu trên CPU cục bộ

Trước khi lựa chọn kiến trúc cho toàn bộ `25,000` bài báo, nhóm thực hiện thử nghiệm đối chiếu chuyên sâu trên máy CPU cục bộ (**`Intel Core i5-8365U @ 1.60GHz`**, `4` core / `8` logical CPU, Arch Linux kernel `7.2.11`, Python `3.12.13`, `spacy==3.8.18`, `en_core_web_sm==3.8.0`, `wtpsplit==2.2.2`, `onnxruntime==1.31.1`) giữa 4 bộ tách câu:
1. **`rule`:** Thuật toán biểu thức chính quy kết hợp từ điển chuyên ngành do nhóm tự phát triển, bảo toàn vùng toán và trích dẫn.
2. **`punkt`:** Mô hình phát hiện ranh giới câu không giám sát kinh điển của NLTK (`punkt_tab` tiếng Anh).
3. **`spacy`:** Mô hình học sâu dựa trên `senter` của spaCy (`en_core_web_sm 3.8.0`).
4. **`sat`:** Mô hình phân đoạn câu dựa trên mạng nơ-ron thu nhỏ (`wtpsplit 2.2.2`, `sat-3l-sm` chạy `ONNX` trên CPU).

### A. Đánh giá trên tập chẩn đoán TeX 11 bài (`diagnostic_11_papers`)

Tập chẩn đoán gồm `1,574` khối văn xuôi trích từ `11` bài có TeX và `1` bài chỉ có PDF đầu dải Phúc Khang, tập trung vào các trường hợp khó của văn bản khoa học: công thức toán inline `$x_i$`, viết tắt chuyên ngành (*et al.*, *vs.*, *e.g.*, *i.e.*), chữ viết tắt tên riêng (`I.-M.I.`, `K.D.`, `U.S.`), dấu ba chấm và các cụm ngoặc trích dẫn.

```{code-cell} python
:tags: [remove-input]
import plotly.graph_objects as go
from book.lib import unified

tb = unified.load_json("m2_tokenizer_benchmark")
methods = tb["diagnostic_11_papers"]["methods"]

m_names = [m["label"] for m in methods]
contracts = [m["contract_passed"] / m["contract_total"] * 100 for m in methods]
diag = [m["diagnostic_passed"] / m["diagnostic_total"] * 100 for m in methods]

fig_diag = go.Figure(data=[
    go.Bar(
        name="Tuân thủ hợp đồng bảo toàn (40 tiêu chí)",
        x=m_names,
        y=contracts,
        text=[f"{v:.1f}%" for v in contracts],
        textposition="auto",
        marker_color="#2ca02c"
    ),
    go.Bar(
        name="Đạt ca chẩn đoán khó (12 ca)",
        x=m_names,
        y=diag,
        text=[f"{v:.1f}%" for v in diag],
        textposition="auto",
        marker_color="#ff7f0e"
    )
])

fig_diag.update_layout(
    barmode="group",
    title="<b>Đánh giá 4 bộ tách câu trên tập chẩn đoán TeX 11 bài</b>",
    xaxis_title="Bộ tách câu",
    yaxis_title="Tỷ lệ đạt (%)",
    yaxis=dict(range=[0, 115]),
    template="plotly_white",
    height=400,
    margin=dict(t=95),
    legend=dict(orientation="h", yanchor="bottom", y=1.05, xanchor="right", x=1)
)

unified.render_plotly(fig_diag, height=400)
```

| Phương pháp | Cấu hình kỹ thuật | Ca chẩn đoán đạt (`12` ca) | Tuân thủ tiêu chí bảo toàn (`40` tiêu chí) | Số câu trích xuất | Thời gian chạy (giây) |
|:---|:---|:---:|:---:|:---:|:---:|
| **`rule` (Nhóm chọn)** | **Python thuần + regex/vocab** | `7 / 12` | **`40 / 40 (100.0%)`** | `5,635` câu | **`0.54s – 0.80s`** |
| **`punkt`** | NLTK `3.10.4` (`punkt_tab`) | `8 / 12` | `38 / 40 (95.0%)` | `5,630` câu | `0.79 s` |
| **`spacy`** | spaCy `3.8.18` (`senter`) | **`10 / 12`** | `35 / 40 (87.5%)` | `5,608` câu | `3.37 s` |
| **`sat`** | `wtpsplit 2.2.2` (`sat-3l-sm` ONNX) | `9 / 12` | `27 / 40 (67.5%)` | `5,466` câu | `222.13 s` |

### B. Đo lường mở rộng trên mẫu 100 bài báo (`range_benchmark_100_papers`, phiên bản `v1`)

Khi mở rộng quy mô kiểm thử trên `100` bài báo phiên bản `v1` (`93` bài có nguồn TeX hợp lệ tương ứng `93` phiên bản, `6` bài chỉ có PDF, `1` lỗi tải; tổng `7,525` khối văn xuôi và `4,803,251` ký tự trên `Intel Core i5-8365U @ 1.60GHz`), chi phí suy luận riêng công đoạn tách câu (`spacy` trích xuất `31,607` câu; `sat` trích xuất `31,343` câu) phân hóa như sau:

| Bộ tách câu | Kích thước lô | Thời gian chạy (`93` bản `v1`) | Tốc độ xử lý (`s/ver`) | RAM đỉnh (`peak_rss_mib`) | Ngoại suy cho `40,000` phiên bản TeX |
|:---|:---:|:---:|:---:|:---:|:---:|
| **`spacy`** | Outer batch = `1` | `17.28 s` | `0.186 s/ver` | `151.54 MiB` | `~2.06 giờ` |
| **`spacy`** | Outer batch = `32` | `9.70 s` | `0.104 s/ver` | `163.59 MiB` | `~1.16 giờ` |
| **`sat`** | Outer batch = `1`, Inner = `1` | `1,283.91 s` (`~21.4` phút) | `13.805 s/ver` | `1,310.14 MiB` | **`~153.39 giờ`** (`~6.4` ngày liên tục) |

---

## 5. Cơ sở khoa học lựa chọn `rule` cho toàn bộ 25,000 bài báo

Từ kết quả thực nghiệm đối chiếu giữa Mục 2 và Mục 4 (chi tiết phân tích lỗi ở [Mục 2.2](02-chuan-hoa.md)), nhóm thống nhất lựa chọn bộ tách câu **`rule`** cho quá trình vận hành chính thức trên `25,000` bài báo dựa trên ba luận điểm kỹ thuật:

1. **Đạt `40/40` (`100.0%`) bộ tiêu chí kiểm định bảo toàn ranh giới câu:**
   - Dù cả 4 bộ tách câu đều chạy phía sau cùng tầng khoảng bảo vệ $\mathcal{R}$ nên không bộ nào tách vỡ bên trong công thức toán hay ngoặc trích dẫn `\cite{...}`, hiện tượng che các cụm toán hoặc danh sách trích dẫn dài bằng chuỗi `'xxxx'` làm các mô hình nơ-ron mất tín hiệu ngữ pháp lân cận dấu chấm và **gộp nhầm hai câu liên tiếp** (số câu giảm từ `5,635` ở `rule` xuống `5,608` ở `spacy` với `35/40` tiêu chí, và xuống `5,466` ở `sat` với `27/40` tiêu chí).
   - Bộ **`rule`** dựa vào quy tắc dấu câu tường minh nên không bị suy giảm do phép che `'x'`, giữ nguyên cấu trúc câu độc lập cho bước dựng cây và khử trùng lặp phía sau.
2. **Thông lượng thực thi phù hợp giới hạn thời gian Google Colab CPU:**
   - Trên Colab 2 vCPU, bộ `rule` chỉ mất trung bình **`1.09` giây/bài** tính trên toàn bộ `25,000` bài (hoặc `1.19` giây/bài trên `22,961` bài có nguồn TeX), hoàn thành mỗi phân dải `5,000` bài trong `1.06h – 1.72h`.
   - Ngược lại, chỉ riêng bước tách câu của `sat` trên CPU `i5-8365U` đã ngoại suy tới **`153.39` giờ** (`~6.4` ngày chạy liên tục) cho `40,000` phiên bản TeX, không khả thi trong giới hạn thời lượng phiên của Google Colab CPU.
3. **Chiếm dụng bộ nhớ thấp và loại bỏ phụ thuộc mô hình học sâu trên Colab:**
   - Cài đặt thuần Python và biểu thức chính quy biên dịch sẵn giúp `rule` duy trì RAM đỉnh ổn định ở **`674.16 – 701.77 MiB`** (dưới `5.5%` RAM Colab `12.67 GiB`), tránh phải tải trọng số `ONNX`/`PyTorch` (`sat` đã cần `1,310.14 MiB` ngay ở mẫu `93` bài và lên tới `2,270.78 MiB` ở pilot `batch 32/32`) và giảm thiểu nguy cơ rò rỉ bộ nhớ hay phát sinh xung đột thư viện nhị phân từ các gói học sâu giữa các máy ảo Colab.
