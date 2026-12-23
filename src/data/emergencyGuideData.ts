import { Language, SafetyTtsLanguage } from '../types';
import { getLocalizedText } from '../lib/translations';

export type EmergencyGuideTopicId =
  | 'first-aid'
  | 'missing-person'
  | 'volunteer-help';

export interface EmergencyGuideStep {
  stepNumber: number;
  title: Record<Language, string>;
  detail: Record<Language, string>;
  iconKey:
    | 'shade'
    | 'water'
    | 'medical'
    | 'recovery'
    | 'stay'
    | 'photo'
    | 'booth'
    | 'police'
    | 'vest'
    | 'badge'
    | 'escort'
    | 'desk';
}

export interface EmergencyGuideCardData {
  id: EmergencyGuideTopicId;
  accentColor: 'red' | 'blue' | 'orange';
  badgeNumber: string;
  helplineNumber: string;
  helplineLabel: Record<Language, string>;
  title: Record<Language, string>;
  summary: Record<Language, string>;
  doNotWarning: Record<Language, string>;
  actionTargetTab?: string;
  actionButtonLabel: Record<Language, string>;
  steps: EmergencyGuideStep[];
}

export const EMERGENCY_GUIDE_CARDS: EmergencyGuideCardData[] = [
  {
    id: 'first-aid',
    accentColor: 'red',
    badgeNumber: '108',
    helplineNumber: '108',
    helplineLabel: {
      en: 'Call 108 Ambulance',
      te: '108 ఆంబులెన్స్ కాల్ చేయండి',
      hi: '108 एम्बुलेंस कॉल करें',
      mr: '108 रुग्णवाहिका कॉल करा',
    },
    title: {
      en: 'Basic First Aid & Heat / River Safety',
      te: 'ప్రాథమిక చికిత్స & వడదెబ్బ / నది భద్రత',
      hi: 'प्राथमिक चिकित्सा व लू / नदी सुरक्षा',
      mr: 'प्रथमोपचार व उष्माघात / नदी सुरक्षा',
    },
    summary: {
      en: 'Quick life-saving steps for dizziness, heat exhaustion, fainting, minor cuts, or river water distress before 108 medics arrive.',
      te: 'కళ్ళు తిరగడం, వడదెబ్బ, సొమ్మసిల్లడం, చిన్న గాయాలు లేదా నది నీటి ప్రమాదంలో 108 వైద్యులు వచ్చేలోపు చేయవలసిన సహాయం.',
      hi: 'चक्कर आने, लू लगने, बेहोशी, चोट या नदी में परेशानी होने पर 108 डॉक्टर आने से पहले तुरंत मदद के कदम।',
      mr: 'चक्कर येणे, उष्माघात, जखमा किंवा नदीत अडचण आल्यास 108 डॉक्टर येईपर्यंत करायची तातडीची मदत.',
    },
    doNotWarning: {
      en: 'DO NOT crowd around the patient or force water if a person is unconscious.',
      te: 'రోగి చుట్టూ గుంపుగా చేరకండి. స్పృహ లేకపోతే నోటిలో నీళ్ళు పోయకండి.',
      hi: 'मरीज़ के चारों ओर भीड़ न लगाएं। बेहोश व्यक्ति को पानी न पिलाएं।',
      mr: 'रुग्णाभोवती गर्दी करू नका. बेशुद्ध व्यक्तीला पाणी पाजू नका.',
    },
    actionTargetTab: 'ghats',
    actionButtonLabel: {
      en: 'Find Nearest Medical Tent',
      te: 'సమీప వైద్య శిబిరం చూడండి',
      hi: 'नजदीकी चिकित्सा शिविर देखें',
      mr: 'जवळचे वैद्यकीय शिबिर पहा',
    },
    steps: [
      {
        stepNumber: 1,
        iconKey: 'shade',
        title: {
          en: 'Move to Cool Shade & Loosen Clothing',
          te: 'నీడకు తీసుకెళ్ళి గాలి తగిలేలా ఉంచండి',
          hi: 'छाँव में ले जाएं और कपड़े ढीले करें',
          mr: 'सावलीत न्या आणि कपडे सैल करा',
        },
        detail: {
          en: 'Help the pilgrim sit or lie down flat under a shade tent away from sun and crowd pressure.',
          te: 'ఎండ మరియు రద్దీ నుండి పక్కకు నీడ ఉన్న టెంట్ కిందకు తీసుకెళ్ళి పడుకోబెట్టండి.',
          hi: 'यात्री को धूप और भीड़ से हटाकर छायादार टेंट के नीचे लिटाएं या बैठाएं।',
          mr: 'यात्रेकरूला उन्हातून आणि गर्दीतून सावलीत बसवा किंवा झोपवा.',
        },
      },
      {
        stepNumber: 2,
        iconKey: 'water',
        title: {
          en: 'Cool Forehead & Sip ORS (If Awake)',
          te: 'తలపై తడి గుడ్డ వేసి ORS నీరు ఇవ్వండి',
          hi: 'माथे पर ठंडी पट्टी रखें और ORS पिलाएं',
          mr: 'डोक्यावर थंड कापड ठेवा आणि ORS द्या',
        },
        detail: {
          en: 'Wipe forehead and neck with cool clean water. Give slow sips of ORS or drinking water only if fully awake.',
          te: 'చల్లని నీటితో ముఖం తుడవండి. స్పృహలో ఉంటేనే కొద్దికొద్దిగా ORS లేదా మంచినీరు ఇవ్వండి.',
          hi: 'ठंडे पानी से माथा व गर्दन पोंछें। पूरी तरह होश में होने पर ही थोड़ा-थोड़ा ORS या पानी दें।',
          mr: 'थंड पाण्याने कपाळ पुसा. पूर्ण शुद्धीत असल्यास थोडे-थोडे ORS किंवा पाणी द्या.',
        },
      },
      {
        stepNumber: 3,
        iconKey: 'recovery',
        title: {
          en: 'Side Recovery Position (If Faint or Near-Drowning)',
          te: 'ఒక పక్కకు తిప్పి పడుకోబెట్టండి',
          hi: 'एक करवट पर लिटाएं (बेहोशी / पानी निगलने पर)',
          mr: 'एका कुशीवर झोपवा (बेशुद्ध असल्यास)',
        },
        detail: {
          en: 'Turn unconscious pilgrims gently onto their side so the airway stays open and water or vomit drains safely.',
          te: 'స్పృహ తప్పినా లేదా నీరు మింగినా వ్యక్తిని సున్నితంగా పక్కకు తిప్పి పడుకోబెట్టండి.',
          hi: 'यदि व्यक्ति बेहोश है या नदी का पानी चला गया है, तो उसे आराम से एक करवट लिटाएं ताकि सांस की नली खुली रहे।',
          mr: 'व्यक्ती बेशुद्ध असल्यास हळुवारपणे एका कुशीवर झोपवा जेणेकरून श्वास मार्ग मोकळा राहील.',
        },
      },
      {
        stepNumber: 4,
        iconKey: 'medical',
        title: {
          en: 'Call 108 or Alert Green Corridor Medic',
          te: 'వెంటనే 108 కు కాల్ చేయండి',
          hi: 'तुरंत 108 या मेडिकल पोस्ट को बुलाएं',
          mr: 'तात्काळ 108 वर कॉल करा',
        },
        detail: {
          en: 'Dial 108 free from any phone or wave to the nearest red-cross medical tent (within 60m–150m of every Ghat).',
          te: 'ఏ ఫోన్ నుండైనా ఉచితంగా 108 కు కాల్ చేయండి లేదా సమీపంలోని వైద్య శిబిరానికి సమాచారం ఇవ్వండి.',
          hi: 'किसी भी फोन से 108 पर मुफ़्त कॉल करें या पास के मेडिकल टेंट पर तुरंत खबर दें।',
          mr: 'कोणत्याही फोनवरून 108 वर मोफत कॉल करा किंवा जवळच्या मेडिकल टेंटला कळवा.',
        },
      },
    ],
  },
  {
    id: 'missing-person',
    accentColor: 'blue',
    badgeNumber: '112',
    helplineNumber: '112',
    helplineLabel: {
      en: 'Call 112 Police Desk',
      te: '112 పోలీస్ సహాయానికి కాల్',
      hi: '112 पुलिस सहायता पर कॉल',
      mr: '112 पोलीस मदतीसाठी कॉल',
    },
    title: {
      en: 'How to Report a Missing Person',
      te: 'తప్పిపోయిన వారిని ఎలా నివేదించాలి',
      hi: 'खोए हुए व्यक्ति की रिपोर्ट कैसे करें',
      mr: 'हरवलेल्या व्यक्तीची तक्रार कशी करावी',
    },
    summary: {
      en: 'Fast 4-step process using QR wristbands, Khoya-Paya loudspeakers, and Police Lost & Found desks — works immediately without waiting.',
      te: 'QR ట్యాగ్, మైక్ ప్రకటనలు మరియు పోలీస్ సహాయ కేంద్రం ద్వారా తప్పిపోయిన వారిని త్వరగా కనుగొనే 4 సులభమైన దశలు.',
      hi: 'QR रिस्टबैंड, खोया-पाया लाउडस्पीकर और पुलिस बूथ के ज़रिए गुमशुदा व्यक्ति को तुरंत खोजने के 4 आसान कदम।',
      mr: 'QR बँड, लाऊडस्पीकर आणि पोलीस केंद्राद्वारे हरवलेल्या व्यक्तीला शोधण्याचे ४ सोपे टप्पे.',
    },
    doNotWarning: {
      en: 'DO NOT wait 24 hours—report a missing child or elder immediately within 5 minutes.',
      te: 'ఆలస్యం చేయకండి — పిల్లలు లేదా పెద్దవారు తప్పిపోతే వెంటనే 5 నిమిషాల్లో రిపోర్ట్ చేయండి.',
      hi: 'इंतज़ार न करें — बच्चा या बुजुर्ग बिछड़ने पर 5 मिनट के भीतर तुरंत रिपोर्ट दर्ज कराएं।',
      mr: 'वाट पाहू नका — मूल किंवा ज्येष्ठ हरवल्यास ५ मिनिटांत तात्काळ कळवा.',
    },
    actionTargetTab: 'missing',
    actionButtonLabel: {
      en: 'Open Lost & Found Form',
      te: 'తప్పిపోయిన వారి ఫారమ్ తెరవండి',
      hi: 'खोया-पाया फॉर्म खोलें',
      mr: 'हरवले-सापडले फॉर्म उघडा',
    },
    steps: [
      {
        stepNumber: 1,
        iconKey: 'stay',
        title: {
          en: 'Stay Near Your Last Meeting Landmark',
          te: 'మీరు చివరిగా కలుసుకున్న చోటే ఒకరు ఉండండి',
          hi: 'आखिरी मिलने वाले स्थान पर एक व्यक्ति रुके',
          mr: 'शेवटच्या भेटीच्या ठिकाणी एकाने थांबावे',
        },
        detail: {
          en: 'Have one family member stay near the Ghat pillar or Temple Gate while another walks to the nearest help desk.',
          te: 'కుటుంబంలో ఒకరు చివరిగా చూసిన ఘాట్ స్తంభం వద్ద ఉండండి, మరొకరు సహాయ కేంద్రానికి వెళ్ళండి.',
          hi: 'परिवार का एक सदस्य आखिरी देखी गई जगह (घाट नंबर/गेट) पर रुके, ताकि बिछड़ा व्यक्ति लौटे तो मिल सके।',
          mr: 'कुटुंबातील एकाने शेवटच्या घाट क्रमांकाजवळ थांबावे जेणेकरून हरवलेली व्यक्ती परत आल्यास भेटेल.',
        },
      },
      {
        stepNumber: 2,
        iconKey: 'photo',
        title: {
          en: 'Keep Clothing Color, Age & QR Tag Ready',
          te: 'బట్టల రంగు, వయసు & QR నంబర్ సిద్ధంగా ఉంచండి',
          hi: 'कपड़ों का रंग, उम्र व QR कोड तैयार रखें',
          mr: 'कपड्यांचा रंग, वय आणि QR नंबर तयार ठेवा',
        },
        detail: {
          en: 'Note saree/shirt color, height, language spoken, recent phone photo, and their Sankalpa QR wristband ID if worn.',
          te: 'వారు వేసుకున్న బట్టల రంగు, ఫోటో, మాట్లాడే భాష మరియు చేతి QR ట్యాగ్ వివరాలు సిద్ధంగా ఉంచండి.',
          hi: 'व्यक्ति के कपड़ों का रंग, हाल की फोटो, बोली जाने वाली भाषा और QR रिस्टबैंड नंबर तैयार रखें।',
          mr: 'कपड्यांचा रंग, अलीकडील फोटो, भाषा आणि हातावरील QR बँड क्रमांक जवळ ठेवा.',
        },
      },
      {
        stepNumber: 3,
        iconKey: 'booth',
        title: {
          en: 'Visit Nearest Khoya-Paya / Police Booth',
          te: 'సమీపంలోని పోలీస్ / ఖోయా-పాయా బూత్‌కు వెళ్ళండి',
          hi: 'नजदीकी खोया-पाया या पुलिस बूथ पर जाएं',
          mr: 'जवळच्या पोलीस किंवा मदत बूथवर जा',
        },
        detail: {
          en: 'Show details at the illuminated Police & Missing Person desk for instant PA loudspeaker broadcast across all Ghats.',
          te: 'అన్ని ఘాట్లలో మైక్ ద్వారా ప్రకటన చేయడానికి సమీప పోలీస్ సహాయ కేంద్రంలో వివరాలు నమోదు చేయండి.',
          hi: 'सभी घाटों पर तुरंत लाउडस्पीकर घोषणा के लिए पुलिस व खोया-पाया केंद्र पर जानकारी दर्ज कराएं।',
          mr: 'सर्व घाटांवर लाऊडस्पीकरवरून निवेदन देण्यासाठी पोलीस मदत बूथवर नोंद करा.',
        },
      },
      {
        stepNumber: 4,
        iconKey: 'police',
        title: {
          en: 'Call 112 (Police) or 1098 (Child Helpline)',
          te: '112 (పోలీస్) లేదా 1098 (పిల్లల సహాయం) కాల్ చేయండి',
          hi: '112 (पुलिस) या 1098 (चाइल्ड हेल्पलाइन) पर कॉल करें',
          mr: '112 (पोलीस) किंवा 1098 (चाइल्ड हेल्पलाइन) वर कॉल करा',
        },
        detail: {
          en: 'Dial 112 for rapid patrol dispatch or 1098 for lost children—both are toll-free 24/7 even with zero mobile balance.',
          te: 'బ్యాలెన్స్ లేకపోయినా 112 లేదా 1098 కు 24 గంటలూ ఉచితంగా కాల్ చేయవచ్చు.',
          hi: 'बिना बैलेंस के भी 112 या 1098 पर 24 घंटे मुफ़्त कॉल कर सकते हैं।',
          mr: 'बॅलन्स नसतानाही 112 किंवा 1098 वर २४ तास मोफत कॉल करता येतो.',
        },
      },
    ],
  },
  {
    id: 'volunteer-help',
    accentColor: 'orange',
    badgeNumber: '1077',
    helplineNumber: '1077',
    helplineLabel: {
      en: 'Call 1077 Control Room',
      te: '1077 కంట్రోల్ రూమ్ కాల్',
      hi: '1077 कंट्रोल रूम कॉल',
      mr: '1077 नियंत्रण कक्ष कॉल',
    },
    title: {
      en: 'Seeking Assistance from Local Volunteers',
      te: 'స్థానిక వాలంటీర్ల సహాయం పొందడం ఎలా',
      hi: 'स्थानीय स्वयंसेवकों से मदद कैसे लें',
      mr: 'स्थानिक स्वयंसेवकांची मदत कशी घ्यावी',
    },
    summary: {
      en: 'Official Seva Dal and NCC volunteers wear high-visibility vests and carry QR ID cards to guide elders, provide wheelchairs, water, and directions.',
      te: 'నారింజ రంగు జాకెట్ మరియు ఐడీ కార్డు ఉన్న వాలంటీర్లు పెద్దలకు, దివ్యాంగులకు వీల్‌చైర్లు, మంచినీరు మరియు సురక్షిత దారి చూపుతారు.',
      hi: 'चमकीली नारंगी जैकेट व पहचान पत्र वाले स्वयंसेवक बुजुर्गों के लिए व्हीलचेयर, पानी और सुरक्षित रास्ता बताने में मदद करते हैं।',
      mr: 'केशरी जॅकेट आणि ओळखपत्र असलेले स्वयंसेवक ज्येष्ठांना व्हीलचेअर, पाणी आणि सुरक्षित मार्ग दाखवण्यास मदत करतात.',
    },
    doNotWarning: {
      en: 'DO NOT hand over valuables, cash, or phones to unverified strangers without an official vest & ID badge.',
      te: 'అధికారిక జాకెట్ మరియు ఐడీ కార్డు లేని అపరిచితులకు డబ్బులు, నగలు లేదా ఫోన్ ఇవ్వకండి.',
      hi: 'बिना सरकारी जैकेट और पहचान पत्र वाले किसी भी अनजान व्यक्ति को पैसे, गहने या फोन न दें।',
      mr: 'अधिकृत जॅकेट आणि ओळखपत्राशिवाय अनोळखी व्यक्तीकडे पैसे, दागिने किंवा फोन देऊ नका.',
    },
    actionTargetTab: 'offline-map',
    actionButtonLabel: {
      en: 'Open Offline Ghat Map',
      te: 'ఆఫ్‌లైన్ ఘాట్ మ్యాప్ తెరవండి',
      hi: 'ऑफ़लाइन घाट मैप खोलें',
      mr: 'ऑफलाइन घाट नकाशा उघडा',
    },
    steps: [
      {
        stepNumber: 1,
        iconKey: 'vest',
        title: {
          en: 'Spot Bright Orange or Green Reflective Vests',
          te: 'నారింజ లేదా ఆకుపచ్చ రిఫ్లెక్టివ్ జాకెట్ చూడండి',
          hi: 'चमकीली नारंगी या हरी रिफ्लेक्टिव जैकेट पहचानें',
          mr: 'चमकदार केशरी किंवा हिरवे जॅकेट ओळखा',
        },
        detail: {
          en: 'Official Pushkaralu volunteers wear bright orange (Seva Dal / Crowd Aid) or green (Medical Support) safety vests.',
          te: 'అధికారిక సేవా దళ్ వాలంటీర్లు ప్రకాశవంతమైన నారింజ లేదా ఆకుపచ్చ సేఫ్టీ జాకెట్ ధరిస్తారు.',
          hi: 'अधिकृत सेवा दल व सहायता स्वयंसेवक चमकीली नारंगी या हरी सेफ्टी जैकेट पहनते हैं।',
          mr: 'अधिकृत स्वयंसेवक चमकदार केशरी किंवा हिरवे सुरक्षा जॅकेट घालतात.',
        },
      },
      {
        stepNumber: 2,
        iconKey: 'badge',
        title: {
          en: 'Check Photo Lanyard & QR ID Badge',
          te: 'మెడలో ఫోటో & QR ఐడీ కార్డు చూడండి',
          hi: 'गले में फोटो और QR पहचान पत्र देखें',
          mr: 'गळ्यातील फोटो आणि QR ओळखपत्र तपासा',
        },
        detail: {
          en: 'Verified helpers always carry a government-stamped Pushkar Sahayak photo ID card hanging around their neck.',
          te: 'నిజమైన వాలంటీర్ల మెడలో ప్రభుత్వ ముద్ర ఉన్న ఫోటో ఐడీ కార్డు తప్పనిసరిగా ఉంటుంది.',
          hi: 'सत्यापित स्वयंसेवक के गले में हमेशा सरकारी मुहर वाला फोटो व QR पहचान पत्र लटका होता है।',
          mr: 'खऱ्या स्वयंसेवकांच्या गळ्यात नेहमी सरकारी शिक्का असलेले फोटो ओळखपत्र असते.',
        },
      },
      {
        stepNumber: 3,
        iconKey: 'escort',
        title: {
          en: 'Ask for Wheelchairs, Elder Escort or Water',
          te: 'వీల్‌చైర్, మంచినీరు లేదా దారి అడగండి',
          hi: 'व्हीलचेयर, बुजुर्ग सहायता या पानी मांगें',
          mr: 'व्हीलचेअर, ज्येष्ठ मदत किंवा पाणी मागा',
        },
        detail: {
          en: 'All volunteer services—wheelchair escorts, drinking water/ORS, footwear cloakrooms, and Annadanam directions—are 100% FREE.',
          te: 'వీల్‌చైర్ సహాయం, త్రాగునీరు, చెప్పుల స్టాండ్ మరియు అన్నదానం దారి చూపడం పూర్తిగా ఉచితం.',
          hi: 'व्हीलचेयर सहायता, पीने का पानी, चप्पल स्टैंड और अन्नदान का रास्ता बताना पूरी तरह मुफ़्त है।',
          mr: 'व्हीलचेअर मदत, पिण्याचे पाणी, चप्पल स्टँड आणि अन्नदान मार्गदर्शन पूर्णपणे मोफत आहे.',
        },
      },
      {
        stepNumber: 4,
        iconKey: 'desk',
        title: {
          en: 'Show Your Screen or Call 1077 If Confused',
          te: 'భాష రాకపోతే ఫోన్ స్క్రీన్ చూపండి లేదా 1077 కాల్',
          hi: 'भाषा न समझने पर स्क्रीन दिखाएं या 1077 पर कॉल करें',
          mr: 'भाषा न समजल्यास स्क्रीन दाखवा किंवा 1077 वर कॉल करा',
        },
        detail: {
          en: 'Tap the speaker icon on any card so a volunteer can hear your request, or call 1077 District Control Room 24/7.',
          te: 'వాలంటీర్లకు అర్థమయ్యేలా కార్డులోని స్పీకర్ బటన్ నొక్కండి లేదా 24/7 కంట్రోల్ రూమ్ 1077 కు కాల్ చేయండి.',
          hi: 'स्वयंसेवक को समझाने के लिए कार्ड पर स्पीकर बटन दबाएं या 1077 कंट्रोल रूम पर कॉल करें।',
          mr: 'स्वयंसेवकाला समजण्यासाठी कार्डवरील स्पीकर बटण दाबा किंवा 1077 वर कॉल करा.',
        },
      },
    ],
  },
];

const GUIDE_CACHE_NAME = 'pushkar-emergency-guide-v1';
const GUIDE_STORAGE_KEY = 'pushkar_emergency_guide_vault_v1';

export interface OfflineEmergencyGuideSnapshot {
  version: string;
  savedAt: string;
  language: Language;
  sizeBytes: number;
  cachedInCacheApi: boolean;
  cachedInLocalStorage: boolean;
}

export function generateOfflineEmergencyGuideHtml(language: Language): string {
  const title = getLocalizedText(
    {
      en: 'Pushkar Sahayak — 100% Offline Emergency Guide',
      te: 'పుష్కర సహాయక్ — ఆఫ్‌లైన్ అత్యవసర గైడ్',
      hi: 'पुष्कर सहायक — ऑफ़लाइन आपातकालीन गाइड',
      mr: 'पुष्कर सहायक — ऑफलाइन आणीबाणी मार्गदर्शक',
    },
    language
  );

  const sections = EMERGENCY_GUIDE_CARDS.map((card) => {
    const stepsHtml = card.steps
      .map(
        (s) =>
          `<li><strong>${s.stepNumber}. ${escapeHtml(getLocalizedText(s.title, language))}</strong><br/><span>${escapeHtml(getLocalizedText(s.detail, language))}</span></li>`
      )
      .join('');
    return `
      <section class="card">
        <div class="head">
          <h2>${escapeHtml(getLocalizedText(card.title, language))}</h2>
          <a class="call" href="tel:${card.helplineNumber}">${escapeHtml(getLocalizedText(card.helplineLabel, language))}</a>
        </div>
        <p class="summary">${escapeHtml(getLocalizedText(card.summary, language))}</p>
        <p class="warn">${escapeHtml(getLocalizedText(card.doNotWarning, language))}</p>
        <ol>${stepsHtml}</ol>
      </section>
    `;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="${language}">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>${escapeHtml(title)}</title>
  <style>
    body{margin:0;padding:18px;font-family:system-ui,-apple-system,sans-serif;background:#ffffff;color:#0f172a;line-height:1.55;}
    .wrap{max-width:900px;margin:0 auto;}
    header{background:#0b2545;color:#ffffff;padding:16px 20px;border-radius:14px;margin-bottom:18px;}
    h1{margin:0 0 6px;font-size:22px;}
    .nums{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}
    .num{background:#dc2626;color:#fff;padding:8px 14px;border-radius:10px;text-decoration:none;font-weight:800;font-size:15px;}
    .card{border:2px solid #cbd5e1;border-radius:14px;padding:18px;margin-bottom:16px;background:#f8fafc;}
    .head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;}
    h2{margin:0;font-size:20px;color:#0f172a;}
    .call{background:#0f172a;color:#fff;padding:8px 14px;border-radius:10px;text-decoration:none;font-weight:800;font-size:14px;}
    .summary{font-size:16px;color:#334155;margin:10px 0;}
    .warn{background:#fef2f2;border:1px solid #fecaca;color:#991b1b;padding:10px 12px;border-radius:10px;font-weight:700;font-size:15px;}
    ol{padding-left:20px;margin:14px 0 0;font-size:16px;}
    li{margin-bottom:10px;}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>${escapeHtml(title)}</h1>
      <div>Works completely without cellular internet · Toll-free 24/7 Helplines:</div>
      <div class="nums">
        <a class="num" href="tel:108">108 Ambulance</a>
        <a class="num" href="tel:112">112 Police</a>
        <a class="num" href="tel:1077">1077 Control Room</a>
        <a class="num" href="tel:1098">1098 Childline</a>
      </div>
    </header>
    ${sections}
  </div>
</body>
</html>`;
}

export async function saveEmergencyGuideOffline(
  language: Language
): Promise<OfflineEmergencyGuideSnapshot> {
  const savedAt = new Date().toISOString();
  const payload = {
    version: '1.0',
    savedAt,
    language,
    cards: EMERGENCY_GUIDE_CARDS,
  };
  const jsonStr = JSON.stringify(payload);
  const htmlStr = generateOfflineEmergencyGuideHtml(language);
  const sizeBytes = new Blob([jsonStr]).size + new Blob([htmlStr]).size;

  let cachedInLocalStorage = false;
  let cachedInCacheApi = false;

  const snapshot: OfflineEmergencyGuideSnapshot = {
    version: '1.0',
    savedAt,
    language,
    sizeBytes,
    cachedInCacheApi: false,
    cachedInLocalStorage: false,
  };

  try {
    localStorage.setItem(
      GUIDE_STORAGE_KEY,
      JSON.stringify({ ...snapshot, payload })
    );
    cachedInLocalStorage = true;
  } catch {
    // ignore
  }

  try {
    if (typeof window !== 'undefined' && 'caches' in window) {
      const cache = await window.caches.open(GUIDE_CACHE_NAME);
      await cache.put(
        '/offline-emergency-guide.json',
        new Response(jsonStr, {
          headers: { 'Content-Type': 'application/json' },
        })
      );
      await cache.put(
        '/offline-emergency-guide.html',
        new Response(htmlStr, {
          headers: { 'Content-Type': 'text/html; charset=utf-8' },
        })
      );
      cachedInCacheApi = true;
    }
  } catch {
    // ignore
  }

  return {
    ...snapshot,
    cachedInCacheApi,
    cachedInLocalStorage,
  };
}

export function loadEmergencyGuideOfflineStatus(): OfflineEmergencyGuideSnapshot | null {
  try {
    const raw = localStorage.getItem(GUIDE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OfflineEmergencyGuideSnapshot;
    if (!parsed || !parsed.savedAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildCardVoiceScript(
  card: EmergencyGuideCardData,
  language: Language
): { script: string; ttsLang: SafetyTtsLanguage } {
  const ttsLang: SafetyTtsLanguage =
    language === 'te' ? 'te' : language === 'hi' ? 'hi' : language === 'mr' ? 'mr' : 'en';
  const title = getLocalizedText(card.title, language);
  const warn = getLocalizedText(card.doNotWarning, language);
  const stepsText = card.steps
    .map(
      (s) =>
        `${s.stepNumber}. ${getLocalizedText(s.title, language)}. ${getLocalizedText(s.detail, language)}`
    )
    .join('. ');
  return {
    ttsLang,
    script: `${title}. ${stepsText}. ${warn}`,
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
