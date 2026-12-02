---
kernelspec:
  name: python3
  display_name: Python 3
---
# 3.6 Giải phẫu lỗi & Hướng phát triển

Trên toàn bộ `35,373` truy vấn có đích khớp trong tập dữ liệu đối sánh (`34,334` ở `train`, `511` ở `valid` và `528` ở `test`), mô hình cơ sở dựa thuần vào độ tương đồng từ vựng tiêu đề (`Baseline`) ghi nhận `905` ca không xếp được đích chuẩn ở hạng 1 (`2.56%`). Khi chuyển sang mô hình **`Logistic Regression (C = 0.1)`**, số ca lệch hạng 1 giảm xuống còn đúng **`6` truy vấn** (`0.017%`, đạt `MRR@5` toàn cục `0.999901`), trong đó tập kiểm định `valid` (`511/511`), tập kiểm thử `test` (`528/528`) và toàn bộ `1,880` truy vấn gán nhãn thủ công đều đạt `0` lỗi. Mục này đối chiếu phân bố hạng lỗi ở cấp độ toàn cục, kiểm toán từng trường hợp trong cả `6` ca bất đồng trên dữ liệu thực tế, và đề xuất ba hướng nâng cấp trực tiếp cho giai đoạn tiếp theo.

---

## 1. Đối chiếu phân bố hạng lỗi giữa Baseline và Mô hình học máy

Phân bố vị trí xếp hạng của bài đích chuẩn trên các truy vấn sai hạng 1 bộc lộ sự khác biệt rõ rệt giữa so khớp chuỗi đơn lẻ và mô hình kết hợp đa nhóm đặc trưng:

| Nhóm chỉ số lỗi trên `35,373` truy vấn | Baseline (`token_set_ratio / 100`) | `Logistic Regression (C = 0.1)` | Mức cải thiện |
|:---|---:|---:|---:|
| **Tổng số truy vấn lệch hạng 1** | **`905`** (`2.56%`) | **`6`** (`0.017%`) | **Giảm `99.34%`** |
| — Tập `train` gán nhãn thủ công (`n = 1,014`) | `33` | `0` | Giảm `100.0%` |
| — Tập `train` gán nhãn tự động (`n = 33,320`) | `848` | `6` | Giảm `99.29%` |
| — Tập `valid` (`n = 511`) | `22` (thủ công) | `0` | Giảm `100.0%` |
| — Tập `test` (`n = 528`) | `2` (thủ công) | `0` | Giảm `100.0%` |
| **Vị trí của đích chuẩn khi sai hạng 1** | | | |
| — Xếp hạng `2` | `669` (`73.92%`) | `5` | `-664` ca |
| — Xếp hạng `3` / `4` / `5` | `73` / `16` / `19` | `0` / `0` / `0` | `-108` ca |
| — Rơi khỏi top-5 (`unranked`) | `128` (`14.14%`) | `1` | `-127` ca |

Ở mô hình cơ sở, gần ba phần tư lỗi (`669 / 905 = 73.92%`) rơi vào hạng 2 do cơ chế điểm tập từ (`token_set_ratio`) dễ chấm điểm hòa hoặc cao hơn cho các bài báo cùng chủ đề có tiêu đề ngắn hơn, trong khi `128` ca (`14.14%`) rơi hẳn ra ngoài top-5 khi tiêu đề mục BibTeX bị rút gọn hoặc dính ký tự LaTeX. Ngược lại, `Logistic Regression (C = 0.1)` giải quyết được `57` lỗi trên dữ liệu gán nhãn thủ công (`33` ở `train`, `22` ở `valid`, `2` ở `test`) và loại bỏ `842 / 848` lỗi trên tập tự động, chỉ còn `5` ca bất đồng ở hạng 2 và `1` ca ngoài top-5.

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

m3 = unified.load_json("m3_unified_summary")
err_dist = m3["error_rank_distribution"]
mb = m3["metrics_baseline"]["metrics"]
mm = m3["metrics_model"]["metrics"]

rank_keys = ["2", "3", "4", "5", "unranked"]
rank_labels = ["Hạng 2", "Hạng 3", "Hạng 4", "Hạng 5", "Ngoài top-5"]
b_ranks = [err_dist["baseline"].get(k, 0) for k in rank_keys]
m_ranks = [err_dist["model"].get(k, 0) for k in rank_keys]

split_labels = ["Train (thủ công)", "Train (tự động)", "Valid", "Test"]
b_splits = [
    mb["train"]["manual"]["sample_count"] - mb["train"]["manual"]["hits_at_1"],
    mb["train"]["automatic"]["sample_count"] - mb["train"]["automatic"]["hits_at_1"],
    mb["valid"]["overall"]["sample_count"] - mb["valid"]["overall"]["hits_at_1"],
    mb["test"]["overall"]["sample_count"] - mb["test"]["overall"]["hits_at_1"],
]
m_splits = [
    mm["train"]["manual"]["sample_count"] - mm["train"]["manual"]["hits_at_1"],
    mm["train"]["automatic"]["sample_count"] - mm["train"]["automatic"]["hits_at_1"],
    mm["valid"]["overall"]["sample_count"] - mm["valid"]["overall"]["hits_at_1"],
    mm["test"]["overall"]["sample_count"] - mm["test"]["overall"]["hits_at_1"],
]

fig = make_subplots(
    rows=1,
    cols=2,
    subplot_titles=(
        "Hạng đích chuẩn khi sai hạng 1",
        "Số ca sai hạng 1 theo từng tập",
    ),
    horizontal_spacing=0.10,
)

fig.add_trace(
    go.Bar(
        name="Baseline (tổng 905 ca)",
        x=rank_labels,
        y=[v if v > 0 else None for v in b_ranks],
        marker_color="#94a3b8",
        text=[str(v) for v in b_ranks],
        textposition="outside",
        hovertemplate="%{x}<br>Baseline: %{text} ca<extra></extra>",
    ),
    row=1,
    col=1,
)
fig.add_trace(
    go.Bar(
        name="Logistic Regression C=0.1 (tổng 6 ca)",
        x=rank_labels,
        y=[v if v > 0 else None for v in m_ranks],
        marker_color="#2563eb",
        text=[str(v) for v in m_ranks],
        textposition="outside",
        hovertemplate="%{x}<br>Mô hình: %{text} ca<extra></extra>",
    ),
    row=1,
    col=1,
)

fig.add_trace(
    go.Bar(
        name="Baseline (theo tập)",
        x=split_labels,
        y=[v if v > 0 else None for v in b_splits],
        marker_color="#94a3b8",
        text=[str(v) for v in b_splits],
        textposition="outside",
        showlegend=False,
        hovertemplate="%{x}<br>Baseline: %{text} lỗi<extra></extra>",
    ),
    row=1,
    col=2,
)
fig.add_trace(
    go.Bar(
        name="Mô hình (theo tập)",
        x=split_labels,
        y=[v if v > 0 else None for v in m_splits],
        marker_color="#2563eb",
        text=[str(v) for v in m_splits],
        textposition="outside",
        showlegend=False,
        hovertemplate="%{x}<br>Mô hình: %{text} lỗi<extra></extra>",
    ),
    row=1,
    col=2,
)

fig.update_yaxes(
    title_text="Số truy vấn (log)",
    type="log",
    range=[-0.3, 3.35],
    tickvals=[1, 10, 100, 1000],
    ticktext=["1", "10", "100", "1,000"],
    row=1,
    col=1,
)
fig.update_yaxes(
    title_text="",
    type="log",
    range=[-0.3, 3.35],
    tickvals=[1, 10, 100, 1000],
    ticktext=["1", "10", "100", "1,000"],
    row=1,
    col=2,
)
fig.update_layout(
    barmode="group",
    title="<b>Đối chiếu phân bố lỗi: Baseline vs Logistic Regression (C = 0.1)</b>",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.24, xanchor="center", x=0.5),
    margin=dict(t=85, b=95, l=60, r=25),
)
unified.render_plotly(fig, height=470)
```

---

## 2. Phân tích chi tiết 6 ca bất đồng trên 35,373 truy vấn

Kiểm toán thủ công toàn bộ `6` ca bất đồng (tất cả đều nằm ở phần nhãn tự động của tập `train`) cho thấy đây không phải `6` lỗi đồng nhất của mô hình, mà tách thành `4` nhóm nguyên nhân gốc khác nhau:

| STT | Bài trích dẫn (`owner`) | Khóa `citation_key` | Hạng nhãn `heuristic` | Đích `heuristic` vs Dự đoán hạng 1 | Phân loại nguyên nhân gốc |
|:---:|:---|:---|:---:|:---|:---|
| **1** | `2504.18841` (`trong`) | `ATLAS:2014vxr` | Hạng `2` | `1607.06605` (2016) vs **`1408.5778` (2014)** | Nhiễu nhãn heuristic — **mô hình đúng** |
| **2** | `2501.17217` (`man-nhi`) | `Gutowski:2004ez` | Hạng `2` | `hep-th/0601156` (2006) vs **`hep-th/0401129` (2004)** | Nhiễu nhãn heuristic — **mô hình đúng** |
| **3** | `2503.10268` (`hoang`) | `LAN__2` | Hạng `2` | `2503.11473` ($W_4$) vs **`2108.03910` ($C_6$)** | Nhiễu nhãn heuristic — **mô hình đúng** |
| **4** | `2501.17010` (`man-nhi`) | `Constacyclic2014` | Hạng `2` | `1405.5421` vs `1403.2499` | Mục ngoài kho (`no_match` bị heuristic gán nhầm) |
| **5** | `2503.10326` (`hoang`) | `Soker2024CounterJet` | Ngoài top-5 | `2311.03286` vs `2409.02058` | Lỗi tách `\bibitem` ở M2 (`---.`) & tiền tố DOI |
| **6** | `2507.01070` (`khang`) | `Adhikary:2021xym` | Hạng `2` | **`2104.13118` (2021)** vs `2005.04115` (2020) | **Lỗi xếp hạng thật của mô hình** (`nonflat` vs `non-flat`) |

### 2.1. Nhóm 1 — Nhiễu nhãn tự động Tầng 3 nhưng mô hình xếp đúng bài lên hạng 1

Như kết quả kiểm toán chất lượng heuristic ở [mục 3.2](02-labeling.md) đã ghi nhận, Tầng 3 so khớp mờ (`high_similarity_match`) là nguồn gốc của toàn bộ `24/24` ca dương tính giả khi đối chiếu heuristic với dữ liệu thủ công. Trên tập `train` tự động, mô hình đã tự phát hiện và sửa đúng `3` ca sai của bộ gán nhãn:

1. **Ca 1 — `2504.18841` (`trong`), khóa `ATLAS:2014vxr`:**
   - *Mục `bibtex`:* G. Aad, ATLAS Collaboration, năm **`2014`**, tiêu đề `` `Measurement of the total cross section from elastic scattering in pp collisions at $ s=7$ TeV with the ATLAS detector` ``.
   - *Nhãn tự động gán nhầm (`1607.06605`, nộp `2016-07-22`):* bài báo đo tại mức năng lượng `8 TeV` công bố năm `2016` (tiêu đề thu thập dính chuỗi `` `View the MathML sources=8 TeV` ``, đạt `title_jaccard = 0.769`, `score = 0.849`).
   - *Dự đoán hạng 1 của mô hình (`1408.5778`, nộp `2014-08-25` — **Đúng thực tế**):* đúng bài ATLAS `7 TeV` năm `2014`. Dù tiêu đề ứng viên trong `references` bị cụt sau cụm `"in pp"`, mô hình kết hợp tín hiệu khớp năm `2014` (`abs_year_delta_le1 = 1`, trong khi `1607.06605` lệch tới `2` năm) và đồng tác giả `ATLAS` để xếp đúng `1408.5778` lên hạng 1.
2. **Ca 2 — `2501.17217` (`man-nhi`), khóa `Gutowski:2004ez`:**
   - *Mục `bibtex`:* Jan B. Gutowski, Harvey S. Reall, năm **`2004`** (mã khóa INSPIRE-HEP `Gutowski:2004ez`), tiêu đề `` `Supersymmetric AdS(5) black holes` ``.
   - *Nhãn tự động gán nhầm (`hep-th/0601156`, nộp `2006-01-20`):* `` `Supersymmetric multi-charge AdS 5 black holes` `` (`title_jaccard = 0.800`, `score = 0.880`) — bài nghiên cứu kế tiếp năm `2006` trùng nhiều từ vựng tiêu đề.
   - *Dự đoán hạng 1 của mô hình (`hep-th/0401129`, nộp `2004-01-20` — **Đúng thực tế**):* `` `General supersymmetric AdS5 black holes` `` — đúng công trình năm `2004` của Gutowski & Reall nhờ kết hợp khớp năm (`abs_year_delta_le1 = 1`), họ tác giả và đặc trưng n-gram ký tự trên chuỗi `ads5`.
3. **Ca 3 — `2503.10268` (`hoang`), khóa `LAN__2`:**
   - *Mục `bibtex`:* Y. Lan, Y. Shi, Y. Wang, J. Zhang, năm **`2025`**, tiêu đề `` `The saturation number of $C_6$` ``.
   - *Nhãn tự động gán nhầm (`2503.11473`, nộp `2025-03-14`):* `` `The saturation number of W4` ``. Bộ lọc từ ngắn (`len <= 2`) trong heuristic Tầng 3 đã loại bỏ cả hai ký hiệu đồ thị `c6` và `w4`, làm hai tiêu đề biến thành cùng một tập từ `"saturation number"` (`title_jaccard = 1.000`, cộng thêm khớp năm `2025` đạt `score = 1.040`).
   - *Dự đoán hạng 1 của mô hình (`2108.03910`, nộp `2021-08-09` — **Đúng thực tế**):* `` `The saturation number of C6` `` — đúng bản thảo arXiv của nhóm Y. Lan (xuất bản tạp chí năm `2025`), được phân biệt chính xác nhờ bộ tách token của mô hình giữ nguyên các ký hiệu `c6` và `w4`.

### 2.2. Nhóm 2 — Mục không có đích khớp bị gán nhãn tự động sai

- **Ca 4 — `2501.17010` (`man-nhi`), khóa `Constacyclic2014`:**
  - *Mục `bibtex`:* X. Kai, S. Zhu, P. Li, năm `2014`, tiêu đề `` `Constacyclic Codes and Some New Quantum MDS Codes` ``. Công trình này là bài đăng tạp chí không nằm trong tập ứng viên `references` arXiv của bài trích dẫn.
  - *Đối chiếu:* Heuristic Tầng 3 gán nhầm sang bài `1405.5421` (`` `New quantum MDS codes derived from constacyclic codes` ``, `title_jaccard = 0.774`), trong khi mô hình xếp `1403.2499` (`` `Application of Constacyclic Codes to Quantum MDS Codes` ``) lên hạng 1. Cả hai ứng viên đều chỉ là bài báo cùng chủ đề mã lượng tử; nhãn ngữ nghĩa đúng cho mục này phải là **`no_match`**.

### 2.3. Nhóm 3 — Lỗi lan truyền từ tách `\bibitem` ở Milestone 2 và định dạng DOI tạp chí

- **Ca 5 — `2503.10326` (`hoang`), khóa `Soker2024CounterJet`:**
  - *Mục `bibtex` đầu ra Milestone 2:* Cả trường `title` lẫn `authors` đều bị ghi chuỗi `` `---. 2024 e, The Open Journal of Astrophysics, 7, 12, ọdoi10.21105/astro.2311.03286` `` (nguyên văn chuỗi lỗi trích xuất từ M2, `year = 2024`). Trong định dạng thư mục thiên văn học, ký hiệu `---.` đầu dòng `\bibitem` biểu thị việc lặp lại tên tác giả Noam Soker từ mục liền trước, nhưng bộ phân tích `\bibitem` ở Milestone 2 không nhận diện được quy ước này nên đẩy nguyên chuỗi tạp chí và DOI vào `title`, làm mất cả họ tác giả lẫn tiêu đề thực `` `Jet - counter-jet asymmetry in the jittering jets explosion mechanism of supernovae` `` (`2311.03286`).
  - *Lệch pha trích xuất mã arXiv:* Tạp chí *The Open Journal of Astrophysics* nhúng mã arXiv ngay sau tiền tố DOI `10.21105/astro.` mà không có từ khóa `arxiv`. Bộ gán nhãn Tầng 1 nhận diện trực tiếp theo mẫu số nên khớp được `2311.03286`, còn bộ trích đặc trưng của mô hình yêu cầu chuỗi phải chứa từ khóa `arxiv` (nhằm tránh bắt nhầm số tập/trang tạp chí) nên `id_exact = 0`. Khi mất đồng thời định danh, tiêu đề và tác giả, ứng viên `2311.03286` rơi khỏi top-5 và mô hình chọn `2409.02058` ở hạng 1.

### 2.4. Nhóm 4 — Lỗi xếp hạng thực sự duy nhất của mô hình ở hạng 2 

- **Ca 6 — `2507.01070` (`khang`), khóa `Adhikary:2021xym`:**
  - *Mục `bibtex`:* P. Adhikary, S. Das, S. Basilakos, E. N. Saridakis, năm `2021`, tiêu đề `` `Barrow holographic dark energy in a nonflat universe` ``.
  - *Đích chuẩn thực tế (`2104.13118`, nộp `2021-04-27`, mô hình xếp **hạng 2**):* `` `Barrow Holographic Dark Energy in non-flat Universe` ``.
  - *Dự đoán hạng 1 của mô hình (`2005.04115`, nộp `2020-05-08`):* `` `Barrow holographic dark energy` `` — bài gốc năm `2020` của cùng đồng tác giả E. N. Saridakis (cũng được trích dẫn trong cùng bài báo).
  - *Cơ chế toán học gây đảo hạng 1–2:* Khi tách token tiêu đề theo ký tự phi từ, `nonflat` giữ nguyên thành 1 từ `{nonflat}` còn `non-flat` bị tách thành 2 từ `{non, flat}`. Do đó `title_exact = 0`, và độ tương đồng `jaccard` giữa mục BibTeX (`6` từ sau lọc từ hư) với đích đúng `2104.13118` (`7` từ) chỉ đạt `5/8 = 0.625`, bị thấp hơn so với bài gốc ngắn hơn `2005.04115` (`4` từ, đạt `jaccard = 4/6 = 0.667` và `contain_r_in_e = 1.0`, đồng thời cũng thỏa `abs_year_delta_le1 = 1` vì `2021 - 2020 = 1` và có chung tác giả `Saridakis`). Nhờ độ chênh này, `2005.04115` chiếm `gap_to_best = 0` và đẩy đích thật `2104.13118` xuống hạng 2 ($\mathrm{RR} = 0.5$).

### 2.5. Bức tranh thực chất sau kiểm toán và cơ cấu bảng `predictions`

Sau khi bóc tách cả `6` ca bất đồng trên `35,373` truy vấn, chỉ có **duy nhất `1 / 35,373` truy vấn (`0.0028%`) là lỗi xếp hạng thực chất của mô hình** (vẫn nằm ở hạng 2); `4` ca bắt nguồn từ nhiễu của bộ heuristic tự động (`3` ca mô hình xếp đúng và `1` ca không có đích khớp) và `1` ca xuất phát từ dữ liệu đầu vào `\bibitem` lỗi ở Milestone 2.

Đồng thời, xét trên toàn bộ `101,441` dòng xuất bản của bảng `predictions`, nhóm không có đích khớp trong kho (`no_match`) chiếm tới **`65,816` dòng (`64.88%`)**, gấp gần đôi nhóm có đích khớp (`matched`: `35,373` dòng = `34.87%`), phần còn lại gồm `242` dòng chưa duyệt (`0.24%`) và `10` dòng nhập nhằng (`0.01%`). Con số này cho thấy bài toán trọng tâm ngoài tập đánh giá top-5 chính là khả năng phân biệt ranh giới `matched` / `no_match`.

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

m3 = unified.load_json("m3_unified_summary")
cases = m3["forensic_errors"]["cases"]
status_dist = m3["labels"]["status_distribution"]

cause_map = {
    "heuristic_label_noise_model_correct": "Nhiễu<br>heuristic",
    "heuristic_false_positive_unmatchable": "Ngoài<br>kho",
    "upstream_m2_bibitem_parsing_and_id_prefix": "Lỗi M2<br>& DOI",
    "genuine_model_rank2_hyphenation_subsumption": "Lỗi thật<br>hạng 2",
}
cause_full = {
    "Nhiễu<br>heuristic": "Nhiễu heuristic (mô hình đúng hạng 1)",
    "Ngoài<br>kho": "Ngoài kho (đúng là no_match)",
    "Lỗi M2<br>& DOI": "Lỗi tách \\bibitem M2 & tiền tố DOI",
    "Lỗi thật<br>hạng 2": "Lỗi thật hạng 2 (nonflat vs non-flat)",
}
cause_order = list(cause_map.values())
cause_counts = {lbl: 0 for lbl in cause_order}
for c in cases:
    cause_counts[cause_map[c["root_cause_classification"]]] += 1

status_order = ["no_match", "matched", "unreviewed", "ambiguous"]
status_vals = [status_dist.get(s, 0) for s in status_order]
total_pred = sum(status_vals)

fig = make_subplots(
    rows=1,
    cols=2,
    specs=[[{"type": "xy"}, {"type": "domain"}]],
    subplot_titles=(
        f"Phân loại {len(cases)} ca bất đồng",
        f"Cơ cấu {total_pred:,} dòng predictions",
    ),
    column_widths=[0.54, 0.46],
    horizontal_spacing=0.08,
)

fig.add_trace(
    go.Bar(
        x=cause_order,
        y=[cause_counts[k] for k in cause_order],
        customdata=[cause_full[k] for k in cause_order],
        marker_color=["#059669", "#f59e0b", "#7c3aed", "#dc2626"],
        text=[f"{cause_counts[k]} ca" for k in cause_order],
        textposition="outside",
        hovertemplate="%{customdata}<br>Số ca: %{y}<extra></extra>",
        showlegend=False,
    ),
    row=1,
    col=1,
)

fig.add_trace(
    go.Pie(
        labels=status_order,
        values=status_vals,
        hole=0.45,
        marker_colors=["#94a3b8", "#2563eb", "#f59e0b", "#dc2626"],
        textinfo="percent",
        textposition="auto",
        hovertemplate="%{label}: %{value:,} dòng (%{percent})<extra></extra>",
    ),
    row=1,
    col=2,
)

fig.update_yaxes(title_text="Số truy vấn", range=[0, 3.8], dtick=1, row=1, col=1)
fig.update_xaxes(tickangle=0, tickfont=dict(size=11), row=1, col=1)
fig.update_layout(
    title="<b>Kiểm toán 6 ca bất đồng & phân bố nhãn predictions</b>",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.16, xanchor="center", x=0.78),
    margin=dict(t=85, b=85, l=50, r=20),
)
unified.render_plotly(fig, height=450)
```

---

## 3. Tổng hợp hướng cải tiến hệ thống ở giai đoạn tiếp theo

Dựa trực tiếp trên bốn nhóm nguyên nhân đã xác định, hệ thống có thể được nâng cấp theo ba hướng trọng tâm:

1. **Bổ sung tầng từ chối khớp (`no_match`) có hiệu chuẩn xác suất:**
   - Trong thực tế, `64.88%` số mục trong bảng `predictions` là tài liệu ngoài kho tham chiếu arXiv (tương tự ca `Constacyclic2014`). Do mô hình xếp hạng hiện tại luôn trả top-5 ứng viên trên tập đóng của bài báo, bước phát triển tiếp theo cần gắn thêm bộ phân loại ngưỡng trên điểm logit cực đại $\max_j z_{ij}$, biên cách biệt so với ứng viên đứng nhì và chỉ báo xung đột năm/tác giả sau khi hiệu chuẩn xác suất để chủ động kết luận `no_match` khi độ tin cậy dưới ngưỡng an toàn.
2. **Đồng nhất biến thể gạch nối, mở rộng tiền tố DOI tạp chí và xử lý lặp tác giả `---.` ở Milestone 2:**
   - *Chuẩn hóa từ ghép gạch nối:* Sinh thêm biến thể ghép liền bên cạnh dạng tách từ (ví dụ quy đổi đồng thời `non-flat` thành cả `{non, flat}` lẫn `{nonflat}`) để giải quyết trực tiếp lỗi đảo hạng 1–2 như ca `Adhikary:2021xym`.
   - *Khắc phục đầu vào `\bibitem` và DOI tạp chí:* Bổ sung cơ chế nhận diện ký hiệu lặp tác giả (`---.`, `———`, `\bysame`) ở tầng phân tích `\bibitem` của Milestone 2 để kế thừa danh sách tác giả từ mục tham khảo liền trước, đồng thời bổ sung danh sách tiền tố DOI tạp chí nhúng thẳng mã arXiv (như `10.21105/astro.<id>`) vào bộ trích xuất đặc trưng định danh để xử lý ca `Soker2024CounterJet`.
3. **Ghép cặp hai phía tối ưu toàn cục (thuật toán Hungary) và khai thác ngữ cảnh trích dẫn từ Milestone 2:**
   - *Ghép cặp một–một nội bài báo:* Sau bước gộp trùng BibTeX ở Milestone 2, các mục `bibtex` khác nhau trong cùng một bài báo thường trỏ tới các tài liệu tham khảo phân biệt. Khi chuyển từ xếp hạng độc lập từng hàng sang tối ưu tổng điểm ghép cặp trên đồ thị hai phía $\mathcal{E}_p \times (\mathcal{R}_p \cup \{\varnothing\})$ bằng thuật toán Hungary (Kuhn–Munkres), một công trình nền tảng có tiêu đề ngắn (như `2005.04115` trong bài `2507.01070`, khi tác giả trích dẫn cả bài gốc năm `2020` lẫn bài mở rộng năm `2021`) sẽ không thể đồng thời chiếm vị trí hạng 1 của hai mục trích dẫn khác nhau.
   - *Đặc trưng ngữ cảnh câu chứa `\cite{}` từ bảng `elements` và `hierarchy`:* Nhờ các khóa `\cite{citation_key}` trong `elements` đã được đồng nhất xuyên phiên bản ở Chương 2, những câu văn xuôi trực tiếp chứa trích dẫn sẽ cung cấp tín hiệu ngữ nghĩa bổ sung rất giá trị cho các mục `bibtex` bị thiếu tiêu đề hoặc hỏng cấu trúc phân tích ở đầu vào.

---

## 4. Tài liệu tham khảo

- Kuhn, H. W. (1955). The Hungarian method for the assignment problem. *Naval Research Logistics Quarterly*, 2(1–2), 83–97.
- Niculescu-Mizil, A., & Caruana, R. (2005). Predicting good probabilities with supervised learning. *Proceedings of the 22nd International Conference on Machine Learning (ICML)*, 625–632.
- Đề bài Milestone 3: [Matching Statement](https://hcmus-cs-ta.github.io/lab-book/intro-ds/statement/matching)
