import { GhatSector, Language, ParkingFacility } from '../types';
import { getLocalizedGhatName, getLocalizedText } from '../lib/translations';

export type SevaTopicId =
  | 'safe-dip'
  | 'amenities'
  | 'transport'
  | 'lost-family'
  | 'medical-sos'
  | 'rules-pricing';

export type AmenityCategory =
  | 'all'
  | 'water'
  | 'toilets'
  | 'food'
  | 'cloakroom'
  | 'elder';

export interface GhatAmenityInfo {
  ghatId: string;
  waterStall: string;
  toiletsAndChanging: string;
  freeAnnadanam: string;
  cloakroom: string;
  elderAndWheelchair: string;
  shuttleDrop: string;
}

export const GODAVARI_GHAT_AMENITIES: GhatAmenityInfo[] = [
  {
    ghatId: 'saraswati-ghat',
    waterStall: 'RO Drinking Water & ORS Kiosks at Gate 1 & South Ramp (24/7 Free)',
    toiletsAndChanging: '200 Women Changing Enclosures + Bio-Toilets along South Apron (Free)',
    freeAnnadanam: 'Endowments Annadanam Hall (Breakfast 7-9 AM · Lunch 12-2:30 PM · Dinner 7-9 PM · Free)',
    cloakroom: 'Official Luggage & Footwear Token Counter near Bund Entry (₹5 Fixed Token)',
    elderAndWheelchair: 'Step-free 12m Ramp + Free Wheelchairs + Volunteer Escort Desk',
    shuttleDrop: 'GIET & South Bund Free Electric Shuttle Bay (300m flat walk)',
  },
  {
    ghatId: 'markandeya-ghat',
    waterStall: 'Chilled Drinking Water & Baby Milk/ORS Counter near Temple Link (Free)',
    toiletsAndChanging: 'Family Changing Cubicles & Accessible Toilets behind Steps (Free)',
    freeAnnadanam: 'Markandeya Temple Choultry Free Meals (11:30 AM – 3:00 PM Daily · Free)',
    cloakroom: 'Supervised Bag & Shoe Stand at Markandeya Archway (Free / ₹5 Token)',
    elderAndWheelchair: 'Priority Senior Citizen Lane + Assisted Shallow Bathing Rail',
    shuttleDrop: 'Old Bus Stand Feeder Drop & Auto Stand (150m walk)',
  },
  {
    ghatId: 'pushkar-ghat',
    waterStall: 'Municipal RO Water Tankers at Clock Tower & North Exit (Free)',
    toiletsAndChanging: 'Changing Enclosures at Stadium Holding Area & Tier-2 Deck (Free)',
    freeAnnadanam: 'Pushkarini Seva Kendra Free Prasadam Counter (12:00 PM – 2:30 PM · Free)',
    cloakroom: 'Municipal Stadium Holding Area Cloakroom (Official Receipt Counter)',
    elderAndWheelchair: 'Medical Camp #1 (40m) — Caution: steep stone steps during rush hours',
    shuttleDrop: 'Arts College Ground Free Shuttle Bus #4 Drop Point',
  },
  {
    ghatId: 'kotilingala-ghat',
    waterStall: 'RO Water Booths inside Mesh Holding Pen 4 & Temple Courtyard (Free)',
    toiletsAndChanging: 'Toilets & Changing Rooms at Innespeta Bypass Gate (Free)',
    freeAnnadanam: 'Kotilingeswara Swami Annadanam Satram (12:30 PM – 2:30 PM · Free)',
    cloakroom: 'Outer Parikrama Footwear & Bag Lockers (Before Temple Stairs)',
    elderAndWheelchair: 'Medical Camp #2 (25m) — Not recommended for elders during peak surge',
    shuttleDrop: 'Subramanya Grounds Shuttle Drop (1.2 km walk; use Saraswati if tired)',
  },
  {
    ghatId: 'vip-ghat',
    waterStall: 'Railway Flyover Footpath Water & ORS Kiosk (Free)',
    toiletsAndChanging: 'Clean Mobile Bio-Toilets & Changing Tents near Pier Gate (Free)',
    freeAnnadanam: 'Rajahmundry Station Approach Seva Food Counter (8 AM – 8 PM · Free)',
    cloakroom: 'Railway Station Cloakroom & Pier Turnstile Token Desk',
    elderAndWheelchair: 'Wheelchair Lift & Escort from Railway Platform 1 Flyover',
    shuttleDrop: 'Rajahmundry Railway Station Direct Pedestrian Skywalk',
  },
  {
    ghatId: 'dowleswaram-ghat',
    waterStall: 'Cotton Park Central Drinking Water & Shaded Cooling Pavilion (Free)',
    toiletsAndChanging: 'Spacious Changing Halls & 150 Bio-Toilets along Sand Bank (Free)',
    freeAnnadanam: 'Central Pushkaralu Mega Annadanam Pavilion (11 AM – 3 PM & 7–9 PM · Free)',
    cloakroom: 'Cotton Museum Parking Zone Bag & Phone Locker Counter',
    elderAndWheelchair: 'Wide Gentle Sand Slope + Free Battery Buggy for Seniors (400m)',
    shuttleDrop: 'NH16 Cotton Memorial Arena Terminal (Direct Parking & Shuttle Hub)',
  },
];

export interface OfficialRuleItem {
  id: string;
  isFree: boolean;
  title: Record<Language, string>;
  detail: Record<Language, string>;
}

export const PUSHKARALU_RULES_AND_PRICING: OfficialRuleItem[] = [
  {
    id: 'free-holy-dip',
    isFree: true,
    title: {
      en: 'Holy Dip, Drinking Water & Toilets — 100% FREE',
      te: 'పుణ్యస్నానం, మంచినీరు & టాయిలెట్లు — పూర్తిగా ఉచితం',
      hi: 'पवित्र स्नान, पेयजल व शौचालय — 100% निःशुल्क',
      mr: 'पवित्र स्नान, पिण्याचे पाणी व स्वच्छतागृहे — १००% मोफत',
    },
    detail: {
      en: 'No ticket or money is needed to bathe at any Godavari Ghat. Never pay middlemen for "VIP water access".',
      te: 'ఏ ఘాట్‌లోనైనా స్నానం చేయడానికి డబ్బులు చెల్లించాల్సిన అవసరం లేదు. దళారులను నమ్మకండి.',
      hi: 'किसी भी गोदावरी घाट पर स्नान निःशुल्क है। दलालों को कोई पैसे न दें।',
      mr: 'कोणत्याही गोदावरी घाटावर स्नानासाठी पैसे लागत नाहीत. दलालांना पैसे देऊ नका.',
    },
  },
  {
    id: 'free-shuttles-food',
    isFree: true,
    title: {
      en: 'Electric Shuttle Buses & Annadanam Food — 100% FREE',
      te: 'ఎలక్ట్రిక్ బస్సులు & అన్నదానం భోజనం — పూర్తిగా ఉచితం',
      hi: 'इलेक्ट्रिक शटल बस व अन्नदान भोजन — 100% निःशुल्क',
      mr: 'इलेक्ट्रिक शटल बस व अन्नदान भोजन — १००% मोफत',
    },
    detail: {
      en: 'Government feeder shuttles from satellite parking and Endowments Annadanam meals are free for all pilgrims.',
      te: 'పార్కింగ్ నుండి ఘాట్ల వరకు ఉచిత ఎలక్ట్రిక్ బస్సులు మరియు దేవాదాయ అన్నదానం అందరికీ ఉచితం.',
      hi: 'पार्किंग से घाट तक सरकारी इलेक्ट्रिक बसें और अन्नदान भोजन सभी श्रद्धालुओं के लिए निःशुल्क हैं।',
      mr: 'पार्किंगपासून घाटापर्यंत सरकारी इलेक्ट्रिक बस आणि अन्नदान भोजन सर्वांसाठी मोफत आहे.',
    },
  },
  {
    id: 'fixed-purohit-cloakroom',
    isFree: false,
    title: {
      en: 'Purohit Rituals & Cloakroom — Ask Official Printed Receipt',
      te: 'పురోహిత విధులు & లగేజీ స్టాండ్ — అధికారిక రసీదు తీసుకోండి',
      hi: 'पुरोहित पूजा व सामान घर — सरकारी रसीद अवश्य लें',
      mr: 'पुरोहित विधी व सामान कक्ष — अधिकृत पावती घ्या',
    },
    detail: {
      en: 'Footwear/bag token: ₹5 max. Sankalpam/Pinda Pradanam at Endowments counters have fixed rates with printed receipt.',
      te: 'బ్యాగు/చెప్పుల టోకెన్ గరిష్టంగా ₹5. సంకల్పం/పిండ ప్రదానాలకు అధికారిక కౌంటర్లలో నిర్ణీత ధర రసీదు తీసుకోండి.',
      hi: 'सामान/जूता टोकन अधिकतम ₹5। तर्पण/संकल्प केवल रसीद वाले देवस्थान मंडप में ही कराएं।',
      mr: 'सामान/चप्पल टोकन कमाल ₹५. विधीसाठी अधिकृत देवस्थान मंडपात पावती घेऊनच दक्षिणा द्या.',
    },
  },
  {
    id: 'river-safety-rule',
    isFree: true,
    title: {
      en: 'Stay Inside Safety Chains (Never Cross Red Rope)',
      te: 'భద్రతా గొలుసుల లోపలే స్నానం చేయండి (ఎర్ర తాడు దాటవద్దు)',
      hi: 'सुरक्षा चेन के भीतर ही स्नान करें (लाल रस्सी पार न करें)',
      mr: 'सुरक्षा साखळीच्या आतच स्नान करा (लाल दोरी ओलांडू नका)',
    },
    detail: {
      en: 'Avoid soaps/plastics in river Godavari. Hold children & elders firmly and step out promptly onto dry rubber mats.',
      te: 'నదిలో సబ్బులు/ప్లాస్టిక్ వాడకండి. పిల్లలు, పెద్దల చేతులు పట్టుకొని సురక్షిత లోతులోనే స్నానం చేయండి.',
      hi: 'नदी में साबुन/प्लास्टिक न डालें। बच्चों व बुजुर्गों का हाथ थामे रहें और गहरे पानी में न जाएं।',
      mr: 'नदीत साबण/प्लास्टिक वापरू नका. मुले व ज्येष्ठांचा हात धरून सुरक्षित खोलीतच स्नान करा.',
    },
  },
];

export interface SolvedPilgrimAnswer {
  topic: SevaTopicId;
  headline: string;
  plainSummary: string;
  spokenScript: string;
  recommendedGhat?: GhatSector;
  recommendedParking?: ParkingFacility;
  amenityCategory?: AmenityCategory;
  primaryActionLabel: string;
  primaryActionType:
    | 'route-best-ghat'
    | 'book-best-ghat'
    | 'open-amenities'
    | 'tab-parking'
    | 'tab-missing'
    | 'open-sos'
    | 'tab-factcheck'
    | 'open-rules';
  secondaryTab?: string;
  secondaryLabel?: string;
}

export function buildProblemSolution(
  topic: SevaTopicId,
  ghats: GhatSector[],
  parkingLots: ParkingFacility[],
  language: Language
): SolvedPilgrimAnswer {
  const sortedSafe = [...ghats].sort((a, b) => a.density - b.density);
  const bestGhat = sortedSafe[0] || ghats[0];
  const bestGhatName = bestGhat ? getLocalizedGhatName(bestGhat, language) : 'Saraswati Ghat';
  const openLot =
    parkingLots.find((p) => p.status === 'available') ||
    parkingLots.find((p) => p.status === 'near_capacity') ||
    parkingLots[0];

  switch (topic) {
    case 'safe-dip': {
      const freeLabel = getLocalizedText(
        {
          en: `Best & Calmest Ghat Right Now: ${bestGhatName}`,
          te: `ఇప్పుడు తక్కువ రద్దీతో సురక్షిత ఘాట్: ${bestGhatName}`,
          hi: `अभी सबसे शांत और सुरक्षित घाट: ${bestGhatName}`,
          mr: `सध्या सर्वात शांत आणि सुरक्षित घाट: ${bestGhatName}`,
        },
        language
      );
      const summary = getLocalizedText(
        {
          en: `Wait time is only ~${bestGhat?.waitTimeMins || 8} mins with safe ${bestGhat?.waterDepthFt || 3.8} ft water depth. Walk along ${bestGhat?.safeWalkingRoute?.[0] || 'South Arterial Road'}. Spiritual merit is equal at every Godavari Ghat.`,
          te: `వేచి ఉండే సమయం కేవలం ${bestGhat?.waitTimeMins || 8} నిమిషాలు మాత్రమే. నీటి లోతు ${bestGhat?.waterDepthFt || 3.8} అడుగులు (సురక్షితం). పుణ్యఫలం అన్ని ఘాట్లలో సమానమే.`,
          hi: `प्रतीक्षा समय केवल ~${bestGhat?.waitTimeMins || 8} मिनट और जल स्तर ${bestGhat?.waterDepthFt || 3.8} फीट (सुरक्षित) है। गोदावरी के हर घाट का पुण्य समान है।`,
          mr: `प्रतीक्षा वेळ फक्त ~${bestGhat?.waitTimeMins || 8} मिनिटे व पाण्याची खोली ${bestGhat?.waterDepthFt || 3.8} फूट (सुरक्षित) आहे. सर्व घाटांवर पुण्य समान आहे.`,
        },
        language
      );
      return {
        topic: 'safe-dip',
        headline: freeLabel,
        plainSummary: summary,
        spokenScript: `${freeLabel}. ${summary}`,
        recommendedGhat: bestGhat,
        primaryActionLabel: getLocalizedText(
          {
            en: 'Show Walking Path',
            te: 'నడక మార్గం చూడండి',
            hi: 'पैदल रास्ता देखें',
            mr: 'चालण्याचा मार्ग पहा',
          },
          language
        ),
        primaryActionType: 'route-best-ghat',
        secondaryTab: 'book-modal',
        secondaryLabel: getLocalizedText(
          {
            en: 'Get Free Dip Pass',
            te: 'ఉచిత స్నాన పాస్',
            hi: 'निःशुल्क स्नान पास',
            mr: 'मोफत स्नान पास',
          },
          language
        ),
      };
    }

    case 'amenities': {
      const headline = getLocalizedText(
        {
          en: 'Free Water, Toilets, Changing Rooms & Annadanam Near You',
          te: 'ఉచిత మంచినీరు, టాయిలెట్లు, బట్టలు మార్చుకునే గదులు & అన్నదానం',
          hi: 'निःशुल्क पेयजल, शौचालय, वस्त्र कक्ष एवं अन्नदान भोजन',
          mr: 'मोफत पिण्याचे पाणी, स्वच्छतागृहे, कपडे बदलण्याची सोय व अन्नदान',
        },
        language
      );
      const summary = getLocalizedText(
        {
          en: `${bestGhatName} has 200 changing enclosures, free 24/7 RO drinking water, clean toilets, and free Annadanam meals (12–2:30 PM & 7–9 PM). Select any Ghat below to inspect exact stall locations.`,
          te: `${bestGhatName} వద్ద 200 బట్టలు మార్చుకునే గదులు, 24 గంటల మంచినీరు, శుభ్రమైన టాయిలెట్లు మరియు ఉచిత అన్నదానం అందుబాటులో ఉన్నాయి. దిగువ ఘాట్ వివరాలు చూడండి.`,
          hi: `${bestGhatName} पर 200 वस्त्र बदलने के कक्ष, 24 घंटे आरओ पानी, स्वच्छ शौचालय और निःशुल्क अन्नदान (दोपहर 12–2:30, शाम 7–9) उपलब्ध हैं।`,
          mr: `${bestGhatName} येथे २०० कपडे बदलण्याच्या खोल्या, मोफत आरओ पाणी, स्वच्छतागृहे व मोफत अन्नदान उपलब्ध आहे.`,
        },
        language
      );
      return {
        topic: 'amenities',
        headline,
        plainSummary: summary,
        spokenScript: `${headline}. ${summary}`,
        recommendedGhat: bestGhat,
        amenityCategory: 'all',
        primaryActionLabel: getLocalizedText(
          {
            en: 'Browse Ghat Facilities Below',
            te: 'ఘాట్ వసతులు చూడండి',
            hi: 'घाट सुविधाएं देखें',
            mr: 'घाटावरील सुविधा पहा',
          },
          language
        ),
        primaryActionType: 'open-amenities',
      };
    }

    case 'transport': {
      const lotName = openLot?.name || 'Cotton Memorial / GIET Parking';
      const freeSlots = openLot ? openLot.totalSlots - openLot.occupiedSlots : 850;
      const headline = getLocalizedText(
        {
          en: `Open Parking: ${lotName} (${freeSlots} Free Slots)`,
          te: `ఖాళీ పార్కింగ్: ${lotName} (${freeSlots} ఖాళీలు)`,
          hi: `खुली पार्किंग: ${lotName} (${freeSlots} स्थान खाली)`,
          mr: `रिकामी पार्किंग: ${lotName} (${freeSlots} जागा उपलब्ध)`,
        },
        language
      );
      const summary = getLocalizedText(
        {
          en: `Park in outer satellite parking and board FREE electric shuttle buses running every 5 minutes straight to the Ghat entry. Arriving by train? Use Rajahmundry Platform 1 pedestrian skywalk to VIP/Pushkar link.`,
          te: `బయట శాటిలైట్ పార్కింగ్‌లో వాహనం నిలిపి, ప్రతి 5 నిమిషాలకు నడిచే ఉచిత ఎలక్ట్రిక్ షటిల్ బస్సులో ఘాట్ వద్దకు చేరుకోండి.`,
          hi: `बाहरी सैटेलाइट पार्किंग में वाहन खड़ा करें और हर 5 मिनट में चलने वाली निःशुल्क इलेक्ट्रिक शटल बस से सीधे घाट पहुंचें।`,
          mr: `बाहेरील पार्किंगमध्ये वाहन उभे करा आणि दर ५ मिनिटांनी सुटणाऱ्या मोफत इलेक्ट्रिक शटल बसमधून घाटावर जा.`,
        },
        language
      );
      return {
        topic: 'transport',
        headline,
        plainSummary: summary,
        spokenScript: `${headline}. ${summary}`,
        recommendedParking: openLot,
        primaryActionLabel: getLocalizedText(
          {
            en: 'Open Parking & Bus Shuttles',
            te: 'పార్కింగ్ & బస్సు వివరాలు',
            hi: 'पार्किंग और शटल देखें',
            mr: 'पार्किंग व बस सेवा पहा',
          },
          language
        ),
        primaryActionType: 'tab-parking',
        secondaryTab: 'live-routes',
        secondaryLabel: getLocalizedText(
          {
            en: 'Live Road Routes',
            te: 'రోడ్డు మార్గాలు',
            hi: 'लाइव मार्ग',
            mr: 'थेट मार्ग',
          },
          language
        ),
      };
    }

    case 'lost-family': {
      const headline = getLocalizedText(
        {
          en: 'Lost Child, Elder or Bag? Immediate Help Steps',
          te: 'పిల్లలు, పెద్దలు లేదా బ్యాగు తప్పిపోయారా? తక్షణ సహాయం',
          hi: 'बच्चा, बुजुर्ग या सामान बिछड़ गया? तुरंत सहायता पाएं',
          mr: 'मुल, ज्येष्ठ किंवा बॅग हरवली आहे का? त्वरित मदत',
        },
        language
      );
      const summary = getLocalizedText(
        {
          en: '1) Stay calm & inform the nearest Orange-Vest Volunteer or Police Booth. 2) Tap "Open Lost & Found" below to post/search photos immediately. 3) Call Toll-Free 1077 or generate a free QR Wristband for your family.',
          te: '1) ఆందోళన పడకుండా దగ్గరలోని పోలీసు బూత్ లేదా వాలంటీర్‌కు చెప్పండి. 2) క్రింది "తప్పిపోయిన వారి వివరాలు" బటన్ నొక్కి ఫోటో నమోదు చేయండి లేదా 1077 కు కాల్ చేయండి.',
          hi: '1) घबराएं नहीं, पास के पुलिस बूथ या स्वयंसेवक को बताएं। 2) नीचे "खोया-पाया" बटन दबाकर तुरंत फोटो दर्ज करें या 1077 पर कॉल करें।',
          mr: '१) घाबरू नका, जवळच्या पोलीस बूथ किंवा स्वयंसेवकाला सांगा. २) खालील "हरवले व सापडले" बटण दाबून फोटो नोंदवा किंवा १०७७ वर कॉल करा.',
        },
        language
      );
      return {
        topic: 'lost-family',
        headline,
        plainSummary: summary,
        spokenScript: `${headline}. ${summary}`,
        primaryActionLabel: getLocalizedText(
          {
            en: 'Open Lost & Found Desk',
            te: 'తప్పిపోయిన వారి విభాగం తెరవండి',
            hi: 'खोया-पाया सहायता खोलें',
            mr: 'हरवले व सापडले विभाग उघडा',
          },
          language
        ),
        primaryActionType: 'tab-missing',
        secondaryTab: 'sankalpa-tags',
        secondaryLabel: getLocalizedText(
          {
            en: 'Create Family QR Tag',
            te: 'కుటుంబ QR ట్యాగ్',
            hi: 'परिवार QR टैग बनाएं',
            mr: 'कुटुंब QR टॅग बनवा',
          },
          language
        ),
      };
    }

    case 'medical-sos': {
      const headline = getLocalizedText(
        {
          en: 'Medical Help, Ambulance (108), Police (112) & SOS',
          te: 'వైద్య సహాయం, అంబులెన్స్ (108), పోలీస్ (112) & SOS',
          hi: 'चिकित्सा सहायता, एम्बुलेंस (108), पुलिस (112) और SOS',
          mr: 'वैद्यकीय मदत, रुग्णवाहिका (१०८), पोलीस (११२) व SOS',
        },
        language
      );
      const summary = getLocalizedText(
        {
          en: `Free First-Aid & ORS camps are ${bestGhat?.medicalCampDistanceM || 15}–60m from every Ghat with SDRF rescue boats on standby. Tap "Send Emergency SOS" to alert Police & Ambulance with your GPS or call 108 / 1077.`,
          te: 'ప్రతి ఘాట్ వద్ద 15-60 మీటర్ల దూరంలో ఉచిత వైద్య శిబిరం మరియు SDRF బోట్లు సిద్ధంగా ఉన్నాయి. అత్యవసరమైతే SOS బటన్ నొక్కండి లేదా 108 కు కాల్ చేయండి.',
          hi: 'हर घाट से 15–60 मीटर की दूरी पर निःशुल्क चिकित्सा शिविर व SDRF नाव तैनात हैं। तुरंत सहायता के लिए SOS दबाएं या 108 पर कॉल करें।',
          mr: 'प्रत्येक घाटापासून १५-६० मीटरवर मोफत वैद्यकीय शिबिर आणि SDRF बोटी सज्ज आहेत. तात्काळ मदतीसाठी SOS दाबा किंवा १०८ वर कॉल करा.',
        },
        language
      );
      return {
        topic: 'medical-sos',
        headline,
        plainSummary: summary,
        spokenScript: `${headline}. ${summary}`,
        primaryActionLabel: getLocalizedText(
          {
            en: 'Send Emergency SOS Alert',
            te: 'అత్యవసర SOS పంపండి',
            hi: 'आपातकालीन SOS भेजें',
            mr: 'तात्काळ SOS पाठवा',
          },
          language
        ),
        primaryActionType: 'open-sos',
        secondaryTab: 'tts-alerts',
        secondaryLabel: getLocalizedText(
          {
            en: 'Listen Safety Alerts',
            te: 'భద్రతా ప్రకటనలు వినండి',
            hi: 'सुरक्षा सूचना सुनें',
            mr: 'सुरक्षा सूचना ऐका',
          },
          language
        ),
      };
    }

    case 'rules-pricing':
    default: {
      const headline = getLocalizedText(
        {
          en: 'Pushkaralu 2027 Bathing Timings, Free Rules & Fact-Check',
          te: 'పుష్కరాలు 2027 స్నాన సమయాలు, ఉచిత నియమాలు & వాస్తవ నిర్ధారణ',
          hi: 'पुष्करालु 2027 स्नान मुहूर्त, निःशुल्क नियम एवं तथ्य जांच',
          mr: 'पुष्कराळू २०२७ स्नान मुहूर्त, मोफत नियम व तथ्य तपासणी',
        },
        language
      );
      const summary = getLocalizedText(
        {
          en: 'Holy Dip, Electric Shuttles, Water, Toilets & Annadanam are 100% FREE. Auspicious Pushkar Aradhana window runs 5:00–11:30 AM and Sandhya Aarti 6:00–7:15 PM. Verify any scary WhatsApp rumor in the Fact-Check Desk.',
          te: 'పుణ్యస్నానం, ఎలక్ట్రిక్ బస్సులు, మంచినీరు, టాయిలెట్లు మరియు అన్నదానం 100% ఉచితం. ఉదయం 5:00–11:30 మరియు సాయంత్రం 6:00–7:15 శుభ సమయాలు. పుకార్లను నమ్మకండి.',
          hi: 'पवित्र स्नान, शटल बस, पानी, शौचालय व अन्नदान 100% निःशुल्क हैं। सुबह 5:00–11:30 और संध्या आरती 6:00–7:15 शुभ मुहूर्त हैं। अफवाहों की जांच करें।',
          mr: 'पवित्र स्नान, शटल बस, पाणी, स्वच्छतागृह व अन्नदान १००% मोफत आहे. सकाळी ५:००–११:३० व संध्या आरती ६:००–७:१५ शुभ मुहूर्त आहेत.',
        },
        language
      );
      return {
        topic: 'rules-pricing',
        headline,
        plainSummary: summary,
        spokenScript: `${headline}. ${summary}`,
        primaryActionLabel: getLocalizedText(
          {
            en: 'View Free vs Fixed Price Rules',
            te: 'ఉచిత వసతులు & ధరల పట్టిక',
            hi: 'निःशुल्क व तय दर नियम देखें',
            mr: 'मोफत सेवा व दर पत्रक पहा',
          },
          language
        ),
        primaryActionType: 'open-rules',
        secondaryTab: 'factcheck',
        secondaryLabel: getLocalizedText(
          {
            en: 'Check Rumors (Fact-Check)',
            te: 'వదంతులు నిజమో కాదో చూడండి',
            hi: 'अफवाह जांचें',
            mr: 'अफवा तपासा',
          },
          language
        ),
      };
    }
  }
}

export function matchPilgrimProblemQuery(
  rawQuery: string,
  ghats: GhatSector[],
  parkingLots: ParkingFacility[],
  language: Language
): SolvedPilgrimAnswer {
  const q = (rawQuery || '').toLowerCase().trim();

  if (
    /(lost|missing|child|kid|elder|bag|purse|phone|separate|తప్పి|పోయ|పిల్ల|వస్తువ|खो|बच्च|बुजुर्ग|सामान|हरव|मुल|बॅग)/.test(
      q
    )
  ) {
    return buildProblemSolution('lost-family', ghats, parkingLots, language);
  }

  if (
    /(water|drink|toilet|washroom|bath|change|dress|food|meal|eat|hungry|annadanam|prasad|locker|cloak|wheelchair|నీరు|మంచి|టాయిలె|బట్ట|భోజన|అన్నదాన|లగేజీ|पानी|शौच|खाना|भोजन|अन्न|कपड़|पाणी|स्वच्छ|जेवण)/.test(
      q
    )
  ) {
    const answer = buildProblemSolution('amenities', ghats, parkingLots, language);
    if (/(water|ors|నీరు|మంచి|पानी|पाणी)/.test(q)) answer.amenityCategory = 'water';
    else if (/(toilet|washroom|change|dress|టాయిలె|బట్ట|शौच|कपड़|स्वच्छ)/.test(q))
      answer.amenityCategory = 'toilets';
    else if (/(food|meal|eat|hungry|annadanam|prasad|భోజన|అన్నదాన|खाना|भोजन|अन्न|जेवण)/.test(q))
      answer.amenityCategory = 'food';
    else if (/(locker|cloak|bag|shoe|లగేజీ|సామాన|सामान)/.test(q))
      answer.amenityCategory = 'cloakroom';
    else if (/(wheelchair|elder|old|senior|పెద్ద|వీల్|बुजुर्ग)/.test(q))
      answer.amenityCategory = 'elder';
    return answer;
  }

  if (
    /(park|bus|shuttle|train|railway|station|auto|car|bike|reach|transport|పార్కింగ్|బస్సు|రైల్|ఆటో|पार्किंग|बस|ट्रेन|रेल|गाड़ी|वाहन)/.test(
      q
    )
  ) {
    return buildProblemSolution('transport', ghats, parkingLots, language);
  }

  if (
    /(doctor|hospital|medical|ambulance|sos|emergency|sick|dizzy|faint|heart|drown|hurt|police|help|వైద్య|డాక్టర|ఆసుపత్ర|పోలీస|ప్రమాద|डॉक्टर|अस्पताल|एम्बुलेंस|पुलिस|मदद|तबीयत|वैद्य|रुग्ण)/.test(
      q
    )
  ) {
    return buildProblemSolution('medical-sos', ghats, parkingLots, language);
  }

  if (
    /(free|price|cost|money|fee|cheat|purohit|priest|pinda|muhurat|time|timing|rumor|fake|whatsapp|flood|ఉచిత|ధర|డబ్బు|పురోహి|ముహూర్త|పుకార|వదంత|पैस|शुल्क|पंडित|मुहूर्त|अफवाह|मोफत|पैसे|दक्षिणा)/.test(
      q
    )
  ) {
    return buildProblemSolution('rules-pricing', ghats, parkingLots, language);
  }

  return buildProblemSolution('safe-dip', ghats, parkingLots, language);
}
