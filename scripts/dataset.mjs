import {writeFileSync} from 'node:fs'

const ages = {
  preschool: 'Дошкольники', primary: 'Младшие школьники',
  teens: 'Подростки', adults: 'Взрослые'
}
const paths = {
  teaching: 'Педагогическое образование', related: 'Смежное или предметное образование',
  other: 'Другое образование'
}
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const excluded = new Set([80, 87, 88, 116])

function check(condition, message) {
  if (!condition) throw new Error(`Ошибка в данных навигатора. ${message}`)
}

function filled(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function unique(list, label, size) {
  check(Array.isArray(list) && list.length > 0 && (size == null || list.length === size)
    && new Set(list).size === list.length, `Проверьте количество и повторы в списке «${label}».`)
}

function validateText(row, keys, label) {
  for (const key of keys) check(filled(row[key]), `В записи «${label}» не заполнено поле ${key}.`)
}

// Сохраняем одну физическую строку на карточку, включая названия курсов из нескольких строк.
function cell(value) {
  const clean = String(value).replace(/\s+/gu, ' ').trim()
  const safe = /^[=+@-]/.test(clean) ? "'" + clean : clean
  return '"' + safe.replaceAll('"', '""') + '"'
}

export function dataset({profiles, groups, routes, courses, sources, site, repo, stamp}) {
  check(filled(stamp) && site.endsWith('/') && !repo.endsWith('/')
    && [site, repo].every(url => URL.canParse(url) && url.startsWith('https://')),
    'Проверьте дату сверки, адрес сайта и репозитория.')
  unique(groups.map(g => g.key), 'разделы', 7)
  unique(groups.flatMap(g => g.ids), 'карточки в разделах', 42)
  unique(profiles.map(p => p.id), 'номера карточек', 42)
  unique(profiles.map(p => p.slug), 'адреса карточек', 42)
  unique(routes.map(r => r.slug), 'адреса маршрутов', 10)
  unique(Object.values(courses).map(c => c.slug), 'адреса программ')

  const byGroup = new Map(groups.map(g => [g.key, g]))
  const ids = new Set(profiles.map(p => p.id))
  for (const group of groups) {
    check(filled(group.name) && slug.test(group.key) && group.ids.length
      && group.ids.every(id => ids.has(id)), `Проверьте раздел ${group.key}.`)
  }
  const available = {}
  function program(id, type) {
    const course = courses[id]
    check(Number.isInteger(id) && id > 0 && !excluded.has(id) && course?.id === id
      && course.program_type === type && filled(course.title) && filled(course.slug)
      && /^[a-z0-9-]+$/.test(course.slug) && Number.isInteger(course.hours) && course.hours > 0,
      `Проверьте программу № ${id} и её тип (${type === 'pp' ? 'ПП' : 'КПК'}).`)
    available[id] = {...course, url: `https://fgos.pro/kursy/${course.slug}/`}
  }
  for (const item of [...profiles, ...routes]) {
    check(filled(item.slug) && slug.test(item.slug), `Некорректный адрес «${item.slug}».`)
    unique(item.sources, `источники для ${item.slug}`)
    for (const url of item.sources) {
      check(URL.canParse(url) && url.startsWith('https://') && filled(sources[url]),
        `Проверьте источник и его подпись в записи «${item.slug}» — ${url}`)
    }
  }
  const cards = profiles.map(p => {
    validateText(p, ['name','work','education','transition','skill','question'], p.slug)
    check(byGroup.get(p.group)?.ids.includes(p.id), `Неверный раздел у карточки № ${p.id}.`)
    for (const [label, selected, labels] of [['возраст',p.ages,ages], ['образование',p.paths,paths]]) {
      unique(selected, `${label} для ${p.name}`)
      check(selected.every(key => Object.hasOwn(labels, key)), `Проверьте фильтр «${label}» у «${p.name}».`)
    }
    program(p.id, 'pp')
    unique(p.kpk, `КПК для ${p.name}`)
    check(p.kpk.length <= 2, `Для «${p.name}» в таблице предусмотрено до двух КПК.`)
    for (const id of p.kpk) program(id, 'kpk')
    return {...p, url: `${site}professions/${p.slug}/`}
  })
  check(Object.keys(courses).length === Object.keys(available).length,
    'В каталоге есть программа, не связанная ни с одной карточкой.')
  const journeys = routes.map(r => {
    validateText(r, ['title','summary','question'], r.slug)
    unique(r.profiles, `карточки маршрута ${r.slug}`)
    check(r.profiles.length <= 3 && r.profiles.every(id => ids.has(id)),
      `Проверьте карточки маршрута «${r.title}».`)
    check(Array.isArray(r.steps) && r.steps.length >= 3 && r.steps.length <= 5,
      `В маршруте «${r.title}» должно быть от трёх до пяти шагов.`)
    for (const step of r.steps) validateText(step, ['title','text'], r.slug)
    return {...r, url: `${site}routes/${r.slug}/`}
  })
  const data = {
    title: 'Навигатор педагогических профессий России', author: 'ФГОС-практикум',
    site, repo, stamp, groups, ages, paths, profiles: cards, routes: journeys, courses: available, sources
  }
  const columns = ['ID', 'Профессия или специализация', 'Раздел', 'Карточка', 'С кем работает',
    'Исходное образование для подбора', 'Задачи', 'Что проверить в дипломе', 'Когда обсудить переподготовку',
    'Навык', 'Вопрос работодателю', 'Программа ПП', 'Часы ПП', 'Ссылка на ПП',
    'КПК 1', 'Часы КПК 1', 'Ссылка на КПК 1', 'КПК 2', 'Часы КПК 2', 'Ссылка на КПК 2',
    'Карьерные маршруты', 'Источники', 'Дата сверки']
  const fields = id => id == null ? ['', '', ''] : [available[id].title, available[id].hours, available[id].url]
  const rows = cards.map(p => [
    p.id, p.name, byGroup.get(p.group).name, p.url, p.ages.map(a => ages[a]).join(', '),
    p.paths.map(key => paths[key]).join(', '), p.work, p.education, p.transition, p.skill, p.question,
    ...fields(p.id), ...fields(p.kpk[0]), ...fields(p.kpk[1]),
    journeys.filter(r => r.profiles.includes(p.id)).map(r => r.url).join(' | '), p.sources.join(' | '), stamp
  ])
  const csv = [columns, ...rows].map(row => row.map(cell).join(',')).join('\r\n')
  writeFileSync('data/navigator.json', JSON.stringify(data, null, 2) + '\n', 'utf8')
  writeFileSync('data/navigator.csv', '\uFEFF' + csv + '\r\n', 'utf8')
}
