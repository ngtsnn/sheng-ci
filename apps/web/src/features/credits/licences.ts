export type LicenceCategory = "data" | "font" | "icon" | "library";

export interface LicenceEntry {
  id: string;
  name: string;
  category: LicenceCategory;
  licence: string;
  badgeVariant?: "default" | "accent" | "warning" | "neutral" | "outline";
  url: string;
  descriptionVi: string;
  descriptionEn: string;
  obligationVi: string;
  obligationEn: string;
}

export const OPEN_LICENCES: LicenceEntry[] = [
  {
    id: "cc-cedict",
    name: "CC-CEDICT (MDBG)",
    category: "data",
    licence: "CC BY-SA 4.0",
    badgeVariant: "accent",
    url: "https://www.mdbg.net/chinese/dictionary?page=cc-cedict",
    descriptionVi:
      "Từ điển giản thể/phồn thể, pinyin đánh số và nghĩa tiếng Anh tham khảo.",
    descriptionEn:
      "Simplified/traditional headwords, numbered pinyin, and English fallback glosses.",
    obligationVi:
      "Ghi công CC-CEDICT/MDBG, nêu rõ thay đổi và chia sẻ lại dữ liệu phát sinh theo CC BY-SA 4.0.",
    obligationEn:
      "Credit CC-CEDICT/MDBG, note changes, and share derived dictionary data under CC BY-SA 4.0.",
  },
  {
    id: "cvdict",
    name: "CVDICT (Phong Phan)",
    category: "data",
    licence: "CC BY-SA 4.0",
    badgeVariant: "accent",
    url: "https://github.com/ph0ngp/CVDICT",
    descriptionVi:
      "Nghĩa tiếng Việt khởi tạo phát sinh từ CC-CEDICT. Mọi mục chưa duyệt tay đều gắn nhãn \"Chưa kiểm duyệt\".",
    descriptionEn:
      "Seed Vietnamese definitions derived from CC-CEDICT. Unreviewed machine-assisted entries carry an \"Unverified\" banner.",
    obligationVi:
      "Ghi công Phong Phan / CVDICT và CC-CEDICT gốc; giữ nguyên điều khoản CC BY-SA 4.0 cho dữ liệu phát sinh.",
    obligationEn:
      "Credit Phong Phan / CVDICT and upstream CC-CEDICT; keep derived dataset under CC BY-SA 4.0.",
  },
  {
    id: "unihan",
    name: "Unicode Unihan Database",
    category: "data",
    licence: "Unicode License v3",
    badgeVariant: "neutral",
    url: "https://www.unicode.org/license.txt",
    descriptionVi:
      "Dữ liệu từng chữ Hán: âm Hán-Việt (kVietnamese), bộ thủ (kRSUnicode) và số nét (kTotalStrokes).",
    descriptionEn:
      "Character-level readings and metadata: Han-Viet (kVietnamese), radicals (kRSUnicode), and stroke counts (kTotalStrokes).",
    obligationVi:
      "Copyright © 1991–Present Unicode, Inc. Cung cấp nguyên trạng (\"AS IS\"), kèm thông báo bản quyền và giấy phép.",
    obligationEn:
      "Copyright © 1991–Present Unicode, Inc. Provided \"AS IS\" with copyright and permission notice preserved.",
  },
  {
    id: "hanzi-writer-data",
    name: "Make Me a Hanzi / hanzi-writer-data",
    category: "data",
    licence: "Arphic Public License",
    badgeVariant: "warning",
    url: "https://github.com/skishore/makemeahanzi",
    descriptionVi:
      "Dữ liệu vector thứ tự nét viết cho màn hình chi tiết chữ Hán (phát sinh từ bộ phông Arphic PL KaitiM GB / PL UKai).",
    descriptionEn:
      "Vector stroke paths and stroke-order animation data for the character view (derived from Arphic Technology fonts).",
    obligationVi:
      "Copyleft theo Arphic Public License (ARPHICPL.TXT). Phải giữ nguyên thông báo bản quyền; nếu sửa đổi và phân phối lại dữ liệu nét, bản sửa đổi phải dùng Arphic Public License.",
    obligationEn:
      "Copyleft under Arphic Public License (ARPHICPL.TXT). Preserve copyright notice; modified redistributed stroke/glyph data must stay under the Arphic Public License.",
  },
  {
    id: "hanzi-writer",
    name: "hanzi-writer",
    category: "library",
    licence: "MIT License",
    badgeVariant: "neutral",
    url: "https://github.com/chanind/hanzi-writer",
    descriptionVi:
      "Thư viện JavaScript (dự kiến/tuỳ chọn) cho hoạt ảnh thứ tự nét viết chữ Hán. Hiện tại ứng dụng tự vẽ thứ tự nét bằng SVG trong StrokeOrderViewer.",
    descriptionEn:
      "Planned/optional JavaScript library for interactive Chinese stroke-order animation. Currently, StrokeOrderViewer renders stroke order using custom SVG.",
    obligationVi:
      "Giữ thông báo bản quyền MIT. Lưu ý: giấy phép MIT chỉ áp dụng cho mã thư viện, không thay thế điều khoản Arphic của hanzi-writer-data.",
    obligationEn:
      "Preserve MIT notice. Applies only to the library code and does not override Arphic terms on hanzi-writer-data.",
  },
  {
    id: "hsk-3",
    name: "HSK 3.0 Syllabus (GF 0025-2021)",
    category: "data",
    licence: "UNVERIFIED / MIT (compilation)",
    badgeVariant: "warning",
    url: "https://github.com/drkameleon/complete-hsk-vocabulary",
    descriptionVi:
      "Tham chiếu cấp độ từ vựng/chữ HSK 1–9 và nhãn kỹ năng 书写 (cần viết) / 认读 (nhận mặt).",
    descriptionEn:
      "HSK 1–9 word/character level tags and writing (书写) vs recognition (认读) skill labels.",
    obligationVi:
      "Điều khoản tái phân phối của tài liệu chuẩn gốc GF 0025-2021 hiện UNVERIFIED (chờ xác nhận từ PO); bản tổng hợp JSON cộng đồng (complete-hsk-vocabulary) dùng giấy phép MIT.",
    obligationEn:
      "Upstream GF 0025-2021 redistribution terms are UNVERIFIED (pending PO confirmation); the community JSON compilation (complete-hsk-vocabulary) uses MIT.",
  },
  {
    id: "lxgw-wenkai",
    name: "LXGW WenKai SC",
    category: "font",
    licence: "SIL OFL 1.1",
    badgeVariant: "outline",
    url: "https://github.com/lxgw/LxgwWenKai",
    descriptionVi:
      "Phông chữ ưu tiên đầu tiên trong danh sách tiêu đề chữ Hán kiểu Khải (chưa nhúng webfont; đang dùng Noto Serif SC làm webfont thực tế).",
    descriptionEn:
      "First font in the Kai-style headword stack (relies on local installation; Noto Serif SC is the webfont currently loaded).",
    obligationVi:
      "Miễn phí nhúng và phân phối lại theo SIL Open Font License 1.1; không bán tệp phông đơn lẻ.",
    obligationEn:
      "Free to embed and redistribute under SIL Open Font License 1.1; do not sell standalone font files.",
  },
  {
    id: "noto-serif-sc",
    name: "Noto Serif SC",
    category: "font",
    licence: "SIL OFL 1.1",
    badgeVariant: "outline",
    url: "https://fonts.google.com/noto/specimen/Noto+Serif+SC",
    descriptionVi:
      "Webfont hiện đang được tải cho tiêu đề chữ Hán (làm dự phòng ngay sau LXGW WenKai SC).",
    descriptionEn:
      "Active webfont currently loaded for Chinese headwords (fallback behind LXGW WenKai SC).",
    obligationVi:
      "SIL Open Font License 1.1 — giữ thông báo bản quyền, không bán tệp phông đơn lẻ.",
    obligationEn:
      "SIL Open Font License 1.1 — keep copyright notice; do not sell standalone font files.",
  },
  {
    id: "noto-sans-sc",
    name: "Noto Sans SC",
    category: "font",
    licence: "SIL OFL 1.1",
    badgeVariant: "outline",
    url: "https://fonts.google.com/noto/specimen/Noto+Sans+SC",
    descriptionVi: "Phông chữ cho chữ Hán nội tuyến trong câu và ví dụ.",
    descriptionEn: "Font for inline Chinese characters inside sentences and examples.",
    obligationVi:
      "SIL Open Font License 1.1 — giữ thông báo bản quyền, không bán tệp phông đơn lẻ.",
    obligationEn:
      "SIL Open Font License 1.1 — keep copyright notice; do not sell standalone font files.",
  },
  {
    id: "inter",
    name: "Inter",
    category: "font",
    licence: "SIL OFL 1.1",
    badgeVariant: "outline",
    url: "https://fonts.google.com/specimen/Inter",
    descriptionVi: "Phông chữ giao diện tiếng Việt, Latin và pinyin.",
    descriptionEn: "UI, Vietnamese/Latin text, and pinyin font.",
    obligationVi:
      "SIL Open Font License 1.1 — giữ thông báo bản quyền, không bán tệp phông đơn lẻ.",
    obligationEn:
      "SIL Open Font License 1.1 — keep copyright notice; do not sell standalone font files.",
  },
  {
    id: "lucide",
    name: "Lucide Icons",
    category: "icon",
    licence: "ISC License",
    badgeVariant: "outline",
    url: "https://lucide.dev/license",
    descriptionVi: "Bộ biểu tượng giao diện (lucide-react).",
    descriptionEn: "UI icon library (lucide-react).",
    obligationVi:
      "Giấy phép ISC — giữ thông báo bản quyền và cho phép sử dụng miễn phí.",
    obligationEn:
      "ISC License — preserve copyright and permission notice.",
  },
];
