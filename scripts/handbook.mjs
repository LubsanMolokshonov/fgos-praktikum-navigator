import {writeFileSync} from 'node:fs'

export function handbook({profiles, groups, routes, courses, sources, site, repo, stamp, courseUrl}) {
  const byId = new Map(profiles.map(p => [p.id, p]))
  const link = (label, href) => `[${label.replace(/\s+/g, ' ').trim().replace(/[[\]]/g, '\\$&')}](${href})`
  const list = (items, format) => items.map(item => `- ${format(item)}`).join('\n')
  const mdRoute = r => `handbook/${r.slug}.md`
  const card = p => `${p.group}.md#${p.slug}`
  const save = (path, parts) => writeFileSync(path, `${parts.filter(Boolean).join('\n\n')}\n`, 'utf8')
  const references = urls => list(urls, url => link(sources[url], url))
  const program = (id, tag) => {
    const {title, hours} = courses[id]
    return `${link(title, courseUrl(id, tag))} · ${hours} ч`
  }

  const preschool = byId.get(64)
  const primary = byId.get(69)
  const example = (id, p) => program(id, `readme_${p.slug}`)
  const groupsTable = [
    '| Раздел | Карточек |',
    '| --- | ---: |',
    ...groups.map(g => `| ${link(g.name, `handbook/${g.key}.md`)} | ${g.ids.length} |`)
  ].join('\n')
  const checklist = link('Чек-лист документов и шаблон обращения к работодателю', `${site}checklist/`)
  const credit = `«ФГОС-практикум» · Сведения проверены ${stamp}.`
  const back = `${link('К оглавлению', '../README.md')} · ${link('Открыть навигатор', site)}`
  const feedback = link('Создайте обращение в Issues', `${repo}/issues/new`)

  save('README.md', [
    `[![Навигатор педагогических профессий от «ФГОС-практикума»](assets/cover.png)](${site})`,
    '# Навигатор педагогических профессий России',
    'Справочник «ФГОС-практикума» для тех, кто выбирает первую работу в образовании, меняет специальность или хочет освоить конкретный навык. Здесь можно сопоставить требования к должности со своим дипломом и подготовить вопросы для собеседования.',
    `**${link('Подобрать и сравнить до трёх профессий', site)}** · ${link('Выбрать карьерный маршрут', `${site}routes/`)}`,
    '## С чего начать',
    `1. Выпишите из вакансии точное название должности. Например, у ${link('воспитателя и младшего воспитателя', 'handbook/vospitatel-i-mladshiy-vospitatel.md')} различаются и задачи, и требования к подготовке.
2. Найдите карточку по направлению работы. Посмотрите, какие сведения из диплома и приложения к нему пригодятся для разговора с работодателем.
3. Проверьте, нужна ли вам новая квалификация или достаточно освоить методику для текущей работы. ${checklist} можно распечатать.`,
    '## Направления работы',
    `Карточек профессий и специализаций в справочнике — ${profiles.length}. Для некоторых должностей есть несколько вариантов подготовки, поэтому число карточек и число должностей могут различаться.`,
    groupsTable,
    '## Карьерные маршруты',
    list(routes, r => link(r.title, mdRoute(r))),
    '## Как выбрать обучение',
    `**Хочу сменить должность.** Если вы ${link('переходите из детского сада в начальную школу', 'handbook/iz-sada-v-shkolu.md')}, сначала покажите школе свой диплом. Если нужна новая квалификация, сравните требования вакансии с учебным планом профессиональной переподготовки (ПП). Пример программы на портале — ${example(primary.id, primary)}.`,
    `**Хочу решить задачу на работе.** Воспитателю, который готовится к сложной беседе с семьёй, может пригодиться тематический курс повышения квалификации (КПК). Пример программы — ${example(5, preschool)}.`,
    'Объём в часах указан для конкретной программы. Перед записью проверьте условия приёма, данные исполнителя и образец итогового документа. Решение о приёме на работу принимает работодатель.',
    '## Откуда берутся сведения',
    'У каждой карточки есть ссылки на документы, по которым можно проверить требования. Примеры рабочих задач и вопросы для собеседования составлены для навигатора. Связанные программы отобраны из каталога «ФГОС-практикума».',
    credit,
    '## Данные и сборка',
    `${link('Данные в JSON', 'data/navigator.json')} · ${link('Таблица в CSV', 'data/navigator.csv')}`,
    'Справочник в Markdown и сайт собираются из одних данных. Для пересборки из корня проекта используйте Node.js 22 или новее.',
    '```sh\nnode scripts/build.mjs\n```',
    '## Нашли ошибку?',
    `${feedback}. Укажите ссылку на карточку, спорный фрагмент и источник для проверки. Обращение увидят все. Пожалуйста, не прикладывайте дипломы, резюме, имена детей, телефоны и другие личные данные.`
  ])

  for (const g of groups) {
    const entries = g.ids.map(id => byId.get(id))
    save(`handbook/${g.key}.md`, [
      '<a id="top"></a>',
      back,
      `# ${g.name}`,
      credit,
      list(entries, p => link(p.name, `#${p.slug}`)),
      'Сначала обсудите с работодателем требования к должности. Варианты обучения приведены для сравнения. Продолжительность каждой программы указана по каталогу «ФГОС-практикума».',
      ...entries.flatMap(p => {
        const tag = `md_${p.slug}`
        const related = routes.filter(r => r.profiles.includes(p.id))
        return [
          '---',
          `<a id="${p.slug}"></a>`,
          `## ${p.name}`,
          p.work,
          '### Какое образование проверить',
          p.education,
          '### Когда обсудить переподготовку',
          p.transition,
          program(p.id, tag),
          '### Какой навык можно развить на курсах повышения квалификации',
          p.skill,
          list(p.kpk, id => program(id, tag)),
          '### Вопрос работодателю',
          `> ${p.question}`,
          ...(related.length ? ['### Карьерные маршруты', list(related, r => link(r.title, `${r.slug}.md`))] : []),
          '### Источники',
          references(p.sources),
          `${link('Посмотреть карточку на сайте', `${site}professions/${p.slug}/`)} · ${link('К списку профессий', '#top')}`
        ]
      })
    ])
  }

  for (const r of routes) {
    save(mdRoute(r), [
      back,
      `# ${r.title}`,
      r.summary,
      ...r.steps.flatMap((step, index) => [`## ${index + 1}. ${step.title}`, step.text]),
      '## Что спросить у работодателя',
      `> ${r.question}`,
      checklist,
      '## Карточки профессий',
      list(r.profiles.map(id => byId.get(id)), p => link(p.name, card(p))),
      '## Источники',
      references(r.sources),
      credit,
      `${link('Прочитать маршрут на сайте', `${site}routes/${r.slug}/`)} · ${link('Все маршруты', `${site}routes/`)}`
    ])
  }
}
