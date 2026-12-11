import { Book, Film, Music, Tv } from 'lucide-react'

// type: tokens.css'teki data-type değeri (renk = içerik türü). Icon: kapak yoksa gösterilen tür ikonu.
// emoji: yalnızca kayıtla birlikte sunucuya gönderilen eski alan; arayüzde gösterilmez.
export const TABS = {
  kitap: {
    label: 'Kitap',
    type: 'book',
    Icon: Book,
    emoji: '📚',
    creatorLabel: 'Yazar',
    statusLabels: { bekliyor: 'Okunacak', devam: 'Okunuyor', bitti: 'Okundu' },
  },
  film: {
    label: 'Film',
    type: 'film',
    Icon: Film,
    emoji: '🎬',
    creatorLabel: 'Yönetmen / yapımcı',
    statusLabels: { bekliyor: 'İzlenecek', devam: 'İzleniyor', bitti: 'İzlendi' },
  },
  dizi: {
    label: 'Dizi',
    type: 'series',
    Icon: Tv,
    emoji: '📺',
    creatorLabel: 'Yaratıcı / yapımcı',
    statusLabels: { bekliyor: 'İzlenecek', devam: 'İzleniyor', bitti: 'İzlendi' },
  },
  muzik: {
    label: 'Müzik',
    type: 'music',
    Icon: Music,
    emoji: '🎵',
    creatorLabel: 'Sanatçı',
    // Müzik kayıtlarının durumu yok (hepsi 'bekliyor' saklanır); rozet gösterilmez.
    statusLabels: {},
  },
}

export const typeOf = category => TABS[category]?.type
