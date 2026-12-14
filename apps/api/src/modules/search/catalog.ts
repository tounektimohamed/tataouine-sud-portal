import type { LocaleCode } from '@tataouine/shared';

export interface ServiceCatalogEntry {
  id: string;
  href: string;
  icon: string;
  title: Record<LocaleCode, string>;
  description: Record<LocaleCode, string>;
  keywords: Record<LocaleCode, string>;
}

/**
 * Catalogue structurel des télé-services du portail.
 * Les contenus éditoriaux restent gérés dans le CMS ; ce catalogue permet
 * au moteur de recherche de retrouver les routes de service qui ne sont pas
 * stockées comme pages CMS.
 */
export const SERVICE_CATALOG: ServiceCatalogEntry[] = [
  {
    id: 'service-waste-calendar',
    href: '/services/waste-calendar',
    icon: 'CalendarDays',
    title: {
      ar: 'رُزنامة جمع الفضلات حسب الحي',
      fr: 'Calendrier de collecte des déchets par quartier',
      en: 'Waste collection calendar by neighbourhood',
    },
    description: {
      ar: 'أيام وساعات ونوع جمع الفضلات في أحياء بلدية تطاوين الجنوبية، مع التنبيهات الاستثنائية.',
      fr: 'Jours, horaires et types de collecte dans les quartiers de Tataouine Sud, alertes exceptionnelles incluses.',
      en: 'Collection days, times and waste types across Tataouine South, including exceptional alerts.',
    },
    keywords: {
      ar: 'نفايات فضلات جمعية رزنامة حاوية تنظيف محيط',
      fr: 'déchets ordures collecte calendrier poubelle conteneur propreté environnement',
      en: 'waste collection calendar bins cleanliness environment',
    },
  },
  {
    id: 'service-emergency-numbers',
    href: '/services/emergency-numbers',
    icon: 'PhoneCall',
    title: {
      ar: 'أرقام الهاتف والنجدة',
      fr: "Numéros d'urgence et de contact",
      en: 'Emergency & utility numbers',
    },
    description: {
      ar: 'أرقام STEG وSONEDE وONAS ومصالح النظافة والمصلحة الفنية البلدية.',
      fr: 'Contacts STEG, SONEDE, ONAS, propreté et service technique municipal.',
      en: 'STEG, SONEDE, ONAS, cleanliness and municipal technical service contacts.',
    },
    keywords: {
      ar: 'هاتف نجدة كهرباء ماء تطهير ستاغ سوناد طوارئ',
      fr: 'urgence téléphone STEG SONEDE ONAS eau électricité assainissement',
      en: 'emergency phone STEG SONEDE ONAS water electricity sanitation',
    },
  },
  {
    id: 'service-faq',
    href: '/faq',
    icon: 'HelpCircle',
    title: {
      ar: 'الأسئلة الشائعة',
      fr: 'Questions fréquentes (FAQ)',
      en: 'Frequently Asked Questions',
    },
    description: {
      ar: 'أجوبة عن الوثائق والخدمات والرخص والرسوم البلدية.',
      fr: 'Réponses sur les documents, services, autorisations et taxes municipales.',
      en: 'Answers about documents, services, permits and municipal fees.',
    },
    keywords: {
      ar: 'مساعدة سؤال جواب وثائق إجراءات رخصة',
      fr: 'aide question réponse documents démarches permis',
      en: 'help question answer documents procedures permit',
    },
  },
  {
    id: 'service-building-permits',
    href: '/services/building-permits',
    icon: 'HardHat',
    title: {
      ar: 'متابعة رخص البناء',
      fr: 'Suivi des permis de bâtir',
      en: 'Building permit tracking',
    },
    description: {
      ar: 'متابعة مراحل دراسة مطلب رخصة البناء.',
      fr: "Suivez l'instruction de votre demande de permis de bâtir.",
      en: 'Track the processing stages of a building permit application.',
    },
    keywords: {
      ar: 'رخصة بناء تعمير هندسة معمارية وثائق',
      fr: 'permis bâtir construction urbanisme architecte',
      en: 'building permit construction planning architect',
    },
  },
  {
    id: 'service-electricity-permits',
    href: '/services/electricity-permits',
    icon: 'Zap',
    title: {
      ar: 'متابعة رخص الربط بالكهرباء',
      fr: "Suivi des autorisations d'électricité",
      en: 'Electricity connection permits',
    },
    description: {
      ar: 'متابعة مطلب الربط بالشبكة الكهربائية.',
      fr: 'Suivi des demandes de raccordement au réseau électrique.',
      en: 'Track electricity connection applications.',
    },
    keywords: {
      ar: 'كهرباء ربط ستاغ عداد',
      fr: 'électricité raccordement STEG compteur',
      en: 'electricity connection STEG meter',
    },
  },
  {
    id: 'service-water-permits',
    href: '/services/water-permits',
    icon: 'Droplets',
    title: {
      ar: 'متابعة رخص الربط بالماء',
      fr: "Suivi des autorisations d'eau",
      en: 'Water connection permits',
    },
    description: {
      ar: 'متابعة مطلب الربط بشبكة المياه.',
      fr: "Suivi des demandes de raccordement au réseau d'eau.",
      en: 'Track water connection applications.',
    },
    keywords: {
      ar: 'ماء ربط سوناد عداد',
      fr: 'eau raccordement SONEDE compteur',
      en: 'water connection SONEDE meter',
    },
  },
  {
    id: 'service-complaints',
    href: '/services/complaints',
    icon: 'MessageSquareWarning',
    title: {
      ar: 'تقديم ومتابعة شكوى',
      fr: 'Déposer et suivre une plainte',
      en: 'Submit & track a complaint',
    },
    description: {
      ar: 'الإبلاغ عن مشكلة في النظافة أو الطرقات أو التنوير ومتابعتها.',
      fr: 'Signaler un problème de propreté, voirie ou éclairage et suivre son traitement.',
      en: 'Report a cleanliness, road or lighting issue and track it.',
    },
    keywords: {
      ar: 'شكوى إبلاغ مشكل نظافة طريق تنوير',
      fr: 'plainte signalement problème propreté voirie éclairage',
      en: 'complaint report issue cleanliness road lighting',
    },
  },
  {
    id: 'service-gis',
    href: '/services/gis',
    icon: 'MapPin',
    title: {
      ar: 'نظم المعلومات الجغرافية (SIG)',
      fr: 'Carte interactive (SIG)',
      en: 'Interactive GIS map',
    },
    description: {
      ar: 'خريطة المدينة والمرافق والفضاءات البلدية.',
      fr: 'Carte des équipements et espaces municipaux.',
      en: 'Map of municipal facilities and spaces.',
    },
    keywords: {
      ar: 'خريطة موقع جغرافيا مرافق',
      fr: 'carte SIG géographie localisation équipements',
      en: 'map GIS location facilities',
    },
  },
  {
    id: 'service-external-competitions',
    href: '/services/external-competitions',
    icon: 'Award',
    title: {
      ar: 'المناظرات الخارجية',
      fr: 'Concours externes',
      en: 'External competitions',
    },
    description: {
      ar: 'الإعلانات والمناظرات الخارجية للبلدية.',
      fr: 'Avis et concours externes de la commune.',
      en: 'Municipal external notices and competitions.',
    },
    keywords: {
      ar: 'مناظرة مناظرات خارجية توظيف',
      fr: 'concours externe recrutement',
      en: 'competition recruitment',
    },
  },
  {
    id: 'service-civil-status',
    href: '/municipality/services/civil-status',
    icon: 'BookUser',
    title: {
      ar: 'خدمات الحالة المدنية',
      fr: 'Services de l’état civil',
      en: 'Civil status services',
    },
    description: {
      ar: 'شهادات الولادة والوفاة والزواج والدفاتر العائلية.',
      fr: 'Actes de naissance, décès, mariage et livret de famille.',
      en: 'Birth, death, marriage certificates and family record book.',
    },
    keywords: {
      ar: 'حالة مدنية ولادة وفاة زواج مضمون شهادة',
      fr: 'état civil naissance décès mariage extrait certificat',
      en: 'civil status birth death marriage certificate',
    },
  },
  {
    id: 'service-urban-admin',
    href: '/municipality/services/urban-admin',
    icon: 'Building2',
    title: {
      ar: 'الإدارة العمرانية',
      fr: 'Administration urbaine',
      en: 'Urban administration',
    },
    description: {
      ar: 'التهيئة العمرانية والتراخيص والبناء.',
      fr: 'Urbanisme, autorisations et construction.',
      en: 'Planning, permits and construction.',
    },
    keywords: {
      ar: 'تعمير تهيئة رخصة بناء',
      fr: 'urbanisme aménagement permis construction',
      en: 'urban planning permit construction',
    },
  },
  {
    id: 'service-taxes',
    href: '/municipality/services/taxes-payments',
    icon: 'Receipt',
    title: {
      ar: 'الأداءات والرسوم البلدية',
      fr: 'Prestations, taxes et redevances',
      en: 'Municipal fees and taxes',
    },
    description: {
      ar: 'المعاليم البلدية وأداء الخدمات.',
      fr: 'Redevances municipales et paiement des prestations.',
      en: 'Municipal fees and service payments.',
    },
    keywords: {
      ar: 'معاليم أداء رسوم مالية قباضة',
      fr: 'taxe redevance paiement fiscalité recette',
      en: 'fee tax payment municipal revenue',
    },
  },
  {
    id: 'service-commercial',
    href: '/municipality/services/commercial-activities',
    icon: 'Store',
    title: {
      ar: 'الأنشطة التجارية والحرفية',
      fr: 'Activités commerciales et artisanales',
      en: 'Commercial and artisanal activities',
    },
    description: {
      ar: 'تراخيص المحلات والأنشطة التجارية والصناعية.',
      fr: 'Autorisations des commerces et activités artisanales.',
      en: 'Permits for shops and craft activities.',
    },
    keywords: {
      ar: 'تجارة محل صناعة حرفة رخصة',
      fr: 'commerce boutique artisanat activité autorisation',
      en: 'shop trade craft business permit',
    },
  },
  {
    id: 'service-economic',
    href: '/municipality/services/economic-affairs',
    icon: 'Briefcase',
    title: {
      ar: 'الشؤون الاقتصادية',
      fr: 'Affaires économiques',
      en: 'Economic affairs',
    },
    description: {
      ar: 'المشاريع والاستثمار والتنمية المحلية.',
      fr: 'Projets, investissement et développement local.',
      en: 'Projects, investment and local development.',
    },
    keywords: {
      ar: 'اقتصاد استثمار مشروع تنمية',
      fr: 'économie investissement projet développement',
      en: 'economy investment project development',
    },
  },
  {
    id: 'service-access-info',
    href: '/citizen-relations/access-to-information',
    icon: 'FileSearch',
    title: {
      ar: 'النفاذ إلى المعلومة',
      fr: "Accès à l'information",
      en: 'Access to information',
    },
    description: {
      ar: 'طلب النفاذ إلى الوثائق الإدارية البلدية.',
      fr: "Demande d'accès aux documents administratifs municipaux.",
      en: 'Request access to municipal administrative documents.',
    },
    keywords: {
      ar: 'نفاذ معلومة وثيقة إدارية مطلب',
      fr: 'accès information document administratif demande',
      en: 'access information administrative document request',
    },
  },
];
