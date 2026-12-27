import { normalizeUmlautInput } from "./pinyin";
import type { QueryKind } from "./types";
import { codePointLength, containsHanzi, normalizeNFC } from "./unicode";

export const DEFAULT_SEARCH_DEBOUNCE_MS = 300;
export const MIN_LATIN_QUERY_LENGTH = 2;
export const MIN_HANZI_QUERY_LENGTH = 1;

const VIETNAMESE_EXCLUSIVE_REGEX =
  /[ăâđêôơưảẩẳẹệỉọộợủửữựỷỹỵằắẵặềếễồốỗờớởỡừứỳĂÂĐÊÔƠƯẢẨẲẸỆỈỌỘỢỦỬỮỰỶỸỴẰẮẴẶỀẾỄỒỐỖỜỚỞỠỪỨỲ]/;

const PINYIN_DIACRITIC_REGEX =
  /[āēīōūǖǎěǐǒǔǚǘǜüĀĒĪŌŪǕǍĚǏǑǓǙǗǛÜ]/;

const PINYIN_NUMBERED_REGEX = /[a-zü]+(?::)?[0-5]/i;
const PINYIN_UMLAUT_ASCII_REGEX =
  /(?:u:|(?:^|[^a-z])[nl]v(?=[a-z0-5]|$))/i;

const PINYIN_SYLLABLE_SET = new Set([
  "a", "ai", "an", "ang", "ao",
  "ba", "bai", "ban", "bang", "bao", "bei", "ben", "beng", "bi", "bian", "biao", "bie", "bin", "bing", "bo", "bu",
  "ca", "cai", "can", "cang", "cao", "ce", "cen", "ceng", "cha", "chai", "chan", "chang", "chao", "che", "chen", "cheng", "chi", "chong", "chou", "chu", "chua", "chuai", "chuan", "chuang", "chui", "chun", "chuo", "ci", "cong", "cou", "cu", "cuan", "cui", "cun", "cuo",
  "da", "dai", "dan", "dang", "dao", "de", "dei", "den", "deng", "di", "dia", "dian", "diao", "die", "ding", "diu", "dong", "dou", "du", "duan", "dui", "dun", "duo",
  "e", "ei", "en", "eng", "er",
  "fa", "fan", "fang", "fei", "fen", "feng", "fo", "fou", "fu",
  "ga", "gai", "gan", "gang", "gao", "ge", "gei", "gen", "geng", "gong", "gou", "gu", "gua", "guai", "guan", "guang", "gui", "gun", "guo",
  "ha", "hai", "han", "hang", "hao", "he", "hei", "hen", "heng", "hong", "hou", "hu", "hua", "huai", "huan", "huang", "hui", "hun", "huo",
  "ji", "jia", "jian", "jiang", "jiao", "jie", "jin", "jing", "jiong", "jiu", "ju", "juan", "jue", "jun",
  "ka", "kai", "kan", "kang", "kao", "ke", "kei", "ken", "keng", "kong", "kou", "ku", "kua", "kuai", "kuan", "kuang", "kui", "kun", "kuo",
  "la", "lai", "lan", "lang", "lao", "le", "lei", "leng", "li", "lia", "lian", "liang", "liao", "lie", "lin", "ling", "liu", "long", "lou", "lu", "luan", "lue", "lun", "luo", "lv", "lve",
  "ma", "mai", "man", "mang", "mao", "me", "mei", "men", "meng", "mi", "mian", "miao", "mie", "min", "ming", "miu", "mo", "mou", "mu",
  "na", "nai", "nan", "nang", "nao", "ne", "nei", "nen", "neng", "ni", "nian", "niang", "niao", "nie", "nin", "ning", "niu", "nong", "nou", "nu", "nuan", "nue", "nuo", "nv", "nve",
  "o", "ou",
  "pa", "pai", "pan", "pang", "pao", "pei", "pen", "peng", "pi", "pian", "piao", "pie", "pin", "ping", "po", "pou", "pu",
  "qi", "qia", "qian", "qiang", "qiao", "qie", "qin", "qing", "qiong", "qiu", "qu", "quan", "que", "qun",
  "ran", "rang", "rao", "re", "ren", "reng", "ri", "rong", "rou", "ru", "ruan", "rui", "run", "ruo",
  "sa", "sai", "san", "sang", "sao", "se", "sen", "seng", "sha", "shai", "shan", "shang", "shao", "she", "shei", "shen", "sheng", "shi", "shou", "shu", "shua", "shuai", "shuan", "shuang", "shui", "shun", "shuo", "si", "song", "sou", "su", "suan", "sui", "sun", "suo",
  "ta", "tai", "tan", "tang", "tao", "te", "teng", "ti", "tian", "tiao", "tie", "ting", "tong", "tou", "tu", "tuan", "tui", "tun", "tuo",
  "wa", "wai", "wan", "wang", "wei", "wen", "weng", "wo", "wu",
  "xi", "xia", "xian", "xiang", "xiao", "xie", "xin", "xing", "xiong", "xiu", "xu", "xuan", "xue", "xun",
  "ya", "yan", "yang", "yao", "ye", "yi", "yin", "ying", "yo", "yong", "you", "yu", "yuan", "yue", "yun",
  "za", "zai", "zan", "zang", "zao", "ze", "zei", "zen", "zeng", "zha", "zhai", "zhan", "zhang", "zhao", "zhe", "zhei", "zhen", "zheng", "zhi", "zhong", "zhou", "zhu", "zhua", "zhuai", "zhuan", "zhuang", "zhui", "zhun", "zhuo", "zi", "zong", "zou", "zu", "zuan", "zui", "zun", "zuo",
]);

function canSegmentPinyin(compact: string): boolean {
  const n = compact.length;
  if (n === 0) return false;
  const dp = new Array<boolean>(n + 1).fill(false);
  dp[0] = true;

  for (let i = 0; i < n; i += 1) {
    if (!dp[i]) continue;
    for (let len = 1; len <= 6 && i + len <= n; len += 1) {
      if (PINYIN_SYLLABLE_SET.has(compact.slice(i, i + len))) {
        dp[i + len] = true;
      }
    }
  }
  return dp[n] === true;
}

export function normalizeQuery(raw: string): string {
  return normalizeNFC(raw).trim().replace(/\s+/g, " ");
}

export function isQueryEligible(raw: string): boolean {
  const norm = normalizeQuery(raw);
  if (norm.length === 0) return false;
  if (containsHanzi(norm)) {
    return codePointLength(norm) >= MIN_HANZI_QUERY_LENGTH;
  }
  return codePointLength(norm) >= MIN_LATIN_QUERY_LENGTH;
}

export function classifyQuery(raw: string): QueryKind {
  const norm = normalizeQuery(raw);
  if (norm.length === 0) return "empty";
  if (containsHanzi(norm)) return "hanzi";
  if (VIETNAMESE_EXCLUSIVE_REGEX.test(norm)) return "vietnamese";
  if (
    PINYIN_DIACRITIC_REGEX.test(norm) ||
    PINYIN_NUMBERED_REGEX.test(norm) ||
    PINYIN_UMLAUT_ASCII_REGEX.test(norm)
  ) {
    return "pinyin";
  }

  const lower = norm.toLowerCase();
  if (/^[a-z\s'-]+$/.test(lower)) {
    const tokens = lower.split(/[\s'-]+/).filter(Boolean);
    if (
      tokens.length > 0 &&
      tokens.every((token) => canSegmentPinyin(token))
    ) {
      return "pinyin";
    }
  }

  return "vietnamese";
}

export function makeEntryNaturalKey(
  simplified: string,
  traditional: string,
  pinyinNumbered: string,
): string {
  const s = normalizeNFC(simplified).trim();
  const t = normalizeNFC(traditional).trim();
  const p = normalizeUmlautInput(pinyinNumbered)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
  return `${s}|${t}|${p}`;
}
