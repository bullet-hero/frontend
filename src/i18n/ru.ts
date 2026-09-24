import type { Dict } from './types'

export const ru: Dict = {
  langName: 'Русский',
  nav: {
    home: 'Главная',
    docs: 'Документация',
    notes: 'Заметки',
    download: 'Скачать',
    skipToContent: 'К содержимому',
    openMenu: 'Открыть меню',
    closeMenu: 'Закрыть меню',
  },
  home: {
    tagline: 'Гибрид ритм-игры и bullet hell, сделанный как движок для жанра.',
    play: 'Скачать',
    readDocs: 'Читать документацию',
    latestNotes: 'Свежие заметки',
  },
  docs: {
    title: 'Документация',
    search: 'Поиск по документации',
    onThisPage: 'На этой странице',
    empty: 'Документации пока нет.',
  },
  docsNav: {
    searchPlaceholder: 'Поиск… (/)',
    breadcrumbs: 'Навигационная цепочка',
    pager: 'Предыдущая и следующая страница',
    prev: 'Назад',
    next: 'Далее',
    notFoundTitle: 'Такой страницы в документации нет',
    notFoundText:
      'По этому адресу в документации ничего нет. Возможно, страницу перенесли или переименовали.',
    suggestions: 'Похожие страницы',
    home: 'К началу документации',
  },
  notes: {
    title: 'Заметки',
    search: 'Поиск по заметкам',
    backlinks: 'Ссылаются сюда',
    empty: 'Заметок пока нет.',
  },
  download: { title: 'Скачать' },
  search: {
    placeholder: 'Поиск…',
    empty: 'Ничего не найдено',
    results: (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'результат' : 'результатов'}`,
  },
  content: {
    updated: 'Обновлено',
    untranslated: 'У этой страницы пока нет русского перевода — показана английская версия.',
    readingTime: (min: number) => `${min} мин чтения`,
  },
  consent: {
    text: 'Сайт использует куки только для работы своих функций. Никакой статистики о вас не собирается.',
    accept: 'Принять',
    decline: 'Отклонить',
    policy: 'Политика куки',
  },
  notFound: {
    title: 'Страница не найдена',
    text: 'По этому адресу на сайте ничего нет.',
    back: 'На главную',
  },
  footer: {
    version: (v: string) => `fv ${v}`,
    privacy: 'Конфиденциальность',
    links: {
      discord: 'Discord',
      youtube: 'YouTube',
      releases: 'Релизы игры и issues на GitHub',
      sdk: 'Bullet Hero SDK на GitHub',
      docs: 'Исходники документации на GitHub',
    },
    sourceCode: 'Исходники',
  },
  tags: {
    empty: 'С этим тегом пока нет страниц.',
  },
  pageMeta: {
    edit: 'Редактировать на GitHub',
  },
  ui: {
    language: 'Язык',
    clearSearch: 'Очистить поиск',
  },
}
