# Khai thác, Phân tích và Đối sánh Dữ liệu arXiv

Kho mã nguồn của nhóm 02 cho đồ án môn Nhập môn Khoa học Dữ liệu (Khoa Công nghệ Thông tin, Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM). Pipeline xử lý 25,000 bài báo arXiv qua ba giai đoạn: thu thập dữ liệu thô (Milestone 1), phân tích cú pháp LaTeX/BibTeX (Milestone 2) và đối sánh trích dẫn trên CPU không dùng tri thức ngoài (Milestone 3).

Báo cáo phân tích chi tiết được biên soạn dưới dạng Jupyter Book trong thư mục [`jupyter-book/`](jupyter-book/) và xuất bản tại [https://chickendev-cyber.github.io/arvix-report/](https://chickendev-cyber.github.io/arvix-report/).

## Thành viên và phân vùng dữ liệu

Tập dữ liệu gồm năm dải arXiv ID liên tiếp (lấy cả hai đầu mút theo [`src/arxiv_pipeline/config.py`](src/arxiv_pipeline/config.py)), thu thập toàn bộ phiên bản của mỗi bài báo:

| Thành viên | `owner` | Dải arXiv ID | Phần phụ trách chính |
| :--- | :--- | :--- | :--- |
| Phạm Minh Trọng | `trong` | `2504.17523 - 2505.00665` | Đặc tả chung, pipeline M1/M2/M3, phân tập và đóng gói 6 bảng dữ liệu |
| Trịnh Nguyễn Huỳnh Nhi | `huynh-nhi` | `2409.03594 - 2409.08593` | Metadata OAI-PMH (M1), gom file TeX theo luồng biên dịch (M2), chuẩn bị 5 bảng đầu vào (M3) |
| Ngô Mẫn Nhi | `man-nhi` | `2501.12642 - 2501.17641` | Tham chiếu Semantic Scholar (M1), trích xuất BibTeX/remap (M2), gán nhãn manual và heuristic (M3) |
| Huỳnh Huy Hoàng | `hoang` | `2503.06914 - 2503.11913` | Thống kê và benchmark M1, dựng cây phân cấp (M2), đánh giá MRR@5 và kiểm định dataset (M3) |
| Nguyễn Phúc Khang | `khang` | `2506.20788 - 2507.01658` | Tải và lọc mã nguồn TeX (M1), làm sạch và chuẩn hóa prose/math (M2), đặc trưng và mô hình (M3) |

## Cấu trúc thư mục

```text
arXiv/
├── requirements.txt                  # Trỏ tới src/requirements.txt
├── src/
│   ├── requirements.txt              # Thư viện chung để chạy cả M1, M2 và M3
│   ├── colab_baseline_smoke.ipynb    # Notebook chạy crawl & benchmark M1 trên Colab CPU
│   ├── m1_benchmark_colab.ipynb      # Notebook đo benchmark biến thể S2-Batch M1
│   ├── m1_benchmark_colab.py         # Bản script Python chạy benchmark M1
│   ├── m2_colab_runbook.ipynb        # Notebook parse & checkpoint M2 trên Colab CPU
│   ├── m3_data_prep_colab.ipynb      # Notebook Module A chuẩn bị 5 bảng đầu vào M3
│   ├── m3_colab_runbook.ipynb        # Notebook chạy pipeline M3 và xuất 6 bảng Parquet
│   └── arxiv_pipeline/
│       ├── discovery/, metadata/, sources/, references/, runner/,
│       │   collection/, snapshots/, statistics/, benchmark/, validation/   # Milestone 1
│       ├── gathering/, standardization/, hierarchy/, bibtex/, parsing/      # Milestone 2
│       └── matching/                                                        # Milestone 3
├── manual/                           # Nhãn thủ công của 5 thành viên (*.parquet)
├── templates/                        # Mẫu tạo file gán nhãn thủ công (CSV/Parquet)
├── configs/m3_sources.example.json   # Cấu hình mẫu đầu vào M3
├── tools/                            # Script hỗ trợ chạy benchmark và resume S2-Batch M1
├── jupyter-book/                     # Bản đồng bộ mã nguồn Jupyter Book (M1, M2, M3)
└── tests/                            # Bộ kiểm thử đơn vị và tích hợp offline
```

Các tài liệu kỹ thuật chi tiết hơn theo từng milestone nằm ở [`src/arxiv_pipeline/runner/README.md`](src/arxiv_pipeline/runner/README.md), [`src/arxiv_pipeline/parsing/README.md`](src/arxiv_pipeline/parsing/README.md), [`src/arxiv_pipeline/standardization/README.md`](src/arxiv_pipeline/standardization/README.md) và [`src/arxiv_pipeline/matching/README.md`](src/arxiv_pipeline/matching/README.md).

## Cài đặt môi trường

Yêu cầu Python 3.10 trở lên (các notebook chính thức chạy và kiểm chứng trên Google Colab CPU Linux). Từ thư mục gốc `arXiv/`:

```bash
python -m venv .venv
source .venv/bin/activate             # Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r src/requirements.txt
```

Chạy kiểm thử offline để xác nhận môi trường:

```bash
PYTHONPATH=src:tests python -m unittest discover -s tests
```

## Chạy pipeline theo từng giai đoạn

### Milestone 1: Thu thập dữ liệu (Crawling)

1. Kiểm tra chạy thử offline theo mock (không gửi request mạng):

   ```bash
   PYTHONPATH=src python -m arxiv_pipeline.runner --mock --owner trong --run-id test-mock --output-root /tmp/arxiv-mock
   ```

2. Chạy từng công đoạn hoặc toàn bộ pipeline thật trên Colab CPU:
   - Mở [`src/colab_baseline_smoke.ipynb`](src/colab_baseline_smoke.ipynb), chọn runtime CPU, điền `OWNER` và `COMMIT_SHA` đã push, rồi chạy toàn bộ notebook để crawl, đo RAM/thời gian/dung lượng qua `psutil` và sao lưu snapshot lên Google Drive.
   - Khi cần kiểm chứng nhánh đối chiếu S2-Batch (`POST /graph/v1/paper/batch`), dùng [`src/m1_benchmark_colab.ipynb`](src/m1_benchmark_colab.ipynb) kèm các script trong [`tools/`](tools/).
   - Gom kết quả các thành viên và xuất thống kê bằng `arxiv_pipeline.collection` và `arxiv_pipeline.statistics`.

### Milestone 2: Phân tích cú pháp và chuẩn hóa (Parsing)

1. Luồng xử lý cho từng bài báo đi theo thứ tự: `gathering` (lần theo `\documentclass`, `\input`, `\include` và `\bibliography`) -> `bibtex` (trích từ `.bib` và `\bibitem`, khử trùng lặp xuyên phiên bản, tạo `citation_remap`) -> `standardization` (làm sạch LaTeX, chuẩn hóa công thức toán về `$...$` và `\begin{equation}`, tách câu bằng backend `rule`) -> `hierarchy` (dựng cây phân cấp `document` -> `section` -> ... -> `sentence`/`formula`/`figure`) -> `parsing` (khử trùng lặp nội dung giữa các phiên bản và xuất 3 bảng `elements`, `hierarchy`, `bibtex`).
2. Chạy trên local hoặc Colab CPU:

   ```bash
   PYTHONPATH=src python -m arxiv_pipeline.parsing.benchmark \
     --corpus /path/to/m1_owner_corpus \
     --output-dir /path/to/m2_output \
     --backend rule --parquet --checkpoint
   ```

   Khi chạy toàn dải trên Colab kèm tự động backup checkpoint SQLite mỗi 1,000 bài, dùng [`src/m2_colab_runbook.ipynb`](src/m2_colab_runbook.ipynb).

### Milestone 3: Đối sánh trích dẫn (Reference Matching)

1. Chuẩn bị 5 bảng đầu vào từ dữ liệu M1 và M2 qua [`src/m3_data_prep_colab.ipynb`](src/m3_data_prep_colab.ipynb) (hoặc hàm `prepare_inputs` trong [`data.py`](src/arxiv_pipeline/matching/data.py)), xuất `inventory.json` và các shard Parquet cho `papers`, `references`, `elements`, `hierarchy`, `bibtex`.
2. Tạo pool và chia tập theo bài (`seed=42`), huấn luyện, chấm điểm, xuất top 5 và đóng gói 6 bảng cho từng thành viên:

   ```bash
   PYTHONPATH=src python -m arxiv_pipeline.matching --config configs/run.json --preflight
   PYTHONPATH=src python -m arxiv_pipeline.matching --config configs/run.json
   ```

   Trên Google Colab CPU, dùng [`src/m3_colab_runbook.ipynb`](src/m3_colab_runbook.ipynb). Đầu ra cuối theo từng thành viên gồm `data/{papers,references,elements,hierarchy,bibtex,predictions}/*.parquet`.

## Định dạng và quy trình gán nhãn (Milestone 3)

Nhãn được lưu trong `labels.parquet` (đặc tả schema tại [`contracts.py`](src/arxiv_pipeline/matching/contracts.py) và [`labeling.py`](src/arxiv_pipeline/matching/labeling.py)) với khóa chính `(arxiv_id, citation_key)` dùng `citation_key` đã hợp nhất từ Milestone 2:

| Cột | Kiểu dữ liệu | Ý nghĩa |
| :--- | :--- | :--- |
| `arxiv_id` | `string` | Mã arXiv không hậu tố version của bài báo trích dẫn |
| `citation_key` | `string` | Khóa BibTeX của mục trích dẫn |
| `groundtruth_arxiv_id` | `string` (nullable) | Mã arXiv của reference đúng trong chính bài đó; chỉ khác null khi `matched` |
| `label_method` | `string` | `manual` hoặc `automatic` |
| `labeler` | `string` | Tên thành viên gán nhãn hoặc `heuristic` |
| `label_status` | `string` | `matched`, `no_match`, `ambiguous`, hoặc `unreviewed` |
| `evidence` | `string` | Ghi chú đối chiếu hoặc tên quy tắc heuristic đã khớp |
| `heuristic_version` | `string` (nullable) | Null với nhãn manual; `heuristic-v1.0.0` với nhãn tự động |

Quy tắc xây dựng và phân tập dữ liệu:
- Nhãn thủ công lưu riêng từng người trong [`manual/`](manual/). Mỗi thành viên gán tay 5 bài báo và tối thiểu 20 cặp `matched` mỗi bài (tổng cộng 25 bài). Các bài đã chọn gán thủ công không đi qua bước gán nhãn tự động.
- Bộ gán nhãn tự động (`heuristic-v1.0.0` trong [`labeling.py`](src/arxiv_pipeline/matching/labeling.py)) chạy trên 10% số bài còn lại của mỗi thành viên (`500` bài/người, `2,500` bài toàn nhóm), kiểm tra qua các tầng độc lập: khớp mã arXiv tường minh trong URL/DOI/journal/title, khớp tiêu đề chuẩn hóa chính xác, chặn lệch phần (`Part I` so với `Part II`) và chặn lệch biến thể gạch nối (`LoRA-FA` so với `LoRA`), sau đó tính điểm chồng lấp token kèm thưởng đồng thuận tác giả và năm (`MATCH_THRESHOLD = 0.82`, tách vùng mơ hồ `AMBIGUITY_MARGIN = 0.10`).
- Chia tập theo bài (`make_split`, `seed=42`): mỗi thành viên đóng góp 1 bài manual và 1 bài automatic cho `valid` (tổng 10 bài) và tương tự cho `test` (tổng 10 bài); 2,505 bài còn lại vào `train`. Chỉ các truy vấn có `label_status == "matched"` mới tham gia tính mất mát khi huấn luyện và làm mẫu số MRR@5; các mục `no_match`/`ambiguous`/`unreviewed` vẫn được giữ dòng trong `predictions` với `groundtruth_arxiv_id = null`.

## Kỹ thuật tạo đặc trưng và phân tích dữ liệu (Milestone 3)

Với mỗi bài báo `p` có `m` mục BibTeX và `n` ứng viên thuộc bảng `references` của chính bài đó, [`features.py`](src/arxiv_pipeline/matching/features.py) tính ma trận `m x n x 24` đặc trưng (`FEATURE_VERSION = 'features-v1'`) hoàn toàn không đọc bảng nhãn và không gọi API hay mô hình tiền huấn luyện bên ngoài:

1. **Nhóm định danh (`id`, 3 đặc trưng):** `id_exact`, `entry_has_id`, `id_conflict`. Tách mã arXiv từ URL/DOI/journal/title chỉ khi chuỗi có nhắc `arxiv` để tránh nhầm số tập/trang tạp chí (`YYYY.NNNN`) thành mã bài báo. Trên tập train (`1,561,952` cặp ứng viên gồm `34,334` dương và `1,527,618` âm), `id_exact` xuất hiện ở `21.68%` cặp đúng và bằng `0` trên toàn bộ cặp âm, nên nhận trọng số dương lớn nhất trong mô hình Logistic Regression (`+3.2443`), trong khi `id_conflict` nhận `-1.4527` để loại ứng viên sai mã.
2. **Nhóm tiêu đề (`title`, 9 đặc trưng):** `jaccard`, `contain_e_in_r`, `contain_r_in_e`, `token_set_ratio`, `partial_ratio`, `tfidf_char_cos`, `len_ratio`, `title_exact`, `entry_title_missing`. Sau khi gỡ lệnh LaTeX, chuẩn hóa Unicode `NFKD` và bỏ stop words, bộ `TF-IDF` n-gram ký tự `char_wb (3-5)` được fit duy nhất trên tiêu đề của `2,505` bài tập `train` (`109,864` cụm). Dữ liệu cho thấy `token_set_ratio` tuy đạt AUC đơn biến `0.9950` nhưng có trung bình trên cặp âm tới `0.4462` (cao gấp `8.3` lần `jaccard = 0.0538`) do các tiêu đề ngắn dễ lọt vào tiêu đề dài hơn. Khi kết hợp cả nhóm, mô hình đẩy trọng số dương cho `jaccard` (`+1.8816`), `tfidf_char_cos` (`+1.5148`), `title_exact` (`+1.0095`), `len_ratio` (`+0.8848`) và gán trọng số âm cho `token_set_ratio` (`-1.6262`), `contain_e_in_r` (`-1.5120`), `contain_r_in_e` (`-0.8230`) để khử thiên lệch bao hàm một chiều.
3. **Nhóm tác giả (`author`, 4 đặc trưng):** `first_author_match`, `author_jaccard`, `author_overlap`, `entry_authors_missing`. Chuẩn hóa dạng `"Họ, Tên"` lẫn `"Tên Họ"`, bỏ hậu tố (`Jr.`, `Sr.`, `II`, `III`, `IV`) và bỏ cụm `et al.`/`others`, tách cặp `(họ, chữ cái đầu tên)` và giữ nguyên tên nhóm `collaboration` để tránh mất khớp khi đổi cách viết tắt tên tác giả.
4. **Nhóm năm (`year`, 3 đặc trưng):** `year_delta`, `abs_year_delta_le1`, `year_missing`. Bản công bố chính thức ở hội nghị hoặc tạp chí thường xuất bản sau ngày nộp arXiv từ 0 đến 1 năm, nên mô hình dùng cả độ lệch có dấu lẫn cờ dung sai `<= 1` năm để bao quát khoảng trễ này.
5. **Nhóm cạnh tranh nội mục (`group`, 5 đặc trưng):** `title_rank_in_entry`, `gap_to_best`, `z_in_entry`, `mutual_best`, `n_candidates`. Các đặc trưng này xếp hạng tương đối ứng viên theo `max(tfidf_char_cos, token_set_ratio)` trên ma trận `m x n` của chính bài báo đó mà không dùng nhãn. Trên tập train, `gap_to_best` đạt AUC nghịch `0.99895` (trung bình `0.00065` trên cặp đúng so với `0.5502` trên cặp âm) và giữ trọng số lớn nhất theo độ lớn trong Logistic Regression (`-3.3166`), giúp mô hình phân biệt rõ ngay cả khi tiêu đề ứng viên đứng đầu chỉ nhỉnh hơn ứng viên thứ hai một khoảng nhỏ.

Để tránh mô hình lệ thuộc vào mã định danh sẵn có, [`modeling.py`](src/arxiv_pipeline/matching/modeling.py) kiểm định chéo `Group K-Fold` 5 nếp trên cả chế độ bình thường lẫn chế độ che toàn bộ nhóm `id` (`mask_ids=True`), lựa chọn `LogisticRegression (C=0.1)` và đối chiếu cùng `LGBMRanker` lẫn baseline `token_set_ratio`: trên tập `test` (`528` truy vấn thuộc `10` bài báo), mô hình chọn đạt `MRR@5 = 1.0` (`431` truy vấn manual và `97` truy vấn automatic), vượt mức `0.9981` của baseline.

## Biên dịch Jupyter Book tại máy local

Thư mục [`jupyter-book/`](jupyter-book/) chứa bản đồng bộ phục vụ biên dịch sách báo cáo cho cả 3 giai đoạn:

```bash
cd jupyter-book
python -m pip install -r requirements.txt
python -m pytest tests/test_unified.py
python -m jupyter_book build --html --execute
```
