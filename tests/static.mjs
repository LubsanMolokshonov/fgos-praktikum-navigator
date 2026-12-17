import assert from 'node:assert/strict'
import {readFileSync, readdirSync, statSync} from 'node:fs'
const site = new URL('https://lubsanmolokshonov.github.io/fgos-praktikum-navigator/')
const read = file => readFileSync(file, 'utf8')
const data = JSON.parse(read('dist/navigator.json'))
const {profiles, groups, routes, courses} = data
assert.equal(data.site, site.href)
const catalog = new Map(JSON.parse(read('data/courses.json')).map(c => [String(c.id), c]))
const profileAt = new Map(profiles.map(p => [p.url, p]))
const files = readdirSync('dist', {recursive:true})
const html = new Map(files.filter(f => f.endsWith('.html')).map(f => {
  assert(f.endsWith('index.html'), f)
  return [new URL(f.slice(0, -'index.html'.length), site).href, read('dist/' + f)]
}))
const expected = new Set([site.href, ...['about/', 'checklist/', 'routes/'].map(s => site.href+s),
  ...profileAt.keys(), ...routes.map(r => r.url)])
assert.equal(html.size, 56, 'Нужны 42 карточки, 10 маршрутов и 4 общие страницы')
assert.deepEqual(new Set(html.keys()), expected, 'Проверьте адреса страниц в открытых данных')
const locations = [...read('dist/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1])
assert.equal(locations.length, expected.size, 'Число адресов в sitemap.xml')
assert.deepEqual(new Set(locations), expected, 'Содержимое sitemap.xml')

const unescape = s => s.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
// Генератор всегда заключает значения атрибутов в кавычки.
const attr = (tag, name) => unescape(tag.match(new RegExp(`\\s${name}=(["'])(.*?)\\1`, 'is'))?.[2] ?? '')
const anchors = text => [...text.matchAll(/\sid=["']([^"']+)["']/g)].map(m => m[1])
const programs = p => [p.id, ...p.kpk].map(String)
const handbookFiles = ['README.md', ...readdirSync('handbook').filter(f => f.endsWith('.md')).map(f => `handbook/${f}`)]
assert.deepEqual(new Set(handbookFiles), new Set(['README.md', ...groups.map(g=>`handbook/${g.key}.md`), ...routes.map(r=>`handbook/${r.slug}.md`)]))
const titles = new Set()
let links = 0, tagged = 0

function fileExists(file, label) {
  const stat = statSync(file, {throwIfNoEntry:false})
  assert(stat?.isFile() && stat.size > 0, `${label} — файл отсутствует или пуст`)
}

function localTarget(url, label) {
  assert(url.href.startsWith(site.href), `${label} — ссылка вне адреса проекта`)
  const key = site.origin + url.pathname
  if (html.has(key)) {
    if (url.hash) assert(anchors(html.get(key)).includes(decodeURIComponent(url.hash.slice(1))), `${label} — якорь не найден`)
  } else {
    fileExists('dist/' + url.pathname.slice(site.pathname.length), label)
  }
}

function checkLink(raw, base, content, asset=false) {
  const label = `${base} → ${raw}`
  links++
  assert(raw && !raw.includes('undefined'), label)
  const url = new URL(raw, base)
  assert.equal(url.protocol, 'https:', label)
  if (asset || url.origin === site.origin) {
    localTarget(url, label)
    return
  }
  if (url.hostname !== 'fgos.pro' || !url.pathname.startsWith('/kursy/') || url.pathname === '/kursy/') return
  tagged++
  const id = url.searchParams.get('utm_term')
  const course = catalog.get(id)
  assert(course && courses[id], label)
  assert.equal(url.origin + url.pathname, `https://fgos.pro/kursy/${course.slug}/`, label)
  assert.equal(url.hash, '', label)
  assert.equal(url.searchParams.size, 5, `${label} — нужны пять UTM-меток`)
  const params = Object.fromEntries(url.searchParams)
  if (content === 'readme') {
    const p = profiles.find(p => 'readme_'+p.slug === params.utm_content)
    assert(p && programs(p).includes(id), label)
    content = 'readme_' + p.slug
  }
  assert(content, `${label} — программа вне карточки`)
  assert.deepEqual(params, {utm_source:'github', utm_medium:'referral', utm_campaign:`navigator_${course.program_type}`,
    utm_content:content, utm_term:id}, label)
  return id
}

for (const [page, text] of html) {
  const p = profileAt.get(page)
  const title = [...text.matchAll(/<title>(.*?)<\/title>/gs)]
  assert(title.length === 1 && title[0][1].trim() && !titles.has(title[0][1]), `${page} — title`)
  titles.add(title[0][1])
  assert.equal(text.match(/<h1\b/g)?.length, 1, `${page} — h1`)
  assert.doesNotMatch(text, /<form\b|<input\b[^>]*type=["'](?:email|tel|password|submit)["']/i, page)
  const ids = anchors(text)
  assert.equal(new Set(ids).size, ids.length, `${page} — повтор id`)
  const tags = text.match(/<(?:meta|link|script|img|a)\b[^>]*>/gi) ?? []
  const meta = name => {
    const matches = tags.filter(t => t.startsWith('<meta') && (attr(t,'name') || attr(t,'property')) === name)
    assert(matches.length === 1 && attr(matches[0],'content').trim(), `${page} — ${name}`)
    return attr(matches[0], 'content')
  }
  assert.deepEqual(tags.filter(t=>attr(t,'rel')==='canonical').map(t=>attr(t,'href')), [page], `${page} — canonical`)
  assert.equal(meta('og:url'), page)
  checkLink(meta('og:image'), page, null, true)
  const schemas = [...text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  assert.equal(schemas.length, 1, `${page} — JSON-LD`)
  const schema = JSON.parse(schemas[0][1])
  assert.equal(schema['@context'], 'https://schema.org', page)
  assert(schema['@type'] && schema.name === meta('og:title') && schema.description === meta('description'), page)
  assert.equal(schema.url, page)
  const found = []
  for (const tag of tags) {
    const href = attr(tag,'href') || attr(tag,'src')
    if (!href && !tag.startsWith('<a ') && !tag.startsWith('<img ')) continue
    const id = checkLink(href, page, p && 'pages_'+p.slug, !tag.startsWith('<a '))
    if (id) {
      assert.equal(attr(tag, 'data-course'), id, page)
      found.push(id)
    }
  }
  assert.deepEqual(found.sort(), p ? programs(p).sort() : [], `${page} — ссылки на программы`)
}
for (const f of files.filter(f => f.endsWith('.css'))) {
  for (const [,value] of read('dist/'+f).matchAll(/url\(\s*['"]?([^'")]+?)['"]?\s*\)/g)) {
    if (!value.startsWith('data:')) checkLink(value, site.href+f, null, true)
  }
}

// У Markdown относительные ссылки разрешаются от файла в репозитории, а не от URL Pages.
for (const file of handbookFiles) {
  const body = read(file)
  const group = groups.find(g=>file===`handbook/${g.key}.md`)
  const found = []
  let content = file==='README.md' ? 'readme' : null
  for (const [,anchor,raw] of body.matchAll(/<a id="([^"]+)"><\/a>|\]\(([^)]+)\)/g)) {
    if (anchor) {
      if (group && anchor!=='top') content = 'md_'+anchor
      continue
    }
    const label = `${file} → ${raw}`
    const url = new URL(raw, `file:///${file}`)
    if (url.protocol==='file:') {
      const target = url.pathname.slice(1)
      fileExists(target, label)
      if (url.hash) assert(anchors(read(target)).includes(url.hash.slice(1)), label)
    } else {
      const id = checkLink(raw, site.href, content)
      if (id) found.push(`${content}/${id}`)
    }
  }
  if (file==='README.md') {
    for (const md of handbookFiles.slice(1)) assert(body.includes(`](${md})`), `Раздел отсутствует в оглавлении — ${md}`)
    assert(found.length > 0, 'Нет примеров программ в README')
  } else {
    const wanted = profiles.filter(p=>p.group===group?.key).flatMap(p=>programs(p).map(id=>`md_${p.slug}/${id}`))
    assert.deepEqual(found.sort(), wanted.sort(), `${file} — ссылки на программы`)
  }
}
console.log(`Проверено страниц HTML — ${html.size}, файлов Markdown — ${handbookFiles.length}, ссылок на сайте и внешних адресов — ${links}, ссылок с UTM — ${tagged}.`)
