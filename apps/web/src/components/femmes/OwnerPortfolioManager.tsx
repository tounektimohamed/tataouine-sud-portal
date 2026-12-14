'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  FEMME_PORTFOLIO_STATUS_LABELS,
  pickLocalized,
  PLACEHOLDER_TATAOUINE,
  type FemmePortfolioStatusCode,
  type LocaleCode,
} from '@tataouine/shared';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Eye,
  FileText,
  ImagePlus,
  Info,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRoundPlus,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { localizeHref } from '@/lib/i18n';

type Draft = { ar: string; fr: string; en: string };

function emptyDraft(): Draft {
  return { ar: '', fr: '', en: '' };
}

function toDraft(value: unknown): Draft {
  const obj = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  return {
    ar: typeof obj.ar === 'string' ? obj.ar : '',
    fr: typeof obj.fr === 'string' ? obj.fr : '',
    en: typeof obj.en === 'string' ? obj.en : '',
  };
}

function hasDraft(value: Draft): boolean {
  return Boolean(value.ar.trim() || value.fr.trim() || value.en.trim());
}

function draftPayload(value: Draft): Draft {
  return {
    ar: value.ar.trim(),
    fr: value.fr.trim(),
    en: value.en.trim(),
  };
}

function LocalizedField({
  label,
  value,
  onChange,
  multiline = false,
  rows = 4,
  hint,
  required = false,
}: {
  label: string;
  value: Draft;
  onChange: (next: Draft) => void;
  multiline?: boolean;
  rows?: number;
  hint?: string;
  required?: boolean;
}) {
  const [lang, setLang] = useState<LocaleCode>('ar');
  const languages: Array<{ code: LocaleCode; label: string }> = [
    { code: 'ar', label: 'العربية' },
    { code: 'fr', label: 'Français' },
    { code: 'en', label: 'English' },
  ];
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-extrabold text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="flex gap-1">
          {languages.map((language) => (
            <button
              key={language.code}
              type="button"
              onClick={() => setLang(language.code)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold transition cursor-pointer ${
                lang === language.code
                  ? 'bg-[#02346D] text-white'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
              }`}
            >
              {language.code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {multiline ? (
        <textarea
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          value={value[lang]}
          onChange={(event) => onChange({ ...value, [lang]: event.target.value })}
          rows={rows}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/25"
        />
      ) : (
        <input
          dir={lang === 'ar' ? 'rtl' : 'ltr'}
          value={value[lang]}
          onChange={(event) => onChange({ ...value, [lang]: event.target.value })}
          className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#0E57CC]/25"
        />
      )}
      {hint && (
        <p className="text-[11px] text-slate-500 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{hint}</span>
        </p>
      )}
    </div>
  );
}

const EMPTY_CREATE = {
  publicName: '',
  activityNameJson: emptyDraft(),
  bioJson: emptyDraft(),
  savoirFaireJson: emptyDraft(),
  categoryId: '',
  quartierId: '',
  zoneLabel: '',
  contactPhone: '',
  contactWhatsapp: '',
  contactEmail: '',
  contactFacebook: '',
  contactInstagram: '',
  contactWebsite: '',
  showPhone: false,
  showWhatsapp: false,
  showEmail: false,
  showSocial: false,
  consentAccepted: false,
};

type CreateForm = typeof EMPTY_CREATE;

type ProductForm = {
  id?: string;
  nameJson: Draft;
  descriptionJson: Draft;
  priceLabel: string;
  imageUrl: string;
  sortOrder: number;
  isActive: boolean;
};

type BlockForm = {
  id?: string;
  type: 'TEXT' | 'IMAGE' | 'GALLERY' | 'CONTACT';
  title: Draft;
  body: Draft;
  url: string;
  alt: Draft;
  caption: Draft;
  urls: string;
  isVisible: boolean;
};

function emptyProduct(): ProductForm {
  return {
    nameJson: emptyDraft(),
    descriptionJson: emptyDraft(),
    priceLabel: '',
    imageUrl: '',
    sortOrder: 0,
    isActive: true,
  };
}

function emptyBlock(type: BlockForm['type']): BlockForm {
  return {
    type,
    title: emptyDraft(),
    body: emptyDraft(),
    url: '',
    alt: emptyDraft(),
    caption: emptyDraft(),
    urls: '',
    isVisible: true,
  };
}

export function OwnerPortfolioManager({ locale }: { locale: LocaleCode }) {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [categories, setCategories] = useState<any[]>([]);
  const [quartiers, setQuartiers] = useState<any[]>([]);
  const [texts, setTexts] = useState<Record<string, any>>({});
  const [portfolios, setPortfolios] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string>('');
  const [creating, setCreating] = useState(false);
  const [step, setStep] = useState(1);
  const [createForm, setCreateForm] = useState<CreateForm>({ ...EMPTY_CREATE });
  const [activeTab, setActiveTab] = useState<'fiche' | 'produits' | 'blocs' | 'consentement'>('fiche');

  const [fiche, setFiche] = useState<CreateForm>({ ...EMPTY_CREATE });
  const [productForm, setProductForm] = useState<ProductForm | null>(null);
  const [blocks, setBlocks] = useState<BlockForm[]>([]);
  const [uploadKind, setUploadKind] = useState('GALLERY');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [productUploadBusy, setProductUploadBusy] = useState(false);

  const labels = {
    ar: {
      title: 'فضاء المرأة المنتجة',
      subtitle: 'أنشئي صفحتك، أضيفي منتجاتك وصورك، وأرسليها للتحقق البلدي قبل النشر.',
      back: 'العودة إلى فضاء المواطن',
      logout: 'تسجيل الخروج',
      newPortfolio: 'صفحة جديدة',
      noPortfolio: 'ليس لديك صفحة بعد. ابدئي بإنشاء صفحتك الأولى.',
      steps: ['الهوية والنشاط', 'التقديم والمهارة', 'الاتصال والموافقة'],
      next: 'التالي',
      previous: 'السابق',
      create: 'إنشاء الصفحة',
      saving: 'جاري الحفظ...',
      publicName: 'الاسم العمومي',
      publicNameHint: 'الاسم الذي سيظهر في الدليل (اسمك أو اسم نشاطك).',
      activityName: 'اسم النشاط',
      activityNameHint: 'مثال: ورشة خياطة، منتجات الحليب، زراعة الخضر.',
      bio: 'نبذة تعريفية',
      bioHint: 'عرّفي بنشاطك وخبرتك وما يميز منتجاتك. يمكنك الكتابة بالعربية فقط حالياً.',
      savoirFaire: 'المهارة والمنهجية',
      savoirFaireHint: 'صفّي المواد والتقنيات ومراحل العمل إن أمكن.',
      category: 'صنف النشاط',
      quartier: 'الحي',
      zone: 'المنطقة / العنوان المختصر',
      zoneHint: 'لا تنشر عنواناً دقيقاً إن كنت لا ترغبين في ذلك. يمكن تركها فارغة.',
      contacts: 'معلومات الاتصال الاختيارية',
      contactsHint: 'لن تُنشر أي معلومة إلا إذا فعّلت مفتاح الإظهار المناسب.',
      phone: 'الهاتف',
      whatsapp: 'واتساب',
      email: 'البريد الإلكتروني',
      facebook: 'فيسبوك',
      instagram: 'إنستغرام',
      website: 'موقع ويب',
      showPhone: 'إظهار الهاتف',
      showWhatsapp: 'إظهار واتساب',
      showEmail: 'إظهار البريد',
      showSocial: 'إظهار الروابط الاجتماعية',
      consent: 'الموافقة الصريحة',
      consentHint: 'يجب الموافقة قبل إنشاء الصفحة. يمكنك سحب الموافقة أو حذف الصفحة لاحقاً.',
      required: 'يرجى إكمال الحقول المطلوبة في خطوة واحدة على الأقل بالعربية.',
      created: 'تم إنشاء الصفحة. يمكنك الآن إضافة الصور والمنتجات ثم إرسالها للتحقق.',
      status: 'الحالة',
      submittedAt: 'تاريخ الإرسال',
      publishedAt: 'تاريخ النشر',
      viewPublic: 'مشاهدة الصفحة',
      submit: 'إرسال للتحقق البلدي',
      submitted: 'تم إرسال الصفحة للتحقق البلدي.',
      revalidation: 'تم حفظ التعديلات. الصفحة الآن قيد التحقق البلدي من جديد.',
      save: 'حفظ التعديلات',
      saved: 'تم حفظ التعديلات.',
      tabFiche: 'البيانات الأساسية',
      tabProducts: 'المنتجات',
      tabBlocks: 'المحتوى',
      tabConsent: 'الموافقة والحذف',
      media: 'الصور',
      mediaHint: 'PNG أو JPEG أو WebP، بحد أقصى 6 ميغابايت. يتم ضغط الصور تلقائياً.',
      upload: 'رفع صورة',
      logo: 'الشعار',
      cover: 'صورة الغلاف',
      gallery: 'معرض الصور',
      productImage: 'صورة منتج',
      delete: 'حذف',
      confirmDelete: 'هل تريدين حذف هذه الصفحة نهائياً؟ لا يمكن التراجع.',
      deletePage: 'حذف الصفحة نهائياً',
      deletePageHint: 'سيتم حذف الصفحة والمنتجات والصور والموافقات المرتبطة بها.',
      productsTitle: 'منتجاتك',
      productsHint: 'أضيفي منتجاتك أو خدماتك مع وصف وسعر إرشادي اختياري.',
      addProduct: 'إضافة منتج',
      editProduct: 'تعديل المنتج',
      productName: 'اسم المنتج',
      productDesc: 'وصف المنتج',
      price: 'السعر الإرشادي',
      productImageHint: 'يمكنك رفع صورة منتج أو ترك الحقل فارغاً.',
      sortOrder: 'الترتيب',
      visible: 'ظاهر',
      saveProduct: 'حفظ المنتج',
      cancel: 'إلغاء',
      noProducts: 'لا توجد منتجات بعد.',
      blocksTitle: 'محرر المحتوى المبسّط',
      blocksHint: 'أنواع المحتوى المسموحة: نص، صورة، معرض صور، كتلة اتصال. لا يمكن إدراج HTML.',
      addBlock: 'إضافة كتلة',
      textBlock: 'نص',
      imageBlock: 'صورة',
      galleryBlock: 'معرض صور',
      contactBlock: 'اتصال',
      blockTitle: 'العنوان',
      blockBody: 'النص',
      blockUrl: 'رابط الصورة',
      blockUrls: 'روابط الصور (سطر لكل رابط)',
      blockCaption: 'شرح الصورة',
      saveBlocks: 'حفظ المحتوى',
      noBlocks: 'لا توجد كتل محتوى. يمكنك إضافة نص تعريفي أو معرض صور.',
      consentTitle: 'الموافقة على نشر البيانات',
      consentActive: 'موافقة نشطة',
      consentMissing: 'لا توجد موافقة نشطة. لا يمكن إرسال الصفحة أو نشرها.',
      renewConsent: 'تجديد الموافقة',
      consentRenewed: 'تم تجديد الموافقة.',
      moderationNote: 'ملاحظة البلدية',
      waiting: 'صفحتك قيد المراجعة من الفريق البلدي.',
      rejected: 'تم رفض الصفحة. راجعي ملاحظة البلدية ثم عدّلي وأعيدي الإرسال.',
      published: 'صفحتك منشورة الآن في دليل النساء المنتجات.',
      suspended: 'تم تعليق الصفحة. راجعي ملاحظة البلدية.',
      demo: 'نسخة تجريبية DÉMO',
      pendingValue: 'قيمة محلية في انتظار الاستكمال',
      authRequired: 'يرجى تسجيل الدخول للمتابعة.',
      errorGeneric: 'حدث خطأ. يرجى المحاولة مرة أخرى.',
      addMediaFirst: 'أضيفي صورة أولاً إن أردت.',
      allRequired: 'يرجى إكمال الحقول المطلوبة.',
    },
    fr: {
      title: 'Espace Femmes Entrepreneures',
      subtitle: 'Créez votre page, ajoutez vos produits et photos, puis soumettez-la à la validation municipale avant publication.',
      back: 'Retour à l’Espace Citoyen',
      logout: 'Se déconnecter',
      newPortfolio: 'Nouvelle page',
      noPortfolio: 'Vous n’avez pas encore de page. Créez votre première page.',
      steps: ['Identité & activité', 'Présentation & savoir-faire', 'Contacts & consentement'],
      next: 'Suivant',
      previous: 'Précédent',
      create: 'Créer ma page',
      saving: 'Enregistrement...',
      publicName: 'Nom public',
      publicNameHint: 'Le nom affiché dans l’annuaire (votre nom ou celui de votre activité).',
      activityName: 'Nom de l’activité',
      activityNameHint: 'Exemple : atelier de couture, produits laitiers, maraîchage.',
      bio: 'Présentation',
      bioHint: 'Présentez votre activité, votre expérience et ce qui distingue vos produits. Une seule langue suffit pour le brouillon.',
      savoirFaire: 'Savoir-faire',
      savoirFaireHint: 'Décrivez les matières, techniques et étapes de fabrication si possible.',
      category: 'Catégorie d’activité',
      quartier: 'Quartier',
      zone: 'Zone / adresse courte',
      zoneHint: 'N’indiquez pas d’adresse précise si vous ne le souhaitez pas. Ce champ peut rester vide.',
      contacts: 'Coordonnées optionnelles',
      contactsHint: 'Aucune information n’est publiée tant que vous n’activez pas l’affichage correspondant.',
      phone: 'Téléphone',
      whatsapp: 'WhatsApp',
      email: 'E-mail',
      facebook: 'Facebook',
      instagram: 'Instagram',
      website: 'Site web',
      showPhone: 'Afficher le téléphone',
      showWhatsapp: 'Afficher WhatsApp',
      showEmail: 'Afficher l’e-mail',
      showSocial: 'Afficher les liens sociaux',
      consent: 'Consentement explicite',
      consentHint: 'Le consentement est obligatoire avant la création. Vous pouvez le retirer ou supprimer la page à tout moment.',
      required: 'Veuillez compléter les champs obligatoires dans au moins une langue.',
      created: 'Page créée. Ajoutez des photos et des produits, puis soumettez-la pour validation.',
      status: 'Statut',
      submittedAt: 'Soumis le',
      publishedAt: 'Publié le',
      viewPublic: 'Voir la page publique',
      submit: 'Soumettre à validation',
      submitted: 'Page soumise à la validation municipale.',
      revalidation: 'Modifications enregistrées. La page repasse en validation municipale.',
      save: 'Enregistrer les modifications',
      saved: 'Modifications enregistrées.',
      tabFiche: 'Informations',
      tabProducts: 'Produits',
      tabBlocks: 'Contenu',
      tabConsent: 'Consentement & suppression',
      media: 'Photos',
      mediaHint: 'PNG, JPEG ou WebP, 6 Mo maximum. Les images sont compressées automatiquement.',
      upload: 'Téléverser',
      logo: 'Logo',
      cover: 'Couverture',
      gallery: 'Galerie',
      productImage: 'Image produit',
      delete: 'Supprimer',
      confirmDelete: 'Voulez-vous supprimer définitivement cette page ? Cette action est irréversible.',
      deletePage: 'Supprimer définitivement la page',
      deletePageHint: 'La page, ses produits, ses photos et ses consentements seront supprimés.',
      productsTitle: 'Vos produits',
      productsHint: 'Ajoutez vos produits ou services avec une description et un prix indicatif optionnel.',
      addProduct: 'Ajouter un produit',
      editProduct: 'Modifier le produit',
      productName: 'Nom du produit',
      productDesc: 'Description du produit',
      price: 'Prix indicatif',
      productImageHint: 'Vous pouvez téléverser une image produit ou laisser le champ vide.',
      sortOrder: 'Ordre',
      visible: 'Visible',
      saveProduct: 'Enregistrer le produit',
      cancel: 'Annuler',
      noProducts: 'Aucun produit pour le moment.',
      blocksTitle: 'Éditeur de contenu simplifié',
      blocksHint: 'Types autorisés : texte, image, galerie, bloc contact. Le HTML n’est pas autorisé.',
      addBlock: 'Ajouter un bloc',
      textBlock: 'Texte',
      imageBlock: 'Image',
      galleryBlock: 'Galerie',
      contactBlock: 'Contact',
      blockTitle: 'Titre',
      blockBody: 'Texte',
      blockUrl: 'URL de l’image',
      blockUrls: 'URLs des images (une par ligne)',
      blockCaption: 'Légende',
      saveBlocks: 'Enregistrer le contenu',
      noBlocks: 'Aucun bloc de contenu. Ajoutez un texte de présentation ou une galerie.',
      consentTitle: 'Consentement à la publication',
      consentActive: 'Consentement actif',
      consentMissing: 'Aucun consentement actif. La page ne peut pas être soumise ni publiée.',
      renewConsent: 'Renouveler le consentement',
      consentRenewed: 'Consentement renouvelé.',
      moderationNote: 'Note de la municipalité',
      waiting: 'Votre page est en cours d’examen par l’équipe municipale.',
      rejected: 'La page a été refusée. Consultez la note de la municipalité, modifiez puis soumettez à nouveau.',
      published: 'Votre page est publiée dans l’annuaire des femmes entrepreneures.',
      suspended: 'La page est suspendue. Consultez la note de la municipalité.',
      demo: 'Donnée de démonstration DÉMO',
      pendingValue: 'Valeur locale à compléter',
      authRequired: 'Veuillez vous connecter pour continuer.',
      errorGeneric: 'Une erreur est survenue. Veuillez réessayer.',
      addMediaFirst: 'Ajoutez d’abord une image si vous le souhaitez.',
      allRequired: 'Veuillez compléter les champs obligatoires.',
    },
    en: {
      title: 'Women Entrepreneurs Space',
      subtitle: 'Create your page, add products and photos, then submit it for municipal validation before publication.',
      back: 'Back to Citizen Space',
      logout: 'Sign out',
      newPortfolio: 'New page',
      noPortfolio: 'You do not have a page yet. Create your first page.',
      steps: ['Identity & activity', 'Presentation & know-how', 'Contacts & consent'],
      next: 'Next',
      previous: 'Back',
      create: 'Create my page',
      saving: 'Saving...',
      publicName: 'Public name',
      publicNameHint: 'The name displayed in the directory (your name or business name).',
      activityName: 'Activity name',
      activityNameHint: 'Example: sewing workshop, dairy products, market gardening.',
      bio: 'Presentation',
      bioHint: 'Present your activity, experience and what makes your products unique. One language is enough for the draft.',
      savoirFaire: 'Know-how',
      savoirFaireHint: 'Describe materials, techniques and production steps if possible.',
      category: 'Activity category',
      quartier: 'Neighbourhood',
      zone: 'Area / short address',
      zoneHint: 'Do not publish an exact address if you prefer not to. This field may remain empty.',
      contacts: 'Optional contact details',
      contactsHint: 'No information is published unless you enable the corresponding display switch.',
      phone: 'Phone',
      whatsapp: 'WhatsApp',
      email: 'Email',
      facebook: 'Facebook',
      instagram: 'Instagram',
      website: 'Website',
      showPhone: 'Show phone',
      showWhatsapp: 'Show WhatsApp',
      showEmail: 'Show email',
      showSocial: 'Show social links',
      consent: 'Explicit consent',
      consentHint: 'Consent is required before creation. You may withdraw it or delete the page at any time.',
      required: 'Please complete the required fields in at least one language.',
      created: 'Page created. You can now add photos and products, then submit it for validation.',
      status: 'Status',
      submittedAt: 'Submitted on',
      publishedAt: 'Published on',
      viewPublic: 'View public page',
      submit: 'Submit for municipal validation',
      submitted: 'Page submitted for municipal validation.',
      revalidation: 'Changes saved. The page is back in municipal validation.',
      save: 'Save changes',
      saved: 'Changes saved.',
      tabFiche: 'Information',
      tabProducts: 'Products',
      tabBlocks: 'Content',
      tabConsent: 'Consent & deletion',
      media: 'Photos',
      mediaHint: 'PNG, JPEG or WebP, 6 MB maximum. Images are compressed automatically.',
      upload: 'Upload',
      logo: 'Logo',
      cover: 'Cover',
      gallery: 'Gallery',
      productImage: 'Product image',
      delete: 'Delete',
      confirmDelete: 'Do you really want to delete this page permanently? This cannot be undone.',
      deletePage: 'Delete the page permanently',
      deletePageHint: 'The page, its products, photos and consents will be deleted.',
      productsTitle: 'Your products',
      productsHint: 'Add your products or services with a description and an optional indicative price.',
      addProduct: 'Add a product',
      editProduct: 'Edit product',
      productName: 'Product name',
      productDesc: 'Product description',
      price: 'Indicative price',
      productImageHint: 'You can upload a product image or leave the field empty.',
      sortOrder: 'Order',
      visible: 'Visible',
      saveProduct: 'Save product',
      cancel: 'Cancel',
      noProducts: 'No products yet.',
      blocksTitle: 'Simplified content editor',
      blocksHint: 'Allowed types: text, image, gallery, contact block. HTML is not allowed.',
      addBlock: 'Add a block',
      textBlock: 'Text',
      imageBlock: 'Image',
      galleryBlock: 'Gallery',
      contactBlock: 'Contact',
      blockTitle: 'Title',
      blockBody: 'Text',
      blockUrl: 'Image URL',
      blockUrls: 'Image URLs (one per line)',
      blockCaption: 'Caption',
      saveBlocks: 'Save content',
      noBlocks: 'No content blocks. Add a presentation text or a gallery.',
      consentTitle: 'Publication consent',
      consentActive: 'Active consent',
      consentMissing: 'No active consent. The page cannot be submitted or published.',
      renewConsent: 'Renew consent',
      consentRenewed: 'Consent renewed.',
      moderationNote: 'Municipality note',
      waiting: 'Your page is being reviewed by the municipal team.',
      rejected: 'The page was rejected. Read the municipality note, edit and submit again.',
      published: 'Your page is published in the women entrepreneurs directory.',
      suspended: 'The page is suspended. Read the municipality note.',
      demo: 'Demo data DÉMO',
      pendingValue: 'Local value to be completed',
      authRequired: 'Please log in to continue.',
      errorGeneric: 'Something went wrong. Please try again.',
      addMediaFirst: 'Add an image first if you wish.',
      allRequired: 'Please complete the required fields.',
    },
  }[locale];

  const selected = useMemo(
    () => portfolios.find((item) => item.id === selectedId) || null,
    [portfolios, selectedId]
  );

  useEffect(() => {
    const storedToken = localStorage.getItem('tat_token') || '';
    if (!storedToken) {
      router.push(`/${locale}/citizen/login`);
      return;
    }
    setToken(storedToken);
    Promise.all([
      apiFetch<{ user: any }>('/auth/me', { token: storedToken }),
      apiFetch<{ items: any[] }>('/femmes/categories'),
      apiFetch<{ items: any[] }>('/femmes/quartiers'),
      apiFetch<{ texts: Record<string, any> }>('/femmes/infos'),
    ])
      .then(([me, categoriesRes, quartiersRes, infosRes]) => {
        setUser(me.user);
        setCategories(categoriesRes.items || []);
        setQuartiers(quartiersRes.items || []);
        setTexts(infosRes.texts || {});
        return loadPortfolios(storedToken);
      })
      .catch(() => {
        setError(labels.authRequired);
        router.push(`/${locale}/citizen/login`);
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPortfolios = async (authToken = token) => {
    const res = await apiFetch<{ items: any[] }>('/femmes/me/portfolios', { token: authToken });
    const items = res.items || [];
    setPortfolios(items);
    setSelectedId((current) => current || items[0]?.id || '');
  };

  useEffect(() => {
    if (!selected) return;
    setFiche({
      publicName: selected.publicName || '',
      activityNameJson: toDraft(selected.activityNameJson),
      bioJson: toDraft(selected.bioJson),
      savoirFaireJson: toDraft(selected.savoirFaireJson),
      categoryId: selected.category?.id || '',
      quartierId: selected.quartier?.id || '',
      zoneLabel: selected.zoneLabel || '',
      contactPhone: selected.contactPhone || '',
      contactWhatsapp: selected.contactWhatsapp || '',
      contactEmail: selected.contactEmail || '',
      contactFacebook: selected.contactFacebook || '',
      contactInstagram: selected.contactInstagram || '',
      contactWebsite: selected.contactWebsite || '',
      showPhone: Boolean(selected.showPhone),
      showWhatsapp: Boolean(selected.showWhatsapp),
      showEmail: Boolean(selected.showEmail),
      showSocial: Boolean(selected.showSocial),
      consentAccepted: false,
    });
    setBlocks(
      (Array.isArray(selected.blocs) ? selected.blocs : []).map((block: any) => {
        const content = block.contentJson || {};
        return {
          id: block.id,
          type: block.type,
          title: toDraft(content.title),
          body: toDraft(content.body),
          url: typeof content.url === 'string' ? content.url : '',
          alt: toDraft(content.alt),
          caption: toDraft(content.caption),
          urls: Array.isArray(content.urls) ? content.urls.join('\n') : '',
          isVisible: block.isVisible !== false,
        };
      })
    );
    setProductForm(null);
  }, [selectedId, selected]);

  const showMessage = (value: string) => {
    setMessage(value);
    setError('');
    window.setTimeout(() => setMessage(''), 5000);
  };

  const showError = (value: string) => {
    setError(value);
    setMessage('');
  };

  const refreshSelected = async (authToken = token) => {
    const res = await apiFetch<{ items: any[] }>('/femmes/me/portfolios', { token: authToken });
    setPortfolios(res.items || []);
  };

  const validateCreateStep = (targetStep: number): boolean => {
    if (targetStep === 1) {
      if (!createForm.publicName.trim() || !createForm.categoryId || !hasDraft(createForm.activityNameJson)) {
        showError(labels.required);
        return false;
      }
    }
    if (targetStep === 2) {
      if (!hasDraft(createForm.bioJson)) {
        showError(labels.required);
        return false;
      }
    }
    return true;
  };

  const submitCreate = async () => {
    if (!validateCreateStep(2)) return;
    if (!createForm.consentAccepted) {
      showError(labels.consentHint);
      return;
    }
    setBusy(true);
    try {
      const payload = {
        publicName: createForm.publicName.trim(),
        activityNameJson: draftPayload(createForm.activityNameJson),
        bioJson: draftPayload(createForm.bioJson),
        ...(hasDraft(createForm.savoirFaireJson)
          ? { savoirFaireJson: draftPayload(createForm.savoirFaireJson) }
          : {}),
        categoryId: createForm.categoryId,
        quartierId: createForm.quartierId || null,
        ...(createForm.zoneLabel.trim() ? { zoneLabel: createForm.zoneLabel.trim() } : {}),
        contactPhone: createForm.contactPhone.trim(),
        contactWhatsapp: createForm.contactWhatsapp.trim(),
        contactEmail: createForm.contactEmail.trim(),
        contactFacebook: createForm.contactFacebook.trim(),
        contactInstagram: createForm.contactInstagram.trim(),
        contactWebsite: createForm.contactWebsite.trim(),
        showPhone: createForm.showPhone,
        showWhatsapp: createForm.showWhatsapp,
        showEmail: createForm.showEmail,
        showSocial: createForm.showSocial,
        consentAccepted: true,
        consentTextVersion: 'v1',
      };
      const res = await apiFetch<{ portfolio: any }>('/femmes/me/portfolios', {
        method: 'POST',
        token,
        body: JSON.stringify(payload),
      });
      await loadPortfolios();
      setSelectedId(res.portfolio.id);
      setCreating(false);
      setStep(1);
      setCreateForm({ ...EMPTY_CREATE });
      setActiveTab('fiche');
      showMessage(labels.created);
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const saveFiche = async () => {
    if (!selected) return;
    if (!fiche.publicName.trim() || !fiche.categoryId || !hasDraft(fiche.activityNameJson) || !hasDraft(fiche.bioJson)) {
      showError(labels.allRequired);
      return;
    }
    setBusy(true);
    try {
      await apiFetch(`/femmes/me/portfolios/${selected.id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({
          publicName: fiche.publicName.trim(),
          activityNameJson: draftPayload(fiche.activityNameJson),
          bioJson: draftPayload(fiche.bioJson),
          ...(hasDraft(fiche.savoirFaireJson)
            ? { savoirFaireJson: draftPayload(fiche.savoirFaireJson) }
            : {}),
          categoryId: fiche.categoryId,
          quartierId: fiche.quartierId || null,
          zoneLabel: fiche.zoneLabel.trim(),
          contactPhone: fiche.contactPhone.trim(),
          contactWhatsapp: fiche.contactWhatsapp.trim(),
          contactEmail: fiche.contactEmail.trim(),
          contactFacebook: fiche.contactFacebook.trim(),
          contactInstagram: fiche.contactInstagram.trim(),
          contactWebsite: fiche.contactWebsite.trim(),
          showPhone: fiche.showPhone,
          showWhatsapp: fiche.showWhatsapp,
          showEmail: fiche.showEmail,
          showSocial: fiche.showSocial,
        }),
      });
      await refreshSelected();
      const wasPublished = ['PUBLISHED', 'VALIDATED'].includes(selected.status);
      showMessage(wasPublished ? labels.revalidation : labels.saved);
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const submitForValidation = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/femmes/me/portfolios/${selected.id}/submit`, {
        method: 'POST',
        token,
      });
      await refreshSelected();
      showMessage(labels.submitted);
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const uploadMedia = async (file: File, kind = uploadKind) => {
    if (!selected) return null;
    setUploadBusy(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await apiFetch<{ item: any }>(
        `/femmes/me/portfolios/${selected.id}/medias?kind=${encodeURIComponent(kind)}`,
        { method: 'POST', token, body: formData }
      );
      await refreshSelected();
      showMessage(labels.saved);
      return res.item;
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
      return null;
    } finally {
      setUploadBusy(false);
    }
  };

  const deleteMedia = async (mediaId: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/femmes/me/portfolios/${selected.id}/medias/${mediaId}`, {
        method: 'DELETE',
        token,
      });
      await refreshSelected();
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const saveProduct = async () => {
    if (!selected || !productForm) return;
    if (!hasDraft(productForm.nameJson)) {
      showError(labels.allRequired);
      return;
    }
    setBusy(true);
    try {
      const payload = {
        nameJson: draftPayload(productForm.nameJson),
        ...(hasDraft(productForm.descriptionJson)
          ? { descriptionJson: draftPayload(productForm.descriptionJson) }
          : {}),
        priceLabel: productForm.priceLabel.trim(),
        imageUrl: productForm.imageUrl.trim(),
        sortOrder: Number(productForm.sortOrder) || 0,
        isActive: productForm.isActive,
      };
      if (productForm.id) {
        await apiFetch(`/femmes/me/portfolios/${selected.id}/produits/${productForm.id}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/femmes/me/portfolios/${selected.id}/produits`, {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
      }
      setProductForm(null);
      await refreshSelected();
      showMessage(labels.saved);
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const deleteProduct = async (productId: string) => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/femmes/me/portfolios/${selected.id}/produits/${productId}`, {
        method: 'DELETE',
        token,
      });
      await refreshSelected();
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const saveBlocks = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const payload = {
        blocks: blocks.map((block, index) => {
          const contentJson: Record<string, unknown> = {};
          if (block.type === 'TEXT') {
            if (hasDraft(block.title)) contentJson.title = draftPayload(block.title);
            contentJson.body = draftPayload(block.body);
          } else if (block.type === 'IMAGE') {
            contentJson.url = block.url.trim();
            if (hasDraft(block.alt)) contentJson.alt = draftPayload(block.alt);
            if (hasDraft(block.caption)) contentJson.caption = draftPayload(block.caption);
          } else if (block.type === 'GALLERY') {
            contentJson.urls = block.urls
              .split(/\r?\n/)
              .map((url) => url.trim())
              .filter(Boolean);
            if (hasDraft(block.caption)) contentJson.caption = draftPayload(block.caption);
          } else {
            if (hasDraft(block.title)) contentJson.title = draftPayload(block.title);
          }
          return {
            type: block.type,
            contentJson,
            sortOrder: index,
            isVisible: block.isVisible,
          };
        }),
      };
      await apiFetch(`/femmes/me/portfolios/${selected.id}/blocs`, {
        method: 'PUT',
        token,
        body: JSON.stringify(payload),
      });
      await refreshSelected();
      showMessage(labels.saved);
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const renewConsent = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await apiFetch(`/femmes/me/portfolios/${selected.id}/consent`, {
        method: 'POST',
        token,
        body: JSON.stringify({ accepted: true, textVersion: 'v1' }),
      });
      await refreshSelected();
      showMessage(labels.consentRenewed);
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const deletePortfolio = async () => {
    if (!selected) return;
    if (!window.confirm(labels.confirmDelete)) return;
    setBusy(true);
    try {
      await apiFetch(`/femmes/me/portfolios/${selected.id}`, { method: 'DELETE', token });
      const res = await apiFetch<{ items: any[] }>('/femmes/me/portfolios', { token });
      setPortfolios(res.items || []);
      setSelectedId(res.items?.[0]?.id || '');
      setCreating(!res.items?.length);
      setMessage('');
    } catch (err) {
      showError(err instanceof Error ? err.message : labels.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    localStorage.removeItem('tat_token');
    localStorage.removeItem('tat_user');
    router.push(`/${locale}/citizen/login`);
  };

  const statusLabel = (status: string) =>
    FEMME_PORTFOLIO_STATUS_LABELS[status as FemmePortfolioStatusCode]?.[locale] || status;

  if (loading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 flex items-center justify-center gap-3 text-sm font-bold text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" />
        {labels.saving}
      </div>
    );
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <header className="bg-[#02346D] text-white rounded-3xl p-5 sm:p-7 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-[#FFCE20]" />
              {labels.title}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100 max-w-2xl leading-relaxed">{labels.subtitle}</p>
            {user && (
              <p className="text-[11px] text-blue-200">
                {user.fullName} · {user.role}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={localizeHref(locale, '/citizen/dashboard')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              {labels.back}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {labels.logout}
            </button>
          </div>
        </div>
      </header>

      {message && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-4 py-3 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 text-red-700 px-4 py-3 text-xs font-bold flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 space-y-3">
          <div className="bg-white rounded-2xl border border-slate-200 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                {labels.tabFiche}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCreating(true);
                  setStep(1);
                  setCreateForm({ ...EMPTY_CREATE });
                }}
                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0E57CC] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {labels.newPortfolio}
              </button>
            </div>
            {portfolios.length === 0 && !creating && (
              <p className="px-1 py-2 text-xs text-slate-500">{labels.noPortfolio}</p>
            )}
            {portfolios.map((portfolio) => (
              <button
                key={portfolio.id}
                type="button"
                onClick={() => {
                  setSelectedId(portfolio.id);
                  setCreating(false);
                }}
                className={`w-full text-start rounded-xl px-3 py-2.5 transition cursor-pointer border ${
                  selectedId === portfolio.id && !creating
                    ? 'bg-[#02346D] text-white border-[#02346D]'
                    : 'bg-[#F8FAFE] text-[#02346D] border-slate-100 hover:bg-[#EBF1FC]'
                }`}
              >
                <span className="block text-xs font-extrabold line-clamp-1">{portfolio.publicName}</span>
                <span
                  className={`block text-[10px] font-bold mt-0.5 ${
                    selectedId === portfolio.id && !creating ? 'text-blue-200' : 'text-slate-500'
                  }`}
                >
                  {statusLabel(portfolio.status)}
                </span>
              </button>
            ))}
            {creating && (
              <div className="rounded-xl border border-[#0E57CC]/30 bg-[#EBF1FC] px-3 py-2.5">
                <span className="block text-xs font-extrabold text-[#02346D]">{labels.newPortfolio}</span>
                <span className="block text-[10px] font-bold text-slate-500 mt-0.5">
                  {labels.steps[step - 1]}
                </span>
              </div>
            )}
          </div>

          {selected && !creating && (
            <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wide text-slate-400">
                {labels.status}
              </div>
              <div className="text-sm font-extrabold text-[#02346D]">{statusLabel(selected.status)}</div>
              {selected.isDemo && (
                <span className="inline-flex px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                  {labels.demo}
                </span>
              )}
              {selected.moderationNote && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900 leading-relaxed">
                  <span className="font-extrabold block mb-0.5">{labels.moderationNote}</span>
                  {selected.moderationNote}
                </div>
              )}
              {selected.status === 'PUBLISHED' && (
                <Link
                  href={localizeHref(locale, `/femmes/${selected.slug}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0E57CC] hover:underline"
                >
                  <Eye className="w-3.5 h-3.5" />
                  {labels.viewPublic}
                </Link>
              )}
              {['DRAFT', 'REJECTED', 'VALIDATED'].includes(selected.status) && (
                <button
                  type="button"
                  onClick={submitForValidation}
                  disabled={busy}
                  className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {labels.submit}
                </button>
              )}
              {selected.status === 'SUBMITTED' && (
                <p className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                  {labels.waiting}
                </p>
              )}
              {selected.status === 'REJECTED' && selected.moderationNote && (
                <p className="text-[11px] text-red-700 leading-relaxed">{labels.rejected}</p>
              )}
              {selected.status === 'SUSPENDED' && (
                <p className="text-[11px] text-red-700 leading-relaxed">{labels.suspended}</p>
              )}
              {selected.status === 'PUBLISHED' && (
                <p className="text-[11px] text-emerald-700 leading-relaxed">{labels.published}</p>
              )}
            </div>
          )}
        </aside>

        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {creating ? (
            <section className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base sm:text-lg font-extrabold text-[#02346D]">{labels.create}</h2>
                <span className="text-[11px] font-extrabold text-slate-500">
                  {step} / 3 · {labels.steps[step - 1]}
                </span>
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3].map((value) => (
                  <div
                    key={value}
                    className={`h-1.5 flex-1 rounded-full ${
                      value <= step ? 'bg-[#0E57CC]' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              {step === 1 && (
                <div className="space-y-4">
                  <label className="block space-y-1.5">
                    <span className="text-xs font-extrabold text-slate-700">{labels.publicName} *</span>
                    <input
                      value={createForm.publicName}
                      onChange={(event) => setCreateForm({ ...createForm, publicName: event.target.value })}
                      maxLength={120}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <span className="text-[11px] text-slate-500 flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      {labels.publicNameHint}
                    </span>
                  </label>
                  <LocalizedField
                    label={labels.activityName}
                    value={createForm.activityNameJson}
                    onChange={(value) => setCreateForm({ ...createForm, activityNameJson: value })}
                    hint={labels.activityNameHint}
                    required
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-extrabold text-slate-700">{labels.category} *</span>
                      <select
                        value={createForm.categoryId}
                        onChange={(event) => setCreateForm({ ...createForm, categoryId: event.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option value="">—</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {pickLocalized(category.nameJson, locale)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-extrabold text-slate-700">{labels.quartier}</span>
                      <select
                        value={createForm.quartierId}
                        onChange={(event) => setCreateForm({ ...createForm, quartierId: event.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option value="">—</option>
                        {quartiers.map((quartier) => (
                          <option key={quartier.id} value={quartier.id}>
                            {pickLocalized(quartier.nameJson, locale)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="block space-y-1.5">
                    <span className="text-xs font-extrabold text-slate-700">{labels.zone}</span>
                    <input
                      value={createForm.zoneLabel}
                      onChange={(event) => setCreateForm({ ...createForm, zoneLabel: event.target.value })}
                      maxLength={120}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <span className="text-[11px] text-slate-500">{labels.zoneHint}</span>
                  </label>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-4">
                  <LocalizedField
                    label={labels.bio}
                    value={createForm.bioJson}
                    onChange={(value) => setCreateForm({ ...createForm, bioJson: value })}
                    multiline
                    rows={5}
                    hint={labels.bioHint}
                    required
                  />
                  <LocalizedField
                    label={labels.savoirFaire}
                    value={createForm.savoirFaireJson}
                    onChange={(value) => setCreateForm({ ...createForm, savoirFaireJson: value })}
                    multiline
                    rows={4}
                    hint={labels.savoirFaireHint}
                  />
                </div>
              )}

              {step === 3 && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#F4F7FD] border border-slate-100 p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#02346D]">{labels.contacts}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{labels.contactsHint}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { key: 'contactPhone', label: labels.phone, showKey: 'showPhone', type: 'tel' },
                        { key: 'contactWhatsapp', label: labels.whatsapp, showKey: 'showWhatsapp', type: 'tel' },
                        { key: 'contactEmail', label: labels.email, showKey: 'showEmail', type: 'email' },
                        { key: 'contactFacebook', label: labels.facebook, showKey: 'showSocial', type: 'url' },
                        { key: 'contactInstagram', label: labels.instagram, showKey: 'showSocial', type: 'url' },
                        { key: 'contactWebsite', label: labels.website, showKey: 'showSocial', type: 'url' },
                      ].map((field) => (
                        <label key={field.key} className="block space-y-1">
                          <span className="text-[11px] font-extrabold text-slate-600">{field.label}</span>
                          <input
                            type={field.type}
                            value={(createForm as any)[field.key]}
                            onChange={(event) =>
                              setCreateForm({ ...createForm, [field.key]: event.target.value } as CreateForm)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                            dir="ltr"
                          />
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                            <input
                              type="checkbox"
                              checked={Boolean((createForm as any)[field.showKey])}
                              onChange={(event) =>
                                setCreateForm({ ...createForm, [field.showKey]: event.target.checked } as CreateForm)
                              }
                              className="w-3.5 h-3.5"
                            />
                            {field.showKey === 'showPhone'
                              ? labels.showPhone
                              : field.showKey === 'showWhatsapp'
                                ? labels.showWhatsapp
                                : field.showKey === 'showEmail'
                                  ? labels.showEmail
                                  : labels.showSocial}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
                    <h3 className="text-sm font-extrabold text-amber-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4" />
                      {labels.consent}
                    </h3>
                    <p className="text-[11px] text-amber-900 leading-relaxed whitespace-pre-line">
                      {pickLocalized(texts['femmesSpace.consentText'], locale)}
                    </p>
                    <label className="flex items-start gap-2 text-xs font-bold text-amber-900">
                      <input
                        type="checkbox"
                        checked={createForm.consentAccepted}
                        onChange={(event) =>
                          setCreateForm({ ...createForm, consentAccepted: event.target.checked })
                        }
                        className="w-4 h-4 mt-0.5"
                      />
                      {labels.consentHint}
                    </label>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => (step > 1 ? setStep(step - 1) : setCreating(false))}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold hover:bg-slate-200 cursor-pointer"
                >
                  {step > 1 ? labels.previous : labels.cancel}
                </button>
                {step < 3 ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (validateCreateStep(step)) setStep(step + 1);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] cursor-pointer"
                  >
                    {labels.next}
                    <ArrowRight className="w-4 h-4 rtl:rotate-180" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={submitCreate}
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] disabled:opacity-60 cursor-pointer"
                  >
                    <UserRoundPlus className="w-4 h-4" />
                    {busy ? labels.saving : labels.create}
                  </button>
                )}
              </div>
            </section>
          ) : !selected ? (
            <section className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
              <UserRoundPlus className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-600 font-semibold">{labels.noPortfolio}</p>
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold cursor-pointer"
              >
                {labels.create}
              </button>
            </section>
          ) : (
            <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="flex flex-wrap gap-1 p-2 border-b border-slate-100 bg-[#F8FAFE]">
                {[
                  { key: 'fiche', label: labels.tabFiche, icon: FileText },
                  { key: 'produits', label: labels.tabProducts, icon: Package },
                  { key: 'blocs', label: labels.tabBlocks, icon: ImagePlus },
                  { key: 'consentement', label: labels.tabConsent, icon: ShieldCheck },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key as typeof activeTab)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-extrabold transition cursor-pointer ${
                        activeTab === tab.key
                          ? 'bg-[#02346D] text-white'
                          : 'text-[#02346D] hover:bg-[#EBF1FC]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {activeTab === 'fiche' && (
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-extrabold text-slate-700">{labels.publicName} *</span>
                      <input
                        value={fiche.publicName}
                        onChange={(event) => setFiche({ ...fiche, publicName: event.target.value })}
                        maxLength={120}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                      />
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-extrabold text-slate-700">{labels.category} *</span>
                      <select
                        value={fiche.categoryId}
                        onChange={(event) => setFiche({ ...fiche, categoryId: event.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option value="">—</option>
                        {categories.map((category) => (
                          <option key={category.id} value={category.id}>
                            {pickLocalized(category.nameJson, locale)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <LocalizedField
                    label={labels.activityName}
                    value={fiche.activityNameJson}
                    onChange={(value) => setFiche({ ...fiche, activityNameJson: value })}
                    hint={labels.activityNameHint}
                    required
                  />
                  <LocalizedField
                    label={labels.bio}
                    value={fiche.bioJson}
                    onChange={(value) => setFiche({ ...fiche, bioJson: value })}
                    multiline
                    rows={5}
                    hint={labels.bioHint}
                    required
                  />
                  <LocalizedField
                    label={labels.savoirFaire}
                    value={fiche.savoirFaireJson}
                    onChange={(value) => setFiche({ ...fiche, savoirFaireJson: value })}
                    multiline
                    rows={4}
                    hint={labels.savoirFaireHint}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-extrabold text-slate-700">{labels.quartier}</span>
                      <select
                        value={fiche.quartierId}
                        onChange={(event) => setFiche({ ...fiche, quartierId: event.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white"
                      >
                        <option value="">—</option>
                        {quartiers.map((quartier) => (
                          <option key={quartier.id} value={quartier.id}>
                            {pickLocalized(quartier.nameJson, locale)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block space-y-1.5">
                      <span className="text-xs font-extrabold text-slate-700">{labels.zone}</span>
                      <input
                        value={fiche.zoneLabel}
                        onChange={(event) => setFiche({ ...fiche, zoneLabel: event.target.value })}
                        maxLength={120}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
                      />
                    </label>
                  </div>

                  <div className="rounded-2xl bg-[#F4F7FD] border border-slate-100 p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#02346D]">{labels.contacts}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{labels.contactsHint}</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { key: 'contactPhone', label: labels.phone, showKey: 'showPhone', type: 'tel' },
                        { key: 'contactWhatsapp', label: labels.whatsapp, showKey: 'showWhatsapp', type: 'tel' },
                        { key: 'contactEmail', label: labels.email, showKey: 'showEmail', type: 'email' },
                        { key: 'contactFacebook', label: labels.facebook, showKey: 'showSocial', type: 'url' },
                        { key: 'contactInstagram', label: labels.instagram, showKey: 'showSocial', type: 'url' },
                        { key: 'contactWebsite', label: labels.website, showKey: 'showSocial', type: 'url' },
                      ].map((field) => (
                        <label key={field.key} className="block space-y-1">
                          <span className="text-[11px] font-extrabold text-slate-600">{field.label}</span>
                          <input
                            type={field.type}
                            value={(fiche as any)[field.key]}
                            onChange={(event) =>
                              setFiche({ ...fiche, [field.key]: event.target.value } as CreateForm)
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                            dir="ltr"
                          />
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                            <input
                              type="checkbox"
                              checked={Boolean((fiche as any)[field.showKey])}
                              onChange={(event) =>
                                setFiche({ ...fiche, [field.showKey]: event.target.checked } as CreateForm)
                              }
                              className="w-3.5 h-3.5"
                            />
                            {field.showKey === 'showPhone'
                              ? labels.showPhone
                              : field.showKey === 'showWhatsapp'
                                ? labels.showWhatsapp
                                : field.showKey === 'showEmail'
                                  ? labels.showEmail
                                  : labels.showSocial}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={saveFiche}
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      {busy ? labels.saving : labels.save}
                    </button>
                  </div>

                  <div className="border-t border-slate-100 pt-5 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#02346D]">{labels.media}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{labels.mediaHint}</p>
                    </div>
                    <div className="flex flex-wrap items-end gap-2">
                      <label className="block space-y-1">
                        <span className="text-[10px] font-extrabold text-slate-500">{labels.gallery}</span>
                        <select
                          value={uploadKind}
                          onChange={(event) => setUploadKind(event.target.value)}
                          className="h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                        >
                          <option value="LOGO">{labels.logo}</option>
                          <option value="COVER">{labels.cover}</option>
                          <option value="GALLERY">{labels.gallery}</option>
                          <option value="PRODUCT">{labels.productImage}</option>
                        </select>
                      </label>
                      <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] cursor-pointer">
                        {uploadBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        {labels.upload}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          disabled={uploadBusy}
                          onChange={async (event) => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file) await uploadMedia(file);
                          }}
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(selected.medias || []).map((media: any) => (
                        <div key={media.id} className="relative group rounded-xl overflow-hidden border border-slate-200">
                          <img src={media.url} alt="" className="w-full h-24 object-cover bg-slate-50" />
                          <span className="absolute top-1 start-1 px-1.5 py-0.5 rounded bg-black/60 text-white text-[9px] font-extrabold">
                            {media.kind}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteMedia(media.id)}
                            className="absolute top-1 end-1 p-1 rounded bg-red-600 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                            aria-label={labels.delete}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                    {(selected.medias || []).length === 0 && (
                      <p className="text-[11px] text-slate-400">{labels.addMediaFirst}</p>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'produits' && (
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#02346D]">{labels.productsTitle}</h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">{labels.productsHint}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProductForm(emptyProduct())}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {labels.addProduct}
                    </button>
                  </div>

                  {productForm && (
                    <div className="rounded-2xl border border-[#0E57CC]/25 bg-[#F8FAFE] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-extrabold text-[#02346D]">
                          {productForm.id ? labels.editProduct : labels.addProduct}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setProductForm(null)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 cursor-pointer"
                          aria-label={labels.cancel}
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <LocalizedField
                        label={labels.productName}
                        value={productForm.nameJson}
                        onChange={(value) => setProductForm({ ...productForm, nameJson: value })}
                        required
                      />
                      <LocalizedField
                        label={labels.productDesc}
                        value={productForm.descriptionJson}
                        onChange={(value) => setProductForm({ ...productForm, descriptionJson: value })}
                        multiline
                        rows={3}
                      />
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="block space-y-1">
                          <span className="text-[11px] font-extrabold text-slate-600">{labels.price}</span>
                          <input
                            value={productForm.priceLabel}
                            onChange={(event) =>
                              setProductForm({ ...productForm, priceLabel: event.target.value })
                            }
                            maxLength={60}
                            placeholder={PLACEHOLDER_TATAOUINE}
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                          />
                        </label>
                        <label className="block space-y-1">
                          <span className="text-[11px] font-extrabold text-slate-600">{labels.sortOrder}</span>
                          <input
                            type="number"
                            min={0}
                            value={productForm.sortOrder}
                            onChange={(event) =>
                              setProductForm({ ...productForm, sortOrder: Number(event.target.value) })
                            }
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                          />
                        </label>
                      </div>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-extrabold text-slate-600">{labels.blockUrl}</span>
                        <div className="flex flex-wrap gap-2">
                          <input
                            value={productForm.imageUrl}
                            onChange={(event) =>
                              setProductForm({ ...productForm, imageUrl: event.target.value })
                            }
                            dir="ltr"
                            className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 text-sm"
                          />
                          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-extrabold text-[#02346D] hover:bg-[#EBF1FC] cursor-pointer">
                            {productUploadBusy ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Upload className="w-3.5 h-3.5" />
                            )}
                            {labels.upload}
                            <input
                              type="file"
                              accept="image/png,image/jpeg,image/webp"
                              className="hidden"
                              disabled={productUploadBusy}
                              onChange={async (event) => {
                                const file = event.target.files?.[0];
                                event.target.value = '';
                                if (!file || !selected) return;
                                setProductUploadBusy(true);
                                const media = await uploadMedia(file, 'PRODUCT');
                                if (media) setProductForm((current) => (current ? { ...current, imageUrl: media.url } : current));
                                setProductUploadBusy(false);
                              }}
                            />
                          </label>
                        </div>
                        <span className="text-[10px] text-slate-400">{labels.productImageHint}</span>
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-600">
                        <input
                          type="checkbox"
                          checked={productForm.isActive}
                          onChange={(event) =>
                            setProductForm({ ...productForm, isActive: event.target.checked })
                          }
                          className="w-4 h-4"
                        />
                        {labels.visible}
                      </label>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setProductForm(null)}
                          className="px-3 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-extrabold cursor-pointer"
                        >
                          {labels.cancel}
                        </button>
                        <button
                          type="button"
                          onClick={saveProduct}
                          disabled={busy}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#02346D] text-white text-xs font-extrabold disabled:opacity-60 cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          {labels.saveProduct}
                        </button>
                      </div>
                    </div>
                  )}

                  {(selected.produits || []).length === 0 ? (
                    <p className="text-xs text-slate-500">{labels.noProducts}</p>
                  ) : (
                    <div className="space-y-2">
                      {(selected.produits || []).map((product: any) => (
                        <div
                          key={product.id}
                          className="flex flex-wrap items-center gap-3 p-3 rounded-xl border border-slate-200"
                        >
                          {product.imageUrl ? (
                            <img src={product.imageUrl} alt="" className="w-12 h-12 rounded-lg object-cover bg-slate-50" />
                          ) : (
                            <span className="w-12 h-12 rounded-lg bg-[#EBF1FC] text-[#0E57CC] flex items-center justify-center">
                              <Package className="w-5 h-5" />
                            </span>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-extrabold text-[#02346D] line-clamp-1">
                              {pickLocalized(product.nameJson, locale)}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {product.priceLabel && !isPlaceholder(product.priceLabel)
                                ? product.priceLabel
                                : labels.pendingValue}
                              {product.isActive === false ? ' · ' + labels.visible + ' ✗' : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setProductForm({
                                id: product.id,
                                nameJson: toDraft(product.nameJson),
                                descriptionJson: toDraft(product.descriptionJson),
                                priceLabel: product.priceLabel || '',
                                imageUrl: product.imageUrl || '',
                                sortOrder: product.sortOrder || 0,
                                isActive: product.isActive !== false,
                              })
                            }
                            className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer"
                            aria-label={labels.editProduct}
                          >
                            <Pencil className="w-4 h-4 text-slate-500" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(product.id)}
                            className="p-2 rounded-lg hover:bg-red-50 cursor-pointer"
                            aria-label={labels.delete}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'blocs' && (
                <div className="p-5 sm:p-6 space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#02346D]">{labels.blocksTitle}</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">{labels.blocksHint}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {[
                      { type: 'TEXT', label: labels.textBlock },
                      { type: 'IMAGE', label: labels.imageBlock },
                      { type: 'GALLERY', label: labels.galleryBlock },
                      { type: 'CONTACT', label: labels.contactBlock },
                    ].map((option) => (
                      <button
                        key={option.type}
                        type="button"
                        onClick={() => setBlocks([...blocks, emptyBlock(option.type as BlockForm['type'])])}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        {option.label}
                      </button>
                    ))}
                  </div>

                  {blocks.length === 0 ? (
                    <p className="text-xs text-slate-500">{labels.noBlocks}</p>
                  ) : (
                    <div className="space-y-3">
                      {blocks.map((block, index) => (
                        <div key={index} className="rounded-2xl border border-slate-200 p-4 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-[#02346D] text-white text-[10px] font-extrabold">
                              {block.type}
                            </span>
                            <div className="flex items-center gap-2">
                              <label className="inline-flex items-center gap-1.5 text-[10px] font-bold text-slate-500">
                                <input
                                  type="checkbox"
                                  checked={block.isVisible}
                                  onChange={(event) => {
                                    const next = [...blocks];
                                    next[index] = { ...block, isVisible: event.target.checked };
                                    setBlocks(next);
                                  }}
                                  className="w-3.5 h-3.5"
                                />
                                {labels.visible}
                              </label>
                              <button
                                type="button"
                                onClick={() => setBlocks(blocks.filter((_, i) => i !== index))}
                                className="p-1.5 rounded-lg hover:bg-red-50 cursor-pointer"
                                aria-label={labels.delete}
                              >
                                <Trash2 className="w-4 h-4 text-red-600" />
                              </button>
                            </div>
                          </div>

                          {(block.type === 'TEXT' || block.type === 'CONTACT') && (
                            <LocalizedField
                              label={labels.blockTitle}
                              value={block.title}
                              onChange={(value) => {
                                const next = [...blocks];
                                next[index] = { ...block, title: value };
                                setBlocks(next);
                              }}
                            />
                          )}
                          {block.type === 'TEXT' && (
                            <LocalizedField
                              label={labels.blockBody}
                              value={block.body}
                              onChange={(value) => {
                                const next = [...blocks];
                                next[index] = { ...block, body: value };
                                setBlocks(next);
                              }}
                              multiline
                              rows={4}
                            />
                          )}
                          {block.type === 'IMAGE' && (
                            <>
                              <label className="block space-y-1">
                                <span className="text-[11px] font-extrabold text-slate-600">{labels.blockUrl}</span>
                                <input
                                  value={block.url}
                                  onChange={(event) => {
                                    const next = [...blocks];
                                    next[index] = { ...block, url: event.target.value };
                                    setBlocks(next);
                                  }}
                                  dir="ltr"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                />
                              </label>
                              <LocalizedField
                                label={labels.blockCaption}
                                value={block.caption}
                                onChange={(value) => {
                                  const next = [...blocks];
                                  next[index] = { ...block, caption: value };
                                  setBlocks(next);
                                }}
                              />
                            </>
                          )}
                          {block.type === 'GALLERY' && (
                            <>
                              <label className="block space-y-1">
                                <span className="text-[11px] font-extrabold text-slate-600">{labels.blockUrls}</span>
                                <textarea
                                  value={block.urls}
                                  onChange={(event) => {
                                    const next = [...blocks];
                                    next[index] = { ...block, urls: event.target.value };
                                    setBlocks(next);
                                  }}
                                  rows={3}
                                  dir="ltr"
                                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                                />
                              </label>
                              <LocalizedField
                                label={labels.blockCaption}
                                value={block.caption}
                                onChange={(value) => {
                                  const next = [...blocks];
                                  next[index] = { ...block, caption: value };
                                  setBlocks(next);
                                }}
                              />
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={saveBlocks}
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#02346D] text-white text-xs font-extrabold hover:bg-[#012550] disabled:opacity-60 cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      {busy ? labels.saving : labels.saveBlocks}
                    </button>
                  </div>
                </div>
              )}

              {activeTab === 'consentement' && (
                <div className="p-5 sm:p-6 space-y-5">
                  <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                    <h3 className="text-sm font-extrabold text-[#02346D] flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#148B5B]" />
                      {labels.consentTitle}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                      {pickLocalized(texts['femmesSpace.consentText'], locale)}
                    </p>
                    {selected.consentActive ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-extrabold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {labels.consentActive}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-extrabold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {labels.consentMissing}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={renewConsent}
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#EBF1FC] text-[#02346D] text-xs font-extrabold hover:bg-[#E4EBF9] disabled:opacity-60 cursor-pointer"
                    >
                      <BadgeCheck className="w-4 h-4" />
                      {labels.renewConsent}
                    </button>
                  </div>

                  <div className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-2">
                    <h3 className="text-sm font-extrabold text-red-800">{labels.deletePage}</h3>
                    <p className="text-[11px] text-red-700 leading-relaxed">{labels.deletePageHint}</p>
                    <button
                      type="button"
                      onClick={deletePortfolio}
                      disabled={busy}
                      className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-extrabold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                      {labels.deletePage}
                    </button>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function isPlaceholder(value: unknown): boolean {
  return !value || String(value).trim() === '' || String(value).includes(PLACEHOLDER_TATAOUINE);
}
