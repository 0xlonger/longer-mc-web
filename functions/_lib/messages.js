/* ============================================================
   公开接口的用户可见文案（中英双份）
   - 业务代码不得内联用户可见文案，统一走 msg(locale, key, vars)
   - 语言来自请求体 lang（前端页面已带）；缺失时退回 Accept-Language；
     仍取不到按中文（与历史行为一致，不会把提示发成乱码）
   - 后台 /admin 是内部中文页面，调用方不传 locale 即按中文输出
   ============================================================ */

/* 文案表：键名 = 主要用途，占位符写 {name} */
const TX = {
  'zh-CN': {
    /* 通用 */
    bad_origin: '来源校验失败',
    bad_request: '请求格式错误',
    bad_purpose: '未知的用途',
    bad_purpose_change_email: '该用途不需要换取票据，请直接提交修改申请',
    server_misconfigured: '服务端缺少 CODE_PEPPER 配置，请联系管理员',
    server_mail_unconfigured: '邮件服务未配置，请联系管理员',
    rate_limited: '请求过于频繁，请稍后再试',
    rate_limited_send_cooldown: '验证码已发送，请 60 秒后再试',
    rate_limited_send_hour: '该邮箱发送次数过多，请稍后再试',
    rate_limited_apply: '提交过于频繁，请稍后再试',
    rate_limited_verify: '验证尝试过于频繁，请稍后再试',
    email_send_failed: '验证码邮件发送失败，请稍后再试或联系管理员',
    blacklisted: '该邮箱不可用于白名单申请',
    blacklisted_new: '该邮箱不可用于白名单',
    ticket_invalid: '邮箱验证已失效，请重新完成邮箱验证',
    ticket_invalid_query: '邮箱验证已失效，请重新完成邮箱验证后再查询',
    ticket_attempts: '尝试次数过多，邮箱验证已失效，请重新完成邮箱验证',
    not_found_app: '未找到与该邮箱匹配的申请记录',
    not_found_record: '未找到对应的申请记录',
    generic_ok: '如信息匹配，验证码已发送至该邮箱，请查收（10 分钟内有效）。',

    /* 输入校验 */
    v_email_too_long: '邮箱过长',
    v_email_format: '邮箱格式不正确',
    v_ign_required: '请填写 Minecraft 游戏 ID',
    v_ign_too_long: '游戏 ID 最长 16 位',
    v_ign_format: '游戏 ID 只能包含字母、数字和下划线，长度 3-16 位',
    v_qq_too_long: 'QQ 号最长 11 位数字',
    v_qq_format: 'QQ 号格式不正确（5-11 位数字）',
    v_discord_too_long: 'Discord 标识过长',
    v_discord_format: 'Discord 格式不正确（新版用户名或旧版 name#1234）',
    v_factor_required: '请选择辅助验证方式（QQ / Discord / 游戏 ID 任选其一）',
    v_factor_invalid: '辅助验证方式不正确',
    v_factor_qq_required: '请填写当前绑定的 QQ 号',
    v_factor_discord_required: '请填写当前绑定的 Discord',
    v_code_format: '验证码为 6 位数字',
    v_reason_min: '{label}至少 {min} 个字',
    v_reason_max: '{label}最长 {max} 个字',
    v_note_max: '备注最长 {max} 个字',
    v_rule_empty: '规则内容不能为空',
    v_rule_max: '规则最长 {max} 个字符',
    label_reason: '修改理由',
    label_reject_reason: '拒绝原因',

    /* 验证码 / 票据 */
    code_invalid: '验证码不正确或已失效',
    code_expired: '验证码已过期，请重新发送',
    code_locked: '验证码失败次数过多，请重新发送',
    code_invalid_left: '验证码不正确，还可尝试 {left} 次',
    not_match: '验证码不正确或信息不匹配，请确认后重试。',
    not_modifiable: '该申请已被拒绝，无法修改；请重新提交申请',
    pending_exists: '您已有一个待审核的修改申请（{reference}），请等待审核结果',

    /* 人机验证 */
    ts_not_configured: '人机验证服务未配置，请联系管理员',
    ts_dev_mock_hint: '本地开发未配置 TURNSTILE_SECRET，请填写密钥或使用模拟 token',
    ts_missing: '请先完成人机验证',
    ts_invalid: '人机验证凭据无效',
    ts_unavailable: '人机验证服务暂时不可用，请稍后再试',
    ts_failed: '人机验证未通过，请重新完成验证',
    ts_host_mismatch: '人机验证来源不匹配，请重新完成验证',
    ts_expired: '人机验证已过期，请重新完成验证',

    /* 申请 */
    contact_required: 'QQ 号和 Discord 至少需要填写其中一个',
    duplicate_email: '该邮箱已存在待审核或已通过的申请',
    duplicate_ign: '该游戏 ID 已存在待审核或已通过的申请',
    duplicate_qq: '该 QQ 号已存在待审核或已通过的申请',
    duplicate_discord: '该 Discord 已存在待审核或已通过的申请',
    apply_ok: '申请已提交，请等待人工审核。申请编号已发送至您的邮箱。',

    /* 修改 */
    factor_ign: '游戏 ID',
    factor_qq: 'QQ 号',
    factor_discord: 'Discord',
    factor_locked: '您本次使用「{factor}」完成验证，因此不能修改该项。请返回上一步，改用另外两项之一重新验证。',
    conflict_qq_clear: 'QQ 号不能同时填写新值并勾选「清空」',
    conflict_discord_clear: 'Discord 不能同时填写新值并勾选「清空」',
    contact_required_modify: 'QQ 与 Discord 不能同时为空，请至少保留一个联系方式',
    same_email: '新邮箱与当前绑定的邮箱相同，无需修改',
    invalid_new_email_code: '请先完成新邮箱的验证码验证',
    duplicate_email_other: '该邮箱已被其它待审核或已通过的申请使用',
    duplicate_ign_other: '该游戏 ID 已被其它待审核或已通过的申请占用',
    duplicate_qq_other: '该 QQ 号已被其它待审核或已通过的申请占用',
    duplicate_discord_other: '该 Discord 已被其它待审核或已通过的申请占用',
    no_change: '没有检测到任何变更。可修改 QQ / Discord / 游戏 ID / 绑定邮箱，或勾选「清空」后再提交',
    modify_ok: '修改申请已提交，等待人工审核。审核通过前当前白名单信息保持不变。',

    /* 查询结果 */
    status_pending: '待人工审核',
    status_approved: '审核已通过（待管理员加入原版白名单）',
    status_rejected: '未通过审核',
    hint_pending: '您的申请正在等待管理员人工审核，请耐心等待。',
    hint_approved: '审核已通过。管理员会手动把您的游戏 ID 加入 Minecraft 原版白名单，加入后即可进服。',
    hint_rejected: '该申请未通过审核，可参考拒绝原因修正后重新提交。',
    vanilla_manual_yes: '管理员已记录：该 ID 已加入 Minecraft 原版白名单。',
    vanilla_manual_pending: '审核已通过，但管理员尚未记录「已加入原版白名单」。若长时间无法进服，请到 QQ 群 / Discord 联系管理员。',
    query_notice: '本页面只展示本系统的申请记录状态，不代表 QQ 群 / Discord 加入情况，也不代表 Minecraft 原版白名单是否已生效。',
  },

  en: {
    bad_origin: 'Origin check failed',
    bad_request: 'Malformed request',
    bad_purpose: 'Unknown purpose',
    bad_purpose_change_email: 'This purpose needs no ticket — submit the change request directly',
    server_misconfigured: 'The server is missing its CODE_PEPPER configuration — please contact the admin',
    server_mail_unconfigured: 'The email service is not configured — please contact the admin',
    rate_limited: 'Too many requests — please try again later',
    rate_limited_send_cooldown: 'A code has just been sent — please wait 60 seconds before retrying',
    rate_limited_send_hour: 'Too many codes requested for this email — please try again later',
    rate_limited_apply: 'Submitting too often — please try again later',
    rate_limited_verify: 'Too many verification attempts — please try again later',
    email_send_failed: 'Failed to send the verification email — please try again later or contact the admin',
    blacklisted: 'This email cannot be used for a whitelist application',
    blacklisted_new: 'This email cannot be used for the whitelist',
    ticket_invalid: 'Your email verification has expired — please verify your email again',
    ticket_invalid_query: 'Your email verification has expired — please verify your email again before checking',
    ticket_attempts: 'Too many attempts — your email verification is no longer valid. Please verify your email again',
    not_found_app: 'No application matches this email',
    not_found_record: 'Application record not found',
    generic_ok: 'If the details match, a code has been sent to that email — check your inbox (valid for 10 minutes).',

    v_email_too_long: 'Email address is too long',
    v_email_format: 'Invalid email address',
    v_ign_required: 'Please enter your Minecraft in-game name',
    v_ign_too_long: 'The in-game name must be 16 characters or fewer',
    v_ign_format: 'The in-game name may only contain letters, digits and underscores, 3–16 characters',
    v_qq_too_long: 'A QQ number is at most 11 digits',
    v_qq_format: 'Invalid QQ number (5–11 digits)',
    v_discord_too_long: 'Discord handle is too long',
    v_discord_format: 'Invalid Discord handle (new username or legacy name#1234)',
    v_factor_required: 'Choose a secondary verification method (QQ, Discord or in-game name)',
    v_factor_invalid: 'Invalid secondary verification method',
    v_factor_qq_required: 'Please enter the QQ number currently on your record',
    v_factor_discord_required: 'Please enter the Discord handle currently on your record',
    v_code_format: 'The code is 6 digits',
    v_reason_min: '{label} must be at least {min} characters',
    v_reason_max: '{label} must be {max} characters or fewer',
    v_note_max: 'The note must be {max} characters or fewer',
    v_rule_empty: 'The rule cannot be empty',
    v_rule_max: 'The rule must be {max} characters or fewer',
    label_reason: 'Reason for change',
    label_reject_reason: 'Rejection reason',

    code_invalid: 'The code is incorrect or has expired',
    code_expired: 'The code has expired — please request a new one',
    code_locked: 'Too many failed attempts — please request a new code',
    code_invalid_left: 'Incorrect code — {left} attempts left',
    not_match: "The code is incorrect or the details don't match — please check and try again.",
    not_modifiable: 'This application was rejected and can no longer be changed — please submit a new application',
    pending_exists: 'You already have a change request awaiting review ({reference}) — please wait for the result',

    ts_not_configured: 'Human verification is not configured — please contact the admin',
    ts_dev_mock_hint: "TURNSTILE_SECRET isn't configured locally — set the secret or use the mock token",
    ts_missing: 'Please complete the human verification first',
    ts_invalid: 'Invalid human verification token',
    ts_unavailable: 'Human verification is temporarily unavailable — please try again later',
    ts_failed: 'Human verification failed — please try again',
    ts_host_mismatch: 'Human verification host does not match — please verify again',
    ts_expired: 'Human verification has expired — please verify again',

    contact_required: 'Please fill in either QQ or Discord',
    duplicate_email: 'This email already has a pending or approved application',
    duplicate_ign: 'This in-game name already has a pending or approved application',
    duplicate_qq: 'This QQ number already has a pending or approved application',
    duplicate_discord: 'This Discord handle already has a pending or approved application',
    apply_ok: 'Application submitted — it now waits for manual review. Your application number has also been emailed to you.',

    factor_ign: 'In-game name',
    factor_qq: 'QQ number',
    factor_discord: 'Discord',
    factor_locked: 'You verified with "{factor}", so it cannot be changed in this request. Go back and verify with one of the other two.',
    conflict_qq_clear: "You can't fill in a new QQ number and tick \"clear\" at the same time",
    conflict_discord_clear: "You can't fill in a new Discord handle and tick \"clear\" at the same time",
    contact_required_modify: 'QQ and Discord cannot both be empty — keep at least one contact method',
    same_email: 'The new email is the same as the current one — nothing to change',
    invalid_new_email_code: 'Please verify the code sent to the new email first',
    duplicate_email_other: 'This email is already used by another pending or approved application',
    duplicate_ign_other: 'This in-game name is already used by another pending or approved application',
    duplicate_qq_other: 'This QQ number is already used by another pending or approved application',
    duplicate_discord_other: 'This Discord handle is already used by another pending or approved application',
    no_change: 'No change detected. You can change QQ / Discord / in-game name / linked email, or tick "clear" before submitting',
    modify_ok: 'Change request submitted — it now waits for manual review. Your current whitelist details stay unchanged until it is approved.',

    status_pending: 'Pending manual review',
    status_approved: 'Approved (waiting for the admin to add it to the vanilla whitelist)',
    status_rejected: 'Not approved',
    hint_pending: 'Your application is waiting for manual review — please be patient.',
    hint_approved: 'Approved. An admin will add your in-game name to the Minecraft vanilla whitelist by hand; once that is done you can join.',
    hint_rejected: 'This application was not approved — check the rejection reason, fix the issue and apply again.',
    vanilla_manual_yes: 'The admin has recorded that this in-game name is on the Minecraft vanilla whitelist.',
    vanilla_manual_pending: "Approved, but the admin hasn't recorded the vanilla whitelist update yet. If you still can't join after a while, contact an admin in the QQ group / Discord.",
    query_notice: 'This page only shows the status inside this system — it does not reflect QQ group / Discord membership, nor whether the Minecraft vanilla whitelist has been applied.',
  },
};

/**
 * 语言代码归一化：只认 en / zh-CN 两种落地语言。
 * en-US / EN 之类按前缀归到 en，其余（含 zh-TW）一律回退中文——与历史行为一致，
 * 保证邮件和接口提示永远不会出现「未知语言」的空白。
 */
export function pickLocale(locale) {
  return String(locale || '').toLowerCase().startsWith('en') ? 'en' : 'zh-CN';
}

const fill = (s, vars) =>
  String(s).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));

/**
 * 取一条接口文案。
 * @param {string} locale  'en' / 'zh-CN'（可传 en-US 之类，内部归一化）
 * @param {string} key     文案键
 * @param {object} [vars]  占位符变量
 */
export function msg(locale, key, vars) {
  const t = TX[pickLocale(locale)] || TX['zh-CN'];
  const s = t[key];
  if (s === undefined) return key;
  return vars ? fill(s, vars) : s;
}

/**
 * 接口语言：优先请求体 lang（前端页面写入），其次 Accept-Language，
 * 都取不到按中文。只用于「回给用户的提示文案」，与写入数据库的 locale 同义。
 */
export function requestLocale(request, body) {
  const fromBody = body && typeof body === 'object' ? body.lang : '';
  if (fromBody) return pickLocale(fromBody);
  let al = '';
  try {
    al = (request && request.headers && request.headers.get('accept-language')) || '';
  } catch {
    al = '';
  }
  return pickLocale(al);
}

/** 辅助验证因子的可读名（与文案表同源，避免前后端各维护一套） */
export function factorLabel(locale, factor) {
  if (factor === 'ign') return msg(locale, 'factor_ign');
  if (factor === 'qq') return msg(locale, 'factor_qq');
  if (factor === 'discord') return msg(locale, 'factor_discord');
  return String(factor || '');
}
