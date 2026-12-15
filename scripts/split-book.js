#!/usr/bin/env node
/**
 * 长文本按“卷 / 章”拆分脚本
 *
 * 用法：
 *   node scripts/split-book.js <txt路径> <书目id> [--title="书名"]
 *
 * 例：
 *   node scripts/split-book.js D:\books\republic.txt republic --title="理想国"
 *
 * 输出：
 *   1. assets/books/<书目id>/01.txt、02.txt …（每章一个文件，只含正文）
 *   2. 自动写入 data/book-texts.json 的分章清单
 *
 * 之后访问 read.html?book=<书目id>，阅读页会进入“一次只加载一章”的分章模式，
 * 并提供上一章 / 下一章翻页。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TEXT_DIR = path.join(ROOT, 'assets', 'books');
const MANIFEST = path.join(ROOT, 'data', 'book-texts.json');

function usage(message) {
  if (message) console.error('错误：' + message + '\n');
  console.log('用法：node scripts/split-book.js <txt路径> <书目id> [--title="书名"]');
  console.log('示例：node scripts/split-book.js D:\\books\\republic.txt republic --title="理想国"');
  process.exit(message ? 1 : 0);
}

const args = process.argv.slice(2);
if (args.length < 2) usage('缺少参数');

const input = path.resolve(process.cwd(), args[0]);
const bookId = args[1].trim();
let bookTitle = '';

args.forEach(function (arg) {
  const m = /^--title=(.*)$/.exec(arg);
  if (m) bookTitle = m[1].replace(/^["']|["']$/g, '');
});

if (!/^[a-z0-9][a-z0-9-]*$/i.test(bookId)) usage('书目 id 只能包含字母、数字和短横线，例如 republic');
if (!fs.existsSync(input)) usage('找不到文件：' + input);

/* ---------- 读取与规范化 ---------- */
let raw = fs.readFileSync(input, 'utf8');
raw = raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');

const HEADING = [
  /^第[〇零一二三四五六七八九十百千两0-9]+[卷章节篇部]/,
  /^卷[〇零一二三四五六七八九十百千两0-9]+/,
  /^Chapter\s+[0-9IVXLC]+/i,
  /^##\s+/
];

function headingTitle(line) {
  const text = line.replace(/^##\s+/, '').trim();
  return text.length >= 2 && text.length <= 60 ? text : null;
}

const lines = raw.split('\n');
const sections = [];
let current = null;
let preface = [];

lines.forEach(function (line) {
  const trimmed = line.trim();
  const isHeading = trimmed && HEADING.some(function (re) { return re.test(trimmed); }) && headingTitle(trimmed);

  if (isHeading) {
    if (current) sections.push(current);
    current = { title: headingTitle(trimmed), body: [] };
    return;
  }

  if (current) current.body.push(line);
  else if (trimmed) preface.push(line);
});

if (current) sections.push(current);

// 第一个标题之前的内容作为“前言”
if (preface.length) {
  sections.unshift({ title: '前言', body: preface });
}

// 没有识别到章节：按段落切成固定长度的小块
if (sections.length <= 1) {
  const paragraphs = raw.split(/\n\s*\n/).map(function (p) { return p.trim(); }).filter(Boolean);
  const CHUNK = 12000;
  const chunks = [];
  let buffer = '';
  paragraphs.forEach(function (p) {
    if (buffer && buffer.length + p.length > CHUNK) {
      chunks.push(buffer);
      buffer = '';
    }
    buffer += (buffer ? '\n\n' : '') + p;
  });
  if (buffer) chunks.push(buffer);
  sections.length = 0;
  chunks.forEach(function (chunk, i) {
    sections.push({ title: '第 ' + (i + 1) + ' 部分', body: chunk.split('\n') });
  });
  console.log('未识别到“卷 / 章”标题，已按约 ' + CHUNK + ' 字切分为 ' + sections.length + ' 部分。');
}

/* ---------- 写出章节文件 ---------- */
const outDir = path.join(TEXT_DIR, bookId);
fs.mkdirSync(outDir, { recursive: true });

// 清理旧的拆分文件，避免章节数变化后残留
fs.readdirSync(outDir).forEach(function (name) {
  if (/^\d+\.txt$/.test(name)) fs.unlinkSync(path.join(outDir, name));
});

const chapters = [];
sections.forEach(function (section, index) {
  const body = section.body.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!body) return;
  const no = String(index + 1).padStart(2, '0');
  const file = path.join(outDir, no + '.txt');
  fs.writeFileSync(file, body + '\n', 'utf8');
  chapters.push({
    id: 'ch-' + no,
    title: section.title,
    file: 'assets/books/' + bookId + '/' + no + '.txt'
  });
});

if (!chapters.length) usage('没有提取到任何正文内容');

/* ---------- 更新清单 ---------- */
let manifest = {};
if (fs.existsSync(MANIFEST)) {
  try {
    manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8').replace(/^\uFEFF/, '')) || {};
  } catch (e) {
    console.warn('data/book-texts.json 不是合法 JSON，将重新生成。');
    manifest = {};
  }
}

manifest[bookId] = {
  title: bookTitle || undefined,
  updated: new Date().toISOString().slice(0, 10),
  chapters: chapters
};

fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n', 'utf8');

console.log('完成：' + (bookTitle || bookId) + ' 共拆分 ' + chapters.length + ' 章');
console.log('章节目录：' + path.relative(ROOT, outDir));
console.log('分章清单：' + path.relative(ROOT, MANIFEST));
console.log('打开预览：read.html?book=' + encodeURIComponent(bookId));
