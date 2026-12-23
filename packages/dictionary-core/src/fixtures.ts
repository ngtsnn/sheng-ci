import { tonedToToneless } from "./pinyin";
import { makeEntryNaturalKey } from "./query";
import type {
  CharacterRecord,
  DictionaryEntry,
  EntryProvenance,
  EntrySense,
  EntrySource,
  HanVietVerdict,
} from "./types";
import { foldVietnamese } from "./vietnamese";

const CURATED_PROVENANCE: EntryProvenance = {
  source: "Sheng Ci curated fixture set",
  license: "CC0-1.0",
  machineGenerated: false,
  reviewedBy: "sheng-ci-fixture-review",
  reviewedAt: "2026-08-28",
};

const HSK_PROVENANCE: EntryProvenance = {
  source: "Sheng Ci HSK 3.0 sample fixture",
  license: "CC0-1.0",
  machineGenerated: false,
  reviewedBy: "sheng-ci-fixture-review",
  reviewedAt: "2026-08-28",
};

const CVDICT_MACHINE_PROVENANCE: EntryProvenance = {
  source: "CVDICT sample (machine-generated, unverified)",
  license: "CC-BY-SA-4.0",
  machineGenerated: true,
};

const STROKE_FIXTURE_PROVENANCE: EntryProvenance = {
  source: "Sheng Ci schematic stroke fixture",
  license: "CC0-1.0",
  machineGenerated: false,
  reviewedBy: "sheng-ci-fixture-review",
  reviewedAt: "2026-08-28",
};

interface RawEntryInput {
  simplified: string;
  traditional: string;
  traditionalVariants?: string[];
  pinyinToned: string;
  pinyinNumbered: string;
  hanViet: string;
  hskLevel: number | null;
  frequencyRank?: number | null;
  source?: EntrySource;
  isVerified?: boolean;
  provenance?: EntryProvenance;
  verdict?: HanVietVerdict | null;
  senses: EntrySense[];
  relatedIds?: string[];
}

function buildEntry(input: RawEntryInput): DictionaryEntry {
  const isVerified = input.isVerified ?? true;
  return {
    id: makeEntryNaturalKey(
      input.simplified,
      input.traditional,
      input.pinyinNumbered,
    ),
    simplified: input.simplified,
    traditional: input.traditional,
    ...(input.traditionalVariants
      ? { traditionalVariants: input.traditionalVariants }
      : {}),
    pinyinToned: input.pinyinToned,
    pinyinNumbered: input.pinyinNumbered,
    pinyinToneless: tonedToToneless(input.pinyinToned).toLowerCase(),
    hanViet: input.hanViet,
    hanVietFolded: foldVietnamese(input.hanViet),
    hskLevel: input.hskLevel,
    ...(input.frequencyRank !== undefined
      ? { frequencyRank: input.frequencyRank }
      : {}),
    source: input.source ?? "hsk_bundled",
    isVerified,
    provenance: input.provenance ?? HSK_PROVENANCE,
    verdict: isVerified ? (input.verdict ?? null) : null,
    senses: input.senses,
    ...(input.relatedIds ? { relatedIds: input.relatedIds } : {}),
  };
}

const ID_KAI = makeEntryNaturalKey("开", "開", "kai1");
const ID_KAISHI = makeEntryNaturalKey("开始", "開始", "kai1 shi3");
const ID_KAIXIN = makeEntryNaturalKey("开心", "開心", "kai1 xin1");
const ID_KAICHE = makeEntryNaturalKey("开车", "開車", "kai1 che1");
const ID_XUEXI = makeEntryNaturalKey("学习", "學習", "xue2 xi2");
const ID_XUESHENG = makeEntryNaturalKey("学生", "學生", "xue2 sheng5");
const ID_XUEXIAO = makeEntryNaturalKey("学校", "學校", "xue2 xiao4");
const ID_DAXUE = makeEntryNaturalKey("大学", "大學", "da4 xue2");
const ID_KEXUE = makeEntryNaturalKey("科学", "科學", "ke1 xue2");
const ID_HANG = makeEntryNaturalKey("行", "行", "hang2");
const ID_XING = makeEntryNaturalKey("行", "行", "xing2");
const ID_CHANG = makeEntryNaturalKey("长", "長", "chang2");
const ID_ZHANG = makeEntryNaturalKey("长", "長", "zhang3");
const ID_GAN1 = makeEntryNaturalKey("干", "乾", "gan1");
const ID_GAN4 = makeEntryNaturalKey("干", "幹", "gan4");

export const DICTIONARY_FIXTURES: DictionaryEntry[] = [
  buildEntry({
    simplified: "学生",
    traditional: "學生",
    pinyinToned: "xuéshēng",
    pinyinNumbered: "xue2 sheng5",
    hanViet: "HỌC SINH",
    hskLevel: 1,
    frequencyRank: 180,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "cognate",
      hanViet: "HỌC SINH",
      summaryVi:
        "Cùng gốc và trùng nghĩa trực tiếp với từ \"học sinh\" trong tiếng Việt.",
      summaryEn:
        "Direct cognate sharing the same core meaning as Vietnamese \"học sinh\".",
      examples: ["学习 (HỌC TẬP)", "学校 (HỌC HIỆU)", "大学 (ĐẠI HỌC)"],
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "học sinh; sinh viên",
        definitionEn: "student; pupil",
        measureWord: "个 / 位 / 名",
        example: {
          hanzi: "我是越南学生。",
          pinyin: "Wǒ shì Yuènán xuéshēng.",
          translationVi: "Tôi là học sinh người Việt Nam.",
          translationEn: "I am a Vietnamese student.",
        },
      },
    ],
    relatedIds: [ID_XUEXI, ID_XUEXIAO, ID_DAXUE],
  }),

  buildEntry({
    simplified: "大家",
    traditional: "大家",
    pinyinToned: "dàjiā",
    pinyinNumbered: "da4 jia1",
    hanViet: "ĐẠI GIA",
    hskLevel: 2,
    frequencyRank: 140,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "false_friend",
      hanViet: "ĐẠI GIA",
      summaryVi:
        "Cảnh báo nghĩa giả: tiếng Trung có nghĩa là \"mọi người\", KHÔNG phải \"người giàu có\" như \"đại gia\" trong tiếng Việt hiện đại.",
      summaryEn:
        "False friend: means \"everyone\", NOT \"wealthy tycoon\" as Vietnamese \"đại gia\" commonly implies.",
      examples: ["大家好 (chào mọi người)"],
    },
    senses: [
      {
        order: 1,
        pos: "đại từ",
        definitionVi: "mọi người; tất cả mọi người",
        definitionEn: "everyone; everybody",
        example: {
          hanzi: "大家好！",
          pinyin: "Dàjiā hǎo!",
          translationVi: "Chào mọi người!",
          translationEn: "Hello everyone!",
        },
      },
      {
        order: 2,
        pos: "danh từ",
        definitionVi: "bậc thầy; danh gia (văn học, nghệ thuật)",
        definitionEn: "great master; authority in a field",
      },
    ],
  }),

  buildEntry({
    simplified: "开",
    traditional: "開",
    pinyinToned: "kāi",
    pinyinNumbered: "kai1",
    hanViet: "KHAI",
    hskLevel: 1,
    frequencyRank: 45,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "KHAI",
      summaryVi:
        "Là hình vị \"khai\" (mở, bắt đầu). Thường đi kèm trong từ ghép Hán-Việt như \"khai mạc\", \"khai giảng\", ít đứng một mình trong tiếng Việt nói.",
      summaryEn:
        "Bound morpheme \"khai\" (open/start); productive in compounds like \"khai mạc\" and \"khai giảng\".",
      examples: ["开始 (KHAI THỦY)", "开心 (KHAI TÂM)", "开车 (KHAI XA)"],
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "mở (cửa, sách, tài khoản)",
        definitionEn: "to open",
        example: {
          hanzi: "请开门。",
          pinyin: "Qǐng kāi mén.",
          translationVi: "Làm ơn mở cửa.",
          translationEn: "Please open the door.",
        },
      },
      {
        order: 2,
        pos: "động từ",
        definitionVi: "lái; điều khiển (xe, tàu, máy bay)",
        definitionEn: "to drive; to operate (a vehicle)",
        example: {
          hanzi: "我会开车。",
          pinyin: "Wǒ huì kāichē.",
          translationVi: "Tôi biết lái xe.",
          translationEn: "I can drive.",
        },
      },
      {
        order: 3,
        pos: "động từ",
        definitionVi: "bật (đèn, điều hòa); bắt đầu tổ chức (cuộc họp)",
        definitionEn: "to turn on; to hold (a meeting)",
      },
    ],
    relatedIds: [ID_KAISHI, ID_KAIXIN, ID_KAICHE],
  }),

  buildEntry({
    simplified: "开始",
    traditional: "開始",
    pinyinToned: "kāishǐ",
    pinyinNumbered: "kai1 shi3",
    hanViet: "KHAI THỦY",
    hskLevel: 2,
    frequencyRank: 110,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "KHAI THỦY",
      summaryVi:
        "Hai hình vị \"khai\" (mở) + \"thủy\" (đầu) ghép thành nghĩa \"bắt đầu\". Trong tiếng Việt nói tự nhiên, ta dùng \"bắt đầu\".",
      summaryEn:
        "Compound morphemes \"khai\" (open) + \"thủy\" (begin), meaning \"to start/begin\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "bắt đầu; khởi đầu",
        definitionEn: "to begin; to start",
        example: {
          hanzi: "我们开始上课吧。",
          pinyin: "Wǒmen kāishǐ shàngkè ba.",
          translationVi: "Chúng ta bắt đầu vào học nhé.",
          translationEn: "Let's start class.",
        },
      },
      {
        order: 2,
        pos: "danh từ",
        definitionVi: "sự khởi đầu; phần mở đầu",
        definitionEn: "beginning; start",
      },
    ],
    relatedIds: [ID_KAI, ID_KAIXIN, ID_KAICHE],
  }),

  buildEntry({
    simplified: "开心",
    traditional: "開心",
    pinyinToned: "kāixīn",
    pinyinNumbered: "kai1 xin1",
    hanViet: "KHAI TÂM",
    hskLevel: 2,
    frequencyRank: 310,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "KHAI TÂM",
      summaryVi:
        "Nghĩa đen \"mở lòng\". Dù tiếng Việt có \"khai tâm\" (làm vui, giải trí nhẹ), trong tiếng Trung từ này là tính từ rất phổ biến nghĩa là \"vui vẻ\".",
      summaryEn:
        "Literally \"open heart\". Commonly means \"happy\" in modern Mandarin.",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ",
        definitionVi: "vui vẻ; hạnh phúc; khoan khoái",
        definitionEn: "happy; delighted",
        example: {
          hanzi: "今天我很开心。",
          pinyin: "Jīntiān wǒ hěn kāixīn.",
          translationVi: "Hôm nay tôi rất vui.",
          translationEn: "I am very happy today.",
        },
      },
    ],
    relatedIds: [ID_KAI, ID_KAISHI, ID_KAICHE],
  }),

  buildEntry({
    simplified: "开车",
    traditional: "開車",
    pinyinToned: "kāichē",
    pinyinNumbered: "kai1 che1",
    hanViet: "KHAI XA",
    hskLevel: 2,
    frequencyRank: 420,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "KHAI XA",
      summaryVi:
        "Ghép \"khai\" (vận hành) + \"xa\" (xe). Tiếng Việt không dùng \"khai xa\"; hãy nhớ thẳng nghĩa \"lái xe\".",
      summaryEn:
        "Combines \"khai\" (operate) + \"xa\" (vehicle); means \"to drive a car\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "lái xe; điều khiển ô tô",
        definitionEn: "to drive a car",
        example: {
          hanzi: "他每天开车去上班。",
          pinyin: "Tā měitiān kāichē qù shàngbān.",
          translationVi: "Anh ấy lái xe đi làm mỗi ngày.",
          translationEn: "He drives to work every day.",
        },
      },
    ],
    relatedIds: [ID_KAI, ID_KAISHI, ID_KAIXIN],
  }),

  buildEntry({
    simplified: "玩",
    traditional: "玩",
    pinyinToned: "wán",
    pinyinNumbered: "wan2",
    hanViet: "NGOẠN",
    hskLevel: 1,
    frequencyRank: 195,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "no_route",
      hanViet: "NGOẠN",
      summaryVi:
        "Âm Hán-Việt \"ngoạn\" hiếm dùng độc lập (chỉ gặp trong \"du ngoạn\", \"thưởng ngoạn\"). Học thẳng nghĩa tiếng Việt là \"chơi\".",
      summaryEn:
        "Sino-Vietnamese \"ngoạn\" is rare in everyday speech; learn directly as \"to play\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "chơi; vui chơi; đi chơi",
        definitionEn: "to play; to have fun",
        example: {
          hanzi: "周末我们去玩吧。",
          pinyin: "Zhōumò wǒmen qù wán ba.",
          translationVi: "Cuối tuần chúng ta đi chơi nhé.",
          translationEn: "Let's go out and have fun this weekend.",
        },
      },
    ],
  }),

  buildEntry({
    simplified: "蜻蜓",
    traditional: "蜻蜓",
    pinyinToned: "qīngtíng",
    pinyinNumbered: "qing1 ting2",
    hanViet: "THANH ĐÌNH",
    hskLevel: null,
    frequencyRank: 14500,
    source: "cvdict",
    isVerified: false,
    provenance: CVDICT_MACHINE_PROVENANCE,
    verdict: null,
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "con chuồn chuồn",
        definitionEn: "dragonfly",
        measureWord: "只",
      },
    ],
  }),

  buildEntry({
    simplified: "行",
    traditional: "行",
    pinyinToned: "xíng",
    pinyinNumbered: "xing2",
    hanViet: "HÀNH",
    hskLevel: 2,
    frequencyRank: 120,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "HÀNH",
      summaryVi:
        "Đọc \"xíng\" ứng với \"hành\" (đi, làm, thi hành). Đừng nhầm với âm đọc \"háng\" (hàng, ngành nghề, ngân hàng).",
      summaryEn:
        "Read xíng (HÀNH: walk/go/do/OK). Distinct from homograph háng (row/trade/bank).",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "đi; di chuyển; được; ổn",
        definitionEn: "to walk; to travel; OK; capable",
        example: {
          hanzi: "明天见，行吗？",
          pinyin: "Míngtiān jiàn, xíng ma?",
          translationVi: "Ngày mai gặp nhau, được không?",
          translationEn: "See you tomorrow, OK?",
        },
      },
    ],
    relatedIds: [ID_HANG],
  }),

  buildEntry({
    simplified: "行",
    traditional: "行",
    pinyinToned: "háng",
    pinyinNumbered: "hang2",
    hanViet: "HÀNG",
    hskLevel: 3,
    frequencyRank: 340,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "cognate",
      hanViet: "HÀNG",
      summaryVi:
        "Đọc \"háng\" ứng với \"hàng\" (hàng ngang, ngành hàng, cửa hàng). Đừng nhầm với \"xíng\" (đi, được).",
      summaryEn:
        "Read háng (HÀNG: row/line/trade/bank). Distinct from homograph xíng.",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "hàng; dòng; ngành nghề; ngân hàng (trong 银行)",
        definitionEn: "row; line; profession; business firm",
        example: {
          hanzi: "请看第一行。",
          pinyin: "Qǐng kàn dì-yī háng.",
          translationVi: "Vui lòng xem dòng thứ nhất.",
          translationEn: "Please look at the first line.",
        },
      },
    ],
    relatedIds: [ID_XING],
  }),

  buildEntry({
    simplified: "长",
    traditional: "長",
    pinyinToned: "cháng",
    pinyinNumbered: "chang2",
    hanViet: "TRƯỜNG",
    hskLevel: 2,
    frequencyRank: 165,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "TRƯỜNG",
      summaryVi:
        "Đọc \"cháng\" nghĩa là \"dài\" (gặp trong \"trường kỳ\", \"trường thành\"). Khác với âm đọc \"zhǎng\" (lớn lên, trưởng).",
      summaryEn:
        "Read cháng (long). Distinct from homograph zhǎng (to grow / chief).",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ",
        definitionVi: "dài (không gian, thời gian)",
        definitionEn: "long (in length or time)",
        example: {
          hanzi: "这条路很长。",
          pinyin: "Zhè tiáo lù hěn cháng.",
          translationVi: "Con đường này rất dài.",
          translationEn: "This road is very long.",
        },
      },
    ],
    relatedIds: [ID_ZHANG],
  }),

  buildEntry({
    simplified: "长",
    traditional: "長",
    pinyinToned: "zhǎng",
    pinyinNumbered: "zhang3",
    hanViet: "TRƯỞNG",
    hskLevel: 3,
    frequencyRank: 290,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "cognate",
      hanViet: "TRƯỞNG",
      summaryVi:
        "Đọc \"zhǎng\" nghĩa là \"lớn lên\" hoặc \"người đứng đầu\" (lớp trưởng, hiệu trưởng). Khác với \"cháng\" (dài).",
      summaryEn:
        "Read zhǎng (to grow; head/chief). Distinct from homograph cháng (long).",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "lớn lên; phát triển; mọc",
        definitionEn: "to grow; to develop",
        example: {
          hanzi: "孩子长大了。",
          pinyin: "Háizi zhǎngdà le.",
          translationVi: "Đứa trẻ đã lớn lên rồi.",
          translationEn: "The child has grown up.",
        },
      },
      {
        order: 2,
        pos: "danh từ",
        definitionVi: "trưởng; người đứng đầu",
        definitionEn: "chief; head; senior",
      },
    ],
    relatedIds: [ID_CHANG],
  }),

  buildEntry({
    simplified: "干",
    traditional: "乾",
    pinyinToned: "gān",
    pinyinNumbered: "gan1",
    hanViet: "CAN",
    hskLevel: 3,
    frequencyRank: 380,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "CAN",
      summaryVi:
        "Chữ giản thể \"干\" gộp nhiều chữ phồn thể. Khi đọc \"gān\" (khô, sạch), chữ phồn thể là \"乾\" (gặp trong \"can táo\").",
      summaryEn:
        "Simplified 干 merges multiple traditional characters. As gān (dry), traditional is 乾.",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ",
        definitionVi: "khô; ráo; sạch sẽ (trong 干净)",
        definitionEn: "dry; clean (in 干净)",
        example: {
          hanzi: "衣服已经干了。",
          pinyin: "Yīfu yǐjīng gān le.",
          translationVi: "Quần áo đã khô rồi.",
          translationEn: "The clothes are already dry.",
        },
      },
    ],
    relatedIds: [ID_GAN4],
  }),

  buildEntry({
    simplified: "干",
    traditional: "幹",
    pinyinToned: "gàn",
    pinyinNumbered: "gan4",
    hanViet: "CÁN",
    hskLevel: 3,
    frequencyRank: 320,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "CÁN",
      summaryVi:
        "Khi đọc \"gàn\" (làm, thân cây, cán bộ), chữ phồn thể tương ứng là \"幹\". Khác với \"乾\" (gān: khô).",
      summaryEn:
        "As gàn (to do; trunk; cadre), traditional is 幹. Distinct from 乾 (gān: dry).",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "làm; thực hiện công việc",
        definitionEn: "to do; to work",
        example: {
          hanzi: "你在干什么？",
          pinyin: "Nǐ zài gàn shénme?",
          translationVi: "Bạn đang làm gì thế?",
          translationEn: "What are you doing?",
        },
      },
      {
        order: 2,
        pos: "danh từ",
        definitionVi: "thân (cây); phần chính",
        definitionEn: "trunk; main part",
      },
    ],
    relatedIds: [ID_GAN1],
  }),

  buildEntry({
    simplified: "女",
    traditional: "女",
    pinyinToned: "nǚ",
    pinyinNumbered: "nü3",
    hanViet: "NỮ",
    hskLevel: 1,
    frequencyRank: 155,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "NỮ",
      summaryVi: "Cùng gốc và trùng nghĩa với \"nữ\" trong tiếng Việt.",
      summaryEn: "Direct cognate matching Vietnamese \"nữ\".",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ / danh từ",
        definitionVi: "nữ; phụ nữ; con gái",
        definitionEn: "female; woman",
      },
    ],
  }),

  buildEntry({
    simplified: "旅游",
    traditional: "旅遊",
    pinyinToned: "lǚyóu",
    pinyinNumbered: "lü3 you2",
    hanViet: "LỮ DU",
    hskLevel: 2,
    frequencyRank: 520,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "LỮ DU",
      summaryVi:
        "Cùng gốc với \"du lịch / lữ hành\" (\"lữ\" = đi xa, \"du\" = dạo chơi).",
      summaryEn: "Cognate morphemes for travel/tourism (lữ + du).",
    },
    senses: [
      {
        order: 1,
        pos: "động từ / danh từ",
        definitionVi: "du lịch; đi du lịch",
        definitionEn: "to travel; tourism",
        example: {
          hanzi: "我喜欢去中国旅游。",
          pinyin: "Wǒ xǐhuan qù Zhōngguó lǚyóu.",
          translationVi: "Tôi thích đi du lịch Trung Quốc.",
          translationEn: "I like traveling to China.",
        },
      },
    ],
  }),

  buildEntry({
    simplified: "绿",
    traditional: "綠",
    pinyinToned: "lǜ",
    pinyinNumbered: "lü4",
    hanViet: "LỤC",
    hskLevel: 2,
    frequencyRank: 760,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "LỤC",
      summaryVi: "Trùng nghĩa với \"lục\" (xanh lá cây, ví dụ \"lục bảo\").",
      summaryEn: "Cognate with Vietnamese \"lục\" (green).",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ",
        definitionVi: "xanh lá cây; màu lục",
        definitionEn: "green",
      },
    ],
  }),

  buildEntry({
    simplified: "鱼",
    traditional: "魚",
    pinyinToned: "yú",
    pinyinNumbered: "yu2",
    hanViet: "NGƯ",
    hskLevel: 2,
    frequencyRank: 640,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "NGƯ",
      summaryVi: "Gặp trong \"ngư nghiệp\", \"ngư dân\". Hàng ngày dùng \"cá\".",
      summaryEn: "Sino-Vietnamese \"ngư\" appears in compounds like \"ngư nghiệp\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "con cá",
        definitionEn: "fish",
        measureWord: "条",
      },
    ],
  }),

  buildEntry({
    simplified: "你好",
    traditional: "你好",
    pinyinToned: "nǐ hǎo",
    pinyinNumbered: "ni3 hao3",
    hanViet: "NHĨ HẢO",
    hskLevel: 1,
    frequencyRank: 85,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "no_route",
      hanViet: "NHĨ HẢO",
      summaryVi:
        "Lưu ý biến điệu thanh 3: hai thanh 3 liền nhau \"nǐ hǎo\" khi đọc thành \"ní hǎo\".",
      summaryEn:
        "Tone sandhi: two third tones \"nǐ hǎo\" are pronounced \"ní hǎo\".",
    },
    senses: [
      {
        order: 1,
        pos: "thán từ",
        definitionVi: "xin chào (cách chào thân thiện, lịch sự)",
        definitionEn: "hello; hi",
        example: {
          hanzi: "你好，请问你叫什么名字？",
          pinyin: "Nǐ hǎo, qǐngwèn nǐ jiào shénme míngzi?",
          translationVi: "Xin chào, cho hỏi bạn tên gì?",
          translationEn: "Hello, may I ask your name?",
        },
      },
    ],
  }),

  buildEntry({
    simplified: "不是",
    traditional: "不是",
    pinyinToned: "bù shì",
    pinyinNumbered: "bu4 shi4",
    hanViet: "BẤT THỊ",
    hskLevel: 1,
    frequencyRank: 30,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "no_route",
      hanViet: "BẤT THỊ",
      summaryVi:
        "Lưu ý biến điệu chữ 不: trước thanh 4 \"shì\", \"bù\" đọc thành thanh 2 \"bú\" -> \"bú shì\".",
      summaryEn:
        "Tone sandhi: \"bù\" before 4th tone \"shì\" shifts to \"bú shì\".",
    },
    senses: [
      {
        order: 1,
        pos: "cụm từ",
        definitionVi: "không phải",
        definitionEn: "is not; not",
      },
    ],
  }),

  buildEntry({
    simplified: "一起",
    traditional: "一起",
    pinyinToned: "yī qǐ",
    pinyinNumbered: "yi1 qi3",
    hanViet: "NHẤT KHỞI",
    hskLevel: 2,
    frequencyRank: 150,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "no_route",
      hanViet: "NHẤT KHỞI",
      summaryVi:
        "Lưu ý biến điệu chữ 一: trước thanh 3 \"qǐ\", \"yī\" đọc thành thanh 4 \"yì\" -> \"yì qǐ\".",
      summaryEn:
        "Tone sandhi: \"yī\" before 3rd tone \"qǐ\" shifts to 4th tone \"yì\" -> \"yì qǐ\".",
    },
    senses: [
      {
        order: 1,
        pos: "phó từ",
        definitionVi: "cùng nhau; với nhau",
        definitionEn: "together",
      },
    ],
  }),

  buildEntry({
    simplified: "一",
    traditional: "一",
    pinyinToned: "yī",
    pinyinNumbered: "yi1",
    hanViet: "NHẤT",
    hskLevel: 1,
    frequencyRank: 2,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "NHẤT",
      summaryVi: "Cùng gốc với \"nhất\" (số một, đứng đầu).",
      summaryEn: "Direct cognate with Vietnamese \"nhất\" (one/first).",
    },
    senses: [
      {
        order: 1,
        pos: "số từ",
        definitionVi: "một; thứ nhất",
        definitionEn: "one; single; first",
      },
    ],
  }),

  buildEntry({
    simplified: "𠮷",
    traditional: "𠮷",
    traditionalVariants: ["吉"],
    pinyinToned: "jí",
    pinyinNumbered: "ji2",
    hanViet: "CÁT",
    hskLevel: null,
    frequencyRank: 25000,
    source: "curated",
    provenance: CURATED_PROVENANCE,
    verdict: {
      type: "morpheme",
      hanViet: "CÁT",
      summaryVi:
        "Biến thể hiếm (mã U+20BB7, ngoài BMP) của chữ 吉 (cát: tốt lành), thường gặp trong tên riêng và địa danh Nhật/Trung.",
      summaryEn:
        "Supplementary-plane variant (U+20BB7) of 吉 (auspicious), seen in proper names.",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ / tên riêng",
        definitionVi: "tốt lành; may mắn (biến thể của 吉)",
        definitionEn: "auspicious; lucky (variant of 吉)",
      },
    ],
  }),

  buildEntry({
    simplified: "学习",
    traditional: "學習",
    pinyinToned: "xuéxí",
    pinyinNumbered: "xue2 xi2",
    hanViet: "HỌC TẬP",
    hskLevel: 1,
    frequencyRank: 205,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "HỌC TẬP",
      summaryVi: "Trùng nghĩa trực tiếp với \"học tập\" trong tiếng Việt.",
      summaryEn: "Direct cognate with Vietnamese \"học tập\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "học tập; học",
        definitionEn: "to study; to learn",
      },
    ],
    relatedIds: [ID_XUESHENG, ID_XUEXIAO, ID_DAXUE],
  }),

  buildEntry({
    simplified: "学校",
    traditional: "學校",
    pinyinToned: "xuéxiào",
    pinyinNumbered: "xue2 xiao4",
    hanViet: "HỌC HIỆU",
    hskLevel: 1,
    frequencyRank: 260,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "HỌC HIỆU",
      summaryVi: "Nghĩa là \"trường học\". Gặp \"hiệu\" trong \"hiệu trưởng\".",
      summaryEn: "Means \"school\"; \"hiệu\" appears in Vietnamese \"hiệu trưởng\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "trường học",
        definitionEn: "school",
        measureWord: "所 / 个",
      },
    ],
    relatedIds: [ID_XUESHENG, ID_XUEXI, ID_DAXUE],
  }),

  buildEntry({
    simplified: "大学",
    traditional: "大學",
    pinyinToned: "dàxué",
    pinyinNumbered: "da4 xue2",
    hanViet: "ĐẠI HỌC",
    hskLevel: 2,
    frequencyRank: 240,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "ĐẠI HỌC",
      summaryVi: "Trùng nghĩa hoàn toàn với \"đại học\" trong tiếng Việt.",
      summaryEn: "Direct cognate with Vietnamese \"đại học\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "đại học; trường đại học",
        definitionEn: "university; college",
        measureWord: "所",
      },
    ],
    relatedIds: [ID_XUESHENG, ID_XUEXI, ID_XUEXIAO, ID_KEXUE],
  }),

  buildEntry({
    simplified: "科学",
    traditional: "科學",
    pinyinToned: "kēxué",
    pinyinNumbered: "ke1 xue2",
    hanViet: "KHOA HỌC",
    hskLevel: 4,
    frequencyRank: 490,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "KHOA HỌC",
      summaryVi: "Trùng nghĩa trực tiếp với \"khoa học\".",
      summaryEn: "Direct cognate with Vietnamese \"khoa học\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ / tính từ",
        definitionVi: "khoa học",
        definitionEn: "science; scientific",
      },
    ],
    relatedIds: [ID_XUESHENG, ID_DAXUE],
  }),

  buildEntry({
    simplified: "中国",
    traditional: "中國",
    pinyinToned: "Zhōngguó",
    pinyinNumbered: "zhong1 guo2",
    hanViet: "TRUNG QUỐC",
    hskLevel: 1,
    frequencyRank: 60,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "TRUNG QUỐC",
      summaryVi: "Trùng hoàn toàn với \"Trung Quốc\".",
      summaryEn: "Direct cognate with Vietnamese \"Trung Quốc\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ riêng",
        definitionVi: "Trung Quốc",
        definitionEn: "China",
      },
    ],
  }),

  buildEntry({
    simplified: "谢谢",
    traditional: "謝謝",
    pinyinToned: "xièxie",
    pinyinNumbered: "xie4 xie5",
    hanViet: "TẠ TẠ",
    hskLevel: 1,
    frequencyRank: 115,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "TẠ TẠ",
      summaryVi: "Gốc \"tạ\" trong \"cảm tạ\", \"đa tạ\". Nghĩa là \"cảm ơn\".",
      summaryEn: "Uses \"tạ\" (as in \"cảm tạ\"); means \"thank you\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "cảm ơn",
        definitionEn: "to thank; thanks",
      },
    ],
  }),

  buildEntry({
    simplified: "再见",
    traditional: "再見",
    pinyinToned: "zàijiàn",
    pinyinNumbered: "zai4 jian4",
    hanViet: "TÁI KIẾN",
    hskLevel: 1,
    frequencyRank: 220,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "TÁI KIẾN",
      summaryVi: "Nghĩa đen \"gặp lại\", trùng với \"tái kiến / tạm biệt\".",
      summaryEn: "Means \"see you again / goodbye\".",
    },
    senses: [
      {
        order: 1,
        pos: "thán từ",
        definitionVi: "tạm biệt; hẹn gặp lại",
        definitionEn: "goodbye; see you again",
      },
    ],
  }),

  buildEntry({
    simplified: "喜欢",
    traditional: "喜歡",
    pinyinToned: "xǐhuan",
    pinyinNumbered: "xi3 huan5",
    hanViet: "HỈ HOAN",
    hskLevel: 1,
    frequencyRank: 130,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "HỈ HOAN",
      summaryVi: "Gặp \"hỉ\" trong \"hỉ nộ\", \"hoan\" trong \"hoan nghênh\".",
      summaryEn: "Morphemes \"hỉ\" (joy) + \"hoan\" (pleased); means \"to like\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "thích; yêu thích",
        definitionEn: "to like; to be fond of",
      },
    ],
  }),

  buildEntry({
    simplified: "朋友",
    traditional: "朋友",
    pinyinToned: "péngyou",
    pinyinNumbered: "peng2 you5",
    hanViet: "BẰNG HỮU",
    hskLevel: 1,
    frequencyRank: 170,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "BẰNG HỮU",
      summaryVi: "Trùng nghĩa với \"bằng hữu / bạn bè\".",
      summaryEn: "Cognate with Vietnamese \"bằng hữu\" (friend).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "bạn bè; người bạn",
        definitionEn: "friend",
        measureWord: "个 / 位",
      },
    ],
  }),

  buildEntry({
    simplified: "时间",
    traditional: "時間",
    pinyinToned: "shíjiān",
    pinyinNumbered: "shi2 jian1",
    hanViet: "THỜI GIAN",
    hskLevel: 2,
    frequencyRank: 95,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "THỜI GIAN",
      summaryVi: "Trùng nghĩa hoàn toàn với \"thời gian\".",
      summaryEn: "Direct cognate with Vietnamese \"thời gian\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "thời gian; lúc",
        definitionEn: "time; period",
      },
    ],
  }),

  buildEntry({
    simplified: "电脑",
    traditional: "電腦",
    pinyinToned: "diànnǎo",
    pinyinNumbered: "dian4 nao3",
    hanViet: "ĐIỆN NÃO",
    hskLevel: 2,
    frequencyRank: 410,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "ĐIỆN NÃO",
      summaryVi: "Nghĩa đen \"bộ não điện tử\", tức \"máy tính\".",
      summaryEn: "Literally \"electric brain\"; means \"computer\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "máy tính; máy vi tính",
        definitionEn: "computer",
        measureWord: "台",
      },
    ],
  }),

  buildEntry({
    simplified: "手机",
    traditional: "手機",
    pinyinToned: "shǒujī",
    pinyinNumbered: "shou3 ji1",
    hanViet: "THỦ CƠ",
    hskLevel: 2,
    frequencyRank: 270,
    source: "hsk_bundled",
    verdict: {
      type: "no_route",
      hanViet: "THỦ CƠ",
      summaryVi: "Nghĩa đen \"máy cầm tay\", tiếng Việt nói là \"điện thoại di động\".",
      summaryEn: "Literally \"hand machine\"; means \"mobile phone\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "điện thoại di động",
        definitionEn: "mobile phone; smartphone",
        measureWord: "部 / 台",
      },
    ],
  }),

  buildEntry({
    simplified: "中文",
    traditional: "中文",
    pinyinToned: "Zhōngwén",
    pinyinNumbered: "zhong1 wen2",
    hanViet: "TRUNG VĂN",
    hskLevel: 1,
    frequencyRank: 280,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "TRUNG VĂN",
      summaryVi: "Cùng gốc với \"Trung văn / tiếng Trung\".",
      summaryEn: "Cognate with Vietnamese \"Trung văn\" (Chinese language).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "tiếng Trung; chữ Trung Quốc",
        definitionEn: "Chinese language",
      },
    ],
  }),

  buildEntry({
    simplified: "汉字",
    traditional: "漢字",
    pinyinToned: "hànzì",
    pinyinNumbered: "han4 zi4",
    hanViet: "HÁN TỰ",
    hskLevel: 1,
    frequencyRank: 540,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "HÁN TỰ",
      summaryVi: "Trùng nghĩa trực tiếp với \"Hán tự / chữ Hán\".",
      summaryEn: "Direct cognate with Vietnamese \"Hán tự\" (Chinese character).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "chữ Hán; Hán tự",
        definitionEn: "Chinese character",
        measureWord: "个",
      },
    ],
  }),

  buildEntry({
    simplified: "老师",
    traditional: "老師",
    pinyinToned: "lǎoshī",
    pinyinNumbered: "lao3 shi1",
    hanViet: "LÃO SƯ",
    hskLevel: 1,
    frequencyRank: 190,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "LÃO SƯ",
      summaryVi: "Trùng gốc với \"lão sư / giáo viên\".",
      summaryEn: "Cognate with Vietnamese \"lão sư\" (teacher).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "giáo viên; thầy cô giáo",
        definitionEn: "teacher",
        measureWord: "位 / 个",
      },
    ],
  }),

  buildEntry({
    simplified: "医生",
    traditional: "醫生",
    pinyinToned: "yīshēng",
    pinyinNumbered: "yi1 sheng1",
    hanViet: "Y SINH",
    hskLevel: 2,
    frequencyRank: 350,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "Y SINH",
      summaryVi:
        "Lưu ý sắc thái: trong tiếng Trung \"yīshēng\" là \"bác sĩ\" đã hành nghề, khác nhẹ với \"y sinh\" (sinh viên ngành y) ở Việt Nam.",
      summaryEn: "Means \"doctor\", slightly broader than Vietnamese \"y sinh\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "bác sĩ",
        definitionEn: "doctor; physician",
        measureWord: "位 / 个",
      },
    ],
  }),

  buildEntry({
    simplified: "书",
    traditional: "書",
    pinyinToned: "shū",
    pinyinNumbered: "shu1",
    hanViet: "THƯ",
    hskLevel: 1,
    frequencyRank: 210,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "THƯ",
      summaryVi: "Gặp trong \"thư viện\", \"từ thư\". Nghĩa thường ngày là \"sách\".",
      summaryEn: "Appears in \"thư viện\"; everyday meaning is \"book\".",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "sách; quyển sách",
        definitionEn: "book",
        measureWord: "本",
      },
    ],
  }),

  buildEntry({
    simplified: "水",
    traditional: "水",
    pinyinToned: "shuǐ",
    pinyinNumbered: "shui3",
    hanViet: "THỦY",
    hskLevel: 1,
    frequencyRank: 160,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "THỦY",
      summaryVi: "Gặp rộng rãi trong \"thủy điện\", \"thủy sản\". Nghĩa là \"nước\".",
      summaryEn: "Productive cognate \"thủy\" (water).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "nước",
        definitionEn: "water",
        measureWord: "杯 / 瓶",
      },
    ],
  }),

  buildEntry({
    simplified: "火",
    traditional: "火",
    pinyinToned: "huǒ",
    pinyinNumbered: "huo3",
    hanViet: "HỎA",
    hskLevel: 2,
    frequencyRank: 430,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "HỎA",
      summaryVi: "Gặp trong \"hỏa hoạn\", \"cứu hỏa\". Nghĩa là \"lửa\".",
      summaryEn: "Productive cognate \"hỏa\" (fire).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "lửa; ngọn lửa",
        definitionEn: "fire; flame",
      },
    ],
  }),

  buildEntry({
    simplified: "心",
    traditional: "心",
    pinyinToned: "xīn",
    pinyinNumbered: "xin1",
    hanViet: "TÂM",
    hskLevel: 2,
    frequencyRank: 230,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "TÂM",
      summaryVi: "Trùng nghĩa với \"tâm\" (trái tim, tấm lòng, trung tâm).",
      summaryEn: "Cognate with Vietnamese \"tâm\" (heart/mind).",
    },
    senses: [
      {
        order: 1,
        pos: "danh từ",
        definitionVi: "tim; trái tim; tấm lòng",
        definitionEn: "heart; mind; core",
      },
    ],
  }),

  buildEntry({
    simplified: "爱",
    traditional: "愛",
    pinyinToned: "ài",
    pinyinNumbered: "ai4",
    hanViet: "ÁI",
    hskLevel: 1,
    frequencyRank: 175,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "ÁI",
      summaryVi: "Gặp trong \"tình ái\". Nghĩa là \"yêu, yêu thương\".",
      summaryEn: "Cognate with Vietnamese \"ái\" (love).",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "yêu; thương; rất thích",
        definitionEn: "to love; to be fond of",
      },
    ],
  }),

  buildEntry({
    simplified: "想",
    traditional: "想",
    pinyinToned: "xiǎng",
    pinyinNumbered: "xiang3",
    hanViet: "TƯỞNG",
    hskLevel: 1,
    frequencyRank: 55,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "TƯỞNG",
      summaryVi: "Gặp trong \"tư tưởng\", \"ý tưởng\". Nghĩa là \"nghĩ, muốn, nhớ\".",
      summaryEn: "Morpheme \"tưởng\"; means \"to think / want / miss\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "muốn; nghĩ; nhớ (ai đó)",
        definitionEn: "to want; to think; to miss",
      },
    ],
  }),

  buildEntry({
    simplified: "看",
    traditional: "看",
    pinyinToned: "kàn",
    pinyinNumbered: "kan4",
    hanViet: "KHÁN",
    hskLevel: 1,
    frequencyRank: 35,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "KHÁN",
      summaryVi: "Gặp trong \"khán giả\", \"khán đài\". Nghĩa là \"nhìn, xem, đọc\".",
      summaryEn: "Morpheme \"khán\" (as in \"khán giả\"); means \"to look/watch/read\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "nhìn; xem; đọc (sách)",
        definitionEn: "to look; to watch; to read",
      },
    ],
  }),

  buildEntry({
    simplified: "听",
    traditional: "聽",
    pinyinToned: "tīng",
    pinyinNumbered: "ting1",
    hanViet: "THÍNH",
    hskLevel: 1,
    frequencyRank: 135,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "THÍNH",
      summaryVi: "Gặp trong \"thính giả\", \"thính giác\". Nghĩa là \"nghe\".",
      summaryEn: "Morpheme \"thính\" (as in \"thính giả\"); means \"to listen\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "nghe; lắng nghe",
        definitionEn: "to listen; to hear",
      },
    ],
  }),

  buildEntry({
    simplified: "说",
    traditional: "說",
    pinyinToned: "shuō",
    pinyinNumbered: "shuo1",
    hanViet: "THUYẾT",
    hskLevel: 1,
    frequencyRank: 20,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "THUYẾT",
      summaryVi: "Gặp trong \"thuyết minh\", \"giả thuyết\". Nghĩa là \"nói\".",
      summaryEn: "Morpheme \"thuyết\"; means \"to speak/say\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "nói; kể",
        definitionEn: "to speak; to say",
      },
    ],
  }),

  buildEntry({
    simplified: "读",
    traditional: "讀",
    pinyinToned: "dú",
    pinyinNumbered: "du2",
    hanViet: "ĐỘC",
    hskLevel: 1,
    frequencyRank: 360,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "ĐỘC",
      summaryVi: "Gặp trong \"độc giả\". Nghĩa là \"đọc thành tiếng, học\".",
      summaryEn: "Morpheme \"độc\" (as in \"độc giả\"); means \"to read aloud/study\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "đọc (thành tiếng); theo học",
        definitionEn: "to read; to study",
      },
    ],
  }),

  buildEntry({
    simplified: "写",
    traditional: "寫",
    pinyinToned: "xiě",
    pinyinNumbered: "xie3",
    hanViet: "TẢ",
    hskLevel: 1,
    frequencyRank: 250,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "TẢ",
      summaryVi: "Gặp trong \"miêu tả\", \"tả thực\". Nghĩa là \"viết\".",
      summaryEn: "Morpheme \"tả\"; means \"to write\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "viết; ghi chép",
        definitionEn: "to write",
      },
    ],
  }),

  buildEntry({
    simplified: "吃",
    traditional: "吃",
    pinyinToned: "chī",
    pinyinNumbered: "chi1",
    hanViet: "CẬT",
    hskLevel: 1,
    frequencyRank: 105,
    source: "hsk_bundled",
    verdict: {
      type: "no_route",
      hanViet: "CẬT",
      summaryVi: "Không dùng âm Hán-Việt trong đời sống. Học thẳng nghĩa \"ăn\".",
      summaryEn: "No everyday Vietnamese cognate route; learn directly as \"to eat\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "ăn",
        definitionEn: "to eat",
      },
    ],
  }),

  buildEntry({
    simplified: "喝",
    traditional: "喝",
    pinyinToned: "hē",
    pinyinNumbered: "he1",
    hanViet: "HÁT",
    hskLevel: 1,
    frequencyRank: 295,
    source: "hsk_bundled",
    verdict: {
      type: "no_route",
      hanViet: "HÁT",
      summaryVi:
        "Đừng nhầm âm Hán-Việt \"hát\" với \"ca hát\" tiếng Việt. Nghĩa là \"uống\".",
      summaryEn:
        "Do not confuse with Vietnamese \"hát\" (sing); means \"to drink\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "uống",
        definitionEn: "to drink",
      },
    ],
  }),

  buildEntry({
    simplified: "走",
    traditional: "走",
    pinyinToned: "zǒu",
    pinyinNumbered: "zou3",
    hanViet: "TẨU",
    hskLevel: 1,
    frequencyRank: 125,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "TẨU",
      summaryVi:
        "Gặp trong \"tẩu thoát\". Tiếng Trung hiện đại nghĩa nhẹ hơn: \"đi bộ, đi\".",
      summaryEn: "Appears in \"tẩu thoát\"; modern Mandarin means \"to walk/go\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "đi; đi bộ; rời đi",
        definitionEn: "to walk; to go; to leave",
      },
    ],
  }),

  buildEntry({
    simplified: "跑",
    traditional: "跑",
    pinyinToned: "pǎo",
    pinyinNumbered: "pao3",
    hanViet: "BÀO",
    hskLevel: 2,
    frequencyRank: 390,
    source: "hsk_bundled",
    verdict: {
      type: "no_route",
      hanViet: "BÀO",
      summaryVi: "Không có đường dẫn Hán-Việt thông dụng; học thẳng nghĩa \"chạy\".",
      summaryEn: "No common Vietnamese cognate route; learn directly as \"to run\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "chạy; chạy bộ",
        definitionEn: "to run; to jog",
      },
    ],
  }),

  buildEntry({
    simplified: "来",
    traditional: "來",
    pinyinToned: "lái",
    pinyinNumbered: "lai2",
    hanViet: "LAI",
    hskLevel: 1,
    frequencyRank: 18,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "LAI",
      summaryVi: "Gặp trong \"tương lai\", \"vị lai\". Nghĩa là \"đến, tới\".",
      summaryEn: "Appears in \"tương lai\"; means \"to come\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "đến; tới",
        definitionEn: "to come; to arrive",
      },
    ],
  }),

  buildEntry({
    simplified: "去",
    traditional: "去",
    pinyinToned: "qù",
    pinyinNumbered: "qu4",
    hanViet: "KHỨ",
    hskLevel: 1,
    frequencyRank: 15,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "KHỨ",
      summaryVi: "Gặp trong \"quá khứ\". Nghĩa là \"đi\".",
      summaryEn: "Appears in \"quá khứ\"; means \"to go\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "đi; đến (nơi khác)",
        definitionEn: "to go",
      },
    ],
  }),

  buildEntry({
    simplified: "清楚",
    traditional: "清楚",
    pinyinToned: "qīngchu",
    pinyinNumbered: "qing1 chu5",
    hanViet: "THANH SỞ",
    hskLevel: 3,
    frequencyRank: 460,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "THANH SỞ",
      summaryVi: "Nghĩa là \"rõ ràng, rành mạch\".",
      summaryEn: "Means \"clear; distinct\".",
    },
    senses: [
      {
        order: 1,
        pos: "tính từ / động từ",
        definitionVi: "rõ ràng; hiểu rõ",
        definitionEn: "clear; distinct; to be clear about",
      },
    ],
  }),

  buildEntry({
    simplified: "请",
    traditional: "請",
    pinyinToned: "qǐng",
    pinyinNumbered: "qing3",
    hanViet: "THỈNH",
    hskLevel: 1,
    frequencyRank: 145,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "THỈNH",
      summaryVi: "Gặp trong \"thỉnh cầu\", \"kính thỉnh\". Nghĩa là \"mời, xin vui lòng\".",
      summaryEn: "Morpheme \"thỉnh\"; means \"please / to invite\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "mời; xin vui lòng; nhờ",
        definitionEn: "please; to invite; to treat",
      },
    ],
  }),

  buildEntry({
    simplified: "是",
    traditional: "是",
    pinyinToned: "shì",
    pinyinNumbered: "shi4",
    hanViet: "THỊ",
    hskLevel: 1,
    frequencyRank: 1,
    source: "hsk_bundled",
    verdict: {
      type: "morpheme",
      hanViet: "THỊ",
      summaryVi: "Gặp trong \"thị phi\" (đúng sai). Nghĩa động từ là \"là, đúng\".",
      summaryEn: "Appears in \"thị phi\"; everyday verb meaning \"to be / yes\".",
    },
    senses: [
      {
        order: 1,
        pos: "động từ",
        definitionVi: "là; đúng; vâng",
        definitionEn: "to be; yes; right",
      },
    ],
  }),

  buildEntry({
    simplified: "十",
    traditional: "十",
    pinyinToned: "shí",
    pinyinNumbered: "shi2",
    hanViet: "THẬP",
    hskLevel: 1,
    frequencyRank: 90,
    source: "hsk_bundled",
    verdict: {
      type: "cognate",
      hanViet: "THẬP",
      summaryVi: "Gặp trong \"thập kỷ\", \"thập phân\". Nghĩa là \"mười\".",
      summaryEn: "Cognate with Vietnamese \"thập\" (ten).",
    },
    senses: [
      {
        order: 1,
        pos: "số từ",
        definitionVi: "mười (10)",
        definitionEn: "ten",
      },
    ],
  }),
];

export const CHARACTER_FIXTURES: CharacterRecord[] = [
  {
    char: "一",
    codePointHex: "U+4E00",
    hanVietReadings: ["NHẤT"],
    pinyinReadings: ["yī"],
    radical: "一",
    radicalNumber: 1,
    strokeCount: 1,
    components: ["一"],
    decomposition: "一",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "一",
      strokes: ["M 140 500 L 884 500 L 884 555 L 140 555 Z"],
      medians: [[[155, 528], [512, 528], [870, 528]]],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "大",
    codePointHex: "U+5927",
    hanVietReadings: ["ĐẠI"],
    pinyinReadings: ["dà"],
    radical: "大",
    radicalNumber: 37,
    strokeCount: 3,
    components: ["大"],
    decomposition: "大",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "大",
      strokes: [
        "M 180 390 L 844 390 L 844 440 L 180 440 Z",
        "M 490 120 Q 470 540 165 880 L 210 910 Q 520 560 540 120 Z",
        "M 520 420 Q 670 680 865 880 L 820 915 Q 625 710 480 450 Z",
      ],
      medians: [
        [[195, 415], [512, 415], [825, 415]],
        [[515, 130], [455, 500], [185, 890]],
        [[500, 440], [655, 690], [845, 895]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "小",
    codePointHex: "U+5C0F",
    hanVietReadings: ["TIỂU"],
    pinyinReadings: ["xiǎo"],
    radical: "小",
    radicalNumber: 42,
    strokeCount: 3,
    components: ["小"],
    decomposition: "小",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "小",
      strokes: [
        "M 490 130 L 540 130 L 540 850 L 420 790 L 440 745 L 490 770 Z",
        "M 310 380 Q 250 560 170 690 L 220 715 Q 305 585 360 400 Z",
        "M 670 400 Q 755 560 850 690 L 800 720 Q 705 585 625 420 Z",
      ],
      medians: [
        [[515, 140], [515, 815], [435, 765]],
        [[335, 395], [260, 560], [195, 700]],
        [[648, 410], [740, 570], [825, 705]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "学",
    codePointHex: "U+5B66",
    hanVietReadings: ["HỌC"],
    pinyinReadings: ["xué"],
    radical: "子",
    radicalNumber: 39,
    strokeCount: 8,
    components: ["⺌", "冖", "子"],
    decomposition: "⿱⿱⺍冖子",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "学",
      strokes: [
        "M 290 120 L 340 230 L 295 250 L 245 140 Z",
        "M 490 90 L 535 215 L 485 230 L 445 105 Z",
        "M 725 105 L 650 245 L 605 220 L 680 85 Z",
        "M 185 290 L 230 290 L 210 430 L 165 420 Z",
        "M 190 285 L 835 285 L 835 420 L 790 420 L 790 330 L 190 330 Z",
        "M 320 430 L 700 430 L 540 570 L 505 535 L 615 470 L 320 470 Z",
        "M 490 540 L 540 540 L 540 885 L 420 825 L 445 785 L 490 810 Z",
        "M 160 635 L 865 635 L 865 680 L 160 680 Z",
      ],
      medians: [
        [[270, 130], [315, 235]],
        [[468, 100], [510, 220]],
        [[702, 98], [630, 230]],
        [[205, 295], [188, 420]],
        [[200, 308], [810, 308], [810, 415]],
        [[325, 450], [670, 450], [525, 550]],
        [[515, 545], [515, 850], [435, 805]],
        [[175, 658], [850, 658]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "生",
    codePointHex: "U+751F",
    hanVietReadings: ["SINH"],
    pinyinReadings: ["shēng"],
    radical: "生",
    radicalNumber: 100,
    strokeCount: 5,
    components: ["生"],
    decomposition: "生",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "生",
      strokes: [
        "M 310 190 Q 250 360 190 465 L 235 490 Q 295 385 355 210 Z",
        "M 275 340 L 775 340 L 775 385 L 275 385 Z",
        "M 490 120 L 540 120 L 540 825 L 490 825 Z",
        "M 265 565 L 770 565 L 770 610 L 265 610 Z",
        "M 145 810 L 880 810 L 880 855 L 145 855 Z",
      ],
      medians: [
        [[332, 200], [215, 475]],
        [[285, 362], [765, 362]],
        [[515, 130], [515, 815]],
        [[275, 588], [760, 588]],
        [[160, 832], [865, 832]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "家",
    codePointHex: "U+5BB6",
    hanVietReadings: ["GIA"],
    pinyinReadings: ["jiā"],
    radical: "宀",
    radicalNumber: 40,
    strokeCount: 10,
    components: ["宀", "豕"],
    decomposition: "⿱宀豕",
    hskLevel: 1,
    hskSkill: "recognition",
    strokeData: {
      char: "家",
      strokes: [
        "M 485 80 L 540 185 L 490 205 L 440 100 Z",
        "M 190 220 L 235 220 L 210 355 L 165 345 Z",
        "M 195 215 L 825 215 L 825 350 L 780 350 L 780 260 L 195 260 Z",
        "M 285 350 L 740 350 L 740 392 L 285 392 Z",
        "M 480 385 Q 360 475 215 545 L 240 582 Q 385 510 515 415 Z",
        "M 475 470 Q 595 620 520 890 L 420 835 L 445 795 L 485 815 Q 545 630 435 495 Z",
        "M 470 530 Q 345 640 205 705 L 230 742 Q 375 675 500 565 Z",
        "M 495 640 Q 360 765 190 845 L 220 882 Q 395 795 525 675 Z",
        "M 760 455 Q 675 535 585 590 L 615 625 Q 710 565 795 485 Z",
        "M 565 565 Q 690 725 845 845 L 810 882 Q 650 755 530 595 Z",
      ],
      medians: [
        [[465, 92], [515, 195]],
        [[210, 225], [188, 348]],
        [[205, 238], [802, 238], [802, 345]],
        [[295, 370], [730, 370]],
        [[498, 400], [228, 562]],
        [[458, 482], [530, 690], [495, 855], [435, 815]],
        [[485, 548], [218, 722]],
        [[510, 658], [208, 862]],
        [[778, 470], [600, 608]],
        [[548, 580], [825, 862]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "开",
    codePointHex: "U+5F00",
    hanVietReadings: ["KHAI"],
    pinyinReadings: ["kāi"],
    radical: "廾",
    radicalNumber: 55,
    strokeCount: 4,
    components: ["开"],
    decomposition: "开",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "开",
      strokes: [
        "M 230 225 L 795 225 L 795 270 L 230 270 Z",
        "M 140 500 L 885 500 L 885 545 L 140 545 Z",
        "M 355 265 L 405 265 Q 405 680 225 880 L 185 845 Q 355 660 355 265 Z",
        "M 620 265 L 670 265 L 670 885 L 620 885 Z",
      ],
      medians: [
        [[245, 248], [780, 248]],
        [[155, 522], [870, 522]],
        [[380, 275], [372, 620], [208, 860]],
        [[645, 275], [645, 875]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "玩",
    codePointHex: "U+73A9",
    hanVietReadings: ["NGOẠN"],
    pinyinReadings: ["wán"],
    radical: "王",
    radicalNumber: 96,
    strokeCount: 8,
    components: ["王", "元"],
    decomposition: "⿰王元",
    hskLevel: 1,
    hskSkill: "recognition",
    strokeData: {
      char: "玩",
      strokes: [
        "M 140 260 L 385 260 L 385 305 L 140 305 Z",
        "M 240 295 L 285 295 L 285 745 L 240 745 Z",
        "M 155 500 L 370 500 L 370 542 L 155 542 Z",
        "M 125 765 L 395 690 L 408 730 L 138 808 Z",
        "M 465 220 L 820 220 L 820 265 L 465 265 Z",
        "M 420 435 L 880 435 L 880 480 L 420 480 Z",
        "M 535 470 Q 530 745 365 880 L 330 845 Q 485 715 490 470 Z",
        "M 655 470 L 705 470 L 705 790 Q 705 830 755 830 L 845 830 Q 860 830 860 745 L 905 760 Q 905 875 845 875 L 745 875 Q 655 875 655 790 Z",
      ],
      medians: [
        [[150, 282], [375, 282]],
        [[262, 305], [262, 740]],
        [[165, 520], [360, 520]],
        [[135, 785], [395, 710]],
        [[475, 242], [810, 242]],
        [[430, 458], [870, 458]],
        [[512, 480], [490, 700], [350, 860]],
        [[680, 480], [680, 815], [855, 850], [882, 755]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "女",
    codePointHex: "U+5973",
    hanVietReadings: ["NỮ"],
    pinyinReadings: ["nǚ"],
    radical: "女",
    radicalNumber: 38,
    strokeCount: 3,
    components: ["女"],
    decomposition: "女",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "女",
      strokes: [
        "M 475 130 Q 430 430 330 620 Q 520 715 745 855 L 710 895 Q 485 750 280 645 Q 385 450 430 130 Z",
        "M 665 375 Q 585 690 215 885 L 185 845 Q 540 665 620 365 Z",
        "M 135 390 L 885 390 L 885 435 L 135 435 Z",
      ],
      medians: [
        [[452, 138], [308, 632], [728, 875]],
        [[642, 375], [520, 650], [202, 865]],
        [[150, 412], [870, 412]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "行",
    codePointHex: "U+884C",
    hanVietReadings: ["HÀNH", "HÀNG"],
    pinyinReadings: ["xíng", "háng"],
    radical: "行",
    radicalNumber: 144,
    strokeCount: 6,
    components: ["彳", "亍"],
    decomposition: "⿰彳亍",
    hskLevel: 2,
    hskSkill: "writing",
    strokeData: {
      char: "行",
      strokes: [
        "M 370 155 Q 290 280 185 370 L 220 405 Q 330 310 415 180 Z",
        "M 390 360 Q 305 510 160 630 L 195 668 Q 345 545 435 390 Z",
        "M 300 545 L 345 545 L 345 885 L 300 885 Z",
        "M 495 215 L 825 215 L 825 260 L 495 260 Z",
        "M 445 440 L 880 440 L 880 485 L 445 485 Z",
        "M 665 475 L 715 475 L 715 885 L 590 825 L 615 785 L 665 810 Z",
      ],
      medians: [
        [[392, 168], [202, 388]],
        [[412, 375], [178, 648]],
        [[322, 555], [322, 875]],
        [[505, 238], [815, 238]],
        [[455, 462], [870, 462]],
        [[690, 485], [690, 850], [602, 805]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "长",
    codePointHex: "U+957F",
    hanVietReadings: ["TRƯỜNG", "TRƯỞNG"],
    pinyinReadings: ["cháng", "zhǎng"],
    radical: "长",
    radicalNumber: 168,
    strokeCount: 4,
    components: ["长"],
    decomposition: "长",
    hskLevel: 2,
    hskSkill: "writing",
    strokeData: {
      char: "长",
      strokes: [
        "M 690 135 Q 530 305 320 420 L 350 458 Q 565 340 730 165 Z",
        "M 155 470 L 870 470 L 870 515 L 155 515 Z",
        "M 355 240 L 405 240 L 405 835 L 580 740 L 600 780 L 355 905 Z",
        "M 475 510 Q 620 710 835 875 L 800 912 Q 580 740 435 538 Z",
      ],
      medians: [
        [[710, 150], [335, 440]],
        [[170, 492], [855, 492]],
        [[380, 250], [380, 870], [590, 760]],
        [[455, 524], [625, 725], [818, 892]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "干",
    codePointHex: "U+5E72",
    hanVietReadings: ["CAN", "CÁN"],
    pinyinReadings: ["gān", "gàn"],
    radical: "干",
    radicalNumber: 51,
    strokeCount: 3,
    components: ["干"],
    decomposition: "干",
    hskLevel: 3,
    hskSkill: "writing",
    strokeData: {
      char: "干",
      strokes: [
        "M 215 210 L 810 210 L 810 255 L 215 255 Z",
        "M 135 510 L 885 510 L 885 555 L 135 555 Z",
        "M 490 245 L 540 245 L 540 890 L 490 890 Z",
      ],
      medians: [
        [[225, 232], [800, 232]],
        [[150, 532], [870, 532]],
        [[515, 255], [515, 880]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "好",
    codePointHex: "U+597D",
    hanVietReadings: ["HẢO", "HIẾU"],
    pinyinReadings: ["hǎo", "hào"],
    radical: "女",
    radicalNumber: 38,
    strokeCount: 6,
    components: ["女", "子"],
    decomposition: "⿰女子",
    hskLevel: 1,
    hskSkill: "writing",
    strokeData: {
      char: "好",
      strokes: [
        "M 295 140 Q 255 435 190 615 Q 320 715 445 830 L 415 865 Q 290 750 155 640 Q 220 455 255 140 Z",
        "M 415 360 Q 360 660 155 865 L 125 830 Q 325 635 375 350 Z",
        "M 110 420 L 460 420 L 460 462 L 110 462 Z",
        "M 495 215 L 820 215 L 675 395 L 640 365 L 735 258 L 495 258 Z",
        "M 645 385 L 695 385 L 695 865 L 570 805 L 595 765 L 645 790 Z",
        "M 445 535 L 885 535 L 885 580 L 445 580 Z",
      ],
      medians: [
        [[275, 148], [175, 628], [430, 848]],
        [[395, 355], [310, 625], [140, 848]],
        [[120, 440], [450, 440]],
        [[505, 238], [785, 238], [658, 380]],
        [[670, 395], [670, 835], [582, 785]],
        [[455, 558], [875, 558]],
      ],
    },
    isVerified: true,
    provenance: STROKE_FIXTURE_PROVENANCE,
  },
  {
    char: "𠮷",
    codePointHex: "U+20BB7",
    hanVietReadings: ["CÁT"],
    pinyinReadings: ["jí"],
    radical: "口",
    radicalNumber: 30,
    strokeCount: 6,
    components: ["土", "口"],
    decomposition: "⿱土口",
    hskLevel: null,
    hskSkill: null,
    isVerified: true,
    provenance: CURATED_PROVENANCE,
  },
];
