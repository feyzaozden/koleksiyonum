import { Book, Film, Music, Tv } from 'lucide-react'
import { t } from '../i18n/index.js'

// type: tokens.css'teki data-type değeri (renk = içerik türü). Icon: kapak yoksa gösterilen tür ikonu.
// emoji: yalnızca kayıtla birlikte sunucuya gönderilen eski alan; arayüzde gösterilmez.
export const TABS = {
  kitap: {
    label: t('Kitap'),
    type: 'book',
    Icon: Book,
    emoji: '📚',
    creatorLabel: t('Yazar'),
    statusLabels: { bekliyor: t('Okunacak'), devam: t('Okunuyor'), bitti: t('Okundu') },
  },
  film: {
    label: 'Film',
    type: 'film',
    Icon: Film,
    emoji: '🎬',
    creatorLabel: t('Yönetmen / yapımcı'),
    statusLabels: { bekliyor: t('İzlenecek'), devam: t('İzleniyor'), bitti: t('İzlendi') },
  },
  dizi: {
    label: t('Dizi'),
    type: 'series',
    Icon: Tv,
    emoji: '📺',
    creatorLabel: t('Yaratıcı / yapımcı'),
    statusLabels: { bekliyor: t('İzlenecek'), devam: t('İzleniyor'), bitti: t('İzlendi') },
  },
  muzik: {
    label: t('Müzik'),
    type: 'music',
    Icon: Music,
    emoji: '🎵',
    creatorLabel: t('Sanatçı'),
    // Müzik kayıtlarının durumu yok (hepsi 'bekliyor' saklanır); rozet gösterilmez.
    statusLabels: {},
  },
}

export const typeOf = category => TABS[category]?.type
