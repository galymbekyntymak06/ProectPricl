export type QuestOptionId = 'a' | 'b' | 'c';

export interface QuestOptionConfig {
  id: QuestOptionId;
  points: 0 | 5 | 10;
  labelKey: string;
  explanationKey: string;
}

export interface QuestQuestionConfig {
  id: string;
  topicKey: string;
  titleKey: string;
  scenarioKey: string;
  options: readonly QuestOptionConfig[];
}

export type ChecklistCategory = 'accounts' | 'browser' | 'devices';

export interface ChecklistItemConfig {
  id: string;
  category: ChecklistCategory;
  titleKey: string;
  tipKey: string;
  guideKey: string;
}

/**
 * Пятнадцать жизненных ситуаций для квеста «Безопасный ли ты пользователь?»
 * (ситуации 11–15 основаны на схемах, о которых в 2025–2026 годах предупреждали МВД РК и Нацбанк).
 */
export const QUEST_QUESTIONS: readonly QuestQuestionConfig[] = [
  {
    id: 'phishingEmail',
    topicKey: 'quest.topics.phishingEmail',
    titleKey: 'quest.questions.phishingEmail.title',
    scenarioKey: 'quest.questions.phishingEmail.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.phishingEmail.options.a.label',
        explanationKey: 'quest.questions.phishingEmail.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.phishingEmail.options.b.label',
        explanationKey: 'quest.questions.phishingEmail.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.phishingEmail.options.c.label',
        explanationKey: 'quest.questions.phishingEmail.options.c.explanation',
      },
    ],
  },
  {
    id: 'publicWifi',
    topicKey: 'quest.topics.publicWifi',
    titleKey: 'quest.questions.publicWifi.title',
    scenarioKey: 'quest.questions.publicWifi.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.publicWifi.options.a.label',
        explanationKey: 'quest.questions.publicWifi.options.a.explanation',
      },
      {
        id: 'b',
        points: 10,
        labelKey: 'quest.questions.publicWifi.options.b.label',
        explanationKey: 'quest.questions.publicWifi.options.b.explanation',
      },
      {
        id: 'c',
        points: 5,
        labelKey: 'quest.questions.publicWifi.options.c.label',
        explanationKey: 'quest.questions.publicWifi.options.c.explanation',
      },
    ],
  },
  {
    id: 'micAccess',
    topicKey: 'quest.topics.micAccess',
    titleKey: 'quest.questions.micAccess.title',
    scenarioKey: 'quest.questions.micAccess.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.micAccess.options.a.label',
        explanationKey: 'quest.questions.micAccess.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.micAccess.options.b.label',
        explanationKey: 'quest.questions.micAccess.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.micAccess.options.c.label',
        explanationKey: 'quest.questions.micAccess.options.c.explanation',
      },
    ],
  },
  {
    id: 'socialLogin',
    topicKey: 'quest.topics.socialLogin',
    titleKey: 'quest.questions.socialLogin.title',
    scenarioKey: 'quest.questions.socialLogin.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.socialLogin.options.a.label',
        explanationKey: 'quest.questions.socialLogin.options.a.explanation',
      },
      {
        id: 'b',
        points: 10,
        labelKey: 'quest.questions.socialLogin.options.b.label',
        explanationKey: 'quest.questions.socialLogin.options.b.explanation',
      },
      {
        id: 'c',
        points: 5,
        labelKey: 'quest.questions.socialLogin.options.c.label',
        explanationKey: 'quest.questions.socialLogin.options.c.explanation',
      },
    ],
  },
  {
    id: 'bankCall',
    topicKey: 'quest.topics.bankCall',
    titleKey: 'quest.questions.bankCall.title',
    scenarioKey: 'quest.questions.bankCall.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.bankCall.options.a.label',
        explanationKey: 'quest.questions.bankCall.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.bankCall.options.b.label',
        explanationKey: 'quest.questions.bankCall.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.bankCall.options.c.label',
        explanationKey: 'quest.questions.bankCall.options.c.explanation',
      },
    ],
  },
  {
    id: 'freeApp',
    topicKey: 'quest.topics.freeApp',
    titleKey: 'quest.questions.freeApp.title',
    scenarioKey: 'quest.questions.freeApp.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.freeApp.options.a.label',
        explanationKey: 'quest.questions.freeApp.options.a.explanation',
      },
      {
        id: 'b',
        points: 10,
        labelKey: 'quest.questions.freeApp.options.b.label',
        explanationKey: 'quest.questions.freeApp.options.b.explanation',
      },
      {
        id: 'c',
        points: 5,
        labelKey: 'quest.questions.freeApp.options.c.label',
        explanationKey: 'quest.questions.freeApp.options.c.explanation',
      },
    ],
  },
  {
    id: 'suspiciousLink',
    topicKey: 'quest.topics.suspiciousLink',
    titleKey: 'quest.questions.suspiciousLink.title',
    scenarioKey: 'quest.questions.suspiciousLink.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.suspiciousLink.options.a.label',
        explanationKey: 'quest.questions.suspiciousLink.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.suspiciousLink.options.b.label',
        explanationKey: 'quest.questions.suspiciousLink.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.suspiciousLink.options.c.label',
        explanationKey: 'quest.questions.suspiciousLink.options.c.explanation',
      },
    ],
  },
  {
    id: 'sharedComputer',
    topicKey: 'quest.topics.sharedComputer',
    titleKey: 'quest.questions.sharedComputer.title',
    scenarioKey: 'quest.questions.sharedComputer.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.sharedComputer.options.a.label',
        explanationKey: 'quest.questions.sharedComputer.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.sharedComputer.options.b.label',
        explanationKey: 'quest.questions.sharedComputer.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.sharedComputer.options.c.label',
        explanationKey: 'quest.questions.sharedComputer.options.c.explanation',
      },
    ],
  },
  {
    id: 'softwareUpdates',
    topicKey: 'quest.topics.softwareUpdates',
    titleKey: 'quest.questions.softwareUpdates.title',
    scenarioKey: 'quest.questions.softwareUpdates.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.softwareUpdates.options.a.label',
        explanationKey: 'quest.questions.softwareUpdates.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.softwareUpdates.options.b.label',
        explanationKey: 'quest.questions.softwareUpdates.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.softwareUpdates.options.c.label',
        explanationKey: 'quest.questions.softwareUpdates.options.c.explanation',
      },
    ],
  },
  {
    id: 'geotagPost',
    topicKey: 'quest.topics.geotagPost',
    titleKey: 'quest.questions.geotagPost.title',
    scenarioKey: 'quest.questions.geotagPost.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.geotagPost.options.a.label',
        explanationKey: 'quest.questions.geotagPost.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.geotagPost.options.b.label',
        explanationKey: 'quest.questions.geotagPost.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.geotagPost.options.c.label',
        explanationKey: 'quest.questions.geotagPost.options.c.explanation',
      },
    ],
  },
  {
    id: 'fakeDelivery',
    topicKey: 'quest.topics.fakeDelivery',
    titleKey: 'quest.questions.fakeDelivery.title',
    scenarioKey: 'quest.questions.fakeDelivery.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.fakeDelivery.options.a.label',
        explanationKey: 'quest.questions.fakeDelivery.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.fakeDelivery.options.b.label',
        explanationKey: 'quest.questions.fakeDelivery.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.fakeDelivery.options.c.label',
        explanationKey: 'quest.questions.fakeDelivery.options.c.explanation',
      },
    ],
  },
  {
    id: 'voiceClone',
    topicKey: 'quest.topics.voiceClone',
    titleKey: 'quest.questions.voiceClone.title',
    scenarioKey: 'quest.questions.voiceClone.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.voiceClone.options.a.label',
        explanationKey: 'quest.questions.voiceClone.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.voiceClone.options.b.label',
        explanationKey: 'quest.questions.voiceClone.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.voiceClone.options.c.label',
        explanationKey: 'quest.questions.voiceClone.options.c.explanation',
      },
    ],
  },
  {
    id: 'clinicCode',
    topicKey: 'quest.topics.clinicCode',
    titleKey: 'quest.questions.clinicCode.title',
    scenarioKey: 'quest.questions.clinicCode.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.clinicCode.options.a.label',
        explanationKey: 'quest.questions.clinicCode.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.clinicCode.options.b.label',
        explanationKey: 'quest.questions.clinicCode.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.clinicCode.options.c.label',
        explanationKey: 'quest.questions.clinicCode.options.c.explanation',
      },
    ],
  },
  {
    id: 'dropperOffer',
    topicKey: 'quest.topics.dropperOffer',
    titleKey: 'quest.questions.dropperOffer.title',
    scenarioKey: 'quest.questions.dropperOffer.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.dropperOffer.options.a.label',
        explanationKey: 'quest.questions.dropperOffer.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.dropperOffer.options.b.label',
        explanationKey: 'quest.questions.dropperOffer.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.dropperOffer.options.c.label',
        explanationKey: 'quest.questions.dropperOffer.options.c.explanation',
      },
    ],
  },
  {
    id: 'deepfakeInvest',
    topicKey: 'quest.topics.deepfakeInvest',
    titleKey: 'quest.questions.deepfakeInvest.title',
    scenarioKey: 'quest.questions.deepfakeInvest.scenario',
    options: [
      {
        id: 'a',
        points: 0,
        labelKey: 'quest.questions.deepfakeInvest.options.a.label',
        explanationKey: 'quest.questions.deepfakeInvest.options.a.explanation',
      },
      {
        id: 'b',
        points: 5,
        labelKey: 'quest.questions.deepfakeInvest.options.b.label',
        explanationKey: 'quest.questions.deepfakeInvest.options.b.explanation',
      },
      {
        id: 'c',
        points: 10,
        labelKey: 'quest.questions.deepfakeInvest.options.c.label',
        explanationKey: 'quest.questions.deepfakeInvest.options.c.explanation',
      },
    ],
  },
] as const;

/**
 * Четырнадцать практических шагов для чек-листа защиты приватности
 * (два последних — сервисы eGov для жителей Казахстана).
 */
export const CHECKLIST_ITEMS: readonly ChecklistItemConfig[] = [
  {
    id: 'passwordManager',
    category: 'accounts',
    titleKey: 'quest.checklist.items.passwordManager.title',
    tipKey: 'quest.checklist.items.passwordManager.tip',
    guideKey: 'quest.checklist.items.passwordManager.guide',
  },
  {
    id: 'twoFactorAuth',
    category: 'accounts',
    titleKey: 'quest.checklist.items.twoFactorAuth.title',
    tipKey: 'quest.checklist.items.twoFactorAuth.tip',
    guideKey: 'quest.checklist.items.twoFactorAuth.guide',
  },
  {
    id: 'trackerBlocker',
    category: 'browser',
    titleKey: 'quest.checklist.items.trackerBlocker.title',
    tipKey: 'quest.checklist.items.trackerBlocker.tip',
    guideKey: 'quest.checklist.items.trackerBlocker.guide',
  },
  {
    id: 'thirdPartyCookies',
    category: 'browser',
    titleKey: 'quest.checklist.items.thirdPartyCookies.title',
    tipKey: 'quest.checklist.items.thirdPartyCookies.tip',
    guideKey: 'quest.checklist.items.thirdPartyCookies.guide',
  },
  {
    id: 'privateDns',
    category: 'devices',
    titleKey: 'quest.checklist.items.privateDns.title',
    tipKey: 'quest.checklist.items.privateDns.tip',
    guideKey: 'quest.checklist.items.privateDns.guide',
  },
  {
    id: 'browserUpdates',
    category: 'browser',
    titleKey: 'quest.checklist.items.browserUpdates.title',
    tipKey: 'quest.checklist.items.browserUpdates.tip',
    guideKey: 'quest.checklist.items.browserUpdates.guide',
  },
  {
    id: 'appPermissions',
    category: 'devices',
    titleKey: 'quest.checklist.items.appPermissions.title',
    tipKey: 'quest.checklist.items.appPermissions.tip',
    guideKey: 'quest.checklist.items.appPermissions.guide',
  },
  {
    id: 'separateEmails',
    category: 'accounts',
    titleKey: 'quest.checklist.items.separateEmails.title',
    tipKey: 'quest.checklist.items.separateEmails.tip',
    guideKey: 'quest.checklist.items.separateEmails.guide',
  },
  {
    id: 'backupRecovery',
    category: 'accounts',
    titleKey: 'quest.checklist.items.backupRecovery.title',
    tipKey: 'quest.checklist.items.backupRecovery.tip',
    guideKey: 'quest.checklist.items.backupRecovery.guide',
  },
  {
    id: 'wifiAutoJoin',
    category: 'devices',
    titleKey: 'quest.checklist.items.wifiAutoJoin.title',
    tipKey: 'quest.checklist.items.wifiAutoJoin.tip',
    guideKey: 'quest.checklist.items.wifiAutoJoin.guide',
  },
  {
    id: 'socialPrivacy',
    category: 'accounts',
    titleKey: 'quest.checklist.items.socialPrivacy.title',
    tipKey: 'quest.checklist.items.socialPrivacy.tip',
    guideKey: 'quest.checklist.items.socialPrivacy.guide',
  },
  {
    id: 'lockScreen',
    category: 'devices',
    titleKey: 'quest.checklist.items.lockScreen.title',
    tipKey: 'quest.checklist.items.lockScreen.tip',
    guideKey: 'quest.checklist.items.lockScreen.guide',
  },
  {
    id: 'loanBan',
    category: 'accounts',
    titleKey: 'quest.checklist.items.loanBan.title',
    tipKey: 'quest.checklist.items.loanBan.tip',
    guideKey: 'quest.checklist.items.loanBan.guide',
  },
  {
    id: 'simCheck',
    category: 'devices',
    titleKey: 'quest.checklist.items.simCheck.title',
    tipKey: 'quest.checklist.items.simCheck.tip',
    guideKey: 'quest.checklist.items.simCheck.guide',
  },
] as const;
