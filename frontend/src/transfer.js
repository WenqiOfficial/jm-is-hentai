/**
 * transfer.js — Cross-platform fuzzy search module (换乘模块)
 * 
 * Searches sibling platforms based on a comic's title/author.
 */
import { searchEhentai } from './ehentai.js';
import { searchJmcomicTitles } from './jmcomic.js';
import { searchNhentai } from './search.js';
import { searchPicacg } from './picacg.js';

const platforms = [
  { id: 'jm', icon: 'fa-solid fa-book-open', searchFn: searchJmcomicTitles },
  { id: 'eh', icon: 'fa-solid fa-paw', searchFn: searchEhentai },
  { id: 'nhentai', icon: 'fa-solid fa-n', searchFn: searchNhentai },
  { id: 'picacg', icon: 'fa-solid fa-pepper-hot', searchFn: searchPicacg },
];

export function getTransferTargets(sourcePlatform) {
  return platforms.filter(platform => platform.id !== sourcePlatform);
}
