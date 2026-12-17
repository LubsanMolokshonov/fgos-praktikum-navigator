import {readFileSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'

const courses = JSON.parse(readFileSync(new URL('../data/courses.json', import.meta.url), 'utf8'))
if (!Array.isArray(courses) || !courses.length
    || courses.some(c => !Number.isInteger(c.id) || typeof c.slug !== 'string'
      || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug))
    || new Set(courses.map(c => c.slug)).size !== courses.length) {
  throw new Error('В списке курсов есть повторы, неверные адреса или нет записей.')
}

function retryDelay(value) {
  if (!value) return 0
  if (/^\d+$/.test(value)) return Number(value) * 1000
  return Math.max(0, Date.parse(value) - Date.now()) || 0
}

function checkPage(html, url) {
  // Читаем исходную разметку страницы. Скрипты и счётчики не запускаются.
  const markup = html.replace(/<!--[\s\S]*?-->|<(script|style|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
  const head = markup.split(/<\/head\s*>/i, 1)[0]
  const links = (head.match(/<link\b[^>]*>/gi) || []).filter(tag => /\srel\s*=\s*["']canonical["']/i.test(tag))
  if (links.length !== 1 || links[0].match(/\shref\s*=\s*["']([^"']+)["']/i)?.[1] !== url) {
    return 'Неверный или отсутствующий canonical'
  }
  const h1 = markup.match(/<h1\b[^>]*>([\s\S]*?)<\/h1\s*>/i)?.[1]
  if (!h1?.replace(/<[^>]*>|&nbsp;|&#160;/gi, '').trim()) return 'Нет заголовка H1'
}

async function inspect(url) {
  try {
    const response = await fetch(url, {
      redirect: 'manual',
      signal: AbortSignal.timeout(15000),
      headers: {'User-Agent': 'FgosNavigatorLinkCheck/1.0 (+https://fgos.pro/)', Accept: 'text/html'}
    })
    const code = response.status
    if (code !== 200 || !/^text\/html\b/i.test(response.headers.get('content-type') || '')) {
      await response.body?.cancel()
      return {
        issue: code === 200 ? 'Ожидался HTML' : 'HTTP ' + code,
        transient: code === 408 || code === 429 || code >= 500,
        limited: code === 429,
        delay: retryDelay(response.headers.get('retry-after'))
      }
    }
    return {issue: checkPage(await response.text(), url)}
  } catch (error) {
    return {issue: error.cause?.code || error.name, transient: true, delay: 0}
  }
}

let checked = 0, failed = 0, consecutive = 0
for (const course of courses) {
  const url = 'https://fgos.pro/kursy/' + course.slug + '/'
  if (checked) await wait(1000)
  let result = await inspect(url)
  for (let retry = 1; result.transient && retry <= 2 && result.delay <= 120000; retry++) {
    const delay = Math.max(result.delay, (result.limited ? 15000 : 3000) * retry)
    console.warn('Курс № %d, %s. Повтор %d через %d мс.', course.id, result.issue, retry, delay)
    await wait(delay)
    result = await inspect(url)
  }
  checked++
  if (!result.issue) {
    consecutive = 0
    console.log('OK', course.id, url)
    continue
  }
  failed++
  consecutive++
  console.error('Ошибка', course.id, result.issue, url)
  if (result.limited || result.delay > 120000 || consecutive >= 3 || failed >= 5) {
    console.error('Проверка прервана из-за ограничения частоты или повторяющихся ошибок.')
    break
  }
}
console.log('Проверено %d из %d, успешно %d, ошибок %d.', checked, courses.length, checked - failed, failed)
if (failed || checked !== courses.length) process.exitCode = 1
