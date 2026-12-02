---
kernelspec:
  name: python3
  display_name: Python 3
---
# 3.4 Trích xuất đặc trưng & Mô hình xếp hạng

Bài toán đối sánh trích dẫn trong Milestone 3 được phát biểu dưới dạng bài toán xếp hạng ứng viên theo từng bài báo $p$: từ $m = |\mathcal{E}_p|$ mục tham khảo đã chuẩn hóa trong bảng `bibtex` và $n = |\mathcal{R}_p|$ tài liệu ứng viên trong bảng `references` của chính bài $p$, hệ thống dựng ma trận đặc trưng kích thước $m \times n \times 24$ và gán điểm xếp hạng cho mọi cặp $(e_i, r_j) \in \mathcal{E}_p \times \mathcal{R}_p$. Toàn bộ quy trình tiền xử lý, biến đổi đặc trưng, huấn luyện và suy luận vận hành trên CPU theo nguyên tắc **Zero External Knowledge** — không truy vấn API bên ngoài và không dùng mô hình ngôn ngữ tiền huấn luyện sẵn. Trên phân vùng huấn luyện gồm `2,505` bài báo (`34,334` truy vấn đã gán nhãn khớp: `1,014` thủ công và `33,320` tự động), hệ thống xử lý tổng cộng `1,561,952` cặp ứng viên (tỷ lệ dương trên âm `1 : 44.5`).

---

## 1. Tiền xử lý độc lập nhãn và kiểm soát chống rò rỉ dữ liệu

### 1.1. Biến đổi hàm thuần không phụ thuộc nhãn

Mọi hàm làm sạch và trích xuất đặc trưng chỉ tiếp nhận dữ liệu đầu vào nội tại của một bài báo $p$ gồm danh sách mục `bibtex` và danh sách ứng viên `references`, không đọc bảng nhãn ở bất kỳ bước nào. Nhờ thiết kế tách biệt này, các mục ở cả ba tập `train`, `valid`, `test` cũng như các mục chưa duyệt hoặc không có đích khớp (`no_match`, `ambiguous`, `unreviewed`) đều đi qua cùng một đường dẫn tính đặc trưng đồng nhất.

| Trường dữ liệu | Quy trình chuẩn hóa tất định | Mục tiêu xử lý |
|:---|:---|:---|
| **Văn bản LaTeX (`title`, `authors`, `journal`)** | Gỡ lệnh dấu thanh (`\"o` $\to$ `o`, `\v{c}` $\to$ `c`), ký tự đặc biệt (`\ss`, `\ae`, `\o`, `\l`), ánh xạ ký hiệu Hy Lạp sang tên Latin (`\alpha` $\to$ `alpha`), xóa các lệnh LaTeX còn lại cùng `$`, `{`, `}`, chuẩn hóa Unicode `NFKD` loại bỏ dấu tổ hợp và quy về chữ thường (`casefold`) | Đưa tên công trình viết dưới nhiều dạng mã hóa LaTeX về cùng bề mặt ký tự chuẩn |
| **Token tiêu đề** | Tách theo ký tự phi từ và loại bỏ nhóm từ hư tiếng Anh (`ENGLISH_STOP_WORDS`), nhưng giữ nguyên các từ đơn ký tự hoặc chữ–số ngắn | Bảo toàn các ký hiệu toán – đồ thị quan trọng khi so khớp tiêu đề (chẳng hạn `c6`, `w4`, `x`, `3d`) |
| **Tác giả (`authors`, `ref_authors`)** | Tách chuỗi theo từ nối `and`, nhận diện cả dạng `"Họ, Tên"` lẫn `"Tên Họ"`, lược hậu tố học hàm/thế hệ (`Jr.`, `Sr.`, `II`, `III`, `IV`), trích cặp khóa `(họ, chữ_cái_đầu_tên)`; loại bỏ cụm `et al.` / `others` và giữ nguyên tên tập thể chứa từ `collaboration` | Chuẩn hóa biến thể viết tắt tên riêng mà không làm mất định danh của nhóm nghiên cứu lớn |
| **Mã arXiv (`url`, `doi`, `journal`, `title`)** | Quét tuần tự bốn trường trên ở mục `bibtex`, chỉ trích xuất khi chuỗi có chứa từ khóa `arxiv` (gồm cả DOI dạng `10.48550/arXiv.*`); hỗ trợ mã mới `YYMM.NNNN(N)` và mã phân lớp cũ `archive/NNNNNNN`, loại bỏ hậu tố phiên bản `vN` và phân lớp phụ (`cs.CV/0101001` $\to$ `cs/0101001`) | Tránh bắt nhầm số tập/số trang tạp chí dạng `YYYY.NNNN` thành mã định danh arXiv |
| **Năm xuất bản (`year`, `ref_submission_date`)** | Trích 4 chữ số đầu tiên nằm trong miền hợp lệ `[1900, 2100]`; nếu thiếu hoặc ngoài miền thì trả giá trị rỗng kèm cờ đánh dấu khuyết | Chuẩn hóa mốc thời gian giữa ngày công bố tham khảo và ngày nộp bản thảo lên arXiv |

### 1.2. Cô lập tập dữ liệu và lưu trữ tham số tường minh

Để loại trừ rò rỉ thông tin từ tập kiểm định và tập kiểm thử vào không gian đặc trưng:
- Bộ biến đổi `TF-IDF` n-gram ký tự cấp từ (`char_wb`, độ dài $n \in \{3, 4, 5\}$, tần suất xuất hiện tối thiểu `min_df = 2`, giới hạn từ vựng tối đa `200,000` cụm) chỉ được khớp trên các tiêu đề thuộc `2,505` bài báo tập `train`, tạo thành từ điển **`109,864` cụm ký tự**. Trong quá trình kiểm định chéo `Group K-Fold` 5 nếp, bộ chuẩn hóa Z-score ($\mu, \sigma$) của từng nếp cũng được ước lượng lại chỉ trên các bài huấn luyện của nếp đó.
- Tập `valid` (`10` bài báo, `511` truy vấn khớp) chỉ được dùng để kiểm chứng sau khi đã chốt mô hình trên kiểm định chéo; tập `test` (`10` bài báo, `528` truy vấn khớp) được giữ cô lập khỏi toàn bộ công đoạn huấn luyện và chọn siêu tham số.
- Toàn bộ cấu hình, từ điển `TF-IDF` và trọng số mô hình tuyến tính được lưu ở định dạng văn bản `JSON` tường minh kèm kiểm tra phiên bản hợp đồng đặc trưng `features-v1` và thứ tự `24` cột (thay vì tuần tự hóa nhị phân như `pickle`), bảo đảm khả năng đọc kiểm tra trực tiếp và an toàn khi nạp lại trên môi trường suy luận.

---

## 2. Thiết kế 24 đặc trưng thuộc 5 nhóm và phân tích đơn biến

### 2.1. Đặc tả toán học của 24 đặc trưng

Với mỗi cặp $(e_i, r_j)$ trong ma trận $m \times n$ của bài báo $p$, ký hiệu $\tilde{t}_e, \tilde{t}_r$ là tiêu đề sau chuẩn hóa, $T_e, T_r$ là tập token tiêu đề, $A_e, A_r$ là danh sách khóa tác giả đã chuẩn hóa, $id_e, id_r$ là mã arXiv và $y_e, y_r$ là năm xuất bản. Hệ thống xây dựng `24` đặc trưng chia thành `5` nhóm:

| Nhóm | Tên đặc trưng | Định nghĩa / Công thức tính | Ý nghĩa phân biệt |
|:---|:---|:---|:---|
| **`id`** (`3`) | `id_exact` | $\mathbb{I}[id_e \neq \varnothing \land id_e = id_r]$ | Khớp trực tiếp mã arXiv đã chuẩn hóa giữa mục BibTeX và ứng viên |
| | `entry_has_id` | $\mathbb{I}[id_e \neq \varnothing]$ | Cờ báo mục BibTeX có khai báo mã arXiv trong siêu dữ liệu |
| | `id_conflict` | $\mathbb{I}[id_e \neq \varnothing \land id_e \neq id_r]$ | Mục trích dẫn nêu rõ một mã arXiv khác với mã của ứng viên đang xét |
| **`title`** (`9`) | `jaccard` | $|T_e \cap T_r| / |T_e \cup T_r|$ (bằng `0` nếu hợp rỗng) | Độ chồng lấp từ vựng đối xứng của hai tiêu đề |
| | `contain_e_in_r` | $|T_e \cap T_r| / |T_e|$ | Tỷ lệ từ của tiêu đề trích dẫn xuất hiện trong tiêu đề ứng viên |
| | `contain_r_in_e` | $|T_e \cap T_r| / |T_r|$ | Tỷ lệ từ của tiêu đề ứng viên xuất hiện trong tiêu đề trích dẫn |
| | `token_set_ratio` | Điểm RapidFuzz `token_set_ratio`($\tilde{t}_e, \tilde{t}_r$) $/ 100$ (bằng `0` nếu thiếu tiêu đề) | Độ tương đồng tập từ cho phép đảo trật tự và chèn thêm từ phụ |
| | `partial_ratio` | Điểm RapidFuzz `partial_ratio`($\tilde{t}_e, \tilde{t}_r$) $/ 100$ (bằng `0` nếu thiếu tiêu đề) | Bắt đoạn tiêu đề con trùng khớp khi tiêu đề bị cắt ngắn |
| | `tfidf_char_cos` | Tích vô hướng vector `TF-IDF` (`char_wb` 3–5-gram) chuẩn hóa $L_2$, cắt miền $[0, 1]$ | Chịu lỗi ghép/tách dấu gạch nối, viết tắt và ký tự LaTeX còn sót |
| | `len_ratio` | $\min(|T_e|, |T_r|) / \max(|T_e|, |T_r|)$ | Phát hiện trường hợp tiêu đề quá ngắn vô tình lọt vào tiêu đề dài hơn |
| | `title_exact` | $\mathbb{I}[\tilde{t}_e \neq \varnothing \land \tilde{t}_e = \tilde{t}_r]$ | Khớp trùng chuỗi tiêu đề sau khi khử LaTeX và dấu câu |
| | `entry_title_missing` | $\mathbb{I}[\tilde{t}_e = \varnothing]$ | Phân biệt truy vấn khuyết tiêu đề với cặp có tiêu đề nhưng lệch nội dung |
| **`author`** (`4`) | `first_author_match` | $\mathbb{I}[A_e \neq \varnothing \land A_r \neq \varnothing \land A_{e,0}^{\text{surname}} = A_{r,0}^{\text{surname}}]$ | So khớp họ của tác giả đứng đầu danh sách |
| | `author_jaccard` | $|S_e \cap S_r| / |S_e \cup S_r|$ với $S$ là tập họ tác giả | Mức độ trùng khớp toàn bộ danh sách đồng tác giả |
| | `author_overlap` | $|S_e \cap S_r|$ | Số lượng họ tác giả trùng nhau (hữu ích khi danh sách dài) |
| | `entry_authors_missing` | $\mathbb{I}[|A_e| = 0]$ | Cờ báo mục BibTeX thiếu thông tin tác giả |
| **`year`** (`3`) | `year_delta` | $y_e - y_r$ nếu cả hai năm cùng hợp lệ, ngược lại `0` | Độ lệch năm có dấu (bản tạp chí thường ra sau bản arXiv `0–1` năm) |
| | `abs_year_delta_le1` | $\mathbb{I}[y_e, y_r \neq \varnothing \land |y_e - y_r| \le 1]$ | Xác nhận khoảng thời gian công bố tương thích |
| | `year_missing` | $\mathbb{I}[y_e = \varnothing \lor y_r = \varnothing]$ | Cờ báo khuyết thông tin năm ở một trong hai phía |
| **`group`** (`5`) | `title_rank_in_entry` | Thứ hạng của ứng viên $j$ trong hàng $i$ theo $-s_{ij}$ với $s_{ij} = \max(\texttt{tfidf\_char\_cos}_{ij}, \texttt{token\_set\_ratio}_{ij})$ | Vị trí tương đối của ứng viên so với các ứng viên cạnh tranh cùng truy vấn |
| | `gap_to_best` | $\max_k s_{ik} - s_{ij}$ | Khoảng cách điểm giữa ứng viên $j$ và ứng viên tiêu đề cao nhất của mục $i$ |
| | `z_in_entry` | $(s_{ij} - \bar{s}_{i\cdot}) / \sigma_{i\cdot}$ (bằng `0` nếu $\sigma_{i\cdot} = 0$) | Độ nổi bật chuẩn hóa của ứng viên $j$ trên phân phối điểm nội mục $i$ |
| | `mutual_best` | $\mathbb{I}[s_{ij} = \max_k s_{ik} = \max_\ell s_{\ell j} > 0]$ | Ứng viên $j$ và mục $i$ đồng thời là cặp có điểm cao nhất của nhau hai chiều |
| | `n_candidates` | $n = |\mathcal{R}_p|$ | Kích thước tập tham khảo của bài báo (hiệu chỉnh xác suất nền theo cỡ nhóm) |

Lưu ý rằng nhóm `group` chỉ dùng điểm tương đồng không giám sát $s_{ij}$ trên chính ma trận $m \times n$ của bài báo $p$, nên vận hành hợp lệ tại bước suy luận mà không chạm vào nhãn.

### 2.2. Phân tích phân biệt đơn biến và cơ chế bù trừ trọng số tuyến tính

Thực nghiệm đo khả năng phân biệt đơn biến của từng đặc trưng trên toàn bộ `1,561,952` cặp thuộc tập `train` (`34,334` cặp dương và `1,527,618` cặp âm) kết hợp với vector trọng số chuẩn hóa của mô hình `Logistic Regression (C = 0.1)` (hệ số chặn `-16.4441`) bộc lộ ba đặc tính cấu trúc quan trọng:

1. **Sức mạnh phân tách nội nhóm của `gap_to_best` và `title_rank_in_entry`:** Do khoảng cách điểm tới ứng viên đầu bảng càng nhỏ thì xác suất khớp càng cao, `gap_to_best` đạt trung bình `0.00065` trên cặp dương so với `0.5502` trên cặp âm. Giá trị `ROC-AUC` thô bằng `0.00105` tương ứng với sức phân biệt theo chiều nghịch $\mathrm{AUC}(-x) = 1 - 0.00105 = \mathbf{0.99895}$ — cao nhất trong cả 24 đặc trưng — và nhận trọng số âm lớn nhất trong mô hình tuyến tính (**`-3.3166`**). Tương tự, `title_rank_in_entry` có giá trị trung bình `1.096` ở cặp dương so với `35.146` ở cặp âm ($\mathrm{AUC}(-x) = \mathbf{0.99779}$).
2. **Độ đặc hiệu của tín hiệu mã arXiv:** Đặc trưng `id_exact` có giá trị trung bình `0.21675` ở cặp dương (tức `21.68%` truy vấn khớp có kèm mã arXiv) và bằng **`0.000000`** trên toàn bộ `1,527,618` cặp âm (`0` dương tính giả). Nhờ độ tinh khiết này, `id_exact` mang trọng số dương lớn nhất (**`+3.2443`**), còn `id_conflict` mang trọng số phạt **`-1.4527`** để loại trừ các ứng viên có mã định danh xung đột.
3. **Bù trừ đa cộng tuyến giữa các độ đo tiêu đề bất đối xứng và đối xứng:** Dù `token_set_ratio` (`AUC = 0.9950`) và `contain_e_in_r` (`AUC = 0.9954`) đều đạt `ROC-AUC` đơn biến rất cao, trung bình của `token_set_ratio` trên cặp âm lên tới `0.4462` (cao gấp `8.3` lần `jaccard = 0.0538`) vì chỉ cần tiêu đề trích dẫn ngắn nằm gọn trong một tiêu đề ứng viên dài hơn là điểm bao hàm đã vọt cao. Khi tối ưu đồng thời cả 24 biến, hồi quy Logistic dồn trọng số dương vào các độ đo đối xứng và nhạy biến thể ký tự (`jaccard: +1.8816`, `tfidf_char_cos: +1.5148`, `z_in_entry: +1.1667`, `title_exact: +1.0095`, `len_ratio: +0.8848`), đồng thời gán **trọng số âm cho `token_set_ratio` (`-1.6262`), `contain_e_in_r` (`-1.5120`) và `contain_r_in_e` (`-0.8230`)** để hiệu chỉnh thiên lệch bao hàm một chiều. Riêng `entry_title_missing` bằng `0` trên toàn bộ `34,334` truy vấn khớp của tập huấn luyện nên giữ trọng số `0.0000`.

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
feat_groups = m3["model_config"]["feature_groups"]
feat_order = m3["model_config"]["feature_order"]
e6 = m3["experiments"]["E6_features"]

group_of = {f: g for g, cols in feat_groups.items() for f in cols}
group_colors = {
    "id": "#dc2626",
    "title": "#2563eb",
    "author": "#059669",
    "year": "#d97706",
    "group": "#7c3aed",
}
group_labels = {
    "id": "Định danh (id)",
    "title": "Tiêu đề (title)",
    "author": "Tác giả (author)",
    "year": "Năm (year)",
    "group": "Cạnh tranh nội mục (group)",
}

ordered = list(reversed(feat_order))
coefs = [e6[f]["lr_coef"] for f in ordered]
raw_aucs = [e6[f]["auc"] for f in ordered]
dir_aucs = [max(a, 1.0 - a) for a in raw_aucs]
auc_texts = [f"{max(a, 1-a):.4f}" + (" (-)" if a < 0.5 else "") for a in raw_aucs]
colors = [group_colors[group_of[f]] for f in ordered]

fig = make_subplots(
    rows=1,
    cols=2,
    shared_yaxes=True,
    subplot_titles=(
        "Trọng số Logistic Regression (C = 0.1)",
        "Phân biệt đơn biến max(AUC, 1 − AUC)",
    ),
    horizontal_spacing=0.06,
)

for grp in ("id", "title", "author", "year", "group"):
    grp_feats = [f for f in ordered if group_of[f] == grp]
    fig.add_trace(
        go.Bar(
            name=group_labels[grp],
            y=grp_feats,
            x=[e6[f]["lr_coef"] for f in grp_feats],
            orientation="h",
            marker_color=group_colors[grp],
            text=[f"{e6[f]['lr_coef']:+.2f}" for f in grp_feats],
            textposition="outside",
            customdata=[
                [e6[f]["mean_true"], e6[f]["mean_false"], e6[f]["lgb_gain"]]
                for f in grp_feats
            ],
            hovertemplate=(
                "<b>%{y}</b><br>Trọng số LR: %{x:+.4f}<br>"
                "Mean (dương): %{customdata[0]:.4f}<br>"
                "Mean (âm): %{customdata[1]:.4f}<br>"
                "LightGBM gain: %{customdata[2]:,.1f}<extra></extra>"
            ),
            legendgroup=grp,
        ),
        row=1,
        col=1,
    )

fig.add_trace(
    go.Bar(
        name="ROC-AUC đơn biến",
        y=ordered,
        x=dir_aucs,
        orientation="h",
        marker_color=colors,
        opacity=0.82,
        text=auc_texts,
        textposition="outside",
        customdata=raw_aucs,
        hovertemplate="<b>%{y}</b><br>AUC có hướng: %{x:.4f}<br>AUC thô: %{customdata:.4f}<extra></extra>",
        showlegend=False,
    ),
    row=1,
    col=2,
)

fig.add_vline(x=0, line_width=1, line_color="#64748b", row=1, col=1)
fig.add_vline(x=0.5, line_width=1, line_dash="dash", line_color="#64748b", row=1, col=2)
fig.update_xaxes(title_text="Hệ số chuẩn hóa", range=[-4.3, 4.3], row=1, col=1)
fig.update_xaxes(title_text="ROC-AUC theo hướng phân biệt ((-): nghịch biến)", range=[0.48, 1.15], row=1, col=2)
fig.update_layout(
    barmode="overlay",
    title="Hồ sơ 24 đặc trưng trên 1,561,952 cặp huấn luyện (AUC đơn biến & trọng số mô hình)",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.10, xanchor="center", x=0.5),
    margin=dict(t=80, b=85, l=160, r=30),
)
unified.render_plotly(fig, height=700)
```

---

## 3. Lựa chọn mô hình và siêu tham số qua Group K-Fold 5 nếp

### 3.1. Các họ mô hình và cơ chế tăng cường dữ liệu che mã định danh

Hệ thống đối chiếu ba phương pháp xếp hạng trên cùng ma trận `24` đặc trưng:
- **Mô hình cơ sở (`Baseline`):** Không qua huấn luyện; chấm điểm thuần túy bằng độ tương đồng tiêu đề chuẩn hóa `token_set_ratio / 100` (bằng `0` nếu một trong hai tiêu đề rỗng).
- **Hồi quy Logistic (`Logistic Regression`):** Phân loại theo từng cặp trên 24 đặc trưng đã chuẩn hóa Z-score, đặt `class_weight="balanced"` để cân bằng tỷ lệ dương/âm `1 : 44.5`, khảo sát ba mức điều chuẩn nghịch đảo $C \in \{0.1, 1.0, 10.0\}$.
- **LightGBM `LambdaRank`:** Xếp hạng danh sách (`lambdarank`) tối ưu trực tiếp `NDCG@5` theo nhóm từng truy vấn, chạy tất định trên `2` luồng CPU (`seed = 42`), khảo sát hai độ sâu cây: `(num_leaves=15, n_estimators=300, min_data_in_leaf=20)` và `(num_leaves=31, n_estimators=500, min_data_in_leaf=50)` tại `learning_rate = 0.05`. Khi hai ứng viên bằng điểm, thứ hạng phá hòa tất định theo `ref_arxiv_id` tăng dần.

Bên cạnh cấu hình chuẩn (`augment = False`), nhóm kiểm thử cơ chế **nhân bản che mã định danh (`augment = True`)**: đối với mỗi truy vấn huấn luyện có sẵn mã arXiv (`entry_has_id = 1`), hàm băm `SHA-256` trên bộ khóa `(arxiv_id, citation_key, seed=42)` chọn ngẫu nhiên xác định `50%` truy vấn để tạo thêm một bản sao trong đó cả `3` đặc trưng nhóm `id` đều bị đặt về `0`. Mục tiêu là kiểm tra liệu việc ép mô hình học cách xếp hạng khi mất ID có cải thiện khả năng tổng quát hóa hay làm suy giảm độ chính xác trên dữ liệu thực tế.

### 3.2. Kết quả kiểm định chéo 5 nếp theo nhóm bài báo

Để không làm rò rỉ đặc trưng ngữ cảnh hoặc phong cách trích dẫn của cùng một bài báo giữa tập huấn luyện và tập thẩm định trong kiểm định chéo, `GroupKFold(n_splits=5)` gom nhóm chặt chẽ theo `arxiv_id`: toàn bộ truy vấn của một bài báo luôn rơi vào cùng một nếp. Cả `10` cấu hình (`5` mô hình $\times$ `2` chế độ `augment`) được đánh giá đồng thời ở **chế độ thường** (đầy đủ 24 đặc trưng) và **chế độ che 100% mã định danh** (đặt cả 3 cột nhóm `id` của tập kiểm tra về `0`).

| STT | Mô hình | Siêu tham số | `augment` | Thường (`manual`, `n=1,014`) | Thường (`all`, `n=34,334`) | Che ID (`manual`, `n=1,014`) | Che ID (`all`, `n=34,334`) |
|:---:|:---|:---|:---:|---:|---:|---:|---:|
| **0 (Chọn)** | **`LogisticRegression`** | **`C = 0.1`** | **`False`** | **`1.000000`** | **`0.999898`** | **`1.000000`** | `0.997018` |
| 1 | `LogisticRegression` | `C = 1.0` | `False` | `1.000000` | `0.999898` | `1.000000` | `0.996753` |
| 2 | `LogisticRegression` | `C = 10.0` | `False` | `1.000000` | `0.999898` | `1.000000` | `0.996776` |
| 3 | `LightGBM LambdaRank` | `15 leaves, 300 trees` | `False` | `1.000000` | `0.999869` | `1.000000` | `0.997054` |
| 4 | `LightGBM LambdaRank` | `31 leaves, 500 trees` | `False` | `1.000000` | `0.999854` | `1.000000` | `0.996792` |
| 5 | `LogisticRegression` | `C = 0.1` | `True` | `1.000000` | `0.999869` | `1.000000` | `0.998650` |
| 6 | `LogisticRegression` | `C = 1.0` | `True` | `1.000000` | `0.999854` | `1.000000` | `0.998628` |
| 7 | `LogisticRegression` | `C = 10.0` | `True` | `1.000000` | `0.999840` | `1.000000` | `0.998662` |
| 8 | `LightGBM LambdaRank` | `15 leaves, 300 trees` | `True` | `1.000000` | `0.999869` | `1.000000` | `0.999081` |
| 9 | `LightGBM LambdaRank` | `31 leaves, 500 trees` | `True` | `1.000000` | `0.999869` | `1.000000` | **`0.999100`** |

Quy tắc chọn cấu hình ưu tiên theo thứ tự từ điển `(CV MRR@5 manual thường, CV MRR@5 manual che ID, -order)` đã dẫn tới ba nhận xét rõ ràng:
1. **Tiêu chuẩn chọn `Logistic Regression (C = 0.1, augment = False)`:** Cả 10 cấu hình đều chạm trần **`1.000000`** trên toàn bộ `1,014` truy vấn gán nhãn thủ công ở cả chế độ thường lẫn chế độ che 100% mã định danh. Khi hòa ở hai tiêu chí ưu tiên, nguyên tắc chọn mô hình đơn giản và điều chuẩn mạnh nhất chọn cấu hình #0 (`Logistic Regression C = 0.1, augment = False`), đồng thời đây cũng là cấu hình đạt điểm cao nhất trên toàn tập `34,334` truy vấn ở chế độ thường (**`0.999898`**, nhỉnh hơn `LightGBM LambdaRank` đạt `0.999869` / `0.999854`).
2. **Đánh đổi của `augment = True`:** Nhân bản che ID không làm tăng điểm ở điều kiện chuẩn (thậm chí giảm nhẹ `0.999898` xuống `0.999869` do giảm trọng số tin cậy vào `id_exact`), nhưng trong kịch bản giả lập mất toàn bộ URL/DOI (`Che ID, all`), `augment = True` giúp `Logistic Regression (C = 0.1)` tăng từ `0.997018` lên `0.998650` và giúp `LightGBM (31 leaves)` đạt `0.999100`.
3. **Chi phí huấn luyện trên CPU:** Toàn bộ tiến trình huấn luyện (`2` luồng CPU, đỉnh bộ nhớ `2,393.5 MB`) kết thúc trong **`476.26` giây** (`7.94` phút), trong đó `407.85` giây dành cho `50` lượt huấn luyện kiểm định chéo (`10` cấu hình $\times$ `5` nếp), `30.25` giây dựng ma trận đặc trưng `1,561,952` cặp, `5.10` giây khớp bộ biến đổi `TF-IDF`, và chỉ **`1.81` giây** để huấn luyện mô hình `Logistic Regression (C = 0.1)` cuối cùng trên toàn tập `train`. Kết quả đánh giá trên tập `valid` và `test` độc lập (đều đạt `MRR@5 = 1.000000`) được trình bày chi tiết tại [mục 3.5](05-evaluation-validation.md).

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
cv = m3["training_report"]["cv"]

labels = []
for r in cv:
    tag = "+Aug" if r["augment"] else "Base"
    if r["kind"] == "logistic":
        name = f"LR C={r['params']['C']} ({tag})"
    else:
        name = f"LGB {r['params']['num_leaves']}L ({tag})"
    labels.append(name)

norm_all = [r["normal"]["all"]["mrr@5"] for r in cv]
mask_all = [r["masked"]["all"]["mrr@5"] for r in cv]
norm_man = [r["normal"]["manual"]["mrr@5"] for r in cv]

fig = go.Figure()
fig.add_trace(
    go.Bar(
        name="Thường — Toàn bộ 34,334 truy vấn",
        x=labels,
        y=norm_all,
        marker_color="#2563eb",
        text=[f"{v:.5f}" for v in norm_all],
        textposition="outside",
        textfont=dict(size=9),
        hovertemplate="%{x}<br>Thường (all): %{y:.6f}<extra></extra>",
    )
)
fig.add_trace(
    go.Bar(
        name="Che 100% ID — Toàn bộ 34,334 truy vấn",
        x=labels,
        y=mask_all,
        marker_color="#f59e0b",
        text=[f"{v:.5f}" for v in mask_all],
        textposition="outside",
        textfont=dict(size=9),
        hovertemplate="%{x}<br>Che ID (all): %{y:.6f}<extra></extra>",
    )
)
fig.add_trace(
    go.Scatter(
        name="Nhãn thủ công (1,014 truy vấn — thường & che ID)",
        x=labels,
        y=norm_man,
        mode="lines+markers",
        line=dict(color="#059669", width=2, dash="dot"),
        marker=dict(size=7, color="#059669"),
        hovertemplate="%{x}<br>Manual MRR@5: %{y:.6f}<extra></extra>",
    )
)

fig.add_annotation(
    x=labels[0],
    y=norm_all[0],
    text="Cấu hình chọn (#0): LR C=0.1, Base",
    showarrow=True,
    arrowhead=2,
    ax=65,
    ay=-28,
    bgcolor="#eff6ff",
    bordercolor="#2563eb",
)

fig.update_yaxes(title_text="CV MRR@5 (phóng cận trục tung)", range=[0.9960, 1.0009])
fig.update_xaxes(tickangle=-25)
fig.update_layout(
    barmode="group",
    title="Chọn siêu tham số qua Group K-Fold 5 nếp (2,505 bài train)",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.30, xanchor="center", x=0.5),
    margin=dict(t=75, b=115, l=65, r=25),
)
unified.render_plotly(fig, height=480)
```

---

## 4. Thực nghiệm đối chứng loại bỏ nhóm đặc trưng

Để đo mức độ đóng góp thực chất của từng nhóm đặc trưng trên cấu hình đã chọn (`Logistic Regression C = 0.1, augment = False`), phép thử đối chứng lần lượt loại bỏ từng nhóm (`-id`, `-title`, `-author`, `-year`, `-group`) bằng cách đặt giá trị các cột tương ứng về `0.0` và chạy lại toàn bộ `Group K-Fold` 5 nếp trên tập `train` (`34,334` truy vấn) ở cả chế độ thường và chế độ che mã định danh.

| Biến thể đối chứng | Thường (`all`, `n=34,334`) | Chênh lệch $\Delta$ (`normal.all`) | Thường (`manual`, `n=1,014`) | Che ID (`all`, `n=34,334`) | Che ID (`manual`, `n=1,014`) |
|:---|---:|---:|---:|---:|---:|
| **`full` (24 đặc trưng)** | **`0.999898`** | `0.000000` | **`1.000000`** | `0.997018` | `1.000000` |
| **`-id`** (bỏ `3` đặc trưng) | `0.998706` | `-0.001192` | `1.000000` | `0.998706` | `1.000000` |
| **`-title`** (bỏ `9` đặc trưng) | `0.999192` | `-0.000706` | **`0.999211`** | `0.997188` | **`0.999211`** |
| **`-author`** (bỏ `4` đặc trưng) | `0.999883` | `-0.000015` | `1.000000` | **`0.996048`** | `1.000000` |
| **`-year`** (bỏ `3` đặc trưng) | `0.999898` | `0.000000` | `1.000000` | `0.996345` | `1.000000` |
| **`-group`** (bỏ `5` đặc trưng) | `0.999854` | `-0.000044` | `1.000000` | `0.998843` | `1.000000` |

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
abl = m3["experiments"]["E3_ablation"]

order = ["full", "-id", "-title", "-author", "-year", "-group"]
labels = {
    "full": "full (24 đặc trưng)",
    "-id": "-id (bỏ 3)",
    "-title": "-title (bỏ 9)*",
    "-author": "-author (bỏ 4)",
    "-year": "-year (bỏ 3)",
    "-group": "-group (bỏ 5)",
}

x_names = [labels[k] for k in order]
y_norm = [abl[k]["normal"]["all"]["mrr@5"] for k in order]
y_mask = [abl[k]["masked"]["all"]["mrr@5"] for k in order]
y_man_norm = [abl[k]["normal"]["manual"]["mrr@5"] for k in order]

fig = go.Figure()
fig.add_trace(
    go.Bar(
        name="Chế độ thường (all, n=34,334)",
        x=x_names,
        y=y_norm,
        marker_color="#2563eb",
        text=[f"{v:.5f}" for v in y_norm],
        textposition="outside",
        hovertemplate="%{x}<br>Thường (all): %{y:.6f}<extra></extra>",
    )
)
fig.add_trace(
    go.Bar(
        name="Che 100% mã định danh (all, n=34,334)",
        x=x_names,
        y=y_mask,
        marker_color="#dc2626",
        text=[f"{v:.5f}" for v in y_mask],
        textposition="outside",
        hovertemplate="%{x}<br>Che ID (all): %{y:.6f}<extra></extra>",
    )
)
fig.add_trace(
    go.Scatter(
        name="Thủ công (manual, n=1,014)",
        x=x_names,
        y=y_man_norm,
        mode="lines+markers",
        line=dict(color="#059669", width=2, dash="dot"),
        marker=dict(size=8, color="#059669"),
        hovertemplate="%{x}<br>Manual: %{y:.6f}<extra></extra>",
    )
)

fig.update_yaxes(title_text="CV MRR@5 (phóng cận trục tung)", range=[0.9955, 1.0007])
fig.update_layout(
    barmode="group",
    title="Đối chứng loại bỏ nhóm đặc trưng (*: -title còn giữ tín hiệu qua group)",
    template="plotly_white",
    legend=dict(orientation="h", yanchor="top", y=-0.22, xanchor="center", x=0.5),
    margin=dict(t=75, b=85, l=65, r=25),
)
unified.render_plotly(fig, height=460)
```

Từ bảng số liệu và biểu đồ đối chứng, có thể rút ra ba kết luận thực nghiệm cùng hai lưu ý phương pháp luận quan trọng:

1. **Vai trò bổ trợ rõ nét giữa định danh, tiêu đề và cặp tác giả – năm:**
   - Ở chế độ thường (`normal`), **`-id`** gây mức sụt giảm lớn nhất trên toàn tập (`0.999898` $\to$ `0.998706`, $\Delta = -0.001192$) do một số truy vấn nhãn tự động có tiêu đề BibTeX bị biến dạng hoặc thiếu ngữ cảnh nhưng vẫn còn giữ mã arXiv trong `url`/`doi`/`journal`. Trong khi đó, **`-title`** là biến thể duy nhất làm tụt điểm trên tập thủ công sạch (`1.000000` $\to$ `0.999211`).
   - Khi che đi toàn bộ mã arXiv (`masked`), nhóm **`-author`** (`0.996048`, giảm `0.000970` so với `full` che ID) và **`-year`** (`0.996345`, giảm `0.000673`) trở thành hai yếu tố gây suy giảm mạnh nhất, chứng tỏ thông tin đồng tác giả và độ lệch năm là tuyến phòng thủ thiết yếu giúp tách bạch các bài báo cùng chủ đề khi thiếu liên kết định danh trực tiếp.
2. **Lưu ý phương pháp luận khi bỏ nhánh `-title`:** Trong cài đặt của phép thử đối chứng, việc loại bỏ một nhóm đặc trưng được thực hiện bằng cách gán giá trị `0.0` cho các cột thuộc nhóm đó trên ma trận đặc trưng đã trích xuất sẵn rồi huấn luyện lại mô hình. Do 5 đặc trưng của nhóm `group` (`title_rank_in_entry`, `gap_to_best`, `z_in_entry`, `mutual_best`, `n_candidates`) đã được tổng hợp từ trước dựa trên độ tương đồng tiêu đề $\max(\texttt{tfidf\_char\_cos}, \texttt{token\_set\_ratio})$, cấu hình **`-title` chỉ xóa bỏ trực tiếp 9 cột tiêu đề nhưng vẫn gián tiếp giữ lại thông tin thứ hạng tiêu đề nội mục qua nhóm `group`**. Vì vậy kết quả `0.999192` của `-title` phản ánh mức suy giảm khi mất độ đo tiêu đề chi tiết nhưng còn giữ thứ hạng tương đối trong bài, chứ chưa phải kịch bản loại bỏ thông tin tiêu đề ngay từ tầng nguyên thủy.
3. **Hiện tượng tái phân bổ trọng số ở `-id` và `-group` trong chế độ che ID:** Ở phép đánh giá `masked`, biến thể `-id` (`0.998706`) và `-group` (`0.998843`) đạt `MRR@5` cao hơn cấu hình `full` (`0.997018`). Nguyên nhân nằm ở cấu hình huấn luyện của `full` (`augment = False`): khi được phép dùng đủ `24` đặc trưng trong lúc huấn luyện, `full` đặt trọng số rất lớn vào `id_exact` (`+3.2443`), `entry_has_id` (`-0.8896`) và các biến cạnh tranh nội mục; do đó khi các cột `id` bị ép về `0` đột ngột ở lúc kiểm tra `masked`, mô hình chưa được tái cân chỉnh trọng số cho phần còn lại. Ngược lại, các mô hình đối chứng `-id` và `-group` được huấn luyện lại từ đầu trên không gian thiếu nhóm đặc trưng đó nên tự phân bổ lại toàn bộ trọng số vào các tín hiệu `title`, `author` và `year`.

---

## 5. Tài liệu tham khảo

- Cox, D. R. (1958). The regression analysis of binary sequences. *Journal of the Royal Statistical Society: Series B*, 20(2), 215–232.
- Robertson, S., & Zaragoza, H. (2009). The probabilistic relevance framework: BM25 and beyond. *Foundations and Trends in Information Retrieval*, 3(4), 333–389.
- Burges, C. J. C. (2010). *From RankNet to LambdaRank to LambdaMART: An Overview*. Microsoft Research Technical Report MSR-TR-2010-82.
- Ke, G., Meng, Q., Finley, T., Wang, T., Chen, W., Ma, W., Ye, Q., & Liu, T.-Y. (2017). LightGBM: A highly efficient gradient boosting decision tree. *Advances in Neural Information Processing Systems (NeurIPS)*, 30, 3146–3154.
- Đề bài Milestone 3: [Matching Statement](https://hcmus-cs-ta.github.io/lab-book/intro-ds/statement/matching)
