-- ============================================================
-- 0006_i18n_locale.sql
-- 多语言站点：记录用户提交时页面所用的语言，邮件与通知按该语言发送
--   'en'    = 英文页（站点根路径，默认语言）
--   'zh-CN' = 简体中文页（/zh-CN/）
-- 历史记录为 NULL，发送时一律回退中文（与升级前行为一致）。
-- 执行：npx wrangler d1 migrations apply longer-mc-db --remote
-- ============================================================

ALTER TABLE applications ADD COLUMN locale TEXT;
ALTER TABLE modification_requests ADD COLUMN locale TEXT;
