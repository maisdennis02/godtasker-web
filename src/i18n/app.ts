import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { LOCALE_KEY, detectLocale } from './landing'
import type { Locale } from './landing'

// Copy for sign-in and the signed-in home (menu, dashboard, tasks). The other
// signed-in pages are still English only.

const en = {
  // sign-in
  loginTitle: 'Welcome back',
  registerTitle: 'Create your account',
  forgotTitle: 'Reset your password',
  userName: 'Username',
  userNamePlaceholder: 'how people will see you',
  email: 'Email',
  emailPlaceholder: 'you@example.com',
  password: 'Password',
  newPassword: 'New password',
  passwordHint: 'At least 8 characters',
  code: '6-digit code',
  wait: 'Please wait…',
  logIn: 'Log in',
  createAccount: 'Create account',
  sendCode: 'Send code',
  savePassword: 'Save and log in',
  resend: 'Send another code',
  forgotLink: 'Forgot your password?',
  forgotIntro: 'Tell us your account’s email and we’ll send you a code to set a new password.',
  codeSent:
    'If {email} has an account, a code is on its way. It expires in 15 minutes. Check your spam folder too.',
  or: 'or',
  toRegister: 'Need an account? Register',
  toLogin: 'Have an account? Log in',
  backToLogin: '← Back to log in',
  backHome: '← Back to home',
  errCredentials: 'Wrong email or password.',
  errExists: 'There is already an account with this email. Log in or reset your password.',
  errTooMany: 'Too many attempts. Wait a few minutes and try again.',
  errCode: 'Wrong or expired code.',
  errEmailDown: 'We can’t send emails right now. Try again later.',
  errGoogle: 'Google sign-in failed. Try again.',
  errNetwork: 'We couldn’t reach the server. Check your connection and try again.',
  errGeneric: 'Something went wrong. Check the fields and try again.',

  // menu
  navDashboard: 'Dashboard',
  navTasks: 'Tasks',
  navPeople: 'People',
  navOfferings: 'Offerings',
  navChat: 'Chat',
  navProfile: 'Profile',
  logOut: 'Log out',

  // first steps
  startTitle: 'Start here',
  startReceived: 'Do your first task',
  startReceivedBody: 'It’s waiting for you, takes a minute and earns your first points.',
  startReceivedCta: 'Open the task',
  startSend: 'Send a task to someone',
  startSendBody: 'Follow a person who uses LalaTask, then send them a task.',
  startSendCta: 'Find people',
  startLink: 'They’re not on LalaTask? Send a link, no account needed',
  startApp: 'Get the Android app to be notified about new tasks',
  startDone: 'Done',

  // how did you hear
  heardTitle: 'How did you hear about LalaTask?',
  heardGoogle: 'Google search',
  heardPlayStore: 'Google Play',
  heardFriend: 'A friend or co-worker',
  heardSocial: 'Social media',
  heardAi: 'ChatGPT or another AI',
  heardOther: 'Somewhere else',
  heardThanks: 'Thank you!',
  heardError: 'That didn’t save. Try again.',

  // dashboard
  morning: 'Good morning',
  afternoon: 'Good afternoon',
  evening: 'Good evening',
  subtitle: 'Here’s what’s on your plate today.',
  refresh: 'Refresh',
  refreshing: 'Refreshing…',
  loadError: 'Couldn’t load your dashboard.',
  tryAgain: 'Try again',
  overdue: 'Overdue',
  overdueHint: 'Past their due date',
  dueToday: 'Due today',
  dueTodayHint: 'Wrap these up today',
  dueTomorrow: 'Due tomorrow',
  dueTomorrowHint: 'Coming up next',
  inProgress: 'In progress',
  inProgressHint: 'Currently active',
  needsAction: 'needs action',
  allClear: 'all clear',
  following: 'following',
  followers: 'followers',
  managePeople: 'Manage people',
  sentTitle: 'Tasks you sent',
  sentCta: 'View sent',
  receivedTitle: 'Tasks you received',
  receivedCta: 'View received',
  chipInProgress: 'in progress',
  chipFinished: 'finished',
  chipCanceled: 'canceled',
  chipOverdue: 'overdue',
  chipToday: 'due today',
  chipTomorrow: 'due tomorrow',
  chipWeek: 'due this week',

  // tasks
  tSubtasks: 'Subtasks',
  tItem: 'Item',
  tStatus: 'Status',
  tRequester: 'Requester',
  tAssignee: 'Assignee',
  tStart: 'Start',
  tDue: 'Due',
  tStarted: 'Started',
  tCompleted: 'Completed',
  tCanceled: 'Canceled',
  tPending: 'Pending',
  tPoints: 'Points',
  tPrice: 'Price',
  tOverdue: 'Overdue',
  tDueToday: 'Due today',
  tDueTomorrow: 'Due tomorrow',
  tStartBtn: 'Start',
  tStarting: 'Starting…',
  tDone: 'Done',
  tFinishing: 'Finishing…',
  tGate: 'Tick every step to finish this task.',
  tEdit: 'Edit',
  tDelete: 'Delete',
  tDeleting: 'Deleting…',
  tNameOrEmail: 'Name or email',
  tDoneError: 'That didn’t finish. Try again.',
  tNeedsPhoto: 'This task ends with a photo, and the website can’t attach one yet. Finish it in the Android app.',
  tNeedsPlace: 'You have to be at the task’s place to finish it. Use the app on your phone when you get there.',
  tSent: 'Sent',
  tReceived: 'Received',
  tOpen: 'open',
  tNew: 'New task',
  tLoadError: 'Couldn’t load your tasks. Try again in a moment.',
  tEmptySent: 'You have no open tasks. Send one with + New task.',
  tEmptyReceived: 'Nothing on your plate — no open tasks assigned to you.',
  tSeeReceived: 'See the tasks you received',
  tEditTitle: 'Edit task',
  tSendTitle: 'Send a task',
  tAssigneeLabel: 'Who it’s for (name or email)',
  tAssigneeLocked: 'The assignee can’t be changed after a task is sent.',
  tTitle: 'Title',
  tDescription: 'Description',
  tStep: 'Step',
  tRemoveStep: 'Remove step',
  tAddStep: 'Add step',
  tStartDate: 'Start date',
  tDueDate: 'Due date',
  tPickStart: 'Pick a start date',
  tPickDue: 'Pick a due date',
  tSaving: 'Saving…',
  tSave: 'Save changes',
  tSending: 'Sending…',
  tSend: 'Send task',
  tFormError: 'That didn’t save. Check the fields and try again.',
}

const pt: Record<keyof typeof en, string> = {
  loginTitle: 'Que bom ver você de novo',
  registerTitle: 'Crie sua conta',
  forgotTitle: 'Criar uma nova senha',
  userName: 'Nome de usuário',
  userNamePlaceholder: 'como as pessoas vão ver você',
  email: 'E-mail',
  emailPlaceholder: 'voce@exemplo.com',
  password: 'Senha',
  newPassword: 'Nova senha',
  passwordHint: 'Pelo menos 8 caracteres',
  code: 'Código de 6 números',
  wait: 'Aguarde…',
  logIn: 'Entrar',
  createAccount: 'Criar conta',
  sendCode: 'Enviar código',
  savePassword: 'Salvar e entrar',
  resend: 'Enviar outro código',
  forgotLink: 'Esqueceu a senha?',
  forgotIntro: 'Diga o e-mail da sua conta e enviaremos um código para criar uma nova senha.',
  codeSent:
    'Se {email} tiver uma conta, o código está a caminho. Ele vale por 15 minutos. Olhe também a caixa de spam.',
  or: 'ou',
  toRegister: 'Não tem conta? Cadastre-se',
  toLogin: 'Já tem conta? Entre',
  backToLogin: '← Voltar para o login',
  backHome: '← Voltar ao início',
  errCredentials: 'E-mail ou senha incorretos.',
  errExists: 'Já existe uma conta com este e-mail. Entre ou crie uma nova senha.',
  errTooMany: 'Muitas tentativas. Espere alguns minutos e tente de novo.',
  errCode: 'Código incorreto ou vencido.',
  errEmailDown: 'Não conseguimos enviar e-mails agora. Tente mais tarde.',
  errGoogle: 'Não deu para entrar com o Google. Tente de novo.',
  errNetwork: 'Não conseguimos falar com o servidor. Confira sua conexão e tente de novo.',
  errGeneric: 'Algo deu errado. Confira os campos e tente de novo.',

  navDashboard: 'Início',
  navTasks: 'Tarefas',
  navPeople: 'Pessoas',
  navOfferings: 'Ofertas',
  navChat: 'Conversas',
  navProfile: 'Perfil',
  logOut: 'Sair',

  startTitle: 'Comece por aqui',
  startReceived: 'Faça sua primeira tarefa',
  startReceivedBody: 'Ela já está esperando você, leva um minuto e rende seus primeiros pontos.',
  startReceivedCta: 'Abrir a tarefa',
  startSend: 'Mande uma tarefa para alguém',
  startSendBody: 'Siga uma pessoa que usa o LalaTask e mande uma tarefa para ela.',
  startSendCta: 'Encontrar pessoas',
  startLink: 'A pessoa não usa o LalaTask? Mande um link, sem cadastro',
  startApp: 'Instale o app no Android para ser avisado de novas tarefas',
  startDone: 'Feito',

  heardTitle: 'Como você conheceu o LalaTask?',
  heardGoogle: 'Busca do Google',
  heardPlayStore: 'Google Play',
  heardFriend: 'Amigo ou colega',
  heardSocial: 'Redes sociais',
  heardAi: 'ChatGPT ou outra IA',
  heardOther: 'Outro lugar',
  heardThanks: 'Obrigado!',
  heardError: 'Não deu para salvar. Tente de novo.',

  morning: 'Bom dia',
  afternoon: 'Boa tarde',
  evening: 'Boa noite',
  subtitle: 'Veja o que você tem para hoje.',
  refresh: 'Atualizar',
  refreshing: 'Atualizando…',
  loadError: 'Não deu para carregar seu painel.',
  tryAgain: 'Tentar de novo',
  overdue: 'Atrasadas',
  overdueHint: 'Passaram do prazo',
  dueToday: 'Vencem hoje',
  dueTodayHint: 'Conclua ainda hoje',
  dueTomorrow: 'Vencem amanhã',
  dueTomorrowHint: 'As próximas da fila',
  inProgress: 'Em andamento',
  inProgressHint: 'Já iniciadas',
  needsAction: 'pede atenção',
  allClear: 'tudo certo',
  following: 'seguindo',
  followers: 'seguidores',
  managePeople: 'Ver pessoas',
  sentTitle: 'Tarefas enviadas',
  sentCta: 'Ver enviadas',
  receivedTitle: 'Tarefas recebidas',
  receivedCta: 'Ver recebidas',
  chipInProgress: 'em andamento',
  chipFinished: 'concluídas',
  chipCanceled: 'canceladas',
  chipOverdue: 'atrasadas',
  chipToday: 'vencem hoje',
  chipTomorrow: 'vencem amanhã',
  chipWeek: 'vencem nesta semana',

  tSubtasks: 'Passos',
  tItem: 'Item',
  tStatus: 'Situação',
  tRequester: 'Quem pediu',
  tAssignee: 'Quem faz',
  tStart: 'Início',
  tDue: 'Prazo',
  tStarted: 'Iniciada',
  tCompleted: 'Concluída',
  tCanceled: 'Cancelada',
  tPending: 'Não iniciada',
  tPoints: 'Pontos',
  tPrice: 'Preço',
  tOverdue: 'Atrasada',
  tDueToday: 'Vence hoje',
  tDueTomorrow: 'Vence amanhã',
  tStartBtn: 'Iniciar',
  tStarting: 'Iniciando…',
  tDone: 'Concluir',
  tFinishing: 'Concluindo…',
  tGate: 'Marque todos os passos para concluir a tarefa.',
  tEdit: 'Editar',
  tDelete: 'Excluir',
  tDeleting: 'Excluindo…',
  tNameOrEmail: 'Nome ou e-mail',
  tDoneError: 'Não deu para concluir. Tente de novo.',
  tNeedsPhoto: 'Esta tarefa termina com uma foto, e o site ainda não permite anexar. Conclua no app para Android.',
  tNeedsPlace: 'É preciso estar no local da tarefa para concluir. Use o app no celular quando chegar lá.',
  tSent: 'Enviadas',
  tReceived: 'Recebidas',
  tOpen: 'em aberto',
  tNew: 'Nova tarefa',
  tLoadError: 'Não deu para carregar suas tarefas. Tente de novo em instantes.',
  tEmptySent: 'Você não tem tarefas enviadas em aberto. Mande uma em + Nova tarefa.',
  tEmptyReceived: 'Tudo em dia: nenhuma tarefa em aberto para você.',
  tSeeReceived: 'Ver as tarefas que você recebeu',
  tEditTitle: 'Editar tarefa',
  tSendTitle: 'Mandar uma tarefa',
  tAssigneeLabel: 'Para quem (nome ou e-mail)',
  tAssigneeLocked: 'Depois de enviada, não dá para trocar a pessoa.',
  tTitle: 'Título',
  tDescription: 'Detalhes',
  tStep: 'Passo',
  tRemoveStep: 'Remover passo',
  tAddStep: 'Adicionar passo',
  tStartDate: 'Data de início',
  tDueDate: 'Prazo',
  tPickStart: 'Escolha o início',
  tPickDue: 'Escolha o prazo',
  tSaving: 'Salvando…',
  tSave: 'Salvar alterações',
  tSending: 'Enviando…',
  tSend: 'Mandar tarefa',
  tFormError: 'Não deu para salvar. Confira os campos e tente de novo.',
}

export type AppKey = keyof typeof en
export type AppT = (key: AppKey) => string

const messages: Record<Locale, Record<AppKey, string>> = { en, pt }

// The menu and the page inside it are separate components, so the choice lives
// in localStorage and every reader is told when it changes.
const listeners = new Set<() => void>()
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
function setLocale(locale: Locale) {
  localStorage.setItem(LOCALE_KEY, locale)
  listeners.forEach(listener => listener())
}

export function useAppLocale() {
  const locale = useSyncExternalStore(subscribe, detectLocale)
  const t = useCallback<AppT>(key => messages[locale][key], [locale])
  return { locale, setLocale, t }
}

export function useDocumentLang(locale: Locale) {
  useEffect(() => {
    const previous = document.documentElement.lang
    document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en'
    return () => {
      document.documentElement.lang = previous
    }
  }, [locale])
}

// Language tag for a new account: the browser's own when it agrees with what
// the person is reading, so en-GB stays en-GB.
export function signupLocale(): string {
  const locale = detectLocale()
  const browser = navigator.language ?? ''
  if (browser.toLowerCase().startsWith(locale)) return browser
  return locale === 'pt' ? 'pt-BR' : 'en'
}
