// ==UserScript==
// @name         StudyStar 刷课助手 - 免登录版
// @version      1.2.2
// @description  免登录、开箱即用的刷课助手。支持超星学习通、弘成教育、知到智慧树、职教云、中国大学MOOC等平台。功能：视频自动播放、自动答题、视频倍速、字体解密。内置多题库顺序搜题（先免费后付费）。
// @author       StudyStar
// @license      MIT
// @match        *://*.chaoxing.com/*
// @match        *://*.edu.cn/*
// @match        *://*.zhihuishu.com/*
// @match        *://*.icve.com.cn/*
// @match        *://*.icourse163.org/*
// @match        *://*.xueyinonline.com/*
// @match        *://*.hnsyu.net/*
// @match        *://*.gdhkmooc.com/*
// @match        *://*.nbdlib.cn/*
// @match        *://*.org.cn/*
// @match        *://*.chinaedu.net/*
// @match        *://*.sccchina.net/*
// @resource     ttf https://www.forestpolice.org/ttf/2.0/table.json
// @grant        GM_xmlhttpRequest
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_getResourceText
// @grant        GM_info
// @grant        unsafeWindow
// @connect      api.tikuhai.com
// @connect      m.metst.cn
// @connect      www.hive-net.cn
// @connect      study.jszkk.com
// @connect      cx.icodef.com
// @connect      icodef.com
// @connect      tk.enncy.cn
// @connect      enncy.cn
// @connect      api.zaizhexue.top
// @connect      zaizhexue.top
// @run-at       document-end
// @namespace    https://github.com/study-star-helper
// ==/UserScript==

(function () {
  "use strict";

  // ═══════════════════════════════════════════════════════
  // 工具函数
  // ═══════════════════════════════════════════════════════

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const log = (() => {
    const logs = [];
    const listeners = [];
    return {
      add(msg, type = "info") {
        const entry = { msg, type, time: new Date().toLocaleTimeString() };
        logs.push(entry);
        if (logs.length > 200) logs.shift();
        listeners.forEach((fn) => fn(entry));
        console.log(`[StudyStar] [${type}] ${msg}`);
      },
      onAdd(fn) {
        listeners.push(fn);
      },
      getAll() {
        return logs;
      },
    };
  })();

  const removeHtml = (html) => {
    if (!html) return "";
    return html
      .replace(/<((?!img|sub|sup|br)[^>]+)>/g, "")
      .replace(/&nbsp;/g, " ")
      .replace(/\s+/g, " ")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<img.*?src="(.*?)".*?>/g, '<img src="$1"/>')
      .trim();
  };

  const cleanTitle = (str) => {
    return str
      .replace(/^【.*?】\s*/, "")
      .replace(/\s*（\d+(\.\d+)?分）$/, "")
      .replace(/^\d+[\.\、\s]+/, "")
      .trim();
  };

  // ═══════════════════════════════════════════════════════
  // 配置管理
  // ═══════════════════════════════════════════════════════

  const Config = {
    _cache: null,
    _defaults: {
      autoPlay: true,
      autoMute: true,
      autoNext: true,
      playbackRate: 1,
      autoAnswer: true,
      autoNextQuestion: true,
      autoSubmit: true,
      submitThreshold: 85,
      minSubmitMinutes: 10,
      answerDelay: 2000,
      useSimilarity: true,
      similarityThreshold: 50,
      enableQuestionCache: true,
      enableApiIcodef: true,
      enableApiEnncy: false,
      enncyToken: "",
      enableApiZaizhexue: false,
      zaizhexueToken: "",
      // 扩展题库沿用旧配置键，升级后保留用户已保存的开关和凭据
      practiceFree: true,
      practiceHive: true,
      practiceHai: true,
      practiceMeto: true,
      haiToken: "",
      poolToken: "",
      metoToken: "",
      apiTimeout: 8000,
      panelX: 20,
      panelY: 100,
      panelMinimized: false,
    },
    get(key) {
      if (!this._cache) {
        this._cache = { ...this._defaults, ...GM_getValue("config", {}) };
      }
      return this._cache[key];
    },
    set(key, value) {
      if (!this._cache)
        this._cache = { ...this._defaults, ...GM_getValue("config", {}) };
      this._cache[key] = value;
      GM_setValue("config", this._cache);
    },
    getAll() {
      if (!this._cache)
        this._cache = { ...this._defaults, ...GM_getValue("config", {}) };
      return { ...this._cache };
    },
  };

  // ═══════════════════════════════════════════════════════
  // 字体解密模块 (超星 font-cxsecret)
  // ═══════════════════════════════════════════════════════

  const FontDecrypt = {
    // 简易 MD5 实现
    md5: (() => {
      function md5cycle(x, k) {
        let a = x[0],
          b = x[1],
          c = x[2],
          d = x[3];
        a = ff(a, b, c, d, k[0], 7, -680876936);
        d = ff(d, a, b, c, k[1], 12, -389564586);
        c = ff(c, d, a, b, k[2], 17, 606105819);
        b = ff(b, c, d, a, k[3], 22, -1044525330);
        a = ff(a, b, c, d, k[4], 7, -176418897);
        d = ff(d, a, b, c, k[5], 12, 1200080426);
        c = ff(c, d, a, b, k[6], 17, -1473231341);
        b = ff(b, c, d, a, k[7], 22, -45705983);
        a = ff(a, b, c, d, k[8], 7, 1770035416);
        d = ff(d, a, b, c, k[9], 12, -1958414417);
        c = ff(c, d, a, b, k[10], 17, -42063);
        b = ff(b, c, d, a, k[11], 22, -1990404162);
        a = ff(a, b, c, d, k[12], 7, 1804603682);
        d = ff(d, a, b, c, k[13], 12, -40341101);
        c = ff(c, d, a, b, k[14], 17, -1502002290);
        b = ff(b, c, d, a, k[15], 22, 1236535329);
        a = gg(a, b, c, d, k[1], 5, -165796510);
        d = gg(d, a, b, c, k[6], 9, -1069501632);
        c = gg(c, d, a, b, k[11], 14, 643717713);
        b = gg(b, c, d, a, k[0], 20, -373897302);
        a = gg(a, b, c, d, k[5], 5, -701558691);
        d = gg(d, a, b, c, k[10], 9, 38016083);
        c = gg(c, d, a, b, k[15], 14, -660478335);
        b = gg(b, c, d, a, k[4], 20, -405537848);
        a = gg(a, b, c, d, k[9], 5, 568446438);
        d = gg(d, a, b, c, k[14], 9, -1019803690);
        c = gg(c, d, a, b, k[3], 14, -187363961);
        b = gg(b, c, d, a, k[8], 20, 1163531501);
        a = gg(a, b, c, d, k[13], 5, -1444681467);
        d = gg(d, a, b, c, k[2], 9, -51403784);
        c = gg(c, d, a, b, k[7], 14, 1735328473);
        b = gg(b, c, d, a, k[12], 20, -1926607734);
        a = hh(a, b, c, d, k[5], 4, -378558);
        d = hh(d, a, b, c, k[8], 11, -2022574463);
        c = hh(c, d, a, b, k[11], 16, 1839030562);
        b = hh(b, c, d, a, k[14], 23, -35309556);
        a = hh(a, b, c, d, k[1], 4, -1530992060);
        d = hh(d, a, b, c, k[4], 11, 1272893353);
        c = hh(c, d, a, b, k[7], 16, -155497632);
        b = hh(b, c, d, a, k[10], 23, -1094730640);
        a = hh(a, b, c, d, k[13], 4, 681279174);
        d = hh(d, a, b, c, k[0], 11, -358537222);
        c = hh(c, d, a, b, k[3], 16, -722521979);
        b = hh(b, c, d, a, k[6], 23, 76029189);
        a = hh(a, b, c, d, k[9], 4, -640364487);
        d = hh(d, a, b, c, k[12], 11, -421815835);
        c = hh(c, d, a, b, k[15], 16, 530742520);
        b = hh(b, c, d, a, k[2], 23, -995338651);
        a = ii(a, b, c, d, k[0], 6, -198630844);
        d = ii(d, a, b, c, k[7], 10, 1126891415);
        c = ii(c, d, a, b, k[14], 15, -1416354905);
        b = ii(b, c, d, a, k[5], 21, -57434055);
        a = ii(a, b, c, d, k[12], 6, 1700485571);
        d = ii(d, a, b, c, k[3], 10, -1894986606);
        c = ii(c, d, a, b, k[10], 15, -1051523);
        b = ii(b, c, d, a, k[1], 21, -2054922799);
        a = ii(a, b, c, d, k[8], 6, 1873313359);
        d = ii(d, a, b, c, k[15], 10, -30611744);
        c = ii(c, d, a, b, k[6], 15, -1560198380);
        b = ii(b, c, d, a, k[13], 21, 1309151649);
        a = ii(a, b, c, d, k[4], 6, -145523070);
        d = ii(d, a, b, c, k[11], 10, -1120210379);
        c = ii(c, d, a, b, k[2], 15, 718787259);
        b = ii(b, c, d, a, k[9], 21, -343485551);
        x[0] = add32(a, x[0]);
        x[1] = add32(b, x[1]);
        x[2] = add32(c, x[2]);
        x[3] = add32(d, x[3]);
      }
      function cmn(q, a, b, x, s, t) {
        a = add32(add32(a, q), add32(x, t));
        return add32((a << s) | (a >>> (32 - s)), b);
      }
      function ff(a, b, c, d, x, s, t) {
        return cmn((b & c) | (~b & d), a, b, x, s, t);
      }
      function gg(a, b, c, d, x, s, t) {
        return cmn((b & d) | (c & ~d), a, b, x, s, t);
      }
      function hh(a, b, c, d, x, s, t) {
        return cmn(b ^ c ^ d, a, b, x, s, t);
      }
      function ii(a, b, c, d, x, s, t) {
        return cmn(c ^ (b | ~d), a, b, x, s, t);
      }
      function add32(a, b) {
        return (a + b) & 0xffffffff;
      }
      function md5blk(s) {
        const md5blks = [];
        for (let i = 0; i < 64; i += 4) {
          md5blks[i >> 2] =
            s.charCodeAt(i) +
            (s.charCodeAt(i + 1) << 8) +
            (s.charCodeAt(i + 2) << 16) +
            (s.charCodeAt(i + 3) << 24);
        }
        return md5blks;
      }
      const hex_chr = "0123456789abcdef".split("");
      function rhex(n) {
        let s = "";
        for (let j = 0; j < 4; j++)
          s +=
            hex_chr[(n >> (j * 8 + 4)) & 0x0f] + hex_chr[(n >> (j * 8)) & 0x0f];
        return s;
      }
      function hex(x) {
        for (let i = 0; i < x.length; i++) x[i] = rhex(x[i]);
        return x.join("");
      }
      function md5str(s) {
        const n = s.length;
        let state = [1732584193, -271733879, -1732584194, 271733878];
        let i;
        for (i = 64; i <= n; i += 64)
          md5cycle(state, md5blk(s.substring(i - 64, i)));
        s = s.substring(i - 64);
        const tail = new Array(16).fill(0);
        for (i = 0; i < s.length; i++)
          tail[i >> 2] |= s.charCodeAt(i) << ((i % 4) << 3);
        tail[i >> 2] |= 0x80 << ((i % 4) << 3);
        if (i > 55) {
          md5cycle(state, tail);
          tail.fill(0);
        }
        tail[14] = n * 8;
        md5cycle(state, tail);
        return hex(state);
      }
      return md5str;
    })(),

    decrypt(doc) {
      try {
        const styles = doc.querySelectorAll("style");
        let fontStyle = null;
        for (const s of styles) {
          if (s.textContent && s.textContent.includes("font-cxsecret")) {
            fontStyle = s;
            break;
          }
        }
        if (!fontStyle) return;

        const fontMatch = fontStyle.textContent.match(/base64,([\w\W]+?)'/);
        if (!fontMatch) return;

        const fontData = fontMatch[1];
        const buffer = this._base64ToBuffer(fontData);

        let table;
        try {
          table = JSON.parse(GM_getResourceText("ttf"));
        } catch (e) {
          log.add("字体解密表加载失败", "error");
          return;
        }

        // 简易字体解析 - 提取 cmap 和 glyf 表
        const font = this._parseFont(buffer);
        if (!font) return;

        const match = {};
        for (const [code, glyphData] of Object.entries(font)) {
          const hash = this.md5(JSON.stringify(glyphData)).slice(24);
          if (table[hash]) {
            match[code] = table[hash];
          }
        }

        const elements = doc.querySelectorAll(".font-cxsecret");
        for (const el of elements) {
          let html = el.innerHTML;
          for (const [code, charCode] of Object.entries(match)) {
            const value = String.fromCharCode(charCode);
            const re = new RegExp(String.fromCharCode(Number(code)), "g");
            html = html.replace(re, value);
          }
          el.innerHTML = html;
          el.classList.remove("font-cxsecret");
        }

        if (elements.length > 0) {
          log.add(`字体解密完成，解密了 ${elements.length} 个元素`, "success");
        }
      } catch (e) {
        log.add("字体解密异常: " + e.message, "error");
      }
    },

    _base64ToBuffer(base64) {
      const data = atob(base64);
      const buffer = new ArrayBuffer(data.length);
      const view = new Uint8Array(buffer);
      for (let i = 0; i < data.length; i++) view[i] = data.charCodeAt(i);
      return buffer;
    },

    _parseFont(buffer) {
      // 简易 TrueType 字体解析，提取 cmap -> glyph 映射
      try {
        const view = new DataView(buffer);
        const numTables = view.getUint16(4);
        const tables = {};

        for (let i = 0; i < numTables; i++) {
          const offset = 12 + i * 16;
          const tag = String.fromCharCode(
            view.getUint8(offset),
            view.getUint8(offset + 1),
            view.getUint8(offset + 2),
            view.getUint8(offset + 3),
          );
          tables[tag] = {
            offset: view.getUint32(offset + 8),
            length: view.getUint32(offset + 12),
          };
        }

        if (
          !tables["cmap"] ||
          !tables["glyf"] ||
          !tables["loca"] ||
          !tables["head"]
        )
          return null;

        // 读取 head 表获取 indexToLocFormat
        const headOffset = tables["head"].offset;
        const indexToLocFormat = view.getInt16(headOffset + 50);

        // 读取 maxp 获取 numGlyphs
        let numGlyphs = 0;
        if (tables["maxp"]) {
          numGlyphs = view.getUint16(tables["maxp"].offset + 4);
        }

        // 读取 loca 表
        const locaOffset = tables["loca"].offset;
        const glyphOffsets = [];
        for (let i = 0; i <= numGlyphs; i++) {
          if (indexToLocFormat === 0) {
            glyphOffsets.push(view.getUint16(locaOffset + i * 2) * 2);
          } else {
            glyphOffsets.push(view.getUint32(locaOffset + i * 4));
          }
        }

        // 读取 cmap 表
        const cmapOffset = tables["cmap"].offset;
        const cmapNumTables = view.getUint16(cmapOffset + 2);
        let cmapSubOffset = 0;

        for (let i = 0; i < cmapNumTables; i++) {
          const platformID = view.getUint16(cmapOffset + 4 + i * 8);
          const encodingID = view.getUint16(cmapOffset + 4 + i * 8 + 2);
          if (platformID === 3 && encodingID === 1) {
            cmapSubOffset = view.getUint32(cmapOffset + 4 + i * 8 + 4);
            break;
          }
          if (platformID === 0) {
            cmapSubOffset = view.getUint32(cmapOffset + 4 + i * 8 + 4);
          }
        }

        if (!cmapSubOffset) return null;

        const subOffset = cmapOffset + cmapSubOffset;
        const format = view.getUint16(subOffset);

        const charToGlyph = {};
        if (format === 4) {
          const segCount = view.getUint16(subOffset + 6) / 2;
          const endCodes = [];
          const startCodes = [];
          const idDeltas = [];
          const idRangeOffsets = [];

          for (let i = 0; i < segCount; i++) {
            endCodes.push(view.getUint16(subOffset + 14 + i * 2));
          }
          const startCodeOffset = subOffset + 16 + segCount * 2;
          for (let i = 0; i < segCount; i++) {
            startCodes.push(view.getUint16(startCodeOffset + i * 2));
          }
          const idDeltaOffset = startCodeOffset + segCount * 2;
          for (let i = 0; i < segCount; i++) {
            idDeltas.push(view.getInt16(idDeltaOffset + i * 2));
          }
          const idRangeOffsetBase = idDeltaOffset + segCount * 2;
          for (let i = 0; i < segCount; i++) {
            idRangeOffsets.push(view.getUint16(idRangeOffsetBase + i * 2));
          }

          for (let i = 0; i < segCount; i++) {
            if (startCodes[i] === 0xffff) break;
            for (let c = startCodes[i]; c <= endCodes[i]; c++) {
              if (c >= 19968 && c <= 40870) {
                let glyphIndex;
                if (idRangeOffsets[i] === 0) {
                  glyphIndex = (c + idDeltas[i]) & 0xffff;
                } else {
                  const rangeOffset =
                    idRangeOffsetBase +
                    i * 2 +
                    idRangeOffsets[i] +
                    (c - startCodes[i]) * 2;
                  glyphIndex = view.getUint16(rangeOffset);
                  if (glyphIndex !== 0)
                    glyphIndex = (glyphIndex + idDeltas[i]) & 0xffff;
                }
                if (glyphIndex > 0 && glyphIndex < numGlyphs) {
                  charToGlyph[c] = glyphIndex;
                }
              }
            }
          }
        }

        // 提取 glyph 路径数据
        const glyfOffset = tables["glyf"].offset;
        const result = {};

        for (const [charCode, glyphIdx] of Object.entries(charToGlyph)) {
          const gOff = glyfOffset + glyphOffsets[glyphIdx];
          const gEnd = glyfOffset + glyphOffsets[glyphIdx + 1];
          if (gEnd <= gOff) continue;

          // 提取原始字节作为路径指纹
          const bytes = [];
          const len = Math.min(gEnd - gOff, 256);
          for (let i = 0; i < len; i++) {
            bytes.push(view.getUint8(gOff + i));
          }
          result[charCode] = bytes;
        }

        return result;
      } catch (e) {
        return null;
      }
    },
  };

  const mapTypeForApi = (type) => {
    const map = { 0: "single", 1: "multiple", 3: "judgement", 2: "completion" };
    return map[type] || "";
  };

  const parseIcodefResponse = (text) => {
    try {
      const data = JSON.parse(text);
      if (data && data.code === 1 && data.data) {
        const ans = String(data.data);
        return AnswerSearch._isValidAnswer(ans) ? ans : null;
      }
      // code≠1 或 data 为空视为未命中，继续下一题库
      return null;
    } catch {
      if (text && text.trim().length > 0 && text.trim().length < 500) {
        const ans = text.trim();
        return AnswerSearch._isValidAnswer(ans) ? ans : null;
      }
    }
    return null;
  };

  // ═══════════════════════════════════════════════════════
  // 题库搜索模块 (先免费后付费，顺序请求)
  // ═══════════════════════════════════════════════════════

  const AnswerSearch = {
    _memoryCache: [],

    _isValidAnswer(text) {
      if (!text || typeof text !== "string") return false;
      const val = text.trim();
      if (!val || val.length > 800) return false;
      if (this._isPlaceholderAnswer(val)) return false;
      const bad =
        /凭证|无效|登录|配置错误|过期|重置|未提供token|请求失败|诚信第一场|挂南墙/i;
      return !bad.test(val);
    },

    // icodef 搜不到时 code=1 返回的占位文本（精确匹配，避免误伤正常答案）
    _isPlaceholderAnswer(val) {
      const v = val.trim();
      const exact = [
        "未找到答案",
        "未搜索到",
        "无答案",
        "没有找到",
        "暂无答案",
        "查询失败",
        "未找到",
      ];
      if (exact.includes(v)) return true;
      if (/^未找到答案?$/.test(v)) return true;
      return false;
    },

    // ---- 扩展题库：沿用「练习」页的严格题干/选项核对规则 ----

    _normalizeBankText(value) {
      return String(value ?? "")
        .normalize("NFKC")
        .replace(/[\s。?？?！!、,，:：“”"'()]/gu, "");
    },

    _briefBankTitle(value) {
      return String(value ?? "")
        .replace(/[。?？\s]*(?:[（(]\s*[）)])?[。?？\s]*$/u, "")
        .trim();
    },

    _splitBankOptions(options) {
      if (Array.isArray(options)) {
        return options.map((v) => String(v).trim()).filter(Boolean);
      }
      return String(options || "")
        .split("\n")
        .map((v) => v.trim())
        .filter(Boolean);
    },

    // 只有能唯一定位到页面选项时才接受答案，避免近似选项或顺序不符时误填
    _matchUniqueBankOption(text, options) {
      const target = this._normalizeBankText(text);
      if (!target) return -1;
      const hits = [];
      options.forEach((option, index) => {
        if (this._normalizeBankText(option) === target) hits.push(index);
      });
      return hits.length === 1 ? hits[0] : -1;
    },

    // 将已核对的答案规范为页面选项原文，供自动填答直接匹配
    _canonicalBankAnswer(parts, env) {
      const options = this._splitBankOptions(env.options);
      const cleaned = parts
        .map((v) => String(v ?? "").trim())
        .filter(Boolean);
      if (!cleaned.length) return null;
      if (!options.length) {
        if (/下列|以下|表述中/.test(env.title)) return null;
        const answer = cleaned.join("#").slice(0, 800);
        return this._isValidAnswer(answer) ? answer : null;
      }

      const indexes = [];
      for (const part of cleaned) {
        const index = this._matchUniqueBankOption(part, options);
        if (index < 0) return null;
        if (!indexes.includes(index)) indexes.push(index);
      }
      if (
        (env.type === "single" || env.type === "judgement") &&
        indexes.length !== 1
      ) {
        return null;
      }
      return indexes.map((index) => options[index]).join("#");
    },

    _splitHiveOptions(raw) {
      return String(raw || "")
        .split(/(?:^|[,，])\s*(?=[A-Za-z]\s*[.、．:：)）\]】])/)
        .map((v) =>
          v
            .replace(/^[A-Za-z]\s*[.、．:：)）\]】]\s*/, "")
            .trim(),
        )
        .filter(Boolean);
    },

    _parseFreeBankResponse(text, env) {
      try {
        const response = JSON.parse(text);
        const data = response && response.data;
        if (+response?.code === 201 && !data) return null;
        if (+response?.code !== 200) return null;
        const original = data?.content || data?.question || "";
        if (
          !original ||
          this._normalizeBankText(original) !==
            this._normalizeBankText(env.title)
        ) {
          return null;
        }
        if (typeof data?.answer !== "string") return null;
        if (/未找到|暂无答案|未搜索到/.test(data.answer)) return null;
        if (env.type === "multiple") return this._isValidAnswer(data.answer) ? data.answer : null;
        return this._canonicalBankAnswer(data.answer.split("#"), env);
      } catch {
        return null;
      }
    },

    _parseHiveBankResponse(text, env) {
      try {
        const response = JSON.parse(text);
        const rows = response?.data?.list;
        if (!Array.isArray(rows)) return null;
        const hits = rows.filter(
          (row) =>
            this._normalizeBankText(row.question || row.text || "") ===
            this._normalizeBankText(env.title),
        );
        if (hits.length !== 1) return null;
        const row = hits[0];
        if (row.hideAnswer) return null;
        const options = this._splitBankOptions(env.options);
        const answer = Array.isArray(row.answer)
          ? row.answer.join("#")
          : row.answer;
        if (typeof answer !== "string" || !answer.trim()) return null;
        const raw = answer.trim();

        // 先按选项原文核对；判断题的 True/False 等文本也在这里处理
        const literal = this._canonicalBankAnswer(raw.split("#"), env);
        if (literal) return literal;

        // 字母答案必须同接口返回的 answer_options 顺序与页面选项完全一致
        if (!/^[A-Za-z](?:[\s,，、;；]*[A-Za-z])*$/.test(raw)) return null;
        const letters = raw.replace(/[^A-Za-z]/g, "").toUpperCase();
        if (!/^[A-H]+$/.test(letters)) return null;
        const bankOptions = this._splitHiveOptions(row.answer_options);
        if (
          !options.length ||
          bankOptions.length !== options.length ||
          !bankOptions.every(
            (value, index) =>
              this._normalizeBankText(value) ===
              this._normalizeBankText(options[index]),
          )
        ) {
          return null;
        }
        const indexes = [
          ...new Set([...letters].map((ch) => ch.charCodeAt(0) - 65)),
        ];
        if (indexes.some((index) => index < 0 || index >= options.length)) {
          return null;
        }
        if (
          (env.type === "single" || env.type === "judgement") &&
          indexes.length !== 1
        ) {
          return null;
        }
        return indexes.map((index) => options[index]).join("#");
      } catch {
        return null;
      }
    },

    _parseHaiBankResponse(text, env) {
      try {
        const response = JSON.parse(text);
        if (+response?.code !== 200) return null;
        const raw = response?.data?.answer;
        if (raw === undefined || raw === null) return null;
        const parts = (Array.isArray(raw) ? raw : [raw])
          .filter((v) => v !== undefined && v !== null)
          .flatMap((v) => String(v).split("#"))
          .map((v) => v.trim())
          .filter(Boolean);
        if (env.type === "multiple" && this._isValidAnswer(parts.join("#"))) return parts.join("#");
        return this._canonicalBankAnswer(parts, env);
      } catch {
        return null;
      }
    },

    _parseMetoBankResponse(text, env) {
      try {
        const response = JSON.parse(text);
        const rows = response?.results;
        if (!Array.isArray(rows)) return null;
        const hits = rows.filter(
          (row) =>
            this._normalizeBankText(row.question || row.text || "") ===
            this._normalizeBankText(env.title),
        );
        if (hits.length !== 1) return null;
        const row = hits[0];
        if (row.hideAnswer) return null;
        let raw = row.answer;
        if (typeof raw === "string") {
          try {
            raw = JSON.parse(raw);
          } catch {}
        }
        const parts = Array.isArray(raw)
          ? raw.map((v) => String(v ?? "").trim())
          : typeof raw === "string"
            ? raw.split("#").map((v) => v.trim())
            : [];
        if (env.type === "multiple" && this._isValidAnswer(parts.join("#"))) return parts.join("#");
        return this._canonicalBankAnswer(parts, env);
      } catch {
        return null;
      }
    },

    apis: [
      {
        name: "icodef题库",
        tier: 0,
        enabled: () => Config.get("enableApiIcodef") !== false,
        url: "https://cx.icodef.com/wyn-nb?v=4",
        method: "POST",
        buildRequest(env) {
          const q = env.searchQuery || env.title;
          return {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            data: `question=${encodeURIComponent(q)}`,
          };
        },
        parseResponse: parseIcodefResponse,
      },
      {
        name: "icodef v3",
        tier: 0,
        enabled: () => Config.get("enableApiIcodef") !== false,
        url: "https://cx.icodef.com/wyn-nb?v=3",
        method: "POST",
        buildRequest(env) {
          const q = env.searchQuery || env.title;
          return {
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            data: `question=${encodeURIComponent(q)}`,
          };
        },
        parseResponse: parseIcodefResponse,
      },
      {
        name: "全能搜题",
        tier: 0,
        anonymous: true,
        enabled: () => Config.get("practiceFree") !== false,
        url: "https://study.jszkk.com/api/open/seek",
        method: "GET",
        buildRequest(env) {
          return {
            params: { q: AnswerSearch._briefBankTitle(env.title) },
            headers: { "Content-Type": "application/json; charset=utf-8" },
          };
        },
        parseResponse(text, env) {
          return AnswerSearch._parseFreeBankResponse(text, env);
        },
      },
      {
        name: "蜂巢免费",
        tier: 0,
        anonymous: true,
        enabled: () => Config.get("practiceHive") !== false,
        url: "https://www.hive-net.cn/backend/course/search",
        method: "GET",
        buildRequest(env) {
          return {
            params: {
              token: "free",
              question: AnswerSearch._briefBankTitle(env.title),
            },
          };
        },
        parseResponse(text, env) {
          return AnswerSearch._parseHiveBankResponse(text, env);
        },
      },
      {
        name: "言溪题库",
        tier: 1,
        enabled: () =>
          Config.get("enableApiEnncy") &&
          String(Config.get("enncyToken") || "").trim(),
        url: "https://tk.enncy.cn/query",
        method: "GET",
        buildRequest(env) {
          return {
            params: {
              token: Config.get("enncyToken"),
              title: env.title,
              options: env.options || "",
              type: env.type || "",
            },
          };
        },
        parseResponse(text) {
          try {
            const data = JSON.parse(text);
            if (!data || data.code === 0) return null;
            let ans = null;
            if (data.data && data.data.answer) ans = String(data.data.answer);
            else if (typeof data.data === "string") ans = data.data;
            else if (data.code === 1 && data.answer) ans = String(data.answer);
            return AnswerSearch._isValidAnswer(ans) ? ans : null;
          } catch {}
          return null;
        },
      },
      {
        name: "ZE题库",
        tier: 2,
        enabled: () =>
          Config.get("enableApiZaizhexue") &&
          String(Config.get("zaizhexueToken") || "").trim(),
        url: "https://api.zaizhexue.top/api/query",
        method: "GET",
        buildRequest(env) {
          return {
            params: {
              token: Config.get("zaizhexueToken"),
              title: env.title,
              options: env.options || "",
              type: env.type || "",
            },
          };
        },
        parseResponse(text) {
          try {
            const res = JSON.parse(text);
            if (res && res.data && res.data.code === 1 && res.data.data) {
              const ans = String(res.data.data);
              return AnswerSearch._isValidAnswer(ans) ? ans : null;
            }
          } catch {}
          return null;
        },
      },
      {
        name: "ZE题库(POST)",
        tier: 2,
        enabled: () =>
          Config.get("enableApiZaizhexue") &&
          String(Config.get("zaizhexueToken") || "").trim(),
        url: "https://api.zaizhexue.top/api/query",
        method: "POST",
        buildRequest(env) {
          return {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${Config.get("zaizhexueToken")}`,
            },
            data: JSON.stringify({
              title: env.title,
              options: env.options || "",
              type: env.type || "",
            }),
          };
        },
        parseResponse(text) {
          try {
            const res = JSON.parse(text);
            if (res && res.data && res.data.code === 1 && res.data.data) {
              const ans = String(res.data.data);
              return AnswerSearch._isValidAnswer(ans) ? ans : null;
            }
          } catch {}
          return null;
        },
      },
      {
        name: "题库海",
        tier: 3,
        anonymous: true,
        enabled: () => Config.get("practiceHai") !== false,
        url: "https://api.tikuhai.com/search",
        method: "POST",
        buildRequest(env) {
          return {
            headers: { "Content-Type": "application/json" },
            data: JSON.stringify({
              question: env.title,
              options: AnswerSearch._splitBankOptions(env.options),
              type: 1,
              key: String(Config.get("haiToken") || "").trim(),
            }),
          };
        },
        parseResponse(text, env) {
          return AnswerSearch._parseHaiBankResponse(text, env);
        },
      },
      {
        name: "MeTo",
        tier: 3,
        anonymous: true,
        enabled: () =>
          Config.get("practiceMeto") !== false &&
          String(Config.get("poolToken") || "").trim() &&
          String(Config.get("metoToken") || "").trim(),
        url: "https://m.metst.cn/tiku/api/v1/queryProblems",
        method: "POST",
        buildRequest(env) {
          return {
            headers: { "Content-Type": "application/json" },
            data: JSON.stringify({
              poolId: String(Config.get("poolToken") || "").trim(),
              token: String(Config.get("metoToken") || "").trim(),
              querry: {
                operator: "contains",
                argument1: "problemText",
                argument2: AnswerSearch._briefBankTitle(env.title),
              },
            }),
          };
        },
        parseResponse(text, env) {
          return AnswerSearch._parseMetoBankResponse(text, env);
        },
      },
    ],

    _buildSearchQuery(title, optionsStr) {
      const t = cleanTitle(title) || String(title || "").trim();
      const opts = String(optionsStr || "").trim();
      if (!opts) return t;
      return `${t}\n${opts}`;
    },

    // 多选必须完整匹配；先保留选项内部标点，再尝试拆分。
    _multiKeys(answer, options) {
      const raw = String(answer ?? "").trim();
      if (!raw || raw.length > 800 || options.length < 2 ||
          new Set(options).size !== options.length) return null;
      const norm = v => v.replace(/^[A-Ha-h][.、．:：)）]\s*/, "").replace(/\s+/g, "");
      const exact = v => {
        const hits = options.filter(o => norm(o) === norm(v));
        return hits.length === 1 ? hits[0] : null;
      };
      const one = v => {
        if (options.includes(v)) return v;
        if (/^[A-H]$/i.test(v)) return options[v.toUpperCase().charCodeAt(0)-65];
        return exact(v);
      };
      const value = raw.replace(/^(?:参考答案|正确答案|答案)\s*[:：]\s*/, "");
      if (options.includes(value)) return null;
      const finish = parts => {
        const keys = [...new Set(parts)];
        return keys.length >= 2 && keys.every(Boolean) ? keys : null;
      };
      const letters = value.normalize("NFKC");
      if (/^[A-H](?:[\s,、;#|/]*[A-H])+$/i.test(letters))
        return finish(letters.toUpperCase().match(/[A-H]/g).map(one));
      // 只有分隔符两侧均为完整选项时才拆开，避免把公式里的逗号拆错。
      const parts = value.split(/[#\n|]+/).map(v => v.trim()).filter(Boolean);
      const keys = [];
      for (const part of parts) {
        const key = one(part);
        if (key) { keys.push(key); continue; }
        const tokens = part.split(/[,，;；、]/).map(v => v.trim());
        if (tokens.length > 80) return null;
        const paths = [ [] ];
        for (let i = 0; i < tokens.length; i++) {
          if (paths[i] === undefined) continue;
          for (let j = i + 1; j <= tokens.length; j++) {
            const text = tokens.slice(i,j).join(",");
            const matches = options.filter(o =>
              norm(o).replace(/[，;；、]/g,",") === norm(text));
            const hit = one(text) || (matches.length === 1 && matches[0]);
            if (hit) paths[j] = paths[j] !== undefined || !paths[i] ? false : [...paths[i], hit];
          }
        }
        if (!paths[tokens.length]) return null;
        keys.push(...paths[tokens.length]);
      }
      return finish(keys);
    },

    _answerMatchesOptions(answer, optionsStr) {
      if (!answer || !String(optionsStr || "").trim()) return true;
      const keys = String(optionsStr)
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!keys.length) return true;
      const opts = Object.fromEntries(keys.map((k) => [k, null]));
      // 先核对整段答案，避免含逗号/顿号的单个正确选项被错误拆分
      const whole = String(answer).trim();
      if (Object.prototype.hasOwnProperty.call(opts, whole)) return true;
      if (this.findBestMatch(whole, opts)) return true;
      const parts = answer
        .split(/[#;；,，\n]/)
        .map((a) => a.trim())
        .filter(Boolean);
      for (const ans of parts) {
        if (Object.prototype.hasOwnProperty.call(opts, ans)) return true;
        const letter = ans.match(/^([A-Ha-h])(?:[\.、．\s]|$)/);
        if (letter) {
          const idx = letter[1].toUpperCase().charCodeAt(0) - 65;
          if (idx >= 0 && idx < keys.length) return true;
        }
        if (this.findBestMatch(ans, opts)) return true;
      }
      return false;
    },

    _cacheGet(cacheKey) {
      const key = cacheKey.trim();
      return this._memoryCache.find((c) => c.title === key)?.answer || null;
    },

    _cacheSet(cacheKey, answer) {
      if (!Config.get("enableQuestionCache") || !answer) return;
      const key = cacheKey.trim();
      this._memoryCache = this._memoryCache.filter((c) => c.title !== key);
      this._memoryCache.unshift({ title: key, answer });
      if (this._memoryCache.length > 200) this._memoryCache.pop();
    },

    _getEnabledApis(tier) {
      return this.apis.filter((api) => {
        try {
          return api.tier === tier && api.enabled();
        } catch {
          return false;
        }
      });
    },

    async _tryApis(apis, env, tryOpts = {}) {
      const { validateOptions = false } = tryOpts;
      for (const api of apis) {
        try {
          log.add(`正在请求 ${api.name}…`, "info");
          const result = await this._request(api, env);
          if (!result) continue;
          if (env.type === "multiple") {
            const keys = this._multiKeys(result, env.optionList || this._splitBankOptions(env.options));
            if (keys && keys.every(k => !k.includes("#"))) return keys.join("#");
            log.add(api.name + " 多选答案不完整或无法逐项匹配，已跳过", "warning");
            continue;
          }
          if (
            validateOptions &&
            env.options &&
            !this._answerMatchesOptions(result, env.options)
          ) {
            log.add(`${api.name} 答案与选项不符，继续下一题库`, "warning");
            continue;
          }
          log.add(`${api.name} 找到答案`, "success");
          return result;
        } catch (e) {
          log.add(`${api.name} 失败: ${e.message}`, "warning");
        }
      }
      return null;
    },

    async search(questionTitle, context = {}) {
      const title = cleanTitle(questionTitle);
      if (!title || title.length < 2) return null;

      const options = context.options || "";
      const searchQuery = this._buildSearchQuery(title, options);

      const cacheKey = JSON.stringify([context.type, searchQuery, context.optionList]);
      const cached = this._cacheGet(cacheKey);
      if (cached) {
        log.add("题库缓存命中", "info");
        return cached;
      }

      const env = {
        title,
        searchQuery,
        options,
        type: context.type || "",
        optionList: context.optionList,
      };

      // 1) 免费题库：icodef v4 → v3 → 全能搜题 → 蜂巢（命中即停）
      const freeApis = this._getEnabledApis(0);
      let answer = await this._tryApis(freeApis, env, {
        validateOptions: true,
      });
      if (answer) {
        this._cacheSet(cacheKey, answer);
        return answer;
      }

      // 2) 言溪（tier 1）：免费全失败后尝试
      const enncyApis = this._getEnabledApis(1);
      if (enncyApis.length > 0) {
        log.add("免费题库均未命中，尝试言溪…", "info");
        answer = await this._tryApis(enncyApis, env);
        if (answer) {
          this._cacheSet(cacheKey, answer);
          return answer;
        }
        log.add("言溪未命中", "warning");
      }

      // 3) ZE（tier 2）：言溪未启用或言溪也未命中后才尝试
      const zeApis = this._getEnabledApis(2);
      if (zeApis.length > 0) {
        log.add(
          enncyApis.length > 0
            ? "言溪未命中，尝试 ZE…"
            : "免费题库均未命中，尝试 ZE…",
          "info",
        );
        answer = await this._tryApis(zeApis, env);
        if (answer) {
          this._cacheSet(cacheKey, answer);
          return answer;
        }
      }

      // 4) 扩展题库（tier 3）：只要「题库」页开关打开（MeTo 还需凭据）就参与查询
      const extendedApis = this._getEnabledApis(3);
      if (extendedApis.length > 0) {
        log.add("继续尝试已启用的扩展题库…", "info");
        answer = await this._tryApis(extendedApis, env);
        if (answer) {
          this._cacheSet(cacheKey, answer);
          return answer;
        }
      }

      if (
        enncyApis.length === 0 &&
        zeApis.length === 0 &&
        extendedApis.length === 0
      ) {
        log.add("没有更多已启用的题库，搜题结束", "warning");
      }
      return null;
    },

    _request(api, env) {
      const req = api.buildRequest(env);
      let url = api.url;
      if ((api.method || "GET") === "GET" && req.params) {
        const u = new URL(url);
        Object.entries(req.params).forEach(([k, v]) => {
          if (v !== undefined && v !== null && v !== "")
            u.searchParams.set(k, String(v));
        });
        url = u.toString();
      }

      return new Promise((resolve) => {
        GM_xmlhttpRequest({
          url,
          method: api.method || "GET",
          headers: req.headers || {},
          data: req.data || "",
          timeout: Config.get("apiTimeout") || 8000,
          ...(api.anonymous ? { anonymous: true, redirect: "error" } : {}),
          onload(resp) {
            if (resp.status < 200 || resp.status >= 300) {
              resolve(null);
              return;
            }
            try {
              resolve(api.parseResponse(resp.responseText, env));
            } catch {
              resolve(null);
            }
          },
          onerror: () => resolve(null),
          ontimeout: () => resolve(null),
        });
      });
    },

    // Levenshtein 相似度
    similarity(s1, s2) {
      s1 = s1.trim().toLowerCase();
      s2 = s2.trim().toLowerCase();
      if (s1 === s2) return 100;
      if (!s1.length || !s2.length) return 0;
      const matrix = [];
      for (let i = 0; i <= s1.length; i++) matrix[i] = [i];
      for (let j = 0; j <= s2.length; j++) matrix[0][j] = j;
      for (let i = 1; i <= s1.length; i++) {
        for (let j = 1; j <= s2.length; j++) {
          matrix[i][j] =
            s1[i - 1] === s2[j - 1]
              ? matrix[i - 1][j - 1]
              : Math.min(
                  matrix[i - 1][j - 1] + 1,
                  matrix[i][j - 1] + 1,
                  matrix[i - 1][j] + 1,
                );
        }
      }
      const dist = matrix[s1.length][s2.length];
      return Math.round(
        ((Math.max(s1.length, s2.length) - dist) /
          Math.max(s1.length, s2.length)) *
          100,
      );
    },

    findBestMatch(answer, options, threshold) {
      threshold = threshold || Config.get("similarityThreshold");
      let best = null;
      for (const [text, el] of Object.entries(options)) {
        const sim = this.similarity(answer, text);
        if (sim === 100) return { text, el, similarity: 100 };
        if (sim >= threshold && (!best || sim > best.similarity)) {
          best = { text, el, similarity: sim };
        }
      }
      return best;
    },
  };

  // ═══════════════════════════════════════════════════════
  // 视频控制模块
  // ═══════════════════════════════════════════════════════

  const VideoController = {
    _rateInterval: null,

    findVideos(doc) {
      const videos = [];
      try {
        videos.push(...doc.querySelectorAll("video"));
        const iframes = doc.querySelectorAll("iframe");
        for (const iframe of iframes) {
          try {
            const iframeDoc = iframe.contentDocument;
            if (iframeDoc) {
              videos.push(...iframeDoc.querySelectorAll("video"));
              // 递归查找嵌套 iframe
              const innerIframes = iframeDoc.querySelectorAll("iframe");
              for (const inner of innerIframes) {
                try {
                  if (inner.contentDocument) {
                    videos.push(
                      ...inner.contentDocument.querySelectorAll("video"),
                    );
                  }
                } catch {}
              }
            }
          } catch {}
        }
      } catch {}
      return videos;
    },

    async autoPlay(mediaEl) {
      if (!mediaEl) return;
      if (Config.get("autoMute")) mediaEl.muted = true;
      try {
        await mediaEl.play();
      } catch (e) {
        log.add("自动播放被浏览器阻止，请点击页面任意位置后重试", "warning");
      }
    },

    watchMedia(mediaEl) {
      return new Promise((resolve) => {
        if (Config.get("autoMute")) mediaEl.muted = true;

        const pauseHandler = async () => {
          if (!mediaEl.ended) {
            await sleep(2000);
            if (!mediaEl.ended && mediaEl.paused) {
              try {
                await mediaEl.play();
              } catch {}
            }
          }
        };

        const endedHandler = () => {
          mediaEl.removeEventListener("pause", pauseHandler);
          mediaEl.removeEventListener("ended", endedHandler);
          resolve();
        };

        mediaEl.addEventListener("pause", pauseHandler);
        mediaEl.addEventListener("ended", endedHandler);

        // 如果已经播放完了
        if (mediaEl.ended) {
          resolve();
          return;
        }

        this.autoPlay(mediaEl);
      });
    },

    startRateControl() {
      if (this._rateInterval) return;
      this._rateInterval = setInterval(() => {
        const rate = Config.get("playbackRate");
        if (rate === 1) return;
        const videos = this.findVideos(document);
        for (const v of videos) {
          try {
            // 先读取真实值
            const realRate = Object.getOwnPropertyDescriptor(
              HTMLMediaElement.prototype,
              "playbackRate",
            ).get.call(v);
            if (realRate !== rate) {
              try {
                delete v.playbackRate;
              } catch {}
              v.playbackRate = rate;
              // 通过 Video.js API
              if (v.player)
                try {
                  v.player.playbackRate(rate);
                } catch {}
            }
          } catch {
            v.playbackRate = rate;
          }
        }
      }, 1000);
    },

    stopRateControl() {
      if (this._rateInterval) {
        clearInterval(this._rateInterval);
        this._rateInterval = null;
      }
    },

    setRate(rate) {
      Config.set("playbackRate", rate);
      const videos = this.findVideos(document);
      for (const v of videos) {
        try {
          delete v.playbackRate;
        } catch {}
        v.playbackRate = rate;
        if (v.player)
          try {
            v.player.playbackRate(rate);
          } catch {}
      }
      // 通过 unsafeWindow 访问 videojs
      try {
        const win = unsafeWindow || window;
        if (win.videojs && win.videojs.getAllPlayers) {
          win.videojs.getAllPlayers().forEach((p) => {
            try {
              p.playbackRate(rate);
            } catch {}
          });
        }
      } catch {}
      log.add(`视频倍速已设置为 ${rate}x`, "success");
    },
  };

  // ═══════════════════════════════════════════════════════
  // 答题引擎
  // ═══════════════════════════════════════════════════════

  const QuestionType = {
    单选题: "0",
    A1型题: "0",
    多选题: "1",
    X型题: "1",
    填空题: "2",
    判断题: "3",
    简答题: "4",
    名词解释: "5",
    论述题: "6",
    计算题: "7",
  };

  const resolveChaoxingQuestionType = (el, typeText, optionTexts) => {
    if (/多选|多项选择|X型题/i.test(typeText || "")) return "1";
    if (el.querySelector('input[type="checkbox"], [role="checkbox"]') &&
        !el.querySelector('input[type="radio"]')) return "1";
    const typeInput = el.querySelector(
      'input[name^="type"], input[id^="answertype"]',
    );
    if (typeInput) {
      const v = parseInt(typeInput.value, 10);
      const map = {
        0: "0",
        1: "1",
        2: "2",
        3: "3",
        4: "4",
        5: "5",
        6: "6",
        7: "7",
      };
      if (map[v] !== undefined) return map[v];
    }

    const raw = String(typeText || "");
    const cleaned = raw.replace(/[\[\]【】()（）\s]/g, "").trim();
    if (QuestionType[cleaned]) return QuestionType[cleaned];
    for (const [key, val] of Object.entries(QuestionType)) {
      if (cleaned.includes(key) || raw.includes(key)) return val;
    }

    if (optionTexts && optionTexts.length) {
      if (
        optionTexts.length === 2 &&
        optionTexts.some((t) => /^[对错是否√×]$/.test(String(t).trim()))
      ) {
        return "3";
      }
      if (cleaned.includes("多选") || raw.includes("X型")) return "1";
      return "0";
    }
    return "999";
  };

  const AnswerEngine = {
    _normalizeMatchText(s) {
      return String(s || "")
        .trim()
        .replace(/^[\s]*[A-Ha-h][\.、．\)\]】]\s*/, "")
        .replace(/[\s\u3000]/g, "")
        .replace(/，/g, ",")
        .replace(/。/g, ".");
    },

    _resolveOptionKey(ans, options) {
      const keys = Object.keys(options);
      if (!keys.length) return null;
      const trimmed = ans.trim();
      if (options[trimmed]) return trimmed;

      const normAns = this._normalizeMatchText(trimmed);
      for (const key of keys) {
        if (this._normalizeMatchText(key) === normAns) return key;
      }
      if (normAns.length >= 4) {
        for (const key of keys) {
          const nk = this._normalizeMatchText(key);
          if (nk.includes(normAns) || normAns.includes(nk)) return key;
        }
      }

      const letter = trimmed.match(/^([A-Ha-h])(?:[\.、．\s]|$)/);
      if (letter) {
        const idx = letter[1].toUpperCase().charCodeAt(0) - 65;
        if (idx >= 0 && idx < keys.length) return keys[idx];
      }
      if (Config.get("useSimilarity")) {
        const best = AnswerSearch.findBestMatch(trimmed, options);
        if (best) return best.text;
      }
      return null;
    },

    _isOptionSelected(el) {
      if (!el) return false;
      if (el.checked || el.matches?.(".selected, .check_answer, .check_answer_dx") ||
          el.querySelector?.('[aria-checked="true"], input:checked')) return true;
      if (el.getAttribute && el.getAttribute("aria-checked") === "true")
        return true;
      if (
        el.querySelector &&
        el.querySelector(".check_answer, .check_answer_dx, .selected, .active")
      ) {
        return true;
      }
      const input =
        el.querySelector &&
        el.querySelector('input[type="radio"], input[type="checkbox"]');
      if (input && input.checked) return true;
      return false;
    },

    _isQuestionFilled(question) {
      const opts = Object.values(question.options || {});
      if (!opts.length) return false;
      return opts.some((el) => this._isOptionSelected(el));
    },

    async processQuestions(questions, doc, win, startIndex = 0) {
      let filledCount = 0;

      for (let i = 0; i < questions.length; i++) {
        const q = questions[i];
        log.add(
          `正在搜索第 ${startIndex + i + 1} 题: ${q.title.substring(0, 30)}...`,
          "info",
        );

        await sleep(Config.get("answerDelay"));

        const answerText = await AnswerSearch.search(q.title, {
          options:
            q.optionTexts && q.optionTexts.length
              ? q.optionTexts.join("\n")
              : Object.keys(q.options || {}).join("\n"),
          type: mapTypeForApi(q.type),
          optionList: q.optionTexts?.length ? q.optionTexts : Object.keys(q.options || {}),
        });

        if (answerText) {
          log.add(
            `第 ${startIndex + i + 1} 题找到答案: ${answerText.substring(0, 50)}`,
            "success",
          );
          q.answer = answerText;
          const filled = await this._fillAnswer(q, doc, win);
          if (q.type === "1") q.needsReview = !filled;
          if (filled) {
            filledCount++;
          } else if (
            q.type === "0" ||
            q.type === "1" ||
            q.type === "3" ||
            (Object.keys(q.options || {}).length > 0 && q.type === "999")
          ) {
            log.add(
              `第 ${startIndex + i + 1} 题未能自动勾选（题型=${q.type}，选项数=${Object.keys(q.options || {}).length}），请手动选择`,
              "warning",
            );
          } else {
            filledCount++;
          }
        } else {
          log.add(`第 ${startIndex + i + 1} 题未找到答案`, "warning");
          if (q.type === "1") q.needsReview = true;
          q.answer = "未找到答案";
        }

        UI.updateQuestion(q, startIndex + i);
      }

      const rate =
        questions.length > 0
          ? Math.round((filledCount / questions.length) * 100)
          : 0;
      log.add(
        `本轮答题完成: ${filledCount}/${questions.length} (填写率 ${rate}%)`,
        rate > 60 ? "success" : "warning",
      );
      return rate;
    },

    _parseJudgementValue(answer) {
      const a = String(answer || "").trim();
      if (/^[×XxＸ]$/.test(a)) return false;
      if (/^[√]$/.test(a)) return true;
      const falsePattern =
        /(^|[,，])(非|否|错|错误|不对|不正确|false|False|F|no|0|×|X)([,，]|$)/i;
      const truePattern =
        /(^|[,，])(是|对|正确|确定|√|对的|是的|正确的|true|True|T|yes|1)([,，]|$)/i;
      if (falsePattern.test(a)) return false;
      if (truePattern.test(a)) return true;
      if (/错|错误/.test(a) && !/对|正确/.test(a)) return false;
      if (/对|正确/.test(a) && !/错/.test(a)) return true;
      return null;
    },

    _clickKsJudgement(question, isTrue) {
      const dataVal = isTrue ? "true" : "false";
      for (const el of Object.values(question.options || {})) {
        if (el.querySelector && el.querySelector(".check_answer")) continue;
        const span =
          el.querySelector && el.querySelector(`span[data='${dataVal}']`);
        if (!span || span.classList.contains("check_answer")) continue;
        const parent = span.closest && span.closest(".answerBg");
        if (parent && parent.querySelector(".check_answer")) continue;
        span.click();
        if (
          span.classList.contains("check_answer") ||
          span.classList.contains("check_answer_dx") ||
          (parent && parent.querySelector(".check_answer, .check_answer_dx"))
        ) {
          return true;
        }
      }
      return false;
    },

    async _fillAnswer(question, doc, win) {
      const type = question.type;
      const answer = question.answer;
      const context = question.context;
      if (type === "1") {
        const options = question.options || {};
        const names = Object.keys(options);
        const order = question.optionTexts?.length ? question.optionTexts : names;
        const keys = AnswerSearch._multiKeys(answer, order);
        if (!keys || keys.some(k => !options[k])) return false;
        const selected = k => this._isOptionSelected(options[k]);
        // 保留手动选择，存在冲突时交给用户核对。
        if (names.some(k => selected(k) && !keys.includes(k))) return false;
        for (const key of keys) {
          if (!selected(key)) await this._clickOption(options[key], context, true);
        }
        await sleep(200);
        return names.every(k => options[k].isConnected !== false &&
          selected(k) === keys.includes(k));
      }

      if (
        type === "0" ||
        (type === "999" && Object.keys(question.options || {}).length)
      ) {
        const key = this._resolveOptionKey(answer.trim(), question.options);
        const clicked = key && await this._clickOption(question.options[key], context);
        await sleep(200);
        return clicked || this._isQuestionFilled(question);
      }

      if (
        type === "3" ||
        (type === "999" && Object.keys(question.options || {}).length === 2)
      ) {
        const isTrue = this._parseJudgementValue(answer);
        if (isTrue === null) return false;

        if (context === "ks") {
          if (this._clickKsJudgement(question, isTrue)) {
            await sleep(200);
            return this._isQuestionFilled(question);
          }
        }

        const targetText = isTrue ? "对" : "错";
        for (const [text, el] of Object.entries(question.options || {})) {
          const label =
            (el.getAttribute && el.getAttribute("aria-label")) || "";
          if (
            text.includes(targetText) ||
            label.includes(targetText + "选择") ||
            (el.querySelector && el.querySelector(`span[data='${isTrue}']`))
          ) {
            if (await this._clickOption(el, context)) {
              await sleep(200);
              return this._isQuestionFilled(question);
            }
          }
        }
        return this._isQuestionFilled(question);
      }

      if (type === "2") {
        // 填空题
        const answers = answer.split(/[#;；]/).map((a) => a.trim());
        const textareas = question.element.querySelectorAll("textarea");
        textareas.forEach((ta, idx) => {
          if (idx < answers.length) {
            try {
              if (win && win.UE && win.UE.getEditor) {
                const editor = win.UE.getEditor(ta.name);
                editor.setContent(answers[idx]);
              } else {
                ta.value = answers[idx];
                ta.dispatchEvent(new Event("input", { bubbles: true }));
              }
            } catch {
              ta.value = answers[idx];
            }
          }
        });
        return true;
      } else if (type === "4" || type === "5" || type === "6" || type === "7") {
        // 简答/论述/计算
        const textarea = question.element.querySelector("textarea");
        if (textarea) {
          try {
            if (win && win.UE && win.UE.getEditor) {
              const editor = win.UE.getEditor(textarea.name);
              editor.setContent(answer);
            } else {
              textarea.value = answer;
              textarea.dispatchEvent(new Event("input", { bubbles: true }));
            }
          } catch {
            textarea.value = answer;
          }
        }
        return true;
      }
      return false;
    },

    async _clickOption(el, context, multiple = false) {
      if (!el) return false;
      if (this._isOptionSelected(el)) return true;

      const win = unsafeWindow || window;

      if (multiple || context === "ks") {
        // 只触发一次，避免异步更新时重复点击把勾选取消。
        const target = context === "ks" ? el :
          el.querySelector('input[type="checkbox"], [role="checkbox"]') || el.querySelector(".answer_p, label") || el;
        try { target.click(); } catch { return false; }
        for (let i = 0; i < 10 && !this._isOptionSelected(el); i++) await sleep(50);
        return this._isOptionSelected(el);
      }

      const targets = [
        el.querySelector(".answer_p"),
        el.querySelector('input[type="radio"], input[type="checkbox"]'),
        el.querySelector("label"),
        el.querySelector("span[data='true'], span[data='false']"),
        el,
      ].filter(Boolean);

      for (const target of targets) {
        try {
          target.click();
          if (this._isOptionSelected(el)) return true;
        } catch {}
      }

      try {
        el.dispatchEvent(
          new MouseEvent("click", {
            bubbles: true,
            cancelable: true,
            view: win,
          }),
        );
      } catch {}
      return this._isOptionSelected(el);
    },
  };

  // ═══════════════════════════════════════════════════════
  // 超星学习通适配器
  // ═══════════════════════════════════════════════════════

  const ChaoxingAdapter = {
    name: "超星学习通",
    _examStartTime: null,

    match() {
      return location.hostname.includes("chaoxing.com");
    },

    init() {
      log.add("检测到超星学习通平台", "success");

      // 防检测
      try {
        document.hasFocus = () => true;
      } catch {}

      const url = location.href;
      if (
        url.includes("/mycourse/studentstudy") ||
        url.includes("/knowledge/cards")
      ) {
        this._handleChapterStudy();
      } else if (
        url.includes("/mooc2/work/dowork") ||
        url.includes("/work/doHomeWorkNew")
      ) {
        this._handleWork();
      } else if (
        url.includes("/exam-ans/exam") ||
        url.includes("/mooc2/exam/") ||
        url.includes("/exam/test/")
      ) {
        if (this._isExamPreviewPage()) {
          this._handleExamPreview();
        } else {
          this._handleExam();
        }
      } else {
        log.add("当前页面：课程列表/其他页面，视频倍速已启用", "info");
      }

      VideoController.startRateControl();
    },

    _handleChapterStudy() {
      log.add("进入章节学习页面", "info");

      // 确保使用新版界面
      if (
        !location.href.includes("&mooc2=1") &&
        !location.href.includes("mooc2=1")
      ) {
        location.href = location.href + "&mooc2=1";
        return;
      }

      // 监听 iframe 加载
      const processAll = () => {
        const iframes = document.querySelectorAll("iframe");
        for (const iframe of iframes) {
          try {
            if (!iframe.contentDocument) continue;
            this._processIframe(iframe);
            // 监听内层 iframe 加载
            iframe.addEventListener("load", () => {
              try {
                this._processIframe(iframe);
              } catch {}
            });
          } catch {}
        }
      };

      // 初始处理 + URL 变化监听
      setTimeout(processAll, 3000);
      let lastUrl = location.href;
      setInterval(() => {
        if (location.href !== lastUrl) {
          lastUrl = location.href;
          setTimeout(processAll, 3000);
        }
      }, 2000);
    },

    async _processIframe(iframe) {
      try {
        const doc = iframe.contentDocument;
        const win = iframe.contentWindow;
        if (!doc || !win) return;

        const src = iframe.src || "";
        const parentClass = iframe.parentElement
          ? iframe.parentElement.className
          : "";

        // 已完成的任务点跳过
        if (parentClass.includes("ans-job-finished")) return;

        // 字体解密
        FontDecrypt.decrypt(doc);

        if (src.includes("video") || src.includes("audio")) {
          // 视频/音频任务
          const mediaType = src.includes("video") ? "video" : "audio";
          const checkMedia = setInterval(async () => {
            const media = doc.querySelector(mediaType);
            if (media && media.src) {
              clearInterval(checkMedia);
              log.add(
                `发现${mediaType === "video" ? "视频" : "音频"}，正在播放`,
                "info",
              );
              if (Config.get("autoPlay")) {
                await VideoController.watchMedia(media);
                log.add(
                  `${mediaType === "video" ? "视频" : "音频"}播放完成`,
                  "success",
                );
              }
            }
          }, 2000);
        } else if (src.includes("api/work")) {
          // 章节测验
          if (
            doc.documentElement.innerText.includes("已完成") ||
            doc.documentElement.innerText.includes("待批阅")
          ) {
            log.add("章节测验已完成，跳过", "success");
            return;
          }
          if (Config.get("autoAnswer")) {
            log.add("发现章节测验，开始答题", "info");
            const questions = this._parseQuestions(doc, "zj");
            if (questions.length > 0) {
              await AnswerEngine.processQuestions(questions, doc, win);
            }
          }
        } else if (
          src.includes("modules/ppt") ||
          src.includes("modules/doc") ||
          src.includes("modules/pdf")
        ) {
          // PPT/文档
          try {
            const panView = doc.querySelector("#panView");
            if (panView && panView.contentWindow) {
              panView.contentWindow.scrollTo({
                top: panView.contentWindow.document.body.scrollHeight,
                behavior: "smooth",
              });
              log.add("PPT/文档已自动阅读", "success");
            }
          } catch {}
        }
      } catch {}
    },

    _isLastQuestion(doc) {
      const currentEl = doc.querySelector(".topicNumber_list .current");
      const total = doc.querySelectorAll(".topicNumber_list li").length;
      if (currentEl && total > 0) {
        return parseInt(currentEl.innerText || "0", 10) >= total;
      }
      return false;
    },

    _findClickableByText(doc, text) {
      return (
        Array.from(doc.querySelectorAll("button, a, .btn, span, div")).find(
          (el) => {
            const t = (el.textContent || "").replace(/\s/g, "").trim();
            return t === text.replace(/\s/g, "") && el.offsetParent !== null;
          },
        ) || null
      );
    },

    _getNextQuestionBtn(doc) {
      const win = doc.defaultView || unsafeWindow || window;
      const isLast = this._isLastQuestion(doc);

      if (isLast) {
        const stepBtn = this._findClickableByText(doc, "下一步");
        if (stepBtn) return stepBtn;
      }

      let btn = doc.querySelector('[onclick="getTheNextQuestion(1)"]');
      if (btn && btn.offsetParent !== null && btn.style.display !== "none")
        return btn;

      btn = Array.from(doc.querySelectorAll("button, a, .btn, span")).find(
        (el) => {
          const text = (el.textContent || "").trim();
          return (
            text === "下一题" ||
            (text.includes("下一题") && !text.includes("上一题"))
          );
        },
      );
      if (btn && btn.offsetParent !== null) return btn;

      if (!isLast) {
        const currentEl = doc.querySelector(".topicNumber_list .current");
        const total = doc.querySelectorAll(".topicNumber_list li").length;
        if (currentEl && total > 0) {
          const currentNum = parseInt(currentEl.innerText || "0", 10);
          if (currentNum >= total) return null;
        }
        if (typeof win.getTheNextQuestion === "function") {
          return { click: () => win.getTheNextQuestion(1) };
        }
      }
      return null;
    },

    _isExamPreviewPage() {
      const url = location.href;
      if (/PaperPreview|exam\/preview|reVersionPaperPreview/i.test(url))
        return true;
      const title = document.title || "";
      if (title.includes("考试预览")) return true;
      const headerText = document.querySelector(
        'header, .header, [class*="header"], [class*="Header"]',
      );
      return headerText && (headerText.textContent || "").includes("考试预览");
    },

    _findSubmitBtn(doc) {
      const win = doc.defaultView || unsafeWindow || window;
      const vw = win.innerWidth || 1200;
      const isSubmitText = (el) => {
        const t = (el.textContent || "").replace(/\s/g, "").trim();
        return t === "交卷" || t.endsWith("交卷");
      };
      const isVisible = (el) => el && el.offsetParent !== null;

      // 考试预览页：右上角交卷按钮
      const headerRoots = doc.querySelectorAll(
        'header, .header, .top-header, .exam-header, .nav-bar, [class*="header"], [class*="Header"], [class*="topBar"], [class*="top-bar"]',
      );
      for (const root of headerRoots) {
        const btns = Array.from(root.querySelectorAll("a, button, span, div"));
        const headerSubmit = btns.filter(
          (el) => isSubmitText(el) && isVisible(el),
        );
        if (headerSubmit.length) {
          headerSubmit.sort(
            (a, b) =>
              b.getBoundingClientRect().left - a.getBoundingClientRect().left,
          );
          return headerSubmit[0];
        }
      }

      // 按位置：页面上方右侧区域
      const topRight = Array.from(
        doc.querySelectorAll("a, button, span, div"),
      ).filter((el) => {
        if (!isSubmitText(el) || !isVisible(el)) return false;
        const rect = el.getBoundingClientRect();
        return (
          rect.top >= 0 &&
          rect.top < 150 &&
          rect.left > vw * 0.55 &&
          rect.width > 0
        );
      });
      if (topRight.length) {
        topRight.sort(
          (a, b) =>
            b.getBoundingClientRect().left - a.getBoundingClientRect().left,
        );
        return topRight[0];
      }

      // 旧版页面
      let btn = doc.querySelector("a.saveYl, .saveYl");
      if (btn && isSubmitText(btn) && isVisible(btn)) return btn;

      btn = Array.from(doc.querySelectorAll("a, button, span, div")).find(
        (el) => isSubmitText(el) && isVisible(el),
      );
      return btn || null;
    },

    _confirmSubmitDialog(doc, win) {
      const tryClick = () => {
        const btns = doc.querySelectorAll(
          "a.bluebtn, button, .confirm-btn, .jb_btn",
        );
        for (const btn of btns) {
          const text = (btn.textContent || "").replace(/\s/g, "").trim();
          if (text === "确定" || text === "确认" || text === "提交") {
            btn.click();
            return true;
          }
        }
        return false;
      };
      tryClick();
      setTimeout(() => tryClick(), 800);
      setTimeout(() => tryClick(), 2000);
    },

    async _clickSubmitExam(doc, win) {
      const btn = this._findSubmitBtn(doc);
      if (btn) {
        btn.click();
        await sleep(1000);
        this._confirmSubmitDialog(doc, win);
        return true;
      }

      if (typeof win.submitForm === "function") {
        try {
          win.submitForm(true, true);
          await sleep(1000);
          this._confirmSubmitDialog(doc, win);
          return true;
        } catch {}
      }
      return false;
    },

    async _waitAndSubmitExam(doc) {
      if (!Config.get("autoSubmit")) return;

      const minMs = (Config.get("minSubmitMinutes") || 10) * 60 * 1000;
      const startTime = this._examStartTime || Date.now();
      const remaining = minMs - (Date.now() - startTime);

      if (remaining > 0) {
        const mins = Math.ceil(remaining / 60000);
        log.add(
          `限时提交：需满 ${Config.get("minSubmitMinutes") || 10} 分钟，约 ${mins} 分钟后交卷`,
          "warning",
        );
        await sleep(remaining);
      }

      log.add("时间已到，开始尝试交卷", "info");
      await sleep(2000);

      const win = unsafeWindow || window;
      for (let i = 0; i < 15; i++) {
        if (await this._clickSubmitExam(document, win)) {
          log.add("已点击右上角交卷，请确认弹窗", "success");
          GM_setValue("studystar_exam_start", null);
          return;
        }
        await sleep(2000);
      }
      log.add("未找到交卷按钮，请手动交卷", "warning");
    },

    async _handleQuestionPage(mode) {
      const pageName = mode === "ks" ? "考试" : "作业";
      log.add(`进入${pageName}页面，开始答题`, "info");
      await sleep(3000);
      FontDecrypt.decrypt(document);
      if (!Config.get("autoAnswer")) return;

      let round = 0;
      let questionIndex = 0;
      let examFinished = false;
      while (true) {
        const questions = this._parseQuestions(document, mode);
        if (questions.length === 0) {
          if (round === 0) log.add("未解析到题目", "warning");
          break;
        }
        await AnswerEngine.processQuestions(
          questions,
          document,
          unsafeWindow,
          questionIndex,
        );
        if (questions.some(q => q.needsReview)) {
          log.add("有多选题未完整勾选，请手动核对，本轮暂停翻页和交卷", "warning");
          return;
        }
        questionIndex += questions.length;
        round++;

        if (!Config.get("autoNextQuestion")) break;

        const isLast = mode === "ks" && this._isLastQuestion(document);
        const nextBtn = this._getNextQuestionBtn(document);
        if (!nextBtn) {
          if (isLast) examFinished = true;
          log.add(
            mode === "ks" && isLast
              ? "最后一题已完成"
              : "已到最后一题，答题结束",
            "success",
          );
          break;
        }

        log.add(isLast ? "最后一题，点击下一步" : "自动前往下一题", "info");
        await sleep(1000);
        nextBtn.click();
        await sleep(isLast ? 2500 : 1500);

        if (isLast) {
          examFinished = true;
          break;
        }
      }

      if (mode === "ks" && examFinished && !this._isExamPreviewPage()) {
        await this._waitAndSubmitExam(document);
      }
    },

    async _handleWork() {
      await this._handleQuestionPage("zy");
    },

    async _handleExam() {
      if (!GM_getValue("studystar_exam_start")) {
        GM_setValue("studystar_exam_start", Date.now());
      }
      this._examStartTime = GM_getValue("studystar_exam_start");
      await this._handleQuestionPage("ks");
    },

    async _handleExamPreview() {
      log.add("进入考试预览页，准备交卷", "info");
      this._examStartTime = GM_getValue("studystar_exam_start") || Date.now();
      await sleep(2000);
      FontDecrypt.decrypt(document);
      await this._waitAndSubmitExam(document);
    },

    _parseQuestions(doc, mode) {
      const questions = [];
      let elements;

      if (mode === "zj") {
        elements = doc.querySelectorAll(".TiMu");
      } else {
        elements = doc.querySelectorAll(".questionLi");
      }

      if (!elements || elements.length === 0) {
        // 尝试通用选择器
        elements = doc.querySelectorAll(
          '.TiMu, .questionLi, [class*="question"]',
        );
      }

      elements.forEach((el) => {
        try {
          let title = "";
          let typeText = "";
          const options = {};
          const optionTexts = [];

          if (mode === "zj") {
            // 章节测验
            const titleEl = el.querySelector(".fontLabel, .Zy_TItle .clearfix");
            title = removeHtml(titleEl ? titleEl.innerHTML : "");
            const typeEl = el.querySelector(
              ".newZy_TItle, .Zy_TItle div:first-child",
            );
            typeText = removeHtml(typeEl ? typeEl.innerHTML : "").replace(
              /[\[\]【】]/g,
              "",
            );

            const optEls = el.querySelectorAll(
              '[class*="before-after"], ul li',
            );
            optEls.forEach((opt) => {
              const textEl = opt.querySelector(".fl.after, .after") || opt;
              const text = removeHtml(textEl.innerHTML || "");
              if (text) {
                options[text] = opt;
                optionTexts.push(text);
              }
            });
          } else {
            // 作业/考试
            const h3 = el.querySelector("h3");
            if (h3) {
              const colorShallow = el.querySelector(".colorShallow");
              const colorShallowHtml = colorShallow
                ? colorShallow.outerHTML
                : "";
              title = removeHtml(
                h3.innerHTML.split(colorShallowHtml)[1] || h3.innerHTML,
              );
            }
            if (mode === "zy") {
              typeText = el.getAttribute("typename") || "";
            } else {
              const colorShallow = el.querySelector(".colorShallow");
              typeText = removeHtml(colorShallow ? colorShallow.innerHTML : "");
            }

            const optEls = el.querySelectorAll(".answerBg");
            optEls.forEach((opt) => {
              const textEl = opt.querySelector(".answer_p");
              const text = removeHtml(textEl ? textEl.innerHTML : "");
              if (text) {
                options[text] = opt;
                optionTexts.push(text);
              }
            });
          }

          title = cleanTitle(title);
          if (!typeText || !/单选|多选|判断|填空|多项选择/.test(typeText)) {
            const heading = el.querySelector("h3, .question-type, .subject_type")?.textContent || "";
            if (/^.{0,16}[（(【\[]?\s*(多选题|多项选择题|X型题)/i.test(heading.trim())) typeText = "多选题";
          }
          typeText = typeText.replace(/[\[\]【】\s]/g, "").trim();

          let qType = "999";
          if (mode === "zj") {
            qType = resolveChaoxingQuestionType(el, typeText, optionTexts);
          } else {
            qType = resolveChaoxingQuestionType(el, typeText, optionTexts);
          }

          if (title) {
            questions.push({
              element: el,
              type: qType,
              title,
              options,
              optionTexts,
              answer: "",
              context: mode,
            });
          }
        } catch {}
      });

      log.add(
        `解析到 ${questions.length} 道题目`,
        questions.length > 0 ? "success" : "warning",
      );
      return questions;
    },
  };

  // ═══════════════════════════════════════════════════════
  // 知到智慧树适配器
  // ═══════════════════════════════════════════════════════

  const ZhihuishuAdapter = {
    name: "知到智慧树",

    match() {
      return location.hostname.includes("zhihuishu.com");
    },

    init() {
      log.add("检测到知到智慧树平台", "success");

      // 防检测
      try {
        document.hasFocus = () => true;
      } catch {}

      if (
        location.href.includes("onlineexamh5new") ||
        location.href.includes("exam")
      ) {
        this._handleExam();
      } else if (
        location.href.includes("videoStudy") ||
        location.href.includes("aidedteaching")
      ) {
        this._handleVideo();
      } else {
        log.add("当前页面：课程列表/其他页面", "info");
      }

      VideoController.startRateControl();
    },

    async _handleVideo() {
      log.add("进入视频学习页面", "info");
      await sleep(3000);

      const checkVideo = setInterval(async () => {
        const video = document.querySelector("video");
        if (video && video.src) {
          clearInterval(checkVideo);
          if (Config.get("autoPlay")) {
            log.add("发现视频，正在播放", "info");
            await VideoController.watchMedia(video);
            log.add("视频播放完成", "success");
            // 尝试点击下一节
            const nextBtn = document.querySelector(
              '.next-btn, .nextBtn, [class*="next"]',
            );
            if (nextBtn && Config.get("autoNext")) {
              nextBtn.click();
              log.add("已跳转到下一节", "info");
            }
          }
        }
      }, 3000);
    },

    async _handleExam() {
      log.add("进入考试/答题页面", "info");
      await sleep(5000);

      // 解除复制限制
      try {
        document.onselectstart = null;
        document.oncontextmenu = null;
        document.oncopy = null;
        document.oncut = null;
        document.onpaste = null;
      } catch {}

      if (Config.get("autoAnswer")) {
        const questions = this._parseQuestions();
        if (questions.length > 0) {
          await AnswerEngine.processQuestions(
            questions,
            document,
            unsafeWindow,
          );
        }
      }
    },

    _parseQuestions() {
      const questions = [];
      const elements = document.querySelectorAll(
        ".examPaper_subject, .subject_stem, .exam-question-item",
      );

      elements.forEach((el) => {
        try {
          const titleEl = el.querySelector(
            ".subject_describe, .exam-title, h3, .stem_title",
          );
          if (!titleEl) return;
          const title = cleanTitle(
            removeHtml(titleEl.innerHTML || titleEl.textContent || ""),
          );
          if (!title) return;

          const options = {};
          const optionTexts = [];
          const optEls = el.querySelectorAll(
            ".subject_node li, .exam-option, .option-item",
          );
          optEls.forEach((opt) => {
            const text = removeHtml(opt.textContent || "");
            if (text) {
              options[text] = opt;
              optionTexts.push(text);
            }
          });

          // 判断题目类型
          let type = "999";
          const typeEl = el.querySelector(".subject_type, .question-type");
          if (typeEl) {
            const typeText = typeEl.textContent || "";
            for (const [key, val] of Object.entries(QuestionType)) {
              if (typeText.includes(key)) {
                type = val;
                break;
              }
            }
          } else {
            // 推断类型
            if (
              optionTexts.length === 2 &&
              optionTexts.some((t) => /^[对错是否]$/.test(t))
            ) {
              type = "3";
            } else if (optionTexts.length > 0) {
              type = el.querySelector('input[type="checkbox"], [role="checkbox"]') || optionTexts.length > 4 ? "1" : "0";
            } else {
              type = "2";
            }
          }

          if (el.querySelector('input[type="checkbox"], [role="checkbox"]') ||
              /多选|多项选择|X型题/i.test(typeEl?.textContent || "")) type = "1";
          questions.push({
            element: el,
            type,
            title,
            options,
            optionTexts,
            answer: "",
            context: "zhs",
          });
        } catch {}
      });

      log.add(
        `解析到 ${questions.length} 道题目`,
        questions.length > 0 ? "success" : "warning",
      );
      return questions;
    },
  };

  // ═══════════════════════════════════════════════════════
  // 职教云适配器
  // ═══════════════════════════════════════════════════════

  const IcveAdapter = {
    name: "职教云/智慧职教",

    match() {
      return location.hostname.includes("icve.com.cn");
    },

    init() {
      log.add("检测到职教云/智慧职教平台", "success");
      try {
        document.hasFocus = () => true;
      } catch {}
      VideoController.startRateControl();

      // 视频自动播放
      if (Config.get("autoPlay")) {
        const checkVideo = setInterval(() => {
          const video = document.querySelector("video");
          if (video && video.src) {
            clearInterval(checkVideo);
            log.add("发现视频，正在播放", "info");
            VideoController.autoPlay(video);
          }
        }, 3000);
      }
    },
  };

  // ═══════════════════════════════════════════════════════
  // 中国大学MOOC适配器
  // ═══════════════════════════════════════════════════════

  const MoocAdapter = {
    name: "中国大学MOOC",

    match() {
      return location.hostname.includes("icourse163.org");
    },

    init() {
      log.add("检测到中国大学MOOC平台", "success");
      try {
        document.hasFocus = () => true;
      } catch {}
      VideoController.startRateControl();

      if (Config.get("autoPlay")) {
        const checkVideo = setInterval(() => {
          const video = document.querySelector("video");
          if (video && video.src) {
            clearInterval(checkVideo);
            log.add("发现视频，正在播放", "info");
            VideoController.autoPlay(video);
          }
        }, 3000);
      }
    },
  };

  // ═══════════════════════════════════════════════════════
  // 弘成教育 / ChinaEdu 适配器
  // ═══════════════════════════════════════════════════════

  const ChinaEduAdapter = {
    name: "弘成教育",
    _isRunning: false,
    _waitingSync: false,

    match() {
      return (
        location.hostname.includes("chinaedu.net") ||
        location.hostname.includes("sccchina.net")
      );
    },

    init() {
      const isSccchina = location.hostname.includes("sccchina.net");
      const isChinaedu = location.hostname.includes("chinaedu.net");

      if (isSccchina) {
        // 运行在 sccchina.net 的 iframe 内部 —— 这里有视频和课程目录
        log.add("检测到弘成教育课程播放页面", "success");
        this._handleCoursePage();
      } else if (isChinaedu) {
        // 运行在 chinaedu.net 主页面 —— 只是一个 iframe 外壳
        log.add("检测到弘成教育主站，课程在 iframe 中加载", "info");
        log.add("脚本将在 iframe 内自动运行", "info");
      }

      VideoController.startRateControl();
    },

    async _handleCoursePage() {
      log.add("正在等待页面加载...", "info");
      await sleep(3000);

      // 防检测 - 全面防止切窗暂停
      try {
        const win = unsafeWindow || window;

        // 1. 伪装页面始终可见
        Object.defineProperty(document, "hidden", {
          get: () => false,
          configurable: true,
        });
        Object.defineProperty(document, "visibilityState", {
          get: () => "visible",
          configurable: true,
        });
        document.hasFocus = () => true;

        // 2. 拦截 visibilitychange 事件 —— 平台用这个检测切窗
        document.addEventListener(
          "visibilitychange",
          (e) => {
            e.stopImmediatePropagation();
            e.stopPropagation();
          },
          true,
        );

        // 3. 拦截 blur/focus 事件 —— 防止 window 失焦暂停
        win.addEventListener(
          "blur",
          (e) => {
            e.stopImmediatePropagation();
          },
          true,
        );
        win.addEventListener(
          "focus",
          (e) => {
            e.stopImmediatePropagation();
          },
          true,
        );

        // 4. 拦截 pagehide 事件
        win.addEventListener(
          "pagehide",
          (e) => {
            e.stopImmediatePropagation();
          },
          true,
        );

        // 5. 劫持 addEventListener，阻止平台注册 visibilitychange/blur 监听
        const origAddEventListener = EventTarget.prototype.addEventListener;
        EventTarget.prototype.addEventListener = function (
          type,
          listener,
          options,
        ) {
          if (
            type === "visibilitychange" ||
            type === "webkitvisibilitychange"
          ) {
            // 替换为空函数，平台的监听器不会生效
            return origAddEventListener.call(this, type, () => {}, options);
          }
          return origAddEventListener.call(this, type, listener, options);
        };

        log.add("切窗防护已启用：切换窗口后视频将继续播放", "success");
      } catch (e) {
        log.add("切窗防护部分失败: " + e.message, "warning");
      }

      // 查找视频并自动播放
      this._startVideoWatch();

      // 监听 URL/页面变化 (SPA)
      let lastUrl = location.href;
      setInterval(() => {
        if (location.href !== lastUrl) {
          lastUrl = location.href;
          // 如果正在等待进度同步，不要打断
          if (this._waitingSync) {
            log.add("页面已切换，但正在等待进度同步，暂不重新检测", "info");
            return;
          }
          log.add("页面切换，重新检测视频...", "info");
          this._isRunning = false;
          setTimeout(() => this._startVideoWatch(), 3000);
        }
      }, 2000);
    },

    // 获取 Video.js 播放器实例
    _getVjsPlayer(video) {
      try {
        // 方式1: 通过 video 元素 ID 获取 videojs 实例
        const win = unsafeWindow || window;
        if (win.videojs) {
          // 尝试通过 ID 获取
          const id = video.id || "";
          const playerId = id.replace("_html5_api", "");
          if (playerId && win.videojs.getPlayer) {
            const p = win.videojs.getPlayer(playerId);
            if (p) return p;
          }
          if (playerId && win.videojs.players) {
            const p = win.videojs.players[playerId];
            if (p) return p;
          }
          // 尝试获取所有播放器
          if (win.videojs.getAllPlayers) {
            const all = win.videojs.getAllPlayers();
            if (all && all.length > 0) return all[0];
          }
          // 直接用 videojs(id)
          try {
            if (playerId) return win.videojs(playerId);
          } catch {}
        }
        // 方式2: 通过 DOM 属性
        if (video.player) return video.player;
        const parent = video.closest('[class*="video-js"]');
        if (parent && parent.player) return parent.player;
      } catch {}
      return null;
    },

    // 强制设置倍速 - 同时通过 Video.js API 和原生属性
    _forceRate(video, rate) {
      // 原生方式
      try {
        video.playbackRate = rate;
      } catch {}
      // Video.js API 方式
      const player = this._getVjsPlayer(video);
      if (player) {
        try {
          player.playbackRate(rate);
        } catch {}
        try {
          player.tech_.setPlaybackRate(rate);
        } catch {}
      }
      // 通过 unsafeWindow 直接操作
      try {
        const win = unsafeWindow || window;
        const allVideos = win.document.querySelectorAll("video");
        allVideos.forEach((v) => {
          v.playbackRate = rate;
        });
      } catch {}
      // 劫持 playbackRate 属性，防止被重置
      try {
        Object.defineProperty(video, "playbackRate", {
          get: () => rate,
          set: () => {},
          configurable: true,
        });
      } catch {}
    },

    _startVideoWatch() {
      if (this._isRunning) return;
      this._isRunning = true;

      const findVideo = setInterval(async () => {
        // Video.js 播放器的视频元素
        const video =
          document.querySelector("video.vjs-tech") ||
          document.querySelector('video[id*="vjs_video"]') ||
          document.querySelector("video");

        if (video && video.src) {
          clearInterval(findVideo);
          log.add(`发现视频: ${video.src.substring(0, 60)}...`, "success");

          // 设置倍速 - 使用强制方式
          const rate = Config.get("playbackRate");
          if (rate !== 1) {
            await sleep(500);
            this._forceRate(video, rate);
            log.add(`视频倍速已强制设为 ${rate}x`, "info");
          }

          if (Config.get("autoPlay")) {
            // 静音并播放
            if (Config.get("autoMute")) video.muted = true;

            // 尝试点击 Video.js 的大播放按钮
            const bigPlayBtn = document.querySelector(".vjs-big-play-button");
            if (bigPlayBtn && video.paused) {
              bigPlayBtn.click();
              log.add("已点击播放按钮", "info");
              await sleep(1000);
            }

            // 如果还没播放，直接调用 play
            if (video.paused) {
              try {
                await video.play();
              } catch {
                log.add(
                  "自动播放被阻止，请手动点击页面后脚本会自动继续",
                  "warning",
                );
              }
            }

            // 再次强制倍速（play 之后可能被重置）
            await sleep(500);
            if (rate !== 1) this._forceRate(video, rate);

            log.add("视频正在播放...", "success");

            // 防暂停：被暂停时自动恢复
            const pauseHandler = async () => {
              if (!video.ended && Config.get("autoPlay")) {
                await sleep(1500);
                if (!video.ended && video.paused) {
                  try {
                    await video.play();
                  } catch {}
                  log.add("检测到暂停，已自动恢复播放", "info");
                }
              }
            };
            video.addEventListener("pause", pauseHandler);

            // 持续强制倍速 + 快结束时降速保进度
            let hasSlowedDown = false;
            const rateInterval = setInterval(() => {
              if (!video.duration) return;
              const remaining = video.duration - video.currentTime;
              const r = Config.get("playbackRate");

              // 剩余 60 秒时降到 1x，让平台进度上报追上
              if (remaining <= 60 && remaining > 0 && r > 1 && !hasSlowedDown) {
                hasSlowedDown = true;
                this._waitingSync = true;
                try {
                  delete video.playbackRate;
                } catch {}
                video.playbackRate = 1;
                const player = this._getVjsPlayer(video);
                if (player)
                  try {
                    player.playbackRate(1);
                  } catch {}
                log.add(
                  `剩余 ${Math.round(remaining)}s，已降速到 1x 确保进度完整记录`,
                  "warning",
                );
                return;
              }

              // 降速阶段：持续保持 1x
              if (hasSlowedDown) {
                try {
                  const realRate = Object.getOwnPropertyDescriptor(
                    HTMLMediaElement.prototype,
                    "playbackRate",
                  ).get.call(video);
                  if (realRate !== 1) {
                    try {
                      delete video.playbackRate;
                    } catch {}
                    video.playbackRate = 1;
                  }
                } catch {}
                return;
              }

              // 正常倍速阶段
              if (r !== 1) {
                const realRate = Object.getOwnPropertyDescriptor(
                  HTMLMediaElement.prototype,
                  "playbackRate",
                ).get.call(video);
                if (realRate !== r) {
                  try {
                    delete video.playbackRate;
                    video.playbackRate = r;
                  } catch {}
                  const player = this._getVjsPlayer(video);
                  if (player)
                    try {
                      player.playbackRate(r);
                    } catch {}
                  try {
                    Object.defineProperty(video, "playbackRate", {
                      get: () => r,
                      set: () => {},
                      configurable: true,
                    });
                  } catch {}
                }
              }
            }, 1000);

            // 监听进度
            let lastProgress = 0;
            const progressInterval = setInterval(() => {
              if (video.duration > 0) {
                const pct = Math.round(
                  (video.currentTime / video.duration) * 100,
                );
                if (pct >= lastProgress + 20) {
                  lastProgress = pct;
                  log.add(`播放进度: ${pct}%`, "info");
                }
              }
            }, 5000);

            // 清理函数
            const cleanup = () => {
              clearInterval(rateInterval);
              clearInterval(progressInterval);
              video.removeEventListener("pause", pauseHandler);
              try {
                delete video.playbackRate;
              } catch {}
            };

            // 播放结束：等平台同步进度后再跳转
            video.addEventListener("ended", async () => {
              cleanup();
              this._waitingSync = true;
              log.add("视频播放完毕，等待 20 秒让平台同步进度...", "info");
              await sleep(20000);
              this._waitingSync = false;
              this._isRunning = false;
              log.add("进度同步完成!", "success");

              if (Config.get("autoNext")) {
                this._goNextChapter();
              }
            });

            // 如果视频已经在结束状态
            if (video.ended) {
              cleanup();
              log.add("当前视频已播放完成", "success");
              this._isRunning = false;
              if (Config.get("autoNext")) {
                this._goNextChapter();
              }
            }
          }
        }
      }, 2000);

      // 30秒后如果还没找到视频就停止查找
      setTimeout(() => {
        clearInterval(findVideo);
        if (this._isRunning) {
          this._isRunning = false;
        }
      }, 30000);
    },

    async _goNextChapter() {
      await sleep(2000);
      log.add("正在查找下一章节...", "info");

      // 尝试多种方式查找下一章节按钮或列表项
      // 方式1: 查找课程目录中的 "未开始" 项
      const allItems = document.querySelectorAll(
        '[class*="chapter"], [class*="lesson"], [class*="item"], [class*="section"]',
      );
      let foundNext = false;

      for (const item of allItems) {
        const text = item.textContent || "";
        if (text.includes("未开始") || text.includes("未完成")) {
          item.click();
          log.add(
            `已跳转到下一章节: ${text.substring(0, 30).trim()}`,
            "success",
          );
          foundNext = true;
          this._isRunning = false;
          await sleep(3000);
          this._startVideoWatch();
          break;
        }
      }

      if (!foundNext) {
        // 方式2: 查找 "下一节" 按钮
        const nextBtns = document.querySelectorAll(
          'button, a, div[class*="next"], span[class*="next"]',
        );
        for (const btn of nextBtns) {
          const text = btn.textContent || "";
          const title = btn.getAttribute("title") || "";
          if (
            text.includes("下一") ||
            title.includes("下一") ||
            text.includes("next")
          ) {
            btn.click();
            log.add("已点击下一节按钮", "success");
            foundNext = true;
            this._isRunning = false;
            await sleep(3000);
            this._startVideoWatch();
            break;
          }
        }
      }

      if (!foundNext) {
        // 方式3: 查找右侧课程列表中当前播放项的下一个兄弟节点
        const activeItem = document.querySelector(
          '[class*="active"], [class*="playing"], [class*="current"]',
        );
        if (activeItem) {
          const next = activeItem.nextElementSibling;
          if (next) {
            next.click();
            log.add("已跳转到下一项", "success");
            this._isRunning = false;
            await sleep(3000);
            this._startVideoWatch();
            return;
          }
        }
        log.add("未找到下一章节，可能已全部完成", "warning");
      }
    },
  };

  // ═══════════════════════════════════════════════════════
  // 通用适配器 (仅视频加速)
  // ═══════════════════════════════════════════════════════

  const GenericAdapter = {
    name: "通用模式",

    match() {
      return true;
    },

    init() {
      log.add("当前页面使用通用模式（仅视频倍速）", "info");
      VideoController.startRateControl();
    },
  };

  // ═══════════════════════════════════════════════════════
  // UI 悬浮面板 (Shadow DOM)
  // ═══════════════════════════════════════════════════════

  function bindPractice(root) {
    const field = name => root.getElementById("practice-" + name);
    const out = field("result"), actions = [...root.querySelectorAll("[data-practice]")];
    const normalize = v => String(v).normalize("NFKC").replace(/[\s。?！!、,，:：“”"'()]/gu,"");
    const brief = v => v.replace(/[。?？\s]*(?:[（(]\s*[）)])?[。?？\s]*$/u,"").trim();
    function display(kind, response, title, options) {
      const data = response.data;
      if (kind === "hai") {
        if (+response.code !== 200) return /付费|购买/.test(response.msg || "") ?
          "该题需付费卡密，未取得答案。" : "查询失败，请检查卡密或额度。";
        return display("old",{code:1,data:[data?.answer].flat().filter(Boolean).join("#")},title,options)
          .replace("icodef","题库海");
      }
      if (kind === "hive" || kind === "meto") {
        const rows = kind === "hive" ? data?.list : response.results;
        if (!Array.isArray(rows)) return "未获得题目列表，请核对授权或共享额度。";
        const hits = rows.filter(row => normalize(row.question || row.text || "") === normalize(title));
        if (!hits.length) return rows.length ? "仅有相似题，已排除。" : "未命中";
        if (hits.length !== 1) return "存在同题干的多个结果，请核对选项。";
        const row = hits[0];
        if (row.hideAnswer) return "服务未开放此条内容。";
        let a = row.answer;
        if (kind === "meto" && typeof a === "string") {try {a=JSON.parse(a)} catch {}}
        if (kind === "hive" && /^[A-Z](?:[,，][A-Z])*$/i.test(String(a))) {
          const bank = String(row.answer_options || "").split(/[,，]\s*(?=[A-Z][.、])/i);
          if (!options.length || bank.length !== options.length || !bank.every((v,i)=>
            normalize(v.replace(/^[A-Z][.、]\s*/i,"")) === normalize(options[i])))
            return "题库仅返回字母，选项顺序未核实，已排除。";
          a = a.toUpperCase().split(/[,，]/).map(c=>options[c.charCodeAt(0)-65]);
          if (a.some(x=>!x)) return "选项超出范围。";
        }
        return display("free",{code:200,data:{question:row.question || row.text,
          answer:Array.isArray(a)?a.join("#"):a}},title,options);
      }
      if (kind === "free" && +response.code === 201 && !data) return "未命中";
      if (kind === "free" && +response.code !== 200) return "全能搜题无可用结果，状态码 " + response.code;
      if (kind === "old" && /流控|限流|并发/.test(response.msg || "")) return "请求被限流，请稍后再试。";
      if (kind === "old" && /未搜索到|未找到/.test(response.msg || "")) return "未命中";
      if (kind === "old" && +response.code !== 1) return "icodef 查询失败，状态码 " + response.code;
      const original = kind === "free" ? data?.content || data?.question : "";
      const answer = kind === "free" ? data?.answer : data;
      if (kind === "free" && (!original || normalize(original) !== normalize(title)))
        return "题干不一致，已排除。返回题干：" + String(original || "缺失").slice(0,130);
      if (typeof answer !== "string" || !answer.trim() || /未找到|暂无答案|未搜索到/.test(answer)) return "未命中";
      const parts = answer.split("#").map(v=>v.trim()).filter(Boolean);
      if (!parts.length) return "未命中";
      if (options.length && !parts.every(p => options.filter(o=>normalize(o)===normalize(p)).length===1))
        return "返回内容无法与选项逐一对应，已排除。";
      if (!options.length && /下列|以下|表述中/.test(title)) return "通用题干，请补充完整选项再核对。";
      return (original ? "返回题干：" + original : "icodef 未返回原题，需自行核对") +
        "\n参考内容：" + parts.join(" / ").slice(0,1600);
    }
    for (const button of actions) button.addEventListener("click", event => {
      if (!event.isTrusted || button.disabled) return;
      const kind = button.dataset.practice;
      const [title,...options] = field("query").value.trim().split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
      const q = brief(title || "");
      if (q.length < 2 || q.length > 800 || options.join("").length > 4000) {
        out.textContent = "请检查题干和选项长度。"; return;
      }
      const post = (url,body) => ({url,method:"POST",headers:{"Content-Type":"application/json"},data:JSON.stringify(body)});
      if (kind === "meto" && (!field("pool").value.trim() || !field("meto").value.trim())) {
        out.textContent="需要 MeTo 提供的 poolId 和 token。";return;
      }
      const request = kind === "hive" ? {
        url:"https://www.hive-net.cn/backend/course/search?token=free&question="+encodeURIComponent(q),method:"GET"
      } : kind === "hai" ? post("https://api.tikuhai.com/search",{
        question:title,options,type:1,key:field("hai").value.trim()
      }) : kind === "meto" ? post("https://m.metst.cn/tiku/api/v1/queryProblems",{
        poolId:field("pool").value.trim(),token:field("meto").value.trim(),
        querry:{operator:"contains",argument1:"problemText",argument2:q}
      }) : kind === "free" ? {
        url: "https://study.jszkk.com/api/open/seek?q="+encodeURIComponent(q),
        method:"GET", headers:{"Content-Type":"application/json; charset=utf-8"}
      } : {
        url:"https://cx.icodef.com/wyn-nb?v=4", method:"POST",
        headers:{"Content-Type":"application/x-www-form-urlencoded"},data:"question="+encodeURIComponent(q)
      };
      actions.forEach(b=>b.disabled=true);
      out.textContent="正在查询…";
      function finish(text) {
        actions.forEach(b=>b.disabled=false);
        out.textContent=button.textContent+" · "+title.slice(0,48)+"\n"+text;
      }
      try {
        GM_xmlhttpRequest({...request,anonymous:true,redirect:"error",timeout:15000,
          onload(r) {
            if (r.status===401 || r.status===403) return finish("授权失败，请检查接口凭据。");
            if (r.status!==200) return finish("HTTP "+r.status+"，未取得有效结果。");
            try { finish(display(kind, JSON.parse(r.responseText),title,options)); }
            catch {finish("响应格式异常。");}
          },
          onerror:()=>finish("网络错误，请检查连接授权。"),
          onabort:()=>finish("查询已取消。"),ontimeout:()=>finish("请求超时。")
        });
      } catch {finish("未能发送请求。");}
    });
  }

  const UI = {
    _container: null,
    _shadow: null,
    _logContainer: null,
    _questionContainer: null,
    _currentTab: "log",

    init(platformName) {
      this._createPanel(platformName);
      this._bindEvents();

      // 绑定日志输出
      log.onAdd((entry) => this._appendLog(entry));
    },

    _createPanel(platformName) {
      // 防止重复创建
      const existing = document.getElementById("wk-helper-root");
      if (existing) existing.remove();

      const container = document.createElement("div");
      container.id = "wk-helper-root";
      container.style.cssText =
        "position:fixed;z-index:999999;top:0;left:0;width:0;height:0;";
      document.body.appendChild(container);
      this._container = container;

      const shadow = container.attachShadow({ mode: "closed" });
      this._shadow = shadow;

      const x = Config.get("panelX");
      const y = Config.get("panelY");
      const minimized = Config.get("panelMinimized");

      shadow.innerHTML = `
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }

          /* ---- 小圆钮（最小化状态） ---- */
          .fab {
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: 42px; height: 42px;
            border-radius: 50%;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #fff;
            display: ${minimized ? "flex" : "none"};
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 2px 12px rgba(102,126,234,0.5);
            font-size: 18px;
            user-select: none;
            transition: transform 0.2s;
            z-index: 1;
          }
          .fab:hover { transform: scale(1.1); box-shadow: 0 4px 20px rgba(102,126,234,0.6); }
          .fab .status-dot {
            position: absolute; bottom: 2px; right: 2px;
            width: 10px; height: 10px; border-radius: 50%;
            background: #4ade80; border: 2px solid #fff;
          }

          /* ---- 展开面板 ---- */
          .panel {
            position: fixed;
            left: ${x}px;
            top: ${y}px;
            width: 280px;
            background: rgba(255,255,255,0.95);
            backdrop-filter: blur(12px);
            -webkit-backdrop-filter: blur(12px);
            border-radius: 12px;
            box-shadow: 0 4px 24px rgba(0,0,0,0.12);
            overflow: hidden;
            user-select: none;
            display: ${minimized ? "none" : "block"};
            z-index: 1;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: #fff;
            padding: 7px 10px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: move;
            font-size: 13px;
            font-weight: 600;
          }
          .header-left { display: flex; align-items: center; gap: 6px; }
          .header-btns { display: flex; gap: 4px; }
          .header-btns button {
            background: rgba(255,255,255,0.2);
            border: none; color: #fff;
            width: 22px; height: 22px;
            border-radius: 4px; cursor: pointer;
            font-size: 12px; line-height: 22px; text-align: center;
          }
          .header-btns button:hover { background: rgba(255,255,255,0.35); }
          .platform-badge {
            background: rgba(255,255,255,0.2);
            padding: 1px 6px; border-radius: 8px;
            font-size: 10px; font-weight: 400;
          }
          .tabs {
            display: flex;
            border-bottom: 1px solid #eee;
            background: rgba(250,250,250,0.9);
          }
          .tab {
            flex: 1; padding: 5px 0; text-align: center;
            cursor: pointer; font-size: 11px; color: #888;
            border-bottom: 2px solid transparent; transition: all 0.2s;
          }
          .tab.active { color: #667eea; border-bottom-color: #667eea; font-weight: 600; }
          .tab:hover { background: rgba(0,0,0,0.03); }
          .tab-content { display: none; padding: 6px 10px; max-height: 200px; overflow-y: auto; }
          .tab-content.active { display: block; }
          .log-item { font-size: 11px; padding: 2px 0; border-bottom: 1px solid #f5f5f5; display: flex; gap: 4px; line-height: 1.4; }
          .log-time { color: #bbb; white-space: nowrap; font-size: 10px; }
          .log-msg { word-break: break-all; }
          .log-msg.info { color: #555; }
          .log-msg.success { color: #52c41a; }
          .log-msg.warning { color: #fa8c16; }
          .log-msg.error { color: #f5222d; }
          .q-item { font-size: 11px; padding: 4px 0; border-bottom: 1px solid #f0f0f0; }
          .q-title { color: #333; font-weight: 500; margin-bottom: 2px; }
          .q-answer { color: #52c41a; }
          .q-answer.fail { color: #f5222d; }
          .setting-group { margin-bottom: 8px; }
          .setting-group h4 { font-size: 11px; color: #333; margin-bottom: 4px; padding-bottom: 3px; border-bottom: 1px solid #eee; }
          .setting-row {
            display: flex; align-items: center; justify-content: space-between;
            padding: 3px 0; font-size: 12px; color: #555;
          }
          .toggle { position: relative; width: 32px; height: 18px; cursor: pointer; }
          .toggle input { opacity: 0; width: 0; height: 0; }
          .toggle .slider {
            position: absolute; top: 0; left: 0; right: 0; bottom: 0;
            background: #ccc; border-radius: 9px; transition: 0.3s;
          }
          .toggle .slider:before {
            content: ''; position: absolute; height: 14px; width: 14px;
            left: 2px; bottom: 2px; background: #fff; border-radius: 50%; transition: 0.3s;
          }
          .toggle input:checked + .slider { background: #667eea; }
          .toggle input:checked + .slider:before { transform: translateX(14px); }
          select, input[type="number"] {
            padding: 2px 4px; border: 1px solid #d9d9d9; border-radius: 4px;
            font-size: 11px; outline: none; width: 70px;
          }
          select:focus, input:focus { border-color: #667eea; }
          ::-webkit-scrollbar { width: 3px; }
          ::-webkit-scrollbar-thumb { background: #ddd; border-radius: 2px; }
        </style>

        <!-- 最小化：小圆钮 -->
        <div class="fab" id="fab" title="展开StudyStar">
          <span>&#x1F393;</span>
          <div class="status-dot"></div>
        </div>

        <!-- 展开面板 -->
        <div class="panel" id="panel">
          <div class="header" id="header">
            <div class="header-left">
              <span>&#x1F393; StudyStar</span>
              <span class="platform-badge">${platformName}</span>
            </div>
            <div class="header-btns">
              <button id="btn-min" title="收起为小圆钮">&#x2212;</button>
            </div>
          </div>
          <div class="tabs">
            <div class="tab active" data-tab="status">概况</div>
            <div class="tab" data-tab="log">日志</div>
            <div class="tab" data-tab="question">搜题</div>
            <div class="tab" data-tab="practice">练习</div>
            <div class="tab" data-tab="banks">题库</div>
            <div class="tab" data-tab="settings">设置</div>
          </div>
          <div class="tab-content active" id="tc-status" style="display:block;">
            <div style="font-size:11px;color:#555;line-height:1.8;padding:4px 0;">
              <div style="display:flex;justify-content:space-between;"><span>平台</span><span style="color:#667eea;font-weight:600;">${platformName}</span></div>
              <div style="display:flex;justify-content:space-between;"><span>视频状态</span><span id="st-video-val" style="color:#fa8c16;">等待中</span></div>
              <div style="display:flex;justify-content:space-between;"><span>播放进度</span><span id="st-progress-val">--</span></div>
              <div style="display:flex;justify-content:space-between;"><span>当前倍速</span><span id="st-rate-val">${Config.get("playbackRate")}x</span></div>
              <div style="display:flex;justify-content:space-between;"><span>答题状态</span><span id="st-answer-val" style="color:#999;">空闲</span></div>
              <div style="margin-top:6px;padding-top:6px;border-top:1px solid #eee;display:flex;justify-content:space-between;"><span>版本</span><span style="color:#999;">v1.2.2</span></div>
            </div>
          </div>
          <div class="tab-content" id="tc-log" style="display:none;"></div>
          <div class="tab-content" id="tc-question" style="display:none;">
            <div style="color:#999;font-size:11px;text-align:center;padding:12px 0;">等待搜题...</div>
          </div>
          <div class="tab-content" id="tc-practice" style="display:none">
            <style>
              #tc-practice{font-size:12px;line-height:1.6}
              #tc-practice textarea,#tc-practice input {box-sizing:border-box;width:100%;font:inherit;padding:6px;border:1px solid #bccbd1;border-radius:6px;margin:5px 0}
              #tc-practice button {cursor:pointer;background:#17635d;color:white;border:none;border-radius:5px;padding:6px 10px;margin:4px 4px 4px 0}
              #tc-practice button:disabled{opacity:.5}
              #practice-result{white-space:pre-wrap;overflow-wrap:anywhere;background:#edf6f6;padding:8px;color:#143738;margin:6px 0}
            </style>
            <b>大学练习题核对</b> · 首行题干，每行一个选项，不带序号。
            <textarea id="practice-query" rows="5" aria-label="题干和选项" placeholder="输入练习题，请勿粘贴个人信息"></textarea>
            全能、icodef 和蜂巢只发送题干，选项在本地核对。<br>
            <button type="button" data-practice="free">全能搜题</button><button type="button" data-practice="old">icodef</button>
            <button type="button" data-practice="hive">蜂巢免费</button>
            <div id="practice-result" role="status">选择题库开始查询。</div>
            <details><summary>题库海 · 卡密查询可能扣费</summary>
              仅发送题干、选项和卡密。在「题库」页填写卡密。
              <button type="button" data-practice="hai">题库海单选查询</button>
            </details>
            <details><summary>MeTo · 需服务方授权</summary>
              仅使用服务方提供的接口凭据，不填登录密码。查询发送题干。
              <button type="button" data-practice="meto">MeTo 查询</button>
            </details>
          </div>
          <div class="tab-content" id="tc-banks" style="display:none">
            <style>
              #tc-banks{max-height:min(390px,60vh);font-size:12px}
              #tc-banks input[type=password]{width:122px;min-width:0;border:1px solid #ced4e1;border-radius:5px;padding:4px 6px;font-size:12px}
              #tc-banks p{margin:6px 0;color:#596478;font-size:11px;line-height:1.5}
            </style>
            <div class="setting-group">
              <h4>题库管理</h4>
              <p>开关即时生效：开启且凭据齐全的题库会用于自动答题，也可在「练习」页手动查询。密钥仅保存在本机和油猴存储中，输入后移开焦点即保存。</p>
              <div class="setting-row"><span>题库缓存</span><label class="toggle"><input type="checkbox" data-key="enableQuestionCache" ${Config.get("enableQuestionCache") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>icodef题库</span><label class="toggle"><input type="checkbox" data-key="enableApiIcodef" ${Config.get("enableApiIcodef") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>言溪题库</span><label class="toggle"><input type="checkbox" data-key="enableApiEnncy" ${Config.get("enableApiEnncy") ? "checked" : ""}><span class="slider"></span></label></div>
<label class="setting-row"><span>言溪 Token</span><input type="password" autocomplete="off" spellcheck="false" data-key="enncyToken" id="practice-enncyToken" placeholder="未填写"></label>
              <div class="setting-row"><span>ZE题库</span><label class="toggle"><input type="checkbox" data-key="enableApiZaizhexue" ${Config.get("enableApiZaizhexue") ? "checked" : ""}><span class="slider"></span></label></div>
<label class="setting-row"><span>ZE Token</span><input type="password" autocomplete="off" spellcheck="false" data-key="zaizhexueToken" id="practice-zaizhexueToken" placeholder="未填写"></label>
<p>自动查询顺序：icodef → 全能搜题 → 蜂巢 → 言溪 → ZE → 题库海 → MeTo，命中即停。</p></div><div class="setting-group"><h4>扩展题库</h4><p>以下开关同样作用于自动答题与「练习」页。题库海可能扣费；MeTo 需同时填写 poolId 和 Token。</p>
              <div class="setting-row"><span>全能搜题</span><label class="toggle"><input type="checkbox" data-key="practiceFree" ${Config.get("practiceFree") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>蜂巢免费</span><label class="toggle"><input type="checkbox" data-key="practiceHive" ${Config.get("practiceHive") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>题库海 · 可能扣费</span><label class="toggle"><input type="checkbox" data-key="practiceHai" ${Config.get("practiceHai") ? "checked" : ""}><span class="slider"></span></label></div>
<label class="setting-row"><span>题库海卡密</span><input type="password" autocomplete="off" spellcheck="false" data-key="haiToken" id="practice-hai" placeholder="未填写"></label>
              <div class="setting-row"><span>MeTo</span><label class="toggle"><input type="checkbox" data-key="practiceMeto" ${Config.get("practiceMeto") ? "checked" : ""}><span class="slider"></span></label></div>
<label class="setting-row"><span>MeTo poolId</span><input type="password" autocomplete="off" spellcheck="false" data-key="poolToken" id="practice-pool" placeholder="未填写"></label>
<label class="setting-row"><span>MeTo Token</span><input type="password" autocomplete="off" spellcheck="false" data-key="metoToken" id="practice-meto" placeholder="未填写"></label>
</div></div>
          <div class="tab-content" id="tc-settings">
            <div class="setting-group">
              <h4>视频设置</h4>
              <div class="setting-row"><span>自动播放</span><label class="toggle"><input type="checkbox" data-key="autoPlay" ${Config.get("autoPlay") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>自动静音</span><label class="toggle"><input type="checkbox" data-key="autoMute" ${Config.get("autoMute") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>自动下一章</span><label class="toggle"><input type="checkbox" data-key="autoNext" ${Config.get("autoNext") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row">
                <span>播放倍速</span>
                <select data-key="playbackRate">
                  <option value="1" ${Config.get("playbackRate") == 1 ? "selected" : ""}>1x</option>
                  <option value="1.25" ${Config.get("playbackRate") == 1.25 ? "selected" : ""}>1.25x</option>
                  <option value="1.5" ${Config.get("playbackRate") == 1.5 ? "selected" : ""}>1.5x</option>
                  <option value="2" ${Config.get("playbackRate") == 2 ? "selected" : ""}>2x</option>
                  <option value="3" ${Config.get("playbackRate") == 3 ? "selected" : ""}>3x</option>
                  <option value="4" ${Config.get("playbackRate") == 4 ? "selected" : ""}>4x</option>
                </select>
              </div>
            </div>
            <div class="setting-group">
              <h4>答题设置</h4>
              <div class="setting-row"><span>自动答题</span><label class="toggle"><input type="checkbox" data-key="autoAnswer" ${Config.get("autoAnswer") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>自动下一题</span><label class="toggle"><input type="checkbox" data-key="autoNextQuestion" ${Config.get("autoNextQuestion") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>自动交卷</span><label class="toggle"><input type="checkbox" data-key="autoSubmit" ${Config.get("autoSubmit") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>最短交卷(分钟)</span><input type="number" data-key="minSubmitMinutes" value="${Config.get("minSubmitMinutes")}" min="1" max="120" step="1"></div>
              <div class="setting-row"><span>模糊匹配</span><label class="toggle"><input type="checkbox" data-key="useSimilarity" ${Config.get("useSimilarity") ? "checked" : ""}><span class="slider"></span></label></div>
              <div class="setting-row"><span>答题间隔(ms)</span><input type="number" data-key="answerDelay" value="${Config.get("answerDelay")}" min="500" max="10000" step="500"></div>
            </div>
          </div>
        </div>
      `;

      this._logContainer = shadow.getElementById("tc-log");
      this._questionContainer = shadow.getElementById("tc-question");
    },

    _bindEvents() {
      const shadow = this._shadow;
      const panel = shadow.getElementById("panel");
      const fab = shadow.getElementById("fab");
      const header = shadow.getElementById("header");
      const btnMin = shadow.getElementById("btn-min");

      // ---- 拖拽（面板和小圆钮共用逻辑） ----
      let isDragging = false,
        hasMoved = false,
        startX,
        startY,
        elX,
        elY,
        dragTarget;

      const onMouseDown = (e, target) => {
        isDragging = true;
        hasMoved = false;
        dragTarget = target;
        startX = e.clientX;
        startY = e.clientY;
        const rect = target.getBoundingClientRect();
        elX = rect.left;
        elY = rect.top;
        e.preventDefault();
      };

      header.addEventListener("mousedown", (e) => onMouseDown(e, panel));
      fab.addEventListener("mousedown", (e) => onMouseDown(e, fab));

      document.addEventListener("mousemove", (e) => {
        if (!isDragging) return;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved = true;
        const newX = Math.max(0, Math.min(window.innerWidth - 60, elX + dx));
        const newY = Math.max(0, Math.min(window.innerHeight - 50, elY + dy));
        dragTarget.style.left = newX + "px";
        dragTarget.style.top = newY + "px";
      });

      document.addEventListener("mouseup", () => {
        if (isDragging) {
          isDragging = false;
          Config.set("panelX", parseInt(dragTarget.style.left));
          Config.set("panelY", parseInt(dragTarget.style.top));
        }
      });

      // ---- 小圆钮点击展开 ----
      fab.addEventListener("click", () => {
        if (hasMoved) return; // 拖拽结束不触发点击
        fab.style.display = "none";
        panel.style.display = "block";
        panel.style.left = fab.style.left;
        panel.style.top = fab.style.top;
        Config.set("panelMinimized", false);
      });

      // ---- 最小化按钮 -> 收为小圆钮 ----
      btnMin.addEventListener("click", () => {
        panel.style.display = "none";
        fab.style.display = "flex";
        fab.style.left = panel.style.left;
        fab.style.top = panel.style.top;
        Config.set("panelMinimized", true);
      });

      const practiceKeys = {old:"enableApiIcodef",free:"practiceFree",hive:"practiceHive",hai:"practiceHai",meto:"practiceMeto"};
      const syncBanks = () => {
        let available = 0;
        shadow.querySelectorAll("[data-practice]").forEach(button => {
          const show = !!Config.get(practiceKeys[button.dataset.practice]);
          (button.closest("details") || button).hidden = !show;
          if(show) available++;
        });
        shadow.getElementById("practice-result").textContent = available ? "在「题库」页管理开关与密钥。" : "请先到「题库」页开启对应题库。";
      };
      syncBanks();
      bindPractice(shadow);
      // 标签页切换（用 inline style 确保显隐）
      shadow.querySelectorAll(".tab").forEach((tab) => {
        tab.addEventListener("click", () => {
          shadow
            .querySelectorAll(".tab")
            .forEach((t) => t.classList.remove("active"));
          shadow.querySelectorAll(".tab-content").forEach((c) => {
            c.classList.remove("active");
            c.style.display = "none";
          });
          tab.classList.add("active");
          const target = shadow.getElementById("tc-" + tab.dataset.tab);
          target.classList.add("active");
          target.style.display = "block";
        });
      });

      // 设置变更
      shadow.querySelectorAll("[data-key]").forEach((el) => {
        const key = el.dataset.key;
        if (el.type === "password") el.value = String(Config.get(key) || "");
        const handler = () => {
          if (el.type === "checkbox") {
            Config.set(key, el.checked);
            if (Object.values(practiceKeys).includes(key)) syncBanks();
          } else if (el.type === "number") {
            Config.set(key, Number(el.value));
          } else if (key.endsWith("Token")) {
            const token = el.value.trim();
            Config.set(key, token);
            if (token && (key === "enncyToken" || key === "zaizhexueToken")) {
              const toggleKey =
                key === "enncyToken" ? "enableApiEnncy" : "enableApiZaizhexue";
              Config.set(toggleKey, true);
              const toggle = shadow.querySelector(
                `input[data-key="${toggleKey}"]`,
              );
              if (toggle) toggle.checked = true;
            }
          } else {
            const val = Number(el.value) || el.value;
            Config.set(key, val);
            if (key === "playbackRate") {
              VideoController.setRate(Number(el.value));
            }
          }
        };
        el.addEventListener("change", handler);
        if (el.type === "number") el.addEventListener("input", handler);
      });
    },

    // 更新概况页状态
    updateStatus(key, value, color) {
      if (!this._shadow) return;
      const el = this._shadow.getElementById("st-" + key + "-val");
      if (el) {
        el.textContent = value;
        if (color) el.style.color = color;
      }
    },

    _appendLog(entry) {
      if (!this._logContainer) return;
      const div = document.createElement("div");
      div.className = "log-item";
      div.innerHTML = `<span class="log-time">${entry.time}</span><span class="log-msg ${entry.type}">${entry.msg}</span>`;
      this._logContainer.appendChild(div);
      this._logContainer.scrollTop = this._logContainer.scrollHeight;
      while (this._logContainer.children.length > 100) {
        this._logContainer.removeChild(this._logContainer.firstChild);
      }

      // 自动更新概况页
      const msg = entry.msg;
      if (msg.includes("正在播放"))
        this.updateStatus("video", "播放中", "#52c41a");
      else if (msg.includes("播放完"))
        this.updateStatus("video", "已完成", "#52c41a");
      else if (msg.includes("已降速"))
        this.updateStatus("video", "降速同步中", "#fa8c16");
      else if (msg.includes("等待"))
        this.updateStatus("video", "同步进度...", "#fa8c16");
      if (msg.includes("播放进度"))
        this.updateStatus("progress", msg.split("播放进度: ")[1] || "--");
      if (msg.includes("倍速已")) {
        const m = msg.match(/(\d+(\.\d+)?)x/);
        if (m) this.updateStatus("rate", m[1] + "x");
      }
      if (msg.includes("降速到 1x")) this.updateStatus("rate", "1x (同步进度)");
      if (msg.includes("开始答题") || msg.includes("正在搜索"))
        this.updateStatus("answer", "答题中...", "#667eea");
      if (msg.includes("答题完成"))
        this.updateStatus(
          "answer",
          msg.substring(msg.indexOf(":") + 2),
          "#52c41a",
        );
    },

    updateQuestion(q, index) {
      if (!this._questionContainer) return;
      // 首次清空提示
      if (index === 0) this._questionContainer.innerHTML = "";

      const div = document.createElement("div");
      div.className = "q-item";
      const hasAnswer = q.answer && q.answer !== "未找到答案";
      div.innerHTML = `
        <div class="q-title">${index + 1}. ${q.title.substring(0, 80)}</div>
        <div class="q-answer ${hasAnswer ? "" : "fail"}">${hasAnswer ? q.answer.substring(0, 100) : "未找到答案"}</div>
      `;
      this._questionContainer.appendChild(div);
      this._questionContainer.scrollTop = this._questionContainer.scrollHeight;
    },
  };

  // ═══════════════════════════════════════════════════════
  // 主入口
  // ═══════════════════════════════════════════════════════

  const adapters = [
    ChaoxingAdapter,
    ZhihuishuAdapter,
    IcveAdapter,
    MoocAdapter,
    ChinaEduAdapter,
    GenericAdapter,
  ];

  function main() {
    // 等待页面加载
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", start);
    } else {
      start();
    }
  }

  function start() {
    // 全局防重：同一个 window 只运行一次
    const win = unsafeWindow || window;
    if (win.__studystar_loaded__) return;
    win.__studystar_loaded__ = true;

    // 检测平台
    let adapter = null;
    for (const a of adapters) {
      if (a !== GenericAdapter && a.match()) {
        adapter = a;
        break;
      }
    }
    if (!adapter) adapter = GenericAdapter;

    const isInIframe = window !== window.top;
    const isChinaEduOuter = location.hostname.includes("chinaedu.net");
    const isChinaEduInner = location.hostname.includes("sccchina.net");

    // chinaedu.net 主站只是 iframe 外壳，不创建面板也不执行功能
    if (isChinaEduOuter) {
      return;
    }

    // 在 iframe 里只运行功能，不创建 UI（防止重复面板）
    // 例外：弘成教育的 sccchina.net iframe 需要面板
    if (isInIframe && !isChinaEduInner) {
      adapter.init();
      return;
    }

    // 主页面：创建 UI + 运行功能
    UI.init(adapter.name);

    log.add(`StudyStar v${GM_info.script.version} 已启动`, "success");
    log.add(`当前平台: ${adapter.name}`, "info");

    adapter.init();
  }

  main();
})();
