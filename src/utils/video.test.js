import test from 'node:test';
import assert from 'node:assert/strict';
import { getVideoEmbedUrl, getVideoInfo } from './video.js';

test('Google Drive video parsing', () => {
  const fileId = '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms';
  const expectedEmbed = `https://drive.google.com/file/d/${fileId}/preview`;

  const urls = [
    `https://drive.google.com/file/d/${fileId}/view?usp=sharing`,
    `https://drive.google.com/file/d/${fileId}/view`,
    `https://drive.google.com/file/d/${fileId}/preview`,
    `https://drive.google.com/file/d/${fileId}`,
    `https://drive.google.com/open?id=${fileId}`,
    `https://drive.google.com/uc?id=${fileId}`,
    `https://docs.google.com/file/d/${fileId}/edit`,
  ];

  for (const url of urls) {
    assert.equal(getVideoEmbedUrl(url), expectedEmbed, `Failed for ${url}`);
    const info = getVideoInfo(url);
    assert.equal(info?.type, 'drive');
    assert.equal(info?.embedUrl, expectedEmbed);
  }
});

test('YouTube video parsing', () => {
  const videoId = 'dQw4w9WgXcQ';
  const expectedEmbed = `https://www.youtube.com/embed/${videoId}`;

  const urls = [
    `https://www.youtube.com/watch?v=${videoId}`,
    `https://youtube.com/watch?v=${videoId}`,
    `https://youtu.be/${videoId}`,
    `https://www.youtube.com/embed/${videoId}`,
    `https://www.youtube.com/watch?v=${videoId}&t=20s`,
  ];

  for (const url of urls) {
    assert.equal(getVideoEmbedUrl(url), expectedEmbed, `Failed for ${url}`);
    const info = getVideoInfo(url);
    assert.equal(info?.type, 'youtube');
    assert.equal(info?.embedUrl, expectedEmbed);
  }

  // Shorts
  const shortsUrl = `https://youtube.com/shorts/${videoId}?feature=share`;
  assert.equal(getVideoEmbedUrl(shortsUrl), expectedEmbed);
  assert.equal(getVideoInfo(shortsUrl)?.isShort, true);
});

test('Invalid or empty video links', () => {
  assert.equal(getVideoEmbedUrl(''), null);
  assert.equal(getVideoEmbedUrl(null), null);
  assert.equal(getVideoEmbedUrl('https://example.com/video.mp4'), null);
  assert.equal(getVideoEmbedUrl('not a url'), null);
});

