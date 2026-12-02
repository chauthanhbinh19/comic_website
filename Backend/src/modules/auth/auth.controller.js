'use strict';
const svc = require('./auth.service');
const env = require('../../config/env');
const { ok, created, noContent } = require('../../utils/response');
const { sha256 } = require('../../utils/crypto');
const { RefreshToken } = require('../../models');

const COOKIE = 'rt';
const cookieOpts = () => ({ httpOnly: true, sameSite: 'Strict', secure: env.auth.cookieSecure, path: '/api/v1/auth', maxAge: env.jwt.refreshTtlDays * 86400 });
const setCookie = (res, token) => res.append('Set-Cookie', `${COOKIE}=${token}; HttpOnly; SameSite=${cookieOpts().sameSite}; Path=${cookieOpts().path}; Max-Age=${cookieOpts().maxAge}${cookieOpts().secure ? '; Secure' : ''}`);
const clearCookie = res => res.append('Set-Cookie', `${COOKIE}=; HttpOnly; Path=${cookieOpts().path}; Max-Age=0`);
const readCookie = req => (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
const tokenFrom = req => (req.valid?.body?.refresh_token) || readCookie(req);
const withCookie = (res, r) => { setCookie(res, r.refresh_token); return r; };

exports.register = async (req, res) => created(res, await svc.register(req.valid.body, req.ctx));
exports.login = async (req, res) => ok(res, withCookie(res, await svc.login(req.valid.body, req.ctx)));
exports.google = async (req, res) => ok(res, withCookie(res, await svc.googleLogin(req.valid.body, req.ctx)));
exports.refresh = async (req, res) => ok(res, withCookie(res, await svc.refresh(tokenFrom(req) || '', req.ctx)));
exports.logout = async (req, res) => { await svc.logout(tokenFrom(req)); clearCookie(res); noContent(res); };
exports.logoutAll = async (req, res) => { await svc.logoutAll(req.user.id); clearCookie(res); noContent(res); };
exports.verifyEmail = async (req, res) => { await svc.verifyEmail(req.valid.body.token); ok(res, { verified: true }); };
exports.resendVerification = async (req, res) => { await svc.resendVerification(req.valid.body.email); ok(res, { sent: true }); };
exports.forgot = async (req, res) => { await svc.forgotPassword(req.valid.body.email); ok(res, { sent: true }); };
exports.reset = async (req, res) => { await svc.resetPassword(req.valid.body.token, req.valid.body.password, req.ctx); ok(res, { reset: true }); };
exports.changePassword = async (req, res) => { await svc.changePassword(req.user, req.valid.body, req.ctx); clearCookie(res); ok(res, { changed: true }); };
exports.sessions = async (req, res) => {
  const t = readCookie(req);
  const cur = t ? (await RefreshToken.findOne({ where: { token_hash: sha256(t) } }))?.family_id : null;
  ok(res, await svc.listSessions(req.user.id, cur));
};
exports.revokeSession = async (req, res) => { await svc.revokeSession(req.user.id, req.params.family); noContent(res); };
