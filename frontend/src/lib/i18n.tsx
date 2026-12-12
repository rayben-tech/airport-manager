import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Language = 'fr' | 'en' | 'ar'
const STORAGE_KEY = 'airport-manager-language'
const messages: Record<Language, Record<string, string>> = {
  fr: {},
  en: {
    'Accueil': 'Home', 'Carte': 'Map', 'Mes vols': 'My flights', 'Profil': 'Profile', 'Rechercher un vol': 'Search flights',
    'Rechercher un vol...': 'Search flights...', 'Bonjour': 'Hello', 'Bon voyage': 'Have a nice trip', 'Check-in': 'Check-in',
    'Scanner billet': 'Scan ticket', 'Bagages': 'Baggage', 'Mes réservations': 'My bookings', 'Assistance': 'Support', 'Plus': 'More',
    'Aucun vol à venir': 'No upcoming flights', 'Vos prochains vols apparaîtront ici.': 'Your upcoming flights will appear here.',
    'Rechercher un vol →': 'Search flights →', 'Départ': 'Departure', 'Voir les détails →': 'View details →', 'Accès rapide': 'Quick access', 'Tout voir →': 'See all →',
    'Connexion': 'Sign in', 'Aéroport Mohammed V · Casablanca': 'Mohammed V Airport · Casablanca', 'Email': 'Email', 'Mot de passe': 'Password',
    'Se connecter': 'Sign in', 'Confidentialité et données personnelles': 'Privacy and personal data', 'Compte de démo :': 'Demo account:',
    'Mes informations': 'My information', 'Mes préférences': 'My preferences', 'Notifications': 'Notifications', 'Aide & Support': 'Help & Support', 'À propos': 'About',
    'Langue': 'Language', 'Français': 'French', 'Anglais': 'English', 'Arabe': 'Arabic',
    'Aller simple': 'One way', 'Aller-retour': 'Round trip', 'Arrivée': 'Arrival', 'Date': 'Date', 'Toutes les dates': 'Any date',
    'Aucune destination': 'No destinations', 'Rechercher': 'Search', 'Offres populaires ✨': 'Popular offers ✨',
    'À partir de': 'From', 'Aucune offre pour le moment': 'No offers right now', 'Filtres': 'Filters', 'Retour': 'Back',
    'À venir': 'Upcoming', 'Passés': 'Past', 'Annulés': 'Cancelled', 'Aucun vol passé.': 'No past flights.',
    'Aucune réservation annulée.': 'No cancelled bookings.', 'Annulé': 'Cancelled', 'Terminé': 'Completed', 'Retardé': 'Delayed', "À l'heure": 'On time',
    'Aucune réservation ne correspond à ce trajet.': 'No bookings match this route.',
    'Continuer sans compte': 'Continue as a guest', 'Bienvenue à l’aéroport': 'Welcome to the airport',
    'Explorez les informations publiques sans créer de compte.': 'Explore public information without creating an account.',
    'Un compte est nécessaire pour accéder à vos réservations et à votre profil.': 'An account is required for your bookings and profile.',
    'Consulter les vols': 'View flights', 'Rechercher les départs et arrivées': 'Search departures and arrivals',
    'Explorer le plan': 'Explore the map', 'Trouver une porte ou un lieu': 'Find a gate or a place',
    'Découvrir les restaurants et boutiques': 'Discover restaurants and shops', 'Se connecter ou créer un compte': 'Sign in or create an account',
    'Explorer': 'Explore', 'Navigation visiteur': 'Guest navigation', 'Se connecter pour enregistrer': 'Sign in to save',
    'Vols en promotion': 'Flight deals', 'Destination en promotion': 'Featured destination', 'Voir les vols': 'View flights',
    'Aucune promotion disponible pour le moment.': 'No promotions available right now.',
    'Activités': 'Activities', 'Découvrez Casablanca': 'Discover Casablanca',
    'Parcourez les visites, excursions et attractions proposées à Casablanca. Consultez les disponibilités et réservez sur Booking.com.': 'Explore tours, day trips and attractions in Casablanca. Check availability and book on Booking.com.',
    'Toutes les activités à Casablanca': 'All activities in Casablanca', 'Visites guidées et circuits': 'Guided tours and trips', 'Billets et attractions': 'Tickets and attractions',
    'Les activités, prix, disponibilités et conditions de réservation sont fournis par Booking.com et les organisateurs.': 'Activities, prices, availability and booking terms are provided by Booking.com and the activity operators.',
    'Activités à Casablanca': 'Activities in Casablanca', 'Visites, excursions et attractions': 'Tours, day trips and attractions',
    'Plan': 'Map', 'Voiture': 'Car',
    'Hôtels à proximité': 'Nearby hotels', 'Voir les hôtels près de l’aéroport sur Booking.com': 'Find hotels near the airport on Booking.com',
    'Rechercher sur Booking.com': 'Search on Booking.com', 'Voyageurs': 'Guests', 'adulte': 'adult', 'adultes': 'adults', 'Rechercher des hôtels': 'Search hotels',
    'Pas encore de compte ?': 'New here?', 'Créer un compte': 'Create an account', 'Créer un compte passager': 'Create a passenger account',
    'Départs, arrivées et statuts des vols': 'Departures, arrivals and flight statuses',
    'Créez votre compte pour retrouver vos réservations et vos bagages.': 'Create an account to access your bookings and baggage.',
    'Prénom': 'First name', 'Nom': 'Last name', 'Téléphone': 'Phone', 'facultatif': 'optional',
    'Mot de passe (8 caractères minimum)': 'Password (at least 8 characters)', 'Confirmer le mot de passe': 'Confirm password',
    'Minimum 8 caractères. Ne réutilisez pas un mot de passe important.': 'Use at least 8 characters. Avoid reusing an important password.',
    'Les mots de passe ne correspondent pas.': 'Passwords do not match.', 'Le mot de passe ne peut pas dépasser 72 octets.': 'Password cannot exceed 72 bytes.',
    'Inscription impossible. Réessayez.': 'Could not create the account. Please try again.', 'Création du compte…': 'Creating account…', 'Créer mon compte': 'Create account',
    'Vous avez déjà un compte ?': 'Already have an account?',
    'Location de voiture': 'Car rental', 'Votre voiture vous attend à l’arrivée': 'Your car is ready when you arrive',
    'Recherchez les voitures disponibles à l’aéroport Mohammed V et réservez directement auprès du loueur.': 'Find cars available at Mohammed V Airport and book directly with the rental provider.',
    'Lieu de prise en charge': 'Pick-up location', 'Choisissez votre heure d’arrivée': 'Choose your arrival time',
    'Sur Booking.com, indiquez la date et l’heure d’atterrissage ainsi que le retour du véhicule.': 'On Booking.com, enter your landing time and the date and time you will return the car.',
    'Rechercher une voiture sur Booking.com': 'Find a car on Booking.com',
    'La réservation, le prix et la confirmation sont gérés par Booking.com et le loueur.': 'Booking.com and the rental provider handle the reservation, price and confirmation.',
    'Voir le comptoir de location sur le plan': 'View the car rental desk on the map', 'Réserver une voiture à votre arrivée': 'Book a car for your arrival', 'Louer une voiture': 'Rent a car',
    'Détails du vol': 'Flight details', 'Terminal': 'Terminal', 'Porte': 'Gate', 'Aucun bagage enregistré pour ce vol.': 'No baggage registered for this flight.',
    'Voir le billet': 'View ticket', 'Bagage cabine': 'Cabin baggage', 'Bagage en soute': 'Checked baggage', 'Vols': 'Flights',
    'Aucun vol trouvé': 'No flights found', 'Aucun vol ne correspond à votre recherche.': 'No flights match your search.',
    'Aucun vol à venir.': 'No upcoming flights.', 'Choisir une destination': 'Choose a destination',
    'Services': 'Services', 'Restaurants': 'Restaurants', 'Boutiques': 'Shops', 'Ouvert': 'Open', 'Fermé': 'Closed',
    'Services et commerces': 'Services and shops', 'Tout': 'All', 'Mes bagages': 'My baggage', 'Vol': 'Flight',
    'Aucun bagage à suivre': 'No baggage to track', 'Aucun lieu dans cette catégorie': 'No places in this category',
    'Connexion impossible. Réessayez.': 'Could not sign in. Please try again.', 'Chargement…': 'Loading…',
  },
  ar: {
    'Accueil': 'الرئيسية', 'Carte': 'الخريطة', 'Mes vols': 'رحلاتي', 'Profil': 'الملف الشخصي', 'Rechercher un vol': 'البحث عن رحلة',
    'Rechercher un vol...': 'ابحث عن رحلة...', 'Bonjour': 'مرحباً', 'Bon voyage': 'رحلة سعيدة', 'Check-in': 'تسجيل الوصول',
    'Scanner billet': 'مسح التذكرة', 'Bagages': 'الأمتعة', 'Mes réservations': 'حجوزاتي', 'Assistance': 'المساعدة', 'Plus': 'المزيد',
    'Aucun vol à venir': 'لا توجد رحلات قادمة', 'Vos prochains vols apparaîtront ici.': 'ستظهر رحلاتك القادمة هنا.',
    'Rechercher un vol →': 'ابحث عن رحلة ←', 'Départ': 'المغادرة', 'Voir les détails →': 'عرض التفاصيل ←', 'Accès rapide': 'الوصول السريع', 'Tout voir →': 'عرض الكل ←',
    'Connexion': 'تسجيل الدخول', 'Aéroport Mohammed V · Casablanca': 'مطار محمد الخامس · الدار البيضاء', 'Email': 'البريد الإلكتروني', 'Mot de passe': 'كلمة المرور',
    'Se connecter': 'دخول', 'Confidentialité et données personnelles': 'الخصوصية والبيانات الشخصية', 'Compte de démo :': 'حساب تجريبي:',
    'Mes informations': 'معلوماتي', 'Mes préférences': 'تفضيلاتي', 'Notifications': 'الإشعارات', 'Aide & Support': 'المساعدة والدعم', 'À propos': 'حول التطبيق',
    'Langue': 'اللغة', 'Français': 'الفرنسية', 'Anglais': 'الإنجليزية', 'Arabe': 'العربية',
    'Aller simple': 'ذهاب فقط', 'Aller-retour': 'ذهاب وإياب', 'Arrivée': 'الوصول', 'Date': 'التاريخ', 'Toutes les dates': 'كل التواريخ',
    'Aucune destination': 'لا توجد وجهات', 'Rechercher': 'بحث', 'Offres populaires ✨': 'عروض شائعة ✨',
    'À partir de': 'ابتداءً من', 'Aucune offre pour le moment': 'لا توجد عروض حالياً', 'Filtres': 'تصفية', 'Retour': 'رجوع',
    'À venir': 'قادمة', 'Passés': 'سابقة', 'Annulés': 'ملغاة', 'Aucun vol passé.': 'لا توجد رحلات سابقة.',
    'Aucune réservation annulée.': 'لا توجد حجوزات ملغاة.', 'Annulé': 'ملغاة', 'Terminé': 'مكتملة', 'Retardé': 'متأخرة', "À l'heure": 'في الموعد',
    'Aucune réservation ne correspond à ce trajet.': 'لا توجد حجوزات تطابق هذا المسار.',
    'Continuer sans compte': 'المتابعة كزائر', 'Bienvenue à l’aéroport': 'مرحباً بك في المطار',
    'Explorez les informations publiques sans créer de compte.': 'استكشف المعلومات العامة دون إنشاء حساب.',
    'Un compte est nécessaire pour accéder à vos réservations et à votre profil.': 'يلزم وجود حساب للوصول إلى حجوزاتك وملفك الشخصي.',
    'Consulter les vols': 'استعراض الرحلات', 'Rechercher les départs et arrivées': 'البحث عن رحلات المغادرة والوصول',
    'Explorer le plan': 'استكشاف الخريطة', 'Trouver une porte ou un lieu': 'العثور على بوابة أو مكان',
    'Découvrir les restaurants et boutiques': 'اكتشف المطاعم والمتاجر', 'Se connecter ou créer un compte': 'تسجيل الدخول أو إنشاء حساب',
    'Explorer': 'استكشاف', 'Navigation visiteur': 'قائمة تنقل الزائر', 'Se connecter pour enregistrer': 'سجل الدخول للحفظ',
    'Vols en promotion': 'عروض الرحلات', 'Destination en promotion': 'وجهة مميزة', 'Voir les vols': 'عرض الرحلات',
    'Aucune promotion disponible pour le moment.': 'لا توجد عروض متاحة حالياً.',
    'Activités': 'الأنشطة', 'Découvrez Casablanca': 'اكتشف الدار البيضاء',
    'Parcourez les visites, excursions et attractions proposées à Casablanca. Consultez les disponibilités et réservez sur Booking.com.': 'استكشف الجولات والرحلات والمعالم في الدار البيضاء. تحقق من التوفر واحجز عبر Booking.com.',
    'Toutes les activités à Casablanca': 'جميع الأنشطة في الدار البيضاء', 'Visites guidées et circuits': 'جولات سياحية ورحلات', 'Billets et attractions': 'تذاكر ومعالم سياحية',
    'Les activités, prix, disponibilités et conditions de réservation sont fournis par Booking.com et les organisateurs.': 'تُقدَّم الأنشطة والأسعار والتوافر وشروط الحجز من Booking.com والمنظمين.',
    'Activités à Casablanca': 'أنشطة في الدار البيضاء', 'Visites, excursions et attractions': 'جولات ورحلات ومعالم سياحية',
    'Plan': 'الخريطة', 'Voiture': 'سيارة',
    'Hôtels à proximité': 'فنادق قريبة', 'Voir les hôtels près de l’aéroport sur Booking.com': 'اعثر على فنادق قرب المطار على Booking.com',
    'Rechercher sur Booking.com': 'البحث على Booking.com', 'Voyageurs': 'المسافرون', 'adulte': 'بالغ', 'adultes': 'بالغون', 'Rechercher des hôtels': 'البحث عن فنادق',
    'Pas encore de compte ?': 'ليس لديك حساب؟', 'Créer un compte': 'إنشاء حساب', 'Créer un compte passager': 'إنشاء حساب مسافر',
    'Départs, arrivées et statuts des vols': 'المغادرة والوصول وحالات الرحلات',
    'Créez votre compte pour retrouver vos réservations et vos bagages.': 'أنشئ حساباً للوصول إلى حجوزاتك وأمتعتك.',
    'Prénom': 'الاسم الأول', 'Nom': 'اسم العائلة', 'Téléphone': 'الهاتف', 'facultatif': 'اختياري',
    'Mot de passe (8 caractères minimum)': 'كلمة المرور (8 أحرف على الأقل)', 'Confirmer le mot de passe': 'تأكيد كلمة المرور',
    'Minimum 8 caractères. Ne réutilisez pas un mot de passe important.': 'استخدم 8 أحرف على الأقل ولا تكرر كلمة مرور مهمة.',
    'Les mots de passe ne correspondent pas.': 'كلمتا المرور غير متطابقتين.', 'Le mot de passe ne peut pas dépasser 72 octets.': 'يجب ألا تتجاوز كلمة المرور 72 بايتاً.',
    'Inscription impossible. Réessayez.': 'تعذر إنشاء الحساب. حاول مرة أخرى.', 'Création du compte…': 'جارٍ إنشاء الحساب…', 'Créer mon compte': 'إنشاء حسابي',
    'Vous avez déjà un compte ?': 'لديك حساب بالفعل؟',
    'Location de voiture': 'تأجير السيارات', 'Votre voiture vous attend à l’arrivée': 'سيارتك بانتظارك عند الوصول',
    'Recherchez les voitures disponibles à l’aéroport Mohammed V et réservez directement auprès du loueur.': 'ابحث عن السيارات المتاحة في مطار محمد الخامس واحجز مباشرةً من شركة التأجير.',
    'Lieu de prise en charge': 'مكان الاستلام', 'Choisissez votre heure d’arrivée': 'اختر وقت وصولك',
    'Sur Booking.com, indiquez la date et l’heure d’atterrissage ainsi que le retour du véhicule.': 'أدخل على Booking.com تاريخ ووقت الهبوط وموعد إعادة السيارة.',
    'Rechercher une voiture sur Booking.com': 'ابحث عن سيارة على Booking.com',
    'La réservation, le prix et la confirmation sont gérés par Booking.com et le loueur.': 'تتولى Booking.com وشركة التأجير الحجز والسعر والتأكيد.',
    'Voir le comptoir de location sur le plan': 'عرض مكتب تأجير السيارات على الخريطة', 'Réserver une voiture à votre arrivée': 'احجز سيارة عند وصولك', 'Louer une voiture': 'استئجار سيارة',
    'Détails du vol': 'تفاصيل الرحلة', 'Terminal': 'المبنى', 'Porte': 'البوابة', 'Aucun bagage enregistré pour ce vol.': 'لا توجد أمتعة مسجلة لهذه الرحلة.',
    'Voir le billet': 'عرض التذكرة', 'Bagage cabine': 'أمتعة المقصورة', 'Bagage en soute': 'أمتعة الشحن', 'Vols': 'الرحلات',
    'Aucun vol trouvé': 'لم يتم العثور على رحلات', 'Aucun vol ne correspond à votre recherche.': 'لا توجد رحلات تطابق بحثك.',
    'Aucun vol à venir.': 'لا توجد رحلات قادمة.', 'Choisir une destination': 'اختر وجهة',
    'Services': 'الخدمات', 'Restaurants': 'المطاعم', 'Boutiques': 'المتاجر', 'Ouvert': 'مفتوح', 'Fermé': 'مغلق',
    'Services et commerces': 'الخدمات والمتاجر', 'Tout': 'الكل', 'Mes bagages': 'أمتعتي', 'Vol': 'رحلة',
    'Aucun bagage à suivre': 'لا توجد أمتعة للتتبع', 'Aucun lieu dans cette catégorie': 'لا توجد أماكن في هذه الفئة',
    'Connexion impossible. Réessayez.': 'تعذر تسجيل الدخول. حاول مرة أخرى.', 'Chargement…': 'جارٍ التحميل…',
  },
}
type I18nValue = { language: Language; setLanguage: (language: Language) => void; t: (text: string) => string }
const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  // Provides the chosen language to the whole app
  const [language, setLanguageState] = useState<Language>(() => {
    try { const saved = localStorage.getItem(STORAGE_KEY); return saved === 'en' || saved === 'ar' ? saved : 'fr' } catch { return 'fr' }
  })
  const setLanguage = (next: Language) => {
    // Changes the language
    setLanguageState(next)
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* Language still applies for this session. */ }
  }
  useEffect(() => {
    document.documentElement.lang = language
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr'
  }, [language])
  const value = useMemo(() => ({ language, setLanguage, t: (text: string) => messages[language][text] ?? text }), [language])
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useTranslation() {
  // Gives the translation function and current language
  const value = useContext(I18nContext)
  if (!value) throw new Error('useTranslation must be used inside I18nProvider')
  return value
}

export function LanguageSelect({ className = '' }: { className?: string }) {
  // Dropdown to choose the language
  const { language, setLanguage } = useTranslation()
  return <label className={`flex items-center gap-2 text-label font-semibold text-ink ${className}`}>
    <span>{language === 'ar' ? 'اللغة' : language === 'en' ? 'Language' : 'Langue'}</span>
    <select value={language} onChange={(event) => setLanguage(event.target.value as Language)} aria-label="Language / Langue / اللغة" className="min-h-11 rounded-full border border-white/60 bg-white/70 px-3 text-small text-ink outline-none focus:ring-2 focus:ring-primary/50">
      <option value="fr">🇫🇷 Français</option><option value="en">🇬🇧 English</option><option value="ar">🇲🇦 العربية</option>
    </select>
  </label>
}
