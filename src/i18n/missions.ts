import { useCallback, useState } from 'react'
import { LOCALE_KEY, detectLocale } from './landing'
import type { Locale } from './landing'

// Copy for the public "missions by link" pages (/missao, /m/:token).
// `{name}`-style placeholders are filled by t(key, { name: '…' }).

const pt = {
  // create page
  createTitle: 'Mande uma missão para alguém',
  createSubtitle:
    'Transforme o recado em missão: o que fazer, onde e quantos pontos vale. A pessoa recebe um link, vê tudo no mapa e marca quando cumprir. Sem cadastro, dos dois lados.',
  createDocTitle: 'Mande missões por link, com mapa e pontos',
  createMetaDescription:
    'Crie missões com lugar no mapa e pontos e mande por WhatsApp. Quem recebe abre o link, vê no mapa e marca como cumprida. Grátis, sem cadastro.',
  yourName: 'Seu nome',
  yourNamePlaceholder: 'Como a pessoa te chama',
  recipientName: 'Para quem',
  recipientNamePlaceholder: 'Opcional',
  missionN: 'Missão {n}',
  missionTitle: 'O que fazer',
  missionTitlePlaceholder: 'Ex.: buscar a encomenda na portaria',
  missionNote: 'Detalhes',
  missionNotePlaceholder: 'Opcional: marca, horário, quem procurar…',
  missionIcon: 'Tipo',
  missionPoints: 'Pontos',
  pointsNone: 'sem pontos',
  addPlace: 'Marcar lugar no mapa',
  changePlace: 'Trocar lugar',
  removePlace: 'Tirar lugar',
  removeMission: 'Remover',
  addMission: '+ Outra missão',
  maxMissions: 'Até {n} missões por link.',
  createButton: 'Criar link',
  creating: 'Criando…',
  saveButton: 'Salvar alterações',
  saving: 'Salvando…',
  cancel: 'Cancelar',
  ideasTitle: 'Sem ideia? Toque para usar',
  errorGeneric: 'Não deu certo. Confira a conexão e tente de novo.',
  errorRateLimit: 'Muitas tentativas seguidas. Espere alguns minutos e tente de novo.',

  // fill with AI + voice
  aiTitle: 'Descreva as missões',
  aiHint: 'Escreva ou fale tudo de uma vez. A IA preenche as missões abaixo, e você confere antes de criar o link.',
  aiPlaceholder: 'Ex.: compra 6 pães na Padaria Real da Rua Augusta, vale 3 pontos. Depois busca a encomenda na portaria e leva o Thor pra passear.',
  aiFill: 'Preencher com IA',
  aiFilling: 'Preenchendo…',
  aiDone: 'Pronto! Confira as missões abaixo.',
  aiNothing: 'Não encontrei nenhuma missão nesse texto. Tente dizer o que a pessoa tem que fazer.',
  aiTooMany: 'Muitos pedidos seguidos. Espere um pouco ou preencha as missões à mão.',
  aiUnavailable: 'O preenchimento com IA não está disponível agora. Preencha as missões à mão.',
  aiFailed: 'Não deu para ler as missões agora. Tente de novo ou preencha à mão.',
  aiPrivacy: 'O texto vai para a Anthropic, que faz a IA, só para preencher o formulário. Nada é criado até você tocar em “Criar link”.',
  aiPrivacyLink: 'Privacidade',
  aiPlaceFound: 'Lugar dito: {place}',
  aiPlaceSearch: 'Achar no mapa',
  micStart: 'Falar em vez de digitar',
  micStop: 'Parar de ouvir',
  micListening: 'Ouvindo… fale agora',
  micHeard: 'Ouvi:',
  micKeyboard: 'Para falar em vez de digitar, toque na caixa e no 🎤 do teclado.',
  micEmpty: 'Não ouvi nada. Toque no microfone e fale logo em seguida.',
  micDenied: 'O microfone ou o ditado está bloqueado. Libere o microfone nas permissões do site; no iPhone, ative também Ajustes → Geral → Teclado → Ditado.',
  micFailed: 'O ditado não funcionou agora. Tente de novo ou digite.',

  // place picker
  placeTitle: 'Onde é a missão?',
  placeHint: 'Busque um endereço ou toque no mapa para marcar o ponto.',
  placeSearchPlaceholder: 'Rua, número, cidade ou nome do lugar',
  placeSearch: 'Buscar',
  placeSearching: 'Buscando…',
  placeNoResults: 'Nada encontrado. Tente com a cidade, ou toque no mapa.',
  placeSearchFailed: 'A busca não respondeu agora. Toque no mapa para marcar o ponto.',
  placeUseMine: 'Usar onde estou',
  placeLabel: 'Nome do lugar',
  placeLabelPlaceholder: 'Ex.: Padaria da esquina',
  placeConfirm: 'Usar este lugar',
  placeNeedPin: 'Marque um ponto no mapa primeiro.',

  // created
  createdTitle: 'Link pronto!',
  createdBody: 'Mande para {name}. Quando cumprir, você vê aqui.',
  createdBodyNoName: 'Mande para quem vai cumprir. Quando cumprir, você vê aqui.',
  sendWhatsApp: 'Mandar no WhatsApp',
  copyLink: 'Copiar link',
  copied: 'Copiado!',
  followProgress: 'Acompanhar as missões',
  newBoard: 'Criar outras missões',
  shareText: '{sender} te mandou {count} no LalaTask: {url}',
  shareCountOne: '1 missão',
  shareCountMany: '{n} missões',
  ownerKeepNote:
    'Este aparelho guarda o acesso de quem criou. Para acompanhar de outro aparelho, guarde o link de acompanhamento.',
  copyOwnerLink: 'Copiar link de acompanhamento',

  // my boards
  myBoardsTitle: 'Missões que você mandou',
  myBoardsEmpty: '',
  myBoardsTo: 'para {name}',
  myBoardsOpen: 'Abrir',

  // board page
  boardDocTitle: 'Missões de {sender}',
  boardTitle: 'Missões de {sender}',
  boardTitleTo: 'Missões de {sender} para {recipient}',
  boardLoading: 'Carregando missões…',
  boardNotFound: 'Este link não existe ou expirou',
  boardNotFoundBody: 'Links de missão valem por 30 dias depois do último uso.',
  progress: '{done} de {total} cumpridas',
  pointsEarned: '{n} pontos',
  ownerBanner: 'Você criou estas missões. A pessoa marca, você acompanha aqui.',
  edit: 'Editar missões',
  deleteBoard: 'Apagar link',
  deleteConfirm: 'Apagar este link? Quem tem o link não verá mais as missões.',
  shareAgain: 'Mandar o link de novo',
  missionDone: 'Cumprida',
  markDone: 'Cumpri',
  undo: 'Desfazer',
  doneNoteLabel: 'Quer deixar um recado? (opcional)',
  doneNotePlaceholder: 'Ex.: deixei na portaria',
  doneConfirm: 'Confirmar',
  openInMaps: 'Abrir no mapa',
  distance: 'a {d}',
  showDistance: 'Ver distância até cada lugar',
  locationDenied: 'Sem acesso à localização. Dá para abrir cada lugar no mapa.',
  celebrateTitle: 'Missão cumprida!',
  celebratePoints: '+{n} pontos',
  tellSender: 'Avisar {sender} no WhatsApp',
  tellSenderText: 'Missão cumprida: {title} ✅ {url}',
  allDoneTitle: 'Todas as missões cumpridas!',
  allDoneBody: '{points} no total.',
  close: 'Fechar',
  updatedLive: 'Atualiza sozinho',
  pointsLegend: 'pts',

  // CTA
  ctaTitle: 'No app, a missão vai mais longe',
  ctaBody:
    'Lembrete com prazo, checklist, foto de comprovação, chat e confere se a pessoa está mesmo no lugar quando marca como feita.',
  ctaApp: 'Baixar no Google Play',
  ctaWeb: 'Usar no navegador',
  ctaIosSoon: 'No iPhone, use pelo navegador enquanto o app não chega à App Store.',
  ctaCreate: 'Criar minhas missões',
  madeWith: 'Feito com LalaTask',

  // icons
  icon_errand: 'Recado',
  icon_shopping: 'Compras',
  icon_food: 'Comida',
  icon_delivery: 'Entrega',
  icon_home: 'Casa',
  icon_repair: 'Conserto',
  icon_car: 'Carro',
  icon_pet: 'Pet',
  icon_gift: 'Presente',
  icon_study: 'Estudo',
  icon_work: 'Trabalho',
  icon_health: 'Saúde',
  icon_other: 'Outro',

  // ideas (title|icon)
  ideas:
    'Buscar a encomenda na portaria|delivery;Comprar pão e leite|shopping;Levar o cachorro para passear|pet;Pagar o boleto da luz|errand;Trocar a lâmpada da cozinha|repair;Buscar o remédio na farmácia|health;Mandar a planilha atualizada|work;Calibrar os pneus do carro|car',

  // how it works (SEO section)
  howTitle: 'Como funciona',
  how1: 'Escreva cada missão e, se quiser, marque o lugar no mapa e quantos pontos vale.',
  how2: 'Mande o link pelo WhatsApp. Quem recebe não precisa baixar nada nem criar conta.',
  how3: 'A pessoa vê as missões no mapa, com a distância, e marca cada uma quando cumprir. Você acompanha pelo seu link.',
  faqTitle: 'Perguntas',
  faq1q: 'Precisa criar conta?',
  faq1a: 'Não. Nem quem manda, nem quem recebe. O link vale por 30 dias depois do último uso.',
  faq2q: 'Para quem dá para mandar?',
  faq2a: 'Para qualquer pessoa: quem mora com você, família, colega de trabalho, quem presta serviço para você.',
  faq3q: 'Quem vê as missões?',
  faq3a: 'Só quem tem o link. As páginas de missão não aparecem no Google.',
}

type MissionKey = keyof typeof pt

const en: Record<MissionKey, string> = {
  createTitle: 'Send someone a mission',
  createSubtitle:
    'Turn the errand into a mission: what to do, where, and how many points it’s worth. They get a link, see it on a map and tick it off when done. No sign-up on either side.',
  createDocTitle: 'Send missions by link, with a map and points',
  createMetaDescription:
    'Create missions with a place on the map and points, and send them over WhatsApp. They open the link, see it on the map and tick it off. Free, no sign-up.',
  yourName: 'Your name',
  yourNamePlaceholder: 'What they call you',
  recipientName: 'For',
  recipientNamePlaceholder: 'Optional',
  missionN: 'Mission {n}',
  missionTitle: 'What to do',
  missionTitlePlaceholder: 'E.g. pick up the parcel at the front desk',
  missionNote: 'Details',
  missionNotePlaceholder: 'Optional: brand, time, who to ask for…',
  missionIcon: 'Type',
  missionPoints: 'Points',
  pointsNone: 'no points',
  addPlace: 'Pin a place on the map',
  changePlace: 'Change place',
  removePlace: 'Remove place',
  removeMission: 'Remove',
  addMission: '+ Another mission',
  maxMissions: 'Up to {n} missions per link.',
  createButton: 'Create link',
  creating: 'Creating…',
  saveButton: 'Save changes',
  saving: 'Saving…',
  cancel: 'Cancel',
  ideasTitle: 'Need an idea? Tap to use one',
  errorGeneric: 'That didn’t work. Check your connection and try again.',
  errorRateLimit: 'Too many tries in a row. Wait a few minutes and try again.',

  aiTitle: 'Describe the missions',
  aiHint: 'Type or say everything at once. AI fills in the missions below, and you check them before creating the link.',
  aiPlaceholder: 'E.g. buy 6 rolls at Real Bakery on Augusta Street, worth 3 points. Then pick up the parcel at the front desk and walk Thor.',
  aiFill: 'Fill in with AI',
  aiFilling: 'Filling in…',
  aiDone: 'Done! Check the missions below.',
  aiNothing: 'I couldn’t find any mission in that text. Try saying what they have to do.',
  aiTooMany: 'Too many requests in a row. Wait a bit or fill in the missions by hand.',
  aiUnavailable: 'Filling in with AI isn’t available right now. Fill in the missions by hand.',
  aiFailed: 'Couldn’t read the missions right now. Try again or fill them in by hand.',
  aiPrivacy: 'Your text goes to Anthropic, the AI provider, only to fill in the form. Nothing is created until you tap “Create link”.',
  aiPrivacyLink: 'Privacy',
  aiPlaceFound: 'Place mentioned: {place}',
  aiPlaceSearch: 'Find on the map',
  micStart: 'Speak instead of typing',
  micStop: 'Stop listening',
  micListening: 'Listening… speak now',
  micHeard: 'Heard:',
  micKeyboard: 'To speak instead of typing, tap the box and the 🎤 on the keyboard.',
  micEmpty: 'I didn’t hear anything. Tap the mic and speak right away.',
  micDenied: 'The microphone or dictation is blocked. Allow the microphone in the site’s permissions; on iPhone, also turn on Settings → General → Keyboard → Dictation.',
  micFailed: 'Dictation didn’t work right now. Try again or type.',

  placeTitle: 'Where is the mission?',
  placeHint: 'Search an address or tap the map to drop the pin.',
  placeSearchPlaceholder: 'Street, number, city or place name',
  placeSearch: 'Search',
  placeSearching: 'Searching…',
  placeNoResults: 'Nothing found. Try adding the city, or tap the map.',
  placeSearchFailed: 'Search isn’t answering right now. Tap the map to drop the pin.',
  placeUseMine: 'Use where I am',
  placeLabel: 'Place name',
  placeLabelPlaceholder: 'E.g. Corner bakery',
  placeConfirm: 'Use this place',
  placeNeedPin: 'Drop a pin on the map first.',

  createdTitle: 'Your link is ready!',
  createdBody: 'Send it to {name}. When they finish, you’ll see it here.',
  createdBodyNoName: 'Send it to whoever will do it. When they finish, you’ll see it here.',
  sendWhatsApp: 'Send on WhatsApp',
  copyLink: 'Copy link',
  copied: 'Copied!',
  followProgress: 'Follow the missions',
  newBoard: 'Create more missions',
  shareText: '{sender} sent you {count} on LalaTask: {url}',
  shareCountOne: '1 mission',
  shareCountMany: '{n} missions',
  ownerKeepNote:
    'This device keeps the creator’s access. To follow from another device, save the follow link.',
  copyOwnerLink: 'Copy follow link',

  myBoardsTitle: 'Missions you sent',
  myBoardsEmpty: '',
  myBoardsTo: 'to {name}',
  myBoardsOpen: 'Open',

  boardDocTitle: 'Missions from {sender}',
  boardTitle: 'Missions from {sender}',
  boardTitleTo: 'Missions from {sender} for {recipient}',
  boardLoading: 'Loading missions…',
  boardNotFound: 'This link doesn’t exist or has expired',
  boardNotFoundBody: 'Mission links last 30 days after they were last used.',
  progress: '{done} of {total} done',
  pointsEarned: '{n} points',
  ownerBanner: 'You created these missions. They tick them off, you follow here.',
  edit: 'Edit missions',
  deleteBoard: 'Delete link',
  deleteConfirm: 'Delete this link? Whoever has it won’t see the missions anymore.',
  shareAgain: 'Send the link again',
  missionDone: 'Done',
  markDone: 'Done it',
  undo: 'Undo',
  doneNoteLabel: 'Leave a note? (optional)',
  doneNotePlaceholder: 'E.g. left it at the front desk',
  doneConfirm: 'Confirm',
  openInMaps: 'Open in maps',
  distance: '{d} away',
  showDistance: 'Show distance to each place',
  locationDenied: 'No access to your location. You can still open each place in maps.',
  celebrateTitle: 'Mission complete!',
  celebratePoints: '+{n} points',
  tellSender: 'Tell {sender} on WhatsApp',
  tellSenderText: 'Mission complete: {title} ✅ {url}',
  allDoneTitle: 'All missions complete!',
  allDoneBody: '{points} in total.',
  close: 'Close',
  updatedLive: 'Updates on its own',
  pointsLegend: 'pts',

  ctaTitle: 'In the app, a mission goes further',
  ctaBody:
    'Reminders with a deadline, checklist, photo proof, chat — and it checks they’re really at the place when they mark it done.',
  ctaApp: 'Get it on Google Play',
  ctaWeb: 'Use it in the browser',
  ctaIosSoon: 'On iPhone, use it in the browser until the app reaches the App Store.',
  ctaCreate: 'Create my missions',
  madeWith: 'Made with LalaTask',

  icon_errand: 'Errand',
  icon_shopping: 'Shopping',
  icon_food: 'Food',
  icon_delivery: 'Pickup',
  icon_home: 'Home',
  icon_repair: 'Repair',
  icon_car: 'Car',
  icon_pet: 'Pet',
  icon_gift: 'Gift',
  icon_study: 'Study',
  icon_work: 'Work',
  icon_health: 'Health',
  icon_other: 'Other',

  ideas:
    'Pick up the parcel at the front desk|delivery;Buy bread and milk|shopping;Walk the dog|pet;Pay the power bill|errand;Change the kitchen light bulb|repair;Pick up the prescription|health;Send the updated spreadsheet|work;Check the car tyre pressure|car',

  howTitle: 'How it works',
  how1: 'Write each mission and, if you like, pin the place on the map and set how many points it’s worth.',
  how2: 'Send the link on WhatsApp. They don’t need to download anything or sign up.',
  how3: 'They see the missions on a map, with the distance, and tick each one off when done. You follow along from your link.',
  faqTitle: 'Questions',
  faq1q: 'Do I need an account?',
  faq1a: 'No. Neither the sender nor the recipient. The link lasts 30 days after it was last used.',
  faq2q: 'Who can I send it to?',
  faq2a: 'Anyone: the people you live with, family, a co-worker, someone who does a job for you.',
  faq3q: 'Who can see the missions?',
  faq3a: 'Only people with the link. Mission pages don’t show up on Google.',
}

const messages: Record<Locale, Record<MissionKey, string>> = { pt, en }

export type MT = (key: MissionKey, vars?: Record<string, string | number>) => string

export function useMissionsLocale() {
  const [locale, setLocaleState] = useState<Locale>(detectLocale)
  const setLocale = useCallback((l: Locale) => {
    localStorage.setItem(LOCALE_KEY, l)
    setLocaleState(l)
  }, [])
  const t = useCallback<MT>(
    (key, vars) => {
      let s = messages[locale][key]
      if (vars) {
        for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v))
      }
      return s
    },
    [locale]
  )
  return { locale, setLocale, t }
}
