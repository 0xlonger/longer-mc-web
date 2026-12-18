/* ============================================================
   LongerMC · 白名单系统前端逻辑（申请 / 查询 / 修改）
   依赖：js/icons.js（图标）、css/whitelist.css
   页面通过 <body data-page="apply|inquire|modify"> 区分
   ============================================================ */
(function () {
  'use strict';

  /* 界面文案统一走语言包（构建时把当前语言词条内联进页面） */
  function T(key, vars) { return window.LMC_T ? window.LMC_T(key, vars) : key; }

  var CFG = null;
  var lastErrCode = ''; // 最近一次接口错误的 code，供页面做针对性引导
  var widgets = []; // 页面上的 Turnstile 控件，可能不止一个
  var lastUsedWidget = null; // 最近一次取到 token 的控件，重置时只重置它
  var tsLoaded = false;

  function el(sel) {
    return document.querySelector(sel);
  }

  function showAlert(node, type, msg) {
    if (!node) return;
    node.className = 'wl-alert wl-alert--' + (type || 'info');
    node.textContent = msg || '';
  }

  function clearAlert(node) {
    if (!node) return;
    node.className = 'wl-alert';
    node.textContent = '';
  }

  function setBusy(btn, busy, busyText) {
    if (!btn) return;
    if (btn.dataset.locked === '1') return; // 已锁定（如提交成功后）
    if (busy) {
      btn.dataset.text = btn.textContent;
      btn.textContent = busyText || T('wl.js.processing');
      btn.disabled = true;
    } else {
      if (btn.dataset.text) btn.textContent = btn.dataset.text;
      btn.disabled = false;
    }
  }

  function fmtTime(iso) {
    if (!iso) return '—';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.toLocaleString(window.LMC_LANG || 'zh-CN', { hour12: false });
  }

  /* ------------------------- 接口 ------------------------- */

  async function api(path, payload, method) {
    var opts = {
      method: method || 'POST',
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
    };
    if (payload) {
      // 带上页面语言：后端据此决定邮件用哪种语言发送
      payload.lang = window.LMC_LANG || 'en';
      opts.body = JSON.stringify(payload);
    }
    var res = await fetch(path, opts);
    var data = null;
    try {
      data = await res.json();
    } catch (e) {
      data = { ok: false, error: { code: 'bad_response', message: T('wl.js.badResponse', { status: res.status }) } };
    }
    return data;
  }

  function errMsg(data, fallback) {
    lastErrCode = (data && data.error && data.error.code) || '';
    return (data && data.error && data.error.message) || fallback || T('wl.js.requestFailed');
  }

  /* ------------------------- Turnstile ------------------------- */

  function renderTurnstile() {
    if (!CFG) return;
    var boxes = document.querySelectorAll('[data-turnstile]');
    if (!boxes.length) return;

    Array.prototype.forEach.call(boxes, function (box) {
      if (box.dataset.rendered === '1') return;

      if (CFG.turnstile.mockMode) {
        box.dataset.rendered = '1';
        var tip = document.createElement('div');
        tip.className = 'wl-alert wl-alert--warn';
        tip.textContent = T('wl.js.devMock');
        box.appendChild(tip);
        return;
      }
      if (!CFG.turnstile.enabled) {
        box.dataset.rendered = '1';
        var tip2 = document.createElement('div');
        tip2.className = 'wl-alert wl-alert--warn';
        tip2.textContent = T('wl.js.noTurnstile');
        box.appendChild(tip2);
        return;
      }
      if (!tsLoaded || !window.turnstile) return;

      box.dataset.rendered = '1';
      var id = window.turnstile.render(box, {
        sitekey: CFG.turnstile.siteKey,
        // Turnstile 的简体中文代码是 zh-cn（见 supported-languages），不是页面上的 zh-CN
        language: window.LMC_LANG === 'zh-CN' ? 'zh-cn' : 'en',
        theme: 'dark',
        'refresh-expired': 'auto',
        size: 'normal',
      });
      widgets.push({ box: box, id: id });
    });
  }

  function markTsReady() {
    tsLoaded = true;
    renderTurnstile();
  }

  // 页面里已预置 window.lmcTurnstileReady / __lmcTsCb，避免回调早于本脚本执行
  function bindTsReady() {
    if (window.__lmcTsReady) {
      markTsReady();
      return;
    }
    window.__lmcTsCb = window.__lmcTsCb || [];
    window.__lmcTsCb.push(markTsReady);
    // 兜底：脚本已加载但回调未触发时也能渲染
    window.setTimeout(function () {
      if (!tsLoaded && window.turnstile) markTsReady();
    }, 2000);
  }

  function takeToken() {
    if (!CFG) return '';
    if (CFG.turnstile.mockMode) return CFG.turnstile.mockToken || '';
    if (!window.turnstile) return '';
    for (var i = 0; i < widgets.length; i++) {
      var t = window.turnstile.getResponse(widgets[i].id);
      if (t) {
        lastUsedWidget = widgets[i].id;
        return t;
      }
    }
    lastUsedWidget = null;
    return '';
  }

  /**
   * 只重置「刚刚用过的那一个」控件。
   * Turnstile token 是一次性的，每个请求都必须用一个新的，
   * 所以申请页的 3 次请求（发送验证码 / 验证邮箱 / 提交）本来就要各勾一次；
   * 但早期实现会重置页面上「全部」控件，导致用户填完上一步后
   * 连下一步已经勾好的验证也被清掉，白白多勾一次。
   */
  function resetTurnstile() {
    if (!CFG || CFG.turnstile.mockMode || !window.turnstile) return;
    if (lastUsedWidget !== null) {
      try {
        window.turnstile.reset(lastUsedWidget);
      } catch (e) {
        /* ignore */
      }
      lastUsedWidget = null;
      return;
    }
    for (var i = 0; i < widgets.length; i++) {
      try {
        window.turnstile.reset(widgets[i].id);
      } catch (e) {
        /* ignore */
      }
    }
  }

  /* ------------------------- 验证码倒计时 ------------------------- */

  function cooldown(btn, sec) {
    if (!btn) return;
    var left = sec;
    var label = btn.dataset.text || btn.textContent;
    btn.dataset.text = label;
    btn.disabled = true;
    btn.textContent = T('wl.js.resend', { n: left });
    var timer = setInterval(function () {
      left -= 1;
      if (left <= 0) {
        clearInterval(timer);
        btn.textContent = label;
        btn.disabled = false;
      } else {
        btn.textContent = T('wl.js.resend', { n: left });
      }
    }, 1000);
  }

  /* ------------------------- 发送验证码（公共） ------------------------- */

  async function sendCode(opts) {
    var token = takeToken();
    if (!token) {
      showAlert(opts.alert, 'err', T('wl.js.turnstileRequired'));
      return null;
    }
    var payload = { purpose: opts.purpose, email: opts.email, turnstileToken: token };
    if (opts.ign) payload.ign = opts.ign;
    if (opts.factor) { payload.factor = opts.factor; payload.factorValue = opts.factorValue; }

    setBusy(opts.btn, true, T('wl.js.sending'));
    var result = null;
    try {
      var data = await api('/api/whitelist/send-code', payload);
      if (!data.ok) {
        showAlert(opts.alert, 'err', errMsg(data, T('wl.js.sendCodeFailed')));
        return null;
      }
      var msg = data.message || T('wl.js.codeSent');
      if (data.devCode) {
        msg += T('wl.js.devCode', { code: data.devCode });
      }
      showAlert(opts.alert, data.simulated ? 'warn' : 'ok', msg);
      result = data;
    } finally {
      setBusy(opts.btn, false);
      resetTurnstile();
    }
    // 倒计时要在 setBusy 复原之后再启动，否则会被按钮状态复原覆盖
    if (result) cooldown(opts.btn, result.cooldownSec || 60);
    return result;
  }

  /* ------------------------- 校验验证码（公共） ------------------------- */

  async function verifyCode(opts) {
    var token = takeToken();
    if (!token) {
      showAlert(opts.alert, 'err', T('wl.js.turnstileRequired'));
      return null;
    }
    var payload = { purpose: opts.purpose, email: opts.email, code: opts.code, turnstileToken: token };
    if (opts.ign) payload.ign = opts.ign;
    if (opts.factor) { payload.factor = opts.factor; payload.factorValue = opts.factorValue; }

    setBusy(opts.btn, true, T('wl.js.verifying'));
    try {
      var data = await api('/api/whitelist/verify-code', payload);
      if (!data.ok) {
        var code = data.error && data.error.code;
        /**
         * 后端为防枚举，已把「记录不存在 / 验证码错 / 辅助项对不上」
         * 统一成 code_invalid，不再返回 not_found。
         * 所以这里两个码都按「中性警告」展示（红色 error 会让用户以为
         * 自己填错了而反复重试，实际可能只是记录不存在）。
         */
        if (code === 'not_found' || code === 'code_invalid') {
          showAlert(opts.alert, 'warn', errMsg(data));
        } else {
          showAlert(opts.alert, 'err', errMsg(data, T('wl.js.verifyFailed')));
        }
        return null;
      }
      return data;
    } finally {
      setBusy(opts.btn, false);
      resetTurnstile();
    }
  }

  /* =========================================================
     申请页 /whitelist/apply
     ========================================================= */

  function initApply() {
    var alertBox = el('#applyAlert');
    var btnSend = el('#btnSendCode');
    var btnVerify = el('#btnVerify');
    var btnSubmit = el('#btnSubmit');
    var ticketInput = el('#ticket');
    var infoBox = el('#applyInfo');
    var fEmail = el('#email');
    var fCode = el('#code');
    var fIgn = el('#ign');
    var fQq = el('#qq');
    var fDiscord = el('#discord');

    if (!btnSubmit || !btnVerify) return;

    // 步骤 1：发送验证码
    btnSend.addEventListener('click', function () {
      clearAlert(alertBox);
      var email = (fEmail.value || '').trim();
      if (!email) return showAlert(alertBox, 'err', T('wl.js.fillEmailFirst'));
      sendCode({ alert: alertBox, btn: btnSend, purpose: 'apply', email: email });
    });

    // 步骤 2：校验验证码换取票据
    btnVerify.addEventListener('click', async function () {
      clearAlert(alertBox);
      var email = (fEmail.value || '').trim();
      var code = (fCode.value || '').trim();
      if (!email) return showAlert(alertBox, 'err', T('wl.js.fillEmail'));
      if (!code) return showAlert(alertBox, 'err', T('wl.js.fillCode'));

      var v = await verifyCode({ alert: alertBox, btn: btnVerify, purpose: 'apply', email: email, code: code });
      if (!v) return;
      ticketInput.value = v.ticket;
      if (infoBox) infoBox.hidden = false;
      btnVerify.dataset.locked = '1';
      showAlert(alertBox, 'ok', T('wl.js.emailOkApply'));
    });

    // 步骤 3：提交申请（需要再做一次人机验证）
    btnSubmit.addEventListener('click', async function () {
      clearAlert(alertBox);

      var email = (fEmail.value || '').trim();
      var ign = (fIgn.value || '').trim();
      var qq = (fQq.value || '').trim();
      var discord = (fDiscord.value || '').trim();

      if (!ticketInput.value) return showAlert(alertBox, 'err', T('wl.js.emailFirst'));
      if (!ign) return showAlert(alertBox, 'err', T('wl.js.fillIgn'));
      if (!/^[A-Za-z0-9_]{3,16}$/.test(ign)) return showAlert(alertBox, 'err', T('wl.js.ignFormat'));
      if (!qq && !discord) return showAlert(alertBox, 'err', T('wl.js.contactRequired'));
      if (qq && !/^[1-9][0-9]{4,10}$/.test(qq)) return showAlert(alertBox, 'err', T('wl.js.qqFormat'));

      var token = takeToken();
      if (!token) return showAlert(alertBox, 'err', T('wl.js.turnstileRequired'));

      setBusy(btnSubmit, true, T('wl.js.submitting'));
      try {
        var data = await api('/api/whitelist/apply', {
          ticket: ticketInput.value,
          email: email,
          ign: ign,
          qq: qq,
          discord: discord,
          turnstileToken: token,
        });

        if (!data.ok) {
          if (data.error && data.error.code === 'ticket_invalid') {
            ticketInput.value = '';
            if (infoBox) infoBox.hidden = true;
            delete btnVerify.dataset.locked;
          }
          return showAlert(alertBox, 'err', errMsg(data, T('wl.js.submitFailed')));
        }

        var done = el('#applyDone');
        if (done) {
          done.hidden = false;
          var refEl = el('#applyRef');
          if (refEl) refEl.textContent = data.reference;
        }
        btnSubmit.dataset.locked = '1';
        showAlert(alertBox, 'ok', T('wl.js.submitOk', { ref: data.reference }));
      } finally {
        setBusy(btnSubmit, false);
        resetTurnstile();
      }
    });
  }

  /* =========================================================
     查询页 /whitelist/inquire
     ========================================================= */

  function initInquire() {
    var alertBox = el('#inqAlert');
    var btnSend = el('#btnSendCode');
    var btnQuery = el('#btnQuery');
    var fEmail = el('#email');
    var fCode = el('#code');
    var result = el('#inqResult');

    if (!btnQuery) return;

    // 查询只验证邮箱：验证码本身就证明了对该邮箱的控制权，
    // 再要求填游戏 ID 只是给记不清 ID 的用户添麻烦。
    btnSend.addEventListener('click', function () {
      clearAlert(alertBox);
      var email = (fEmail.value || '').trim();
      if (!email) return showAlert(alertBox, 'err', T('wl.js.fillEmail'));
      sendCode({ alert: alertBox, btn: btnSend, purpose: 'inquire', email: email });
    });

    btnQuery.addEventListener('click', async function () {
      clearAlert(alertBox);
      var email = (fEmail.value || '').trim();
      var code = (fCode.value || '').trim();
      if (!email) return showAlert(alertBox, 'err', T('wl.js.fillEmail'));
      if (!code) return showAlert(alertBox, 'err', T('wl.js.fillCode'));

      setBusy(btnQuery, true, T('wl.js.querying'));
      try {
        var v = await verifyCode({ alert: alertBox, btn: btnQuery, purpose: 'inquire', email: email, code: code });
        if (!v) {
          // 邮箱无记录 / 验证码不对：统一提示，不区分（防探测）
          if (lastErrCode === 'code_invalid') renderInquireNoMatch(alertBox);
          return;
        }

        // 票据走 POST body，不放在 URL 上（避免留在浏览器历史与访问日志里）
        var data = await api('/api/whitelist/inquire', { ticket: v.ticket });
        if (!data.ok) return showAlert(alertBox, 'err', errMsg(data, T('wl.js.queryFailed')));

        renderInquire(result, data);
        showAlert(alertBox, 'ok', T('wl.js.queryOk'));
      } finally {
        setBusy(btnQuery, false);
        resetTurnstile();
      }
    });
  }

  /** 查询无匹配时的统一引导（不透露该邮箱有没有申请记录） */
  function renderInquireNoMatch(alertBox) {
    var f = (CFG && CFG.fallback) || {};
    var msg = f.qqGroup || f.discordInvite ? T('wl.js.codeInvalidManual') : T('wl.js.codeInvalid');
    showAlert(alertBox, 'warn', msg);
  }

  function renderInquire(root, data) {
    if (!root) return;
    var r = data.record;
    root.hidden = false;
    root.innerHTML = '';

    var badge = document.createElement('span');
    var cls = r.status === 'approved' ? 'approved' : r.status === 'rejected' ? 'rejected' : 'pending';
    badge.className = 'wl-status-badge wl-status-badge--' + cls;
    badge.textContent = r.statusText;
    root.appendChild(badge);

    var hint = document.createElement('p');
    hint.className = 'wl-note';
    hint.textContent = r.statusHint || '';
    root.appendChild(hint);

    var dl = document.createElement('dl');
    dl.className = 'wl-kv';

    function row(k, v) {
      var dt = document.createElement('dt');
      dt.textContent = k;
      var dd = document.createElement('dd');
      dd.textContent = v;
      dl.appendChild(dt);
      dl.appendChild(dd);
    }

    row(T('wl.js.rowRef'), r.reference);
    row(T('wl.js.rowIgn'), r.ign);
    row(T('wl.js.rowEmail'), r.email);
    row('QQ', r.qq || T('wl.js.empty'));
    row('Discord', r.discord || T('wl.js.empty'));
    row(T('wl.js.rowSubmitted'), fmtTime(r.submittedAt));
    row(T('wl.js.rowUpdated'), fmtTime(r.updatedAt));
    if (r.status === 'rejected' && r.rejectReason) row(T('wl.js.rowRejectReason'), r.rejectReason);
    row(T('wl.js.rowEmailVerified'), r.emailVerified ? T('wl.js.yes') : T('wl.js.no'));
    row(T('wl.js.rowManualWl'), r.manualWhitelisted
        ? T('wl.js.manualYes', { time: fmtTime(r.manualWhitelistedAt) })
        : T('wl.js.manualNo'));
    root.appendChild(dl);

    if (r.vanillaNote) {
      var note = document.createElement('div');
      note.className = 'wl-alert wl-alert--info';
      note.style.marginTop = '14px';
      note.textContent = r.vanillaNote;
      root.appendChild(note);
    }

    if (data.pendingModification) {
      var pm = document.createElement('div');
      pm.className = 'wl-alert wl-alert--warn';
      pm.style.marginTop = '14px';
      pm.textContent =
        T('wl.js.pendingMod', { ref: data.pendingModification.reference });
      root.appendChild(pm);
    }

    var notice = document.createElement('p');
    notice.className = 'wl-note';
    notice.textContent = data.notice || '';
    root.appendChild(notice);
  }

  /* =========================================================
     修改页 /whitelist/modify
     ========================================================= */

  function initModify() {
    var alertBox = el('#modAlert');
    var btnSend = el('#btnSendCode');
    var btnVerify = el('#btnVerify');
    var btnSubmit = el('#btnSubmit');
    var fEmail = el('#email');
    var fFactor = el('#factor');
    var fFactorValue = el('#factorValue');
    var fFactorLabel = el('[data-factor-label]');
    var fFactorTip = el('#factorTip');
    var fCode = el('#code');
    var ticketInput = el('#ticket');
    var formBox = el('#modForm');
    var curBox = el('#modCurrent');
    var fNewIgn = el('#newIgn');
    var fNewQq = el('#newQq');
    var fNewDiscord = el('#newDiscord');
    var fClearQq = el('#clearQq');
    var fClearDiscord = el('#clearDiscord');
    var fReason = el('#reason');
    var fChangeEmail = el('#changeEmail');
    var fEmailBox = el('#emailChangeBox');
    var fNewEmail = el('#newEmail');
    var fNewEmailCode = el('#newEmailCode');
    var btnSendEmailCode = el('#btnSendEmailCode');
    var curQq = '';      // 当前生效的 QQ（验证通过后回填）
    var curDiscord = ''; // 当前生效的 Discord
    var curIgn = '';     // 当前生效的游戏 ID
    var lockedFactor = ''; // 本次用哪一项做的辅助验证（该项本次不可修改）

    var FACTOR_META = {
      ign: { label: T('wl.js.factorIgn'), tip: T('wl.js.tipIgn'), placeholder: T('wl.js.phIgn'), max: 16 },
      qq: { label: T('wl.js.factorQq'), tip: T('wl.js.tipQq'), placeholder: T('wl.js.phQq'), max: 11 },
      discord: { label: T('wl.js.factorDiscord'), tip: T('wl.js.tipDiscord'), placeholder: T('wl.js.phDiscord'), max: 40 },
    };

    /**
     * 锁定「本次验证所用的那一项」：禁用它的输入框与清空开关，并给出说明。
     * 想改这一项，只能回到第 1 步换另一项做辅助验证。
     */
    function lockField(factor) {
      // 重新验证（换了验证方式）时先全部解锁，避免上一次的锁定残留
      var all = [[fNewIgn, null], [fNewQq, fClearQq], [fNewDiscord, fClearDiscord]];
      all.forEach(function (pair) {
        if (pair[0]) pair[0].disabled = false;
        if (pair[1]) pair[1].disabled = false;
      });
      var staleNotes = document.querySelectorAll('.wl-lock-note');
      Array.prototype.forEach.call(staleNotes, function (n) {
        if (n.parentNode) n.parentNode.removeChild(n);
      });

      var map = {
        ign: [fNewIgn, null],
        qq: [fNewQq, fClearQq],
        discord: [fNewDiscord, fClearDiscord],
      };
      var pair = map[factor];
      if (!pair) return;
      var input = pair[0];
      var checkbox = pair[1];
      if (input) {
        input.disabled = true;
        input.value = '';
        var note = document.createElement('p');
        note.className = 'wl-note wl-lock-note';
        note.textContent = T('wl.js.factorLockedNote');
        if (input.parentNode) input.parentNode.insertBefore(note, input.nextSibling);
      }
      if (checkbox) {
        checkbox.disabled = true;
        checkbox.checked = false;
      }
    }

    /**
     * 三项都无法在线验证时的全人工通道引导。
     * 说明要走 QQ 群 / Discord，并提示提交时附上足够证据。
     */
    function renderManualHelp(factor, noAlternative) {
      var box = el('#modManual');
      if (!box) return;
      var f = (CFG && CFG.fallback) || {};
      box.hidden = false;
      box.innerHTML = '';

      var h = document.createElement('h2');
      h.textContent = T('wl.js.manualTitle');
      box.appendChild(h);

      var p = document.createElement('p');
      p.className = 'wl-hint';
      p.textContent = noAlternative
        ? T('wl.js.manualReasonNoOthers')
        : T('wl.js.manualReasonMismatch');
      box.appendChild(p);

      var ul = document.createElement('ul');
      ul.className = 'wl-fallback-list';
      if (f.qqGroup) {
        var li = document.createElement('li');
        li.textContent = T('wl.js.qqGroupLabel');
        var b1 = document.createElement('b');
        b1.className = 'wl-mono';
        b1.textContent = f.qqGroup;
        li.appendChild(b1);
        ul.appendChild(li);
      }
      if (f.discordInvite) {
        var li2 = document.createElement('li');
        li2.textContent = T('wl.js.discordLabel');
        var a = document.createElement('a');
        a.href = f.discordInvite;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = f.discordInvite;
        li2.appendChild(a);
        ul.appendChild(li2);
      }
      box.appendChild(ul);

      var ev = document.createElement('p');
      ev.className = 'wl-hint';
      ev.textContent = T('wl.js.evidence');
      box.appendChild(ev);
    }

    function applyFactorMeta() {
      var key = (fFactor && fFactor.value) || 'ign';
      var meta = FACTOR_META[key] || FACTOR_META.ign;
      if (fFactorLabel) fFactorLabel.textContent = meta.label;
      if (fFactorTip) fFactorTip.textContent = meta.tip;
      if (fFactorValue) {
        fFactorValue.placeholder = meta.placeholder;
        fFactorValue.maxLength = meta.max;
        fFactorValue.value = '';
      }
    }
    if (fFactor) {
      fFactor.addEventListener('change', applyFactorMeta);
      applyFactorMeta();
    }

    // 「更换绑定邮箱」开关
    if (fChangeEmail) {
      fChangeEmail.addEventListener('change', function () {
        if (fEmailBox) fEmailBox.hidden = !fChangeEmail.checked;
        if (!fChangeEmail.checked) {
          if (fNewEmail) fNewEmail.value = '';
          if (fNewEmailCode) fNewEmailCode.value = '';
        }
      });
    }

    // 向新邮箱发验证码（用途 change_email，与主身份的验证码互不影响）
    if (btnSendEmailCode) {
      btnSendEmailCode.addEventListener('click', function () {
        clearAlert(alertBox);
        var ne = (fNewEmail && fNewEmail.value || '').trim();
        if (!ne) return showAlert(alertBox, 'err', T('wl.js.fillNewEmail'));
        sendCode({ alert: alertBox, btn: btnSendEmailCode, purpose: 'change_email', email: ne });
      });
    }

    if (!btnVerify) return;

    // 「清空」与「填新值」互斥：勾了清空就禁用输入框，反之亦然
    function syncClear(input, checkbox) {
      if (!input || !checkbox) return;
      var on = checkbox.checked;
      input.disabled = on;
      if (on) input.value = '';
    }
    if (fClearQq) fClearQq.addEventListener('change', function () { syncClear(fNewQq, fClearQq); });
    if (fClearDiscord) fClearDiscord.addEventListener('change', function () { syncClear(fNewDiscord, fClearDiscord); });
    if (fNewQq) fNewQq.addEventListener('input', function () { if (fClearQq && (fNewQq.value || '').trim()) fClearQq.checked = false; });
    if (fNewDiscord) fNewDiscord.addEventListener('input', function () { if (fClearDiscord && (fNewDiscord.value || '').trim()) fClearDiscord.checked = false; });

    btnSend.addEventListener('click', function () {
      clearAlert(alertBox);
      var email = (fEmail.value || '').trim();
      var factor = (fFactor && fFactor.value) || '';
      var fv = (fFactorValue && fFactorValue.value || '').trim();
      if (!email) return showAlert(alertBox, 'err', T('wl.js.fillEmail'));
      if (!factor) return showAlert(alertBox, 'err', T('wl.js.chooseFactor'));
      if (!fv) return showAlert(alertBox, 'err', T('wl.js.fillField', { field: (FACTOR_META[factor] || {}).label }));
      sendCode({
        alert: alertBox, btn: btnSend, purpose: 'modify',
        email: email, factor: factor, factorValue: fv,
      });
    });

    btnVerify.addEventListener('click', async function () {
      clearAlert(alertBox);
      var email = (fEmail.value || '').trim();
      var factor = (fFactor && fFactor.value) || '';
      var fv = (fFactorValue && fFactorValue.value || '').trim();
      var code = (fCode.value || '').trim();
      if (!email) return showAlert(alertBox, 'err', T('wl.js.fillEmail'));
      if (!factor) return showAlert(alertBox, 'err', T('wl.js.chooseFactor'));
      if (!fv) return showAlert(alertBox, 'err', T('wl.js.fillField', { field: (FACTOR_META[factor] || {}).label }));
      if (!code) return showAlert(alertBox, 'err', T('wl.js.fillCode'));

      setBusy(btnVerify, true, T('wl.js.verifying'));
      try {
        var v = await verifyCode({
          alert: alertBox, btn: btnVerify, purpose: 'modify',
          email: email, factor: factor, factorValue: fv, code: code,
        });
        if (!v) {
          /**
           * 引导走全人工通道。
           * 后端为防枚举，早已把「记录不存在 / 验证码错 / 辅助项对不上」
           * 统一成 code_invalid，不会再返回 not_found——
           * 早期这里只认 not_found，导致用户填错辅助验证项时只会看到
           * 「验证码不正确或信息不匹配」，反复重试却拿不到人工出口。
           */
          var errCode = lastErrCode || '';
          if (errCode === 'code_invalid' || errCode === 'not_found') renderManualHelp(factor);
          return;
        }

        ticketInput.value = v.ticket;
        var cur = v.current || {};
        curQq = cur.qq || '';
        curDiscord = cur.discord || '';
        curIgn = cur.ign || '';
        lockedFactor = v.lockedFactor || factor;

        if (curBox) {
          curBox.hidden = false;
          curBox.innerHTML = '';
          var h = document.createElement('p');
          h.className = 'wl-hint';
          // 本页已有本地化的因子名，优先用它；后端字段只作为 API 兜底
          var lockedName = (FACTOR_META[lockedFactor] || {}).label || v.lockedFactorLabel || lockedFactor;
          h.textContent = T('wl.js.factorUsed', { name: lockedName });
          curBox.appendChild(h);
          var dl = document.createElement('dl');
          dl.className = 'wl-kv';
          [[T('wl.js.factorIgn'), cur.ign], [T('wl.js.rowCurQq'), cur.qq || T('wl.js.empty')], [T('wl.js.factorDiscord'), cur.discord || T('wl.js.empty')]].forEach(
            function (pair) {
              var dt = document.createElement('dt');
              dt.textContent = pair[0];
              var dd = document.createElement('dd');
              dd.textContent = pair[1];
              dl.appendChild(dt);
              dl.appendChild(dd);
            }
          );
          curBox.appendChild(dl);
        }

        // 锁定「本次验证所用的那一项」：禁用其输入，避免白跑一趟被后端拒绝
        lockField(lockedFactor);
        if (fNewIgn) fNewIgn.placeholder = cur.ign || '';
        if (fNewQq) fNewQq.placeholder = cur.qq || T('wl.js.empty');
        if (fNewDiscord) fNewDiscord.placeholder = cur.discord || T('wl.js.empty');
        if (formBox) formBox.hidden = false;

        // 若唯一想改的那一项恰好被锁死、又没有其它可验证项，直接给出全人工通道
        var bound = v.boundFactors || {};
        var others = ['ign', 'qq', 'discord'].filter(function (k) {
          return k !== lockedFactor && bound[k];
        });
        if (!others.length) renderManualHelp(lockedFactor, true);

        showAlert(alertBox, 'ok', T('wl.js.modVerified'));
      } finally {
        setBusy(btnVerify, false);
        resetTurnstile();
      }
    });

    btnSubmit.addEventListener('click', async function () {
      clearAlert(alertBox);
      if (!ticketInput.value) {
        return showAlert(alertBox, 'err', T('wl.js.emailFirst'));
      }

      var newIgn = (fNewIgn.value || '').trim();
      var newQq = (fNewQq && !fNewQq.disabled ? fNewQq.value : '') || '';
      newQq = newQq.trim();
      var newDiscord = (fNewDiscord && !fNewDiscord.disabled ? fNewDiscord.value : '') || '';
      newDiscord = newDiscord.trim();
      var clearQq = !!(fClearQq && fClearQq.checked);
      var clearDiscord = !!(fClearDiscord && fClearDiscord.checked);
      var reason = (fReason.value || '').trim();

      if (newIgn && !/^[A-Za-z0-9_]{3,16}$/.test(newIgn)) {
        return showAlert(alertBox, 'err', T('wl.js.newIgnFormat'));
      }
      if (newQq && !/^[1-9][0-9]{4,10}$/.test(newQq)) {
        return showAlert(alertBox, 'err', T('wl.js.qqFormat'));
      }
      /**
       * 后端把「邮箱变更」单独算一项有效变更，前端这里必须同步——
       * 早期漏了，导致只想换绑邮箱的用户（最常见的场景就是旧邮箱停用）
       * 被这句挡住，而且提示文案还是误导性的（没提邮箱）。
       */
      var changeEmail = !!(fChangeEmail && fChangeEmail.checked);
      if (!newIgn && !newQq && !newDiscord && !clearQq && !clearDiscord && !changeEmail) {
        return showAlert(alertBox, 'err', T('wl.js.atLeastOne'));
      }
      // 不能把 QQ 与 Discord 同时清空：至少要保留一个联系方式
      var keepQq = clearQq ? '' : newQq || (curQq || '');
      var keepDiscord = clearDiscord ? '' : newDiscord || (curDiscord || '');
      if (!keepQq && !keepDiscord) {
        return showAlert(alertBox, 'err', T('wl.js.keepOneContact'));
      }
      // 本来就是空的再勾「清空」= 没有实际变更，后端会拒（no_change），这里提前挡掉
      if (clearQq && !curQq) {
        return showAlert(alertBox, 'err', T('wl.js.noQqClear'));
      }
      if (clearDiscord && !curDiscord) {
        return showAlert(alertBox, 'err', T('wl.js.noDiscordClear'));
      }
      if (reason.length < 5) {
        return showAlert(alertBox, 'err', T('wl.js.fillReason'));
      }
      if (changeEmail) {
        var ne2 = (fNewEmail && fNewEmail.value || '').trim();
        var nec = (fNewEmailCode && fNewEmailCode.value || '').trim();
        if (!ne2) return showAlert(alertBox, 'err', T('wl.js.fillNewEmail'));
        if (!/^\S+@\S+\.\S+$/.test(ne2)) return showAlert(alertBox, 'err', T('wl.js.newEmailFormat'));
        if (!/^[0-9]{6}$/.test(nec)) return showAlert(alertBox, 'err', T('wl.js.fillNewEmailCode'));
      }

      var token = takeToken();
      if (!token) return showAlert(alertBox, 'err', T('wl.js.turnstileRequired'));

      setBusy(btnSubmit, true, T('wl.js.submitting'));
      try {
        var payload = {
          ticket: ticketInput.value,
          newIgn: newIgn,
          newQq: newQq,
          newDiscord: newDiscord,
          clearQq: clearQq,
          clearDiscord: clearDiscord,
          reason: reason,
          turnstileToken: token,
        };
        if (changeEmail) {
          payload.newEmail = (fNewEmail && fNewEmail.value || '').trim();
          payload.newEmailCode = (fNewEmailCode && fNewEmailCode.value || '').trim();
        }
        var data = await api('/api/whitelist/modify', payload);
        if (!data.ok) {
          if (data.error && data.error.code === 'ticket_invalid') ticketInput.value = '';
          return showAlert(alertBox, 'err', errMsg(data, T('wl.js.submitFailed')));
        }
        var doneBox = el('#modDone');
        if (doneBox) {
          doneBox.hidden = false;
          var refEl = el('#modRef');
          if (refEl) refEl.textContent = data.reference;
        }
        showAlert(alertBox, 'ok', T('wl.js.modSubmitOk', { ref: data.reference }));
        // 用 dataset.locked 而不是 disabled：finally 里的 setBusy(false) 会把 disabled 复原
        btnSubmit.dataset.locked = '1';
      } finally {
        setBusy(btnSubmit, false);
        resetTurnstile();
      }
    });
  }

  /* =========================================================
     启动
     ========================================================= */

  async function boot() {
    try {
      var res = await fetch('/api/whitelist/config', { credentials: 'same-origin' });
      CFG = await res.json();
    } catch (e) {
      CFG = { turnstile: { enabled: false, mockMode: false } };
    }
    bindTsReady();
    renderTurnstile();
    renderFallback();

    var page = document.body.dataset.page;
    if (page === 'apply') initApply();
    else if (page === 'inquire') initInquire();
    else if (page === 'modify') initModify();
  }

  /**
   * 「网页通道不可用 → 走全人工」提示块。
   * 内容由后端 /api/whitelist/config 下发（QQ 群号 / Discord 邀请链接），
   * 不写死在页面里，改群号只改环境变量即可。
   */
  function renderFallback() {
    var box = el('[data-fallback]');
    if (!box) return;
    var f = (CFG && CFG.fallback) || {};
    var qq = f.qqGroup || '';
    var dc = f.discordInvite || '';
    if (!qq && !dc) return;

    box.hidden = false;
    box.innerHTML = '';

    var h2 = document.createElement('h2');
    h2.textContent = T('wl.js.fallbackTitle');
    box.appendChild(h2);

    var p = document.createElement('p');
    p.className = 'wl-hint';
    p.textContent =
      T('wl.js.fallbackDesc1') +
      T('wl.js.fallbackDesc2');
    box.appendChild(p);

    var ul = document.createElement('ul');
    ul.className = 'wl-fallback-list';

    if (qq) {
      var liQq = document.createElement('li');
      liQq.textContent = T('wl.js.qqGroupLabel');
      var strongQq = document.createElement('b');
      strongQq.className = 'wl-mono';
      strongQq.textContent = qq;
      liQq.appendChild(strongQq);
      ul.appendChild(liQq);
    }

    if (dc) {
      var liDc = document.createElement('li');
      liDc.textContent = T('wl.js.discordLabel');
      var a = document.createElement('a');
      a.href = dc;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = dc;
      liDc.appendChild(a);
      ul.appendChild(liDc);
    }

    box.appendChild(ul);

    var tip = document.createElement('p');
    tip.className = 'wl-note';
    tip.textContent = T('wl.js.fallbackTip');
    box.appendChild(tip);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
