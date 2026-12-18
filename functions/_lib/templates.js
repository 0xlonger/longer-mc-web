/* ============================================================
   邮件模板集中管理（业务代码不得内联文案）
   每个模板返回 { subject, text, html }
   语言：locale = 'en' | 'zh-CN'（默认 zh-CN，未知值一律回退中文）
   ============================================================ */

import { appBaseUrl, fallbackContacts, SERVER_NAME } from './env.js';
import { pickLocale } from './messages.js';

export const PURPOSE_LABEL = {
  apply: '申请白名单',
  inquire: '查询申请状态',
  modify: '修改白名单信息',
  change_email: '更换绑定邮箱',
};

export const LOCALES = ['en', 'zh-CN'];

/**
 * 站点地址 + 语言前缀：英文在根路径，中文在 /zh-CN/。
 * 邮件里的站内链接必须走这里，否则中文用户会从中文邮件落到英文页面。
 * 只传 env 时返回站点根（用于「本邮件由 {base} 自动发送」这类任意语言都成立的地址）。
 */
function localeBase(env, locale) {
  const base = appBaseUrl(env);
  if (!locale) return base;
  return pickLocale(locale) === 'zh-CN' ? base + '/zh-CN' : base;
}

const esc = (s) =>
  String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[c]);

/* ---------------------------------------------------------------- 文案 */

const COPY = {
  'zh-CN': {
    purpose: PURPOSE_LABEL,
    brand: '白名单系统',
    footerAuto: '本邮件由 {base} 自动发送，请勿直接回复。',
    footerIgnore: '若非您本人操作，请忽略此邮件。',
    fallbackTitle: '网页端无法完成操作时（例如收不到验证码、页面报错），',
    fallbackBodyStart: '可直接加入 ',
    fallbackBodyEnd: '，说明自己无法在网页完成申请 / 查询 / 修改，管理员会走全人工流程为您处理白名单。',
    fallbackShort: '如果网页端无法完成操作（收不到验证码、页面报错等），',
    fallbackShort2: '您也可以直接加入下面的社区，说明自己无法在网页完成申请 / 查询 / 修改，由管理员走全人工流程处理：',
    channelQq: 'QQ 群',
    colon: '：',
    orJoin: ' 或 ',
    fullManual: '全人工流程',

    // 验证码
    codeSubject: '【{server}】{label} · 邮箱验证码',
    codeLine: '验证码：{code}',
    codeTitle: '邮箱验证码',
    codeIntro: '您正在进行「{label}」的邮箱验证，请在页面中输入下面的验证码。',
    codeValidity: '验证码 {minutes} 分钟内有效，且只可使用一次。请勿向任何人透露。',
    codeTextIntro: '您正在进行「{label}」的邮箱验证。',
    codeTextValidity: '有效期：{minutes} 分钟（一次性使用）',
    codeTextWarn: '如果不是您本人操作，请忽略此邮件，不要向任何人透露验证码。',
    signoff: '— {server} 白名单系统',

    // 字段
    fRef: '申请编号',
    fModRef: '修改编号',
    fIgn: '游戏 ID',
    fStatus: '当前状态',
    fNote: '管理员备注',
    fReason: '拒绝原因',
    fEmail: '绑定邮箱',
    statusPending: '待人工审核',
    statusApproved: '已通过（待管理员加入原版白名单）',

    // 申请已提交
    subSubject: '【{server}】白名单申请已提交 · {ref}',
    subTitle: '白名单申请已提交',
    subBody: '您的白名单申请已提交成功，正在等待人工审核。',
    subText: '您的白名单申请已提交成功，正在等待人工审核。',
    subQuery: '审核进度可在以下页面自助查询（需要邮箱验证码）：',
    subHintPre: '可在 ',
    subHintPost: ' 自助查询进度（需邮箱验证码）。',
    subLinkText: '状态查询页',
    subRemind: '注意：审核期间请留意您填写的 QQ / Discord 是否被管理员联系。',

    // 申请通过
    okSubject: '【{server}】白名单申请已通过 · {ref}',
    okTitle: '白名单申请已通过',
    okBody: '恭喜，您的白名单申请已通过审核。',
    okNext: '接下来由管理员把您的 ID 加入 Minecraft 原版白名单，',
    okNext2: '加入完成后即可使用下面的地址进服：',
    okHtmlPre: '管理员会把 ',
    okHtmlPost: ' 加入 Minecraft 原版白名单，完成后即可进服：',
    okCommand: '（管理员参考命令：{command}）',

    // 申请拒绝
    noSubject: '【{server}】白名单申请未通过 · {ref}',
    noTitle: '白名单申请未通过',
    noBody: '很遗憾，您的白名单申请未通过审核。',
    noNext: '如认为有误，可在修正问题后重新提交申请，或到服务器 QQ 群 / Discord 联系管理员。',

    // 修改已提交
    modSubject: '【{server}】白名单信息修改申请已提交 · {ref}',
    modTitle: '修改申请已提交',
    modBody: '您的修改申请已提交，正在等待人工审核。审核通过前当前信息保持不变。',
    modTextBody: '您的白名单信息修改申请已提交，正在等待人工审核。',
    modHold: '审核通过前，当前白名单信息保持不变。',
    modQuery: '查询进度：{base}/whitelist/inquire',

    // 修改通过
    modOkSubject: '【{server}】白名单信息修改已通过 · {ref}',
    modOkTitle: '修改申请已通过',
    modOkBody: '您的修改申请已通过审核，系统记录已更新。',
    modOkEmailNote: '绑定邮箱已更新，之后的状态查询请使用新邮箱。',
    modOkIgnWarn: '注意：由于游戏 ID 发生变化，管理员需要到原版服务器手动替换白名单条目（先移除旧 ID，再添加新 ID），完成后新 ID 才能进服。',
    modOkIgnWarnHtml: '游戏 ID 已变更，管理员需要到原版服务器手动替换白名单条目，完成后新 ID 才能进服。',
    modOkOther: '如涉及原版白名单变动，管理员会同步处理。',

    // 修改拒绝
    modNoSubject: '【{server}】白名单信息修改未通过 · {ref}',
    modNoTitle: '修改申请未通过',
    modNoBody: '您的修改申请未通过审核，{hold}。',
    modNoHtmlPre: '您的修改申请未通过审核，',
    modNoHtmlPost: '。',
    modNoHold: '当前白名单信息保持不变',
    modNoNext: '如需再次申请，请在确认信息无误后重新提交修改申请。',

    // 冲突
    dupBody: '您填写的信息与已有记录冲突（游戏 ID / QQ / Discord / 邮箱可能已被使用）。请检查后修改。',
    dupTail: '如果反复失败，可到 {channels} 联系管理员，说明情况后由人工帮您核对是哪一项冲突。',
    dupTailNoChannel: '如果反复失败，请联系管理员人工核对是哪一项冲突。',
  },

  en: {
    purpose: {
      apply: 'whitelist application',
      inquire: 'status lookup',
      modify: 'whitelist info change',
      change_email: 'email change',
    },
    brand: 'Whitelist system',
    footerAuto: 'This email was sent automatically by {base}. Please do not reply.',
    footerIgnore: "If this wasn't you, you can safely ignore this email.",
    fallbackTitle: 'If the website does not work for you (no code arrives, the page errors out, …),',
    fallbackBodyStart: 'you can also join ',
    fallbackBodyEnd: ' and tell us the website does not work — an admin will handle your whitelist fully by hand.',
    fallbackShort: 'If the website does not work for you (no code arrives, the page errors out, …),',
    fallbackShort2: 'you can also join the community below, say that the website does not work, and an admin will handle it fully by hand:',
    channelQq: 'QQ group',
    colon: ': ',
    orJoin: ' or ',
    fullManual: 'fully manual process',

    codeSubject: '[{server}] {label} · email verification code',
    codeLine: 'Code: {code}',
    codeTitle: 'Email verification code',
    codeIntro: 'You are verifying your email for the "{label}". Enter the code below on the page.',
    codeValidity: 'The code is valid for {minutes} minutes and can only be used once. Never share it with anyone.',
    codeTextIntro: 'You are verifying your email for the "{label}".',
    codeTextValidity: 'Valid for {minutes} minutes (single use).',
    codeTextWarn: "If this wasn't you, please ignore this email and never share the code with anyone.",
    signoff: '— {server} whitelist system',

    fRef: 'Application number',
    fModRef: 'Change request number',
    fIgn: 'In-game name',
    fStatus: 'Current status',
    fNote: 'Admin note',
    fReason: 'Rejection reason',
    fEmail: 'Linked email',
    statusPending: 'Pending manual review',
    statusApproved: 'Approved (waiting for the admin to add it to the vanilla whitelist)',

    subSubject: '[{server}] Whitelist application received · {ref}',
    subTitle: 'Whitelist application received',
    subBody: 'Your whitelist application has been submitted and is now waiting for manual review.',
    subText: 'Your whitelist application has been submitted and is now waiting for manual review.',
    subQuery: 'You can check the progress yourself on this page (email code required):',
    subHintPre: 'Check the progress yourself on the ',
    subHintPost: ' (email code required).',
    subLinkText: 'status page',
    subRemind: 'Heads-up: while it is under review, watch out for an admin contacting your QQ / Discord.',

    okSubject: '[{server}] Whitelist application approved · {ref}',
    okTitle: 'Whitelist application approved',
    okBody: 'Good news — your whitelist application has been approved.',
    okNext: 'An admin will now add your IGN to the Minecraft vanilla whitelist;',
    okNext2: 'once that is done you can join with the address below:',
    okHtmlPre: 'An admin will add ',
    okHtmlPost: ' to the Minecraft vanilla whitelist. Once that is done you can join with: ',
    okCommand: '(Admin reference command: {command})',

    noSubject: '[{server}] Whitelist application not approved · {ref}',
    noTitle: 'Whitelist application not approved',
    noBody: "Sorry — your whitelist application didn't pass review.",
    noNext: 'If you think this is a mistake, fix the issue and apply again, or contact an admin in the server QQ group / Discord.',

    modSubject: '[{server}] Whitelist info change submitted · {ref}',
    modTitle: 'Change request submitted',
    modBody: 'Your change request has been submitted and is waiting for manual review. Your current details stay unchanged until it is approved.',
    modTextBody: 'Your whitelist info change request has been submitted and is waiting for manual review.',
    modHold: 'Your current whitelist details stay unchanged until it is approved.',
    modQuery: 'Check progress: {base}/whitelist/inquire',

    modOkSubject: '[{server}] Whitelist info change approved · {ref}',
    modOkTitle: 'Change request approved',
    modOkBody: 'Your change request has been approved and the system record has been updated.',
    modOkEmailNote: 'Your linked email has been updated — use the new address for future status lookups.',
    modOkIgnWarn: 'Note: because your in-game name changed, an admin must manually replace the whitelist entry on the vanilla server (remove the old IGN, then add the new one). The new IGN works once that is done.',
    modOkIgnWarnHtml: 'Your in-game name changed, so an admin must manually replace the whitelist entry on the vanilla server. The new IGN works once that is done.',
    modOkOther: 'If the vanilla whitelist needs updating, an admin will handle it as well.',

    modNoSubject: '[{server}] Whitelist info change not approved · {ref}',
    modNoTitle: 'Change request not approved',
    modNoBody: "Your change request didn't pass review. {hold}.",
    modNoHtmlPre: "Your change request didn't pass review. ",
    modNoHtmlPost: '.',
    modNoHold: 'Your current whitelist details stay unchanged',
    modNoNext: 'If you want to try again, double-check the details and submit a new change request.',

    dupBody: 'The details you entered conflict with an existing record (the in-game name / QQ / Discord / email may already be in use). Please check and edit them.',
    dupTail: 'If it keeps failing, contact an admin in {channels} and explain the situation — they can check which field conflicts.',
    dupTailNoChannel: 'If it keeps failing, contact an admin to check which field conflicts.',
  },
};

const fill = (s, vars) =>
  String(s).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));

const L = (locale) => COPY[pickLocale(locale)];

export { L as copyFor };

/** 修改申请邮件里「变更前后对比」的字段标签 */
export const CHANGE_LABELS = {
  'zh-CN': { email: '绑定邮箱', ign: '游戏 ID', qq: 'QQ', discord: 'Discord', cleared: '（清空）' },
  en: { email: 'Linked email', ign: 'In-game name', qq: 'QQ', discord: 'Discord', cleared: '(cleared)' },
};

/* ---------------------------------------------------------------- 部件 */

/**
 * 冲突类错误的统一文案（DUPLICATE_HINT_MODE=generic 时使用）。
 *
 * 不告诉玩家具体是 IGN 还是 QQ 撞了（否则等于给探测者一份字段级字典），
 * 但必须给出出路——否则玩家只会反复重试、越来越烦躁。
 */
export function genericDuplicateMessage(env, locale) {
  const t = L(locale);
  const f = fallbackContacts(env);
  const channels = [];
  if (f.qqGroup) channels.push(`${t.channelQq} ${f.qqGroup}`);
  if (f.discordInvite) channels.push('Discord');
  const tail = channels.length
    ? fill(t.dupTail, { channels: channels.join(t.orJoin) })
    : t.dupTailNoChannel;
  return pickLocale(locale) === 'en' ? `${t.dupBody} ${tail}` : t.dupBody + tail;
}

/** 「网页通道不可用 → 走全人工」的纯文本说明块 */
function fallbackText(env, locale) {
  const t = L(locale);
  const c = fallbackContacts(env);
  if (!c.qqGroup && !c.discordInvite) return [];
  const lines = ['', t.fallbackShort, t.fallbackShort2];
  if (c.qqGroup) lines.push(`${t.channelQq}${t.colon}${c.qqGroup}`);
  if (c.discordInvite) lines.push(`Discord${t.colon}${c.discordInvite}`);
  return lines;
}

function fallbackHtml(env, locale) {
  const t = L(locale);
  const c = fallbackContacts(env);
  if (!c.qqGroup && !c.discordInvite) return '';
  const parts = [];
  if (c.qqGroup) parts.push(`${esc(t.channelQq)} <b style="color:#eef2f8;">${esc(c.qqGroup)}</b>`);
  if (c.discordInvite) {
    parts.push(
      `<a href="${esc(c.discordInvite)}" style="color:#8ae66c;text-decoration:none;">${esc(c.discordInvite)}</a>`
    );
  }
  // 中文全角逗号后不需要空格；英文逗号后需要。模板换行会被 HTML 折叠成空格，不能拿来当语言间距。
  const gap = pickLocale(locale) === 'en' ? ' ' : '';
  return `<div style="margin-top:22px;padding:14px 16px;background:#171d28;border-left:3px solid #f2c14e;font-size:13px;color:#c7d0dd;line-height:1.8;">
      ${esc(t.fallbackTitle)}${gap}${esc(t.fallbackBodyStart)}${parts.join(esc(t.orJoin))}${esc(t.fallbackBodyEnd)}
    </div>`;
}

function layout(env, title, inner, opts) {
  const t = L(opts && opts.locale);
  const showFallback = !opts || opts.showFallback !== false;
  const base = localeBase(env, opts && opts.locale);
  const lang = pickLocale(opts && opts.locale);
  return `<div lang="${lang}" style="margin:0;padding:24px;background:#0a0d12;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;color:#eef2f8;">
  <div style="max-width:560px;margin:0 auto;background:#121721;border:1px solid #242c3a;border-radius:12px;padding:28px;">
    <div style="font-size:13px;letter-spacing:.15em;color:#8d99ac;margin-bottom:18px;">${esc(SERVER_NAME)} · ${esc(t.brand)}</div>
    <h1 style="font-size:19px;margin:0 0 18px;color:#f2c14e;">${esc(title)}</h1>
    ${inner}
    ${showFallback ? fallbackHtml(env, opts && opts.locale) : ''}
    <div style="margin-top:26px;padding-top:16px;border-top:1px solid #242c3a;font-size:12px;color:#76839a;line-height:1.7;">
      ${fill(esc(t.footerAuto), { base: `<a href="${esc(base)}" style="color:#8ae66c;text-decoration:none;">${esc(base)}</a>` })}<br/>
      ${esc(t.footerIgnore)}
    </div>
  </div>
</div>`;
}

function codeBlock(text) {
  return `<div style="margin:16px 0;padding:14px 18px;background:#1d2532;border:1px dashed #333d4f;border-radius:8px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:22px;letter-spacing:.35em;text-align:center;color:#65dbe8;">${esc(
    text
  )}</div>`;
}

function kv(rows) {
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:10px 0;">
    ${rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 0;color:#8d99ac;width:110px;vertical-align:top;">${esc(k)}</td><td style="padding:8px 0;color:#eef2f8;">${v}</td></tr>`
      )
      .join('')}
  </table>`;
}

const b = (s) => `<b style="color:#eef2f8;">${esc(s)}</b>`;

/* ---------------------------------------------------------------- 模板 */

/* ---------------- 邮箱验证码 ---------------- */
export function verifyCode(env, { code, purpose, minutes, locale }) {
  const t = L(locale);
  const label = t.purpose[purpose] || t.purpose.apply;
  // 验证码不写进主题：主题会在手机锁屏、邮件列表预览、通知栏直接显示，
  // 等于把一次性凭证公开贴出来。验证码只放在正文里。
  const subject = fill(t.codeSubject, { server: SERVER_NAME, label });
  const text = [
    fill(t.codeTextIntro, { label }),
    '',
    fill(t.codeLine, { code }),
    fill(t.codeTextValidity, { minutes }),
    '',
    t.codeTextWarn,
    '',
    fill(t.signoff, { server: SERVER_NAME }),
  ].join('\n');

  // 验证码邮件不放「全人工通道」提示块：这封信的唯一用途就是交付验证码，
  // 多余内容只会把真正重要的验证码挤下去。
  const html = layout(
    env,
    t.codeTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(fill(t.codeIntro, { label }))}</p>
     ${codeBlock(code)}
     <p style="font-size:13px;color:#8d99ac;line-height:1.8;margin:0;">${esc(fill(t.codeValidity, { minutes }))}</p>`,
    { showFallback: false, locale }
  );

  return { subject, text, html };
}

/* ---------------- 申请已提交 ---------------- */
export function applicationSubmitted(env, { reference, ign, locale }) {
  const t = L(locale);
  const base = localeBase(env, locale);
  const subject = fill(t.subSubject, { server: SERVER_NAME, ref: reference });
  const text = [
    t.subText,
    '',
    `${t.fRef}: ${reference}`,
    `${t.fIgn}: ${ign}`,
    '',
    t.subQuery,
    `${base}/whitelist/inquire`,
    '',
    t.subRemind,
    fill(t.signoff, { server: SERVER_NAME }),
  ].concat(fallbackText(env, locale)).join('\n');

  const html = layout(
    env,
    t.subTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(t.subBody)}</p>
     ${kv([
       [t.fRef, b(reference)],
       [t.fIgn, b(ign)],
       [t.fStatus, `<span style="color:#f2c14e;">${esc(t.statusPending)}</span>`],
     ])}
     <p style="font-size:13px;color:#8d99ac;line-height:1.8;margin:0;">
       ${esc(t.subHintPre)}<a href="${esc(base)}/whitelist/inquire" style="color:#8ae66c;text-decoration:none;">${esc(t.subLinkText)}</a>${esc(t.subHintPost)}
     </p>`,
    { locale }
  );

  return { subject, text, html };
}

/* ---------------- 申请审核通过 ---------------- */
export function applicationApproved(env, { reference, ign, note, command, locale }) {
  const t = L(locale);
  const subject = fill(t.okSubject, { server: SERVER_NAME, ref: reference });
  const text = [
    t.okBody,
    '',
    `${t.fRef}: ${reference}`,
    `${t.fIgn}: ${ign}`,
    note ? `${t.fNote}: ${note}` : '',
    '',
    t.okNext,
    t.okNext2,
    'play.mc.longer.xin',
    '',
    command ? fill(t.okCommand, { command }) : '',
    fill(t.signoff, { server: SERVER_NAME }),
  ]
    .concat(fallbackText(env, locale))
    .filter(Boolean)
    .join('\n');

  const html = layout(
    env,
    t.okTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(t.okBody)}</p>
     ${kv([
       [t.fRef, b(reference)],
       [t.fIgn, b(ign)],
       [t.fStatus, `<span style="color:#8ae66c;">${esc(t.statusApproved)}</span>`],
     ].concat(note ? [[t.fNote, esc(note)]] : []))}
     <p style="font-size:13px;color:#8d99ac;line-height:1.8;margin:0;">
       ${esc(t.okHtmlPre)}<b style="color:#eef2f8;">${esc(ign)}</b>${esc(t.okHtmlPost)}<code style="color:#65dbe8;">play.mc.longer.xin</code>
     </p>`,
    { locale }
  );

  return { subject, text, html };
}

/* ---------------- 申请审核拒绝 ---------------- */
export function applicationRejected(env, { reference, ign, reason, locale }) {
  const t = L(locale);
  const subject = fill(t.noSubject, { server: SERVER_NAME, ref: reference });
  const text = [
    t.noBody,
    '',
    `${t.fRef}: ${reference}`,
    `${t.fIgn}: ${ign}`,
    `${t.fReason}: ${reason}`,
    '',
    t.noNext,
    fill(t.signoff, { server: SERVER_NAME }),
  ].concat(fallbackText(env, locale)).join('\n');

  const html = layout(
    env,
    t.noTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(t.noBody)}</p>
     ${kv([
       [t.fRef, b(reference)],
       [t.fIgn, b(ign)],
       [t.fReason, `<span style="color:#e85d5d;">${esc(reason)}</span>`],
     ])}
     <p style="font-size:13px;color:#8d99ac;line-height:1.8;margin:0;">${esc(t.noNext)}</p>`,
    { locale }
  );

  return { subject, text, html };
}

/* ---------------- 修改申请已提交 ---------------- */
export function modificationSubmitted(env, { reference, ign, changes, locale }) {
  const t = L(locale);
  const base = localeBase(env, locale);
  // 用 pickLocale 而不是 locale === 'en'：前端可能传 en-US / EN 之类
  const empty = pickLocale(locale) === 'en' ? '(empty)' : '（空）';
  const subject = fill(t.modSubject, { server: SERVER_NAME, ref: reference });
  const text = [
    t.modTextBody,
    '',
    `${t.fModRef}: ${reference}`,
    `${t.fIgn}: ${ign}`,
    ...changes.map((c) => `· ${c.label}: ${c.prev || empty} → ${c.next || empty}`),
    '',
    t.modHold,
    fill(t.modQuery, { base }),
    '',
    fill(t.signoff, { server: SERVER_NAME }),
  ].concat(fallbackText(env, locale)).join('\n');

  const html = layout(
    env,
    t.modTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(t.modBody)}</p>
     ${kv(
       [[t.fModRef, b(reference)], [t.fIgn, b(ign)]].concat(
         changes.map((c) => [c.label, `${esc(c.prev || empty)} → ${b(c.next || empty)}`])
       )
     )}`,
    { locale }
  );

  return { subject, text, html };
}

/* ---------------- 修改申请通过 ---------------- */
export function modificationApproved(env, {
  reference,
  ignChanged,
  prevIgn,
  newIgn,
  emailChanged,
  prevEmail,
  newEmail,
  note,
  command,
  locale,
}) {
  const t = L(locale);
  const subject = fill(t.modOkSubject, { server: SERVER_NAME, ref: reference });
  const text = [
    t.modOkBody,
    '',
    `${t.fModRef}: ${reference}`,
    ignChanged ? `${t.fIgn}: ${prevIgn} → ${newIgn}` : `${t.fIgn}: ${newIgn}`,
    emailChanged ? `${t.fEmail}: ${prevEmail} → ${newEmail}` : '',
    note ? `${t.fNote}: ${note}` : '',
    '',
    emailChanged ? t.modOkEmailNote : '',
    ignChanged ? t.modOkIgnWarn : t.modOkOther,
    command ? fill(t.okCommand, { command }) : '',
    '',
    fill(t.signoff, { server: SERVER_NAME }),
  ]
    .concat(fallbackText(env, locale))
    .filter(Boolean)
    .join('\n');

  const emailRow = emailChanged ? [[t.fEmail, `${esc(prevEmail)} → ${b(newEmail)}`]] : [];

  const html = layout(
    env,
    t.modOkTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(t.modOkBody)}</p>
     ${kv(
       [
         [t.fModRef, b(reference)],
         [t.fIgn, ignChanged ? `${esc(prevIgn)} → ${b(newIgn)}` : b(newIgn)],
       ].concat(emailRow)
         .concat(note ? [[t.fNote, esc(note)]] : [])
     )}
     ${ignChanged ? `<p style="font-size:13px;color:#ffad5c;line-height:1.8;margin:0;">${esc(t.modOkIgnWarnHtml)}</p>` : ''}`,
    { locale }
  );

  return { subject, text, html };
}

/* ---------------- 修改申请拒绝 ---------------- */
export function modificationRejected(env, { reference, ign, reason, locale }) {
  const t = L(locale);
  const subject = fill(t.modNoSubject, { server: SERVER_NAME, ref: reference });
  const text = [
    fill(t.modNoBody, { hold: t.modNoHold }),
    '',
    `${t.fModRef}: ${reference}`,
    `${t.fIgn}: ${ign}`,
    `${t.fReason}: ${reason}`,
    '',
    t.modNoNext,
    fill(t.signoff, { server: SERVER_NAME }),
  ].concat(fallbackText(env, locale)).join('\n');

  const html = layout(
    env,
    t.modNoTitle,
    `<p style="font-size:14px;line-height:1.8;color:#c7d0dd;margin:0;">${esc(
      t.modNoHtmlPre
    )}<b style="color:#eef2f8;">${esc(t.modNoHold)}</b>${esc(t.modNoHtmlPost)}</p>
     ${kv([
       [t.fModRef, b(reference)],
       [t.fIgn, b(ign)],
       [t.fReason, `<span style="color:#e85d5d;">${esc(reason)}</span>`],
     ])}`,
    { locale }
  );

  return { subject, text, html };
}
