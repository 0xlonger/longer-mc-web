/* ============================================================
   输入校验
   所有外部输入都必须先过这里，再做业务处理
   - 用户可见的校验提示走 _lib/messages.js（中英双份）；
     需要英文时由调用方把 locale 传进来，后台内部页不传（默认中文）
   ============================================================ */

import { msg } from './messages.js';

export const LIMITS = {
  emailMax: 254,
  ignMax: 16,
  qqMax: 11,
  discordMax: 40,
  reasonMin: 5,
  reasonMax: 500,
  noteMax: 500,
  ruleMax: 200,
};

export const RE = {
  ign: /^[A-Za-z0-9_]{3,16}$/,
  qq: /^[1-9][0-9]{4,10}$/,                 // 5~11 位，首位非 0
  discordNew: /^[a-z0-9._]{2,32}$/,         // 新版用户名
  // 旧版 name#1234：只放行真实 Discord 允许的字符。
  // 早期写法是排除式黑名单 [^\s@#:`]，会把 < > " / = 等一并放进来
  // （例如 <svg/onload=...>#1234 能通过）。虽然所有输出都做了转义、不构成 XSS，
  // 但这些值会原样存进数据库并在后台展示，没必要放行。
  // Discord 旧版用户名允许字母、数字、点、下划线、连字符与空格（不连续空格、不以空格结尾）。
  discordOld: /^[a-z0-9._-][a-z0-9._ -]{0,30}[a-z0-9._-]#[0-9]{4}$/, // 名称 2~32 位，首尾非空格
  email: /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[A-Za-z0-9-]{2,}$/,
  code: /^[0-9]{6}$/,
  ticket: /^[a-f0-9]{16,64}$/,
};

const DEFAULT_LOCALE = 'zh-CN';

function bad(locale, key, vars) {
  return { ok: false, value: '', message: msg(locale, key, vars) };
}
function good(value) {
  return { ok: true, value, message: '' };
}

export function normEmail(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim().toLowerCase();
  if (s.length > LIMITS.emailMax) return bad(locale, 'v_email_too_long');
  if (!RE.email.test(s)) return bad(locale, 'v_email_format');
  return good(s);
}

export function normIgn(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!s) return bad(locale, 'v_ign_required');
  if (s.length > LIMITS.ignMax) return bad(locale, 'v_ign_too_long');
  if (!RE.ign.test(s)) return bad(locale, 'v_ign_format');
  return good(s);
}

export function normQq(v, locale = DEFAULT_LOCALE) {
  const raw = String(v === undefined || v === null ? '' : v).trim();
  if (!raw) return good(''); // QQ 可空（但 QQ 与 Discord 至少填一个，业务层判断）
  if (raw.length > LIMITS.qqMax) return bad(locale, 'v_qq_too_long');
  if (!RE.qq.test(raw)) return bad(locale, 'v_qq_format');
  return good(raw);
}

export function normDiscord(v, locale = DEFAULT_LOCALE) {
  const raw = String(v === undefined || v === null ? '' : v).trim();
  if (!raw) return good('');
  if (raw.length > LIMITS.discordMax) return bad(locale, 'v_discord_too_long');
  const lower = raw.toLowerCase();
  if (RE.discordNew.test(lower) || RE.discordOld.test(lower)) return good(raw);
  return bad(locale, 'v_discord_format');
}

/* ---------------- 修改流程的「辅助验证因子」 ----------------
   规则（与产品约定一致）：
   - 邮箱必填且必须通过六位数验证码（证明邮箱控制权）
   - 再选 QQ / Discord / 游戏 ID 中的任意一项做辅助验证，
     系统比对「该邮箱绑定的记录里这一项是否与填写值一致」
   - 用哪一项验证，本次就不能改哪一项；要改它就得换另一项来验证
   - 三项都对不上（或没有其它可选项）时，只能走全人工通道
--------------------------------------------------------------- */

export const MODIFY_FACTORS = ['ign', 'qq', 'discord'];

export function normFactor(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim().toLowerCase();
  if (!s) return bad(locale, 'v_factor_required');
  if (!MODIFY_FACTORS.includes(s)) return bad(locale, 'v_factor_invalid');
  return good(s);
}

/**
 * 按因子类型校验并规范化「辅助验证值」。
 * 只做格式校验与归一化，不判断该值是否真的绑在某个记录上（那是业务层的事）。
 */
export function normFactorValue(factor, v, locale = DEFAULT_LOCALE) {
  if (factor === 'ign') return normIgn(v, locale);
  if (factor === 'qq') {
    const r = normQq(v, locale);
    if (!r.ok) return r;
    if (!r.value) return bad(locale, 'v_factor_qq_required');
    return r;
  }
  if (factor === 'discord') {
    const r = normDiscord(v, locale);
    if (!r.ok) return r;
    if (!r.value) return bad(locale, 'v_factor_discord_required');
    return r;
  }
  return bad(locale, 'v_factor_invalid');
}

/** 归一化后的比较键：与库里 *_norm 列的存法保持一致 */
export function factorNormKey(factor, value) {
  if (factor === 'ign') return String(value || '').trim().toLowerCase();
  if (factor === 'qq') return String(value || '').trim();
  if (factor === 'discord') return String(value || '').trim().toLowerCase();
  return '';
}

export function normCode(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!RE.code.test(s)) return bad(locale, 'v_code_format');
  return good(s);
}

/**
 * 理由 / 备注类文本。
 * label 是文案键（默认 label_reason），由 messages.js 出中文或英文，
 * 这样「修改理由至少 5 个字」「Reason for change must be at least 5 characters」同源。
 */
export function normReason(v, labelKey = 'label_reason', locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  const label = msg(locale, labelKey);
  if (s.length < LIMITS.reasonMin) return bad(locale, 'v_reason_min', { label, min: LIMITS.reasonMin });
  if (s.length > LIMITS.reasonMax) return bad(locale, 'v_reason_max', { label, max: LIMITS.reasonMax });
  return good(s);
}

export function normNote(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (s.length > LIMITS.noteMax) return bad(locale, 'v_note_max', { max: LIMITS.noteMax });
  return good(s);
}

export function normRule(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!s) return bad(locale, 'v_rule_empty');
  if (s.length > LIMITS.ruleMax) return bad(locale, 'v_rule_max', { max: LIMITS.ruleMax });
  return good(s);
}

export const PURPOSES = ['apply', 'inquire', 'modify', 'change_email'];

/* ---------------- 界面语言 ----------------
   请求/页面语言由 _lib/messages.js 的 requestLocale() 统一判定（含 Accept-Language 兜底），
   这里只保留用途白名单校验。 */

export function normPurpose(v, locale = DEFAULT_LOCALE) {
  const s = String(v === undefined || v === null ? '' : v).trim();
  if (!PURPOSES.includes(s)) return bad(locale, 'bad_purpose');
  return good(s);
}
