import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import detectiveUrl from '../assets/detective.svg'
import { useLandingLocale } from '../i18n/landing'
import type { Locale } from '../i18n/landing'

// Public privacy policy — required for App Store / Google Play submission and
// Play's Data Safety form. Reuses the landing locale hook so the EN/PT choice
// stays in sync with the marketing site. Content is a self-contained bilingual
// dictionary (kept out of the landing dictionary to avoid bloating it).
//
// ⚠️ Before publishing: confirm CONTACT_EMAIL is a mailbox you monitor (store
// reviewers may write to it) and fill in the controller/company name if you
// operate as a registered entity. This is a plain-language template, not legal
// advice — have it reviewed if you handle EU/BR users at scale.
const CONTACT_EMAIL = 'support@lalatask.com'
const LAST_UPDATED = '2026-12-31'

type Section = { h: string; p: string[] }
type Copy = {
  title: string
  updated: string
  intro: string[]
  sections: Section[]
  back: string
}

const CONTENT: Record<Locale, Copy> = {
  en: {
    title: 'Privacy Policy',
    updated: `Last updated: ${LAST_UPDATED}`,
    intro: [
      'LalaTask ("LalaTask", "we", "us") lets you create tasks and send them to other people, chat about them in real time, publish service offerings, and follow other users. This policy explains what we collect, why, and the choices you have.',
      'By creating an account or using the app or website, you agree to this policy.',
    ],
    sections: [
      {
        h: '1. Information you provide',
        p: [
          'Account: your name, email address, and password (stored only as a salted hash — we never see or store your plain password).',
          'Profile (optional): first and last name, bio, birth date, gender, occupation, Instagram/LinkedIn handles, and a profile photo.',
          'Content you create: tasks (titles, descriptions, subtask checklists, due dates, points/price), service offerings, real-time chat messages and voice messages you record in chat, and any photos you upload — including profile pictures and task-confirmation photos. The app only uses your microphone while you are recording a voice message or dictating. Dictation (the microphone inside a text field) turns your speech into text using your device’s speech recognition service (on Android, usually Google’s); LalaTask never receives or stores that audio — only the text you choose to save.',
          'Task place (optional): when you create a task you can attach a place — a point on the map and a name for it. The place is saved with the task and shown to you and to the person the task is sent to.',
          'Fill in with AI (optional): if you use "Fill in with AI" when creating a task, the text you type or dictate there, the current date and time, and the names, user names and email addresses of you and the people you follow (so it can tell who the task is for) are sent to our AI provider to fill in the form. Nothing is sent unless you tap the button, and the task is only created when you send it yourself.',
          'Missions by link (lalatask.com/missao, no account needed): what you type to create missions — your name, the recipient’s name, each mission’s title, details, type, points and optional place — is stored on our server and shown to anyone who has the link. The person who opens it can mark missions done and leave a short note, which is stored with them. The link is not listed or indexed; a separate follow link, kept in your browser, lets you edit or delete the missions. Missions created on the website are deleted automatically 30 days after the link was last used. On these pages your location is used only on your device, if you allow it, to show distances; it is never sent to us. If you use "Fill in with AI" on the missions page, the text you write or dictate there is sent to our server and to Anthropic only to fill in the form; we do not store that text, only the missions you then create. The microphone button on these pages uses your browser’s own speech recognition (in Chrome it sends the audio to Google, in Safari to Apple); LalaTask never receives the audio, only the text that appears in the field.',
          'Tasks sent by link from the app: when you send a task by link while signed in, we store the task, the name you type for the person who will receive it, the note they may leave and the dates, all tied to your account. Anyone who has the link sees the task, that name and the name on your profile, never your email. The recipient needs no account. If the link goes unused for 30 days it stops working, but the task stays in your list; you can cancel it at any time, which turns the link off. These tasks are deleted when you delete your account. If someone sent you a task this way and you want your name or note removed, contact us at the address below.',
        ],
      },
      {
        h: '2. Information created through use',
        p: [
          'Where you found us: when you create an account on the website, we store the name of the site that sent you (or a campaign tag in the link), the first page you opened and your language. If you choose to answer "How did you hear about LalaTask?", we store your answer too. We use this only to understand how people find LalaTask.',
          'Website totals: on our public pages we count visits, a few button clicks and missions created, opened and completed, by day, page and the site or link tag the visit came from. Only the sums are stored: no cookie, no identifier, no IP address and nothing that points to a person. We do not count people who are signed in.',
          'Social graph: who you follow, and the users you block or report.',
          'Device push token: if you enable notifications, we store a Firebase Cloud Messaging token so we can send you task and chat alerts. You can turn notifications off at any time in your device settings.',
          'Device location (optional): the app asks for your precise location only while it is open, never in the background, and only if you allow it. It is used to place the pin when you tap "Use my location", to show how far you are from a task’s place (calculated on your device), and — when a task requires being at the place — to check your position at the moment you complete it. For that check your position is sent to our server, compared with the task’s place, and discarded; we do not store it or keep a location history.',
          'Technical logs: standard server logs (e.g. IP address, timestamps, error diagnostics) needed to operate and secure the service.',
        ],
      },
      {
        h: '3. How we use your information',
        p: [
          'To provide the core service: delivering tasks to the people you send them to, showing conversations, and rendering profiles and offerings.',
          'To send notifications you have enabled about tasks and messages.',
          'To keep the service safe — enforcing blocks, handling reports, and preventing abuse.',
          'To fill in a task form from your description when you use "Fill in with AI".',
          'To show where a task happens and, when the sender requires it, to confirm you are there when you complete it.',
          'We do not sell your personal information, and we do not use it for third-party advertising.',
        ],
      },
      {
        h: '4. Who can see your information',
        p: [
          'Other users: your name, profile details, and profile photo are visible to people you interact with. Tasks, chat messages, and offerings are shared with the specific people they are sent to or published for.',
          'People you block cannot start conversations with you or send you tasks or offering requests, and you cannot reach them either.',
        ],
      },
      {
        h: '5. Service providers',
        p: [
          'We rely on a few processors to run the service, and share only what each needs: Amazon Web Services (S3) stores uploaded images; Google Firebase Cloud Messaging delivers push notifications; Neon and Render host our database and servers; Anthropic (Claude API) processes the text you send through "Fill in with AI" to fill in the task form (or, on the mission-by-link pages, the missions form) and, under its commercial terms, does not use it to train its models. Maps are drawn by Google Maps on Android and Apple Maps on iOS, and suggested place names come from your device’s location services; to do this your device sends the map area or point being viewed directly to Google or Apple. "Open in Maps" hands the task’s place to the maps app on your device. On the mission-by-link pages, maps are drawn with OpenStreetMap, so your browser loads map tiles from OpenStreetMap’s servers, and an address you search for is sent to OpenStreetMap’s search service (Nominatim). These providers process data on our behalf under their own security and privacy terms.',
        ],
      },
      {
        h: '6. Data retention & deletion',
        p: [
          'We keep your information while your account is active. You can delete your account at any time from Profile → Delete account in the app.',
          'Deleting your account permanently removes your profile, your conversations and chat messages, and your follow connections. Some records may persist briefly in encrypted backups before being overwritten, and we may retain limited information where required by law.',
        ],
      },
      {
        h: '7. Your rights',
        p: [
          'You can access and update your profile in the app, change your password, and delete your account. Depending on where you live (for example the EU/UK under GDPR or Brazil under the LGPD), you may also have rights to request a copy of your data or object to certain processing. To exercise these, contact us at the address below.',
        ],
      },
      {
        h: '8. Children',
        p: [
          'LalaTask is not directed to children under 13, and we do not knowingly collect information from them. If you believe a child has given us personal information, contact us and we will delete it.',
        ],
      },
      {
        h: '9. Security',
        p: [
          'Passwords are hashed, traffic is served over HTTPS, and uploaded files are stored in a private bucket served only through our application. No method of transmission or storage is perfectly secure, but we work to protect your information.',
        ],
      },
      {
        h: '10. Changes',
        p: [
          'We may update this policy as the service evolves. Material changes will be reflected by the "Last updated" date above and, where appropriate, an in-app notice.',
        ],
      },
      {
        h: '11. Contact',
        p: [
          `Questions or requests about your privacy? Email us at ${CONTACT_EMAIL}.`,
        ],
      },
    ],
    back: 'Back to home',
  },
  pt: {
    title: 'Política de Privacidade',
    updated: `Última atualização: ${LAST_UPDATED}`,
    intro: [
      'O LalaTask ("LalaTask", "nós") permite criar tarefas e enviá-las a outras pessoas, conversar em tempo real, publicar ofertas de serviços e seguir outros usuários. Esta política explica o que coletamos, por quê e quais são as suas escolhas.',
      'Ao criar uma conta ou usar o aplicativo ou o site, você concorda com esta política.',
    ],
    sections: [
      {
        h: '1. Informações que você fornece',
        p: [
          'Conta: seu nome, e-mail e senha (armazenada apenas como hash com salt — nunca vemos nem guardamos sua senha em texto).',
          'Perfil (opcional): nome e sobrenome, bio, data de nascimento, gênero, profissão, perfis do Instagram/LinkedIn e uma foto de perfil.',
          'Conteúdo que você cria: tarefas (títulos, descrições, listas de subtarefas, prazos, pontos/preço), ofertas de serviços, mensagens de chat em tempo real e mensagens de voz que você gravar no chat, e quaisquer fotos que você enviar — incluindo fotos de perfil e fotos de confirmação de tarefas. O app só usa o microfone enquanto você grava uma mensagem de voz ou dita um texto. O ditado (o microfone dentro de um campo de texto) transforma sua fala em texto usando o serviço de reconhecimento de voz do seu aparelho (no Android, normalmente o do Google); a LalaTask nunca recebe nem armazena esse áudio — apenas o texto que você decidir salvar.',
          'Local da tarefa (opcional): ao criar uma tarefa, você pode anexar um local — um ponto no mapa e um nome para ele. O local é salvo com a tarefa e mostrado a você e à pessoa para quem a tarefa é enviada.',
          'Preencher com IA (opcional): se você usar "Preencher com IA" ao criar uma tarefa, o texto que você digitar ou ditar ali, a data e hora atuais e os nomes, nomes de usuário e e-mails seus e das pessoas que você segue (para identificar para quem é a tarefa) são enviados ao nosso provedor de IA para preencher o formulário. Nada é enviado se você não tocar no botão, e a tarefa só é criada quando você mesmo a envia.',
          'Missões por link (lalatask.com/missao, sem conta): o que você digita para criar as missões — seu nome, o nome de quem recebe e, em cada missão, título, detalhes, tipo, pontos e lugar opcional — fica armazenado no nosso servidor e aparece para quem tiver o link. Quem abre o link pode marcar missões como cumpridas e deixar um recado curto, que fica salvo junto. O link não é listado nem indexado; um link de acompanhamento separado, guardado no seu navegador, permite editar ou apagar as missões. As missões criadas no site são apagadas automaticamente 30 dias depois do último uso do link. Nessas páginas sua localização é usada só no seu aparelho, se você permitir, para mostrar distâncias; ela nunca é enviada para nós. Se você usar o "Preencher com IA" na página de missões, o texto que você escrever ou ditar ali é enviado ao nosso servidor e à Anthropic só para preencher o formulário; não guardamos esse texto, apenas as missões que você criar depois. O botão de microfone dessas páginas usa o reconhecimento de voz do próprio navegador (no Chrome o áudio vai para o Google, no Safari para a Apple); a LalaTask nunca recebe o áudio, só o texto que aparece no campo.',
          'Tarefas mandadas por link pelo aplicativo: quando você manda uma tarefa por link com a conta aberta, guardamos a tarefa, o nome que você digitou para quem vai receber, o recado que essa pessoa pode deixar e as datas, tudo ligado à sua conta. Quem tem o link vê a tarefa, esse nome e o nome do seu perfil, nunca o seu e-mail. Quem recebe não precisa de conta. Depois de 30 dias sem uso o link para de funcionar, mas a tarefa continua na sua lista; você pode cancelá-la quando quiser, o que desativa o link. Essas tarefas são apagadas quando você exclui sua conta. Se alguém mandou uma tarefa para você assim e você quer que seu nome ou recado seja removido, fale com a gente no endereço abaixo.',
        ],
      },
      {
        h: '2. Informações geradas pelo uso',
        p: [
          'Como você nos encontrou: quando você cria uma conta pelo site, guardamos o nome do site que trouxe você (ou a etiqueta de campanha do link), a primeira página que você abriu e o seu idioma. Se você quiser responder "Como você conheceu o LalaTask?", guardamos também a resposta. Usamos isso só para entender como as pessoas encontram o LalaTask.',
          'Totais do site: nas nossas páginas públicas contamos visitas, alguns cliques em botões e missões criadas, abertas e concluídas, por dia, página e site (ou etiqueta do link) de onde veio a visita. Guardamos só as somas: sem cookie, sem identificador, sem endereço IP e nada que aponte para uma pessoa. Não contamos quem está com a conta aberta.',
          'Rede social: quem você segue e os usuários que você bloqueia ou denuncia.',
          'Token de notificação do dispositivo: se você ativar as notificações, guardamos um token do Firebase Cloud Messaging para enviar avisos de tarefas e mensagens. Você pode desativar as notificações a qualquer momento nas configurações do dispositivo.',
          'Localização do dispositivo (opcional): o app pede sua localização precisa apenas enquanto está aberto, nunca em segundo plano, e somente se você permitir. Ela é usada para posicionar o pino quando você toca em "Usar minha localização", para mostrar a que distância você está do local de uma tarefa (calculado no seu aparelho) e — quando a tarefa exige estar no local — para conferir sua posição no momento em que você a conclui. Nessa conferência sua posição é enviada ao nosso servidor, comparada com o local da tarefa e descartada; não a armazenamos nem mantemos histórico de localização.',
          'Registros técnicos: logs de servidor padrão (por exemplo, endereço IP, data/hora, diagnósticos de erro) necessários para operar e proteger o serviço.',
        ],
      },
      {
        h: '3. Como usamos suas informações',
        p: [
          'Para fornecer o serviço: entregar tarefas às pessoas para quem você as envia, exibir conversas e mostrar perfis e ofertas.',
          'Para enviar as notificações que você ativou sobre tarefas e mensagens.',
          'Para manter o serviço seguro — aplicar bloqueios, tratar denúncias e prevenir abusos.',
          'Para preencher o formulário de uma tarefa a partir da sua descrição, quando você usa "Preencher com IA".',
          'Para mostrar onde uma tarefa acontece e, quando quem a enviou exigir, confirmar que você está no local ao concluí-la.',
          'Não vendemos suas informações pessoais e não as usamos para publicidade de terceiros.',
        ],
      },
      {
        h: '4. Quem pode ver suas informações',
        p: [
          'Outros usuários: seu nome, dados de perfil e foto de perfil ficam visíveis para as pessoas com quem você interage. Tarefas, mensagens e ofertas são compartilhadas apenas com as pessoas para quem são enviadas ou publicadas.',
          'Pessoas que você bloqueia não podem iniciar conversas nem enviar tarefas ou pedidos de oferta, e você também não pode contatá-las.',
        ],
      },
      {
        h: '5. Prestadores de serviço',
        p: [
          'Usamos alguns processadores para operar o serviço e compartilhamos apenas o necessário com cada um: a Amazon Web Services (S3) armazena as imagens enviadas; o Google Firebase Cloud Messaging entrega as notificações; a Neon e a Render hospedam nosso banco de dados e servidores; a Anthropic (API do Claude) processa o texto que você envia pelo "Preencher com IA" para preencher o formulário da tarefa (ou, nas páginas de missão por link, o formulário das missões) e, pelos seus termos comerciais, não o usa para treinar seus modelos. Os mapas são desenhados pelo Google Maps no Android e pelo Apple Maps no iOS, e os nomes de local sugeridos vêm dos serviços de localização do seu aparelho; para isso, o aparelho envia a área ou o ponto do mapa em exibição diretamente ao Google ou à Apple. "Abrir no Maps" entrega o local da tarefa ao app de mapas do seu aparelho. Nas páginas de missão por link, os mapas são desenhados com o OpenStreetMap: seu navegador carrega as imagens do mapa dos servidores do OpenStreetMap, e o endereço que você busca é enviado ao serviço de busca do OpenStreetMap (Nominatim). Esses provedores tratam os dados em nosso nome, sob seus próprios termos de segurança e privacidade.',
        ],
      },
      {
        h: '6. Retenção e exclusão de dados',
        p: [
          'Mantemos suas informações enquanto sua conta estiver ativa. Você pode excluir sua conta a qualquer momento em Perfil → Excluir conta no aplicativo.',
          'Excluir sua conta remove permanentemente seu perfil, suas conversas e mensagens e suas conexões de seguidores. Alguns registros podem permanecer brevemente em backups criptografados antes de serem sobrescritos, e podemos reter informações limitadas quando exigido por lei.',
        ],
      },
      {
        h: '7. Seus direitos',
        p: [
          'Você pode acessar e atualizar seu perfil no aplicativo, alterar sua senha e excluir sua conta. Dependendo de onde você mora (por exemplo, a LGPD no Brasil ou o GDPR na UE/Reino Unido), você também pode ter o direito de solicitar uma cópia dos seus dados ou de se opor a certos tratamentos. Para exercê-los, entre em contato pelo endereço abaixo.',
        ],
      },
      {
        h: '8. Crianças',
        p: [
          'O LalaTask não se destina a menores de 13 anos e não coletamos intencionalmente informações deles. Se você acredita que uma criança nos forneceu dados pessoais, entre em contato e os excluiremos.',
        ],
      },
      {
        h: '9. Segurança',
        p: [
          'As senhas são armazenadas como hash, o tráfego usa HTTPS e os arquivos enviados ficam em um bucket privado, servido apenas por meio do nosso aplicativo. Nenhum método de transmissão ou armazenamento é perfeitamente seguro, mas trabalhamos para proteger suas informações.',
        ],
      },
      {
        h: '10. Alterações',
        p: [
          'Podemos atualizar esta política à medida que o serviço evolui. Mudanças relevantes serão refletidas na data de "Última atualização" acima e, quando cabível, em um aviso dentro do aplicativo.',
        ],
      },
      {
        h: '11. Contato',
        p: [
          `Dúvidas ou solicitações sobre sua privacidade? Escreva para ${CONTACT_EMAIL}.`,
        ],
      },
    ],
    back: 'Voltar ao início',
  },
}

export function Privacy() {
  const { locale, setLocale } = useLandingLocale()
  const c = CONTENT[locale]

  useEffect(() => {
    const prevTitle = document.title
    const prevLang = document.documentElement.lang
    document.title = `${c.title} · LalaTask`
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en'
    return () => {
      document.title = prevTitle
      document.documentElement.lang = prevLang
    }
  }, [c.title, locale])

  return (
    <div className="min-h-full bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 text-slate-200">
      <header className="sticky top-0 z-20 border-b border-slate-800/60 bg-slate-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <img src={detectiveUrl} alt="" className="h-7 w-7" />
            <span className="text-lg font-bold tracking-tight text-white">LalaTask</span>
          </Link>
          <div className="flex overflow-hidden rounded-full border border-slate-700 text-xs font-semibold">
            {(['en', 'pt'] as const).map(l => (
              <button
                key={l}
                onClick={() => setLocale(l)}
                className={`px-2.5 py-1 transition ${
                  locale === l ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {l === 'en' ? 'EN' : 'PT'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-white">{c.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{c.updated}</p>

        <div className="mt-6 space-y-4">
          {c.intro.map((p, i) => (
            <p key={i} className="leading-relaxed text-slate-300">
              {p}
            </p>
          ))}
        </div>

        <div className="mt-10 space-y-8">
          {c.sections.map(s => (
            <section key={s.h}>
              <h2 className="text-lg font-semibold text-white">{s.h}</h2>
              <div className="mt-2 space-y-2">
                {s.p.map((p, i) => (
                  <p key={i} className="leading-relaxed text-slate-300">
                    {p}
                  </p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-12 border-t border-slate-800/60 pt-6">
          <Link to="/" className="text-sm text-indigo-400 hover:text-indigo-300">
            ← {c.back}
          </Link>
        </div>
      </main>
    </div>
  )
}
