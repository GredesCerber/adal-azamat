// Lightweight local news feed system linked to key words / categories.
// Each item references one or more triad categories and optionally keywords (strings from keyTheses lists).
// Can be later replaced by server API keeping same shape.

/* Item shape:
{
  id: string,
  ts: number, // timestamp (ms)
  categoryKeys: ['personality' | 'family' | 'society', ...],
  keywords: string[],
  title: string,
  excerpt: string,
  image?: string
}
*/

export const NEWS_ITEMS = [
  {
    id: 'n1',
    ts: Date.now() - 1000 * 60 * 60 * 5,
    categoryKeys: ['personality'],
    keywords: ['Саморазвитие', 'Целеполагание'],
    title: 'Старт школьного клуба личностного роста',
    excerpt: 'Ученики запускают серию мини-сессий по постановке целей и рефлексии прогресса.',
    image: 'https://images.unsplash.com/photo-1513258496099-48168024aec0?auto=format&fit=crop&w=600&q=60'
  },
  {
    id: 'n2',
    ts: Date.now() - 1000 * 60 * 60 * 9,
    categoryKeys: ['family'],
    keywords: ['Семейные традиции', 'Поддержка'],
    title: 'День семейных проектов',
    excerpt: 'Совместные мастер-классы родителей и учащихся усилили доверие и вовлечённость.',
    image: 'https://images.unsplash.com/photo-1607746882042-944635dfe10e?auto=format&fit=crop&w=600&q=60'
  },
  {
    id: 'n3',
    ts: Date.now() - 1000 * 60 * 60 * 12,
    categoryKeys: ['society'],
    keywords: ['Волонтёрство', 'Социальное предпринимательство'],
    title: 'Социальная ярмарка инициатив',
    excerpt: 'Команды представили идеи эко-проектов и локальных сервисов для микрорайона.',
    image: 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=600&q=60'
  },
  {
    id: 'n4',
    ts: Date.now() - 1000 * 60 * 60 * 15,
    categoryKeys: ['society','personality'],
    keywords: ['Инновации','Креативность'],
    title: 'Хакатон «Созидание» завершён',
    excerpt: 'Лучшие команды показали прототипы сервисов для школьного расписания и менторства.',
    image: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?auto=format&fit=crop&w=600&q=60'
  },
  {
    id: 'n5',
    ts: Date.now() - 1000 * 60 * 60 * 28,
    categoryKeys: ['family','personality'],
    keywords: ['Эмоциональный интеллект','Коммуникация'],
    title: 'Тренинг по ненасильственному общению',
    excerpt: 'Участники отработали навыки активного слушания и эмпатичных формулировок.',
    image: 'https://images.unsplash.com/photo-1531988042231-d39a9cc12a9a?auto=format&fit=crop&w=600&q=60'
  }
]

export function getNewsItems({ limit = 20 } = {}) {
  return [...NEWS_ITEMS]
    .sort((a,b) => b.ts - a.ts)
    .slice(0, limit)
}
