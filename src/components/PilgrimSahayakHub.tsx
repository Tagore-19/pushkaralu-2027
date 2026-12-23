import React, { useMemo, useRef, useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import { Language } from '../types';
import {
  LANGUAGE_OPTIONS,
  getLocalizedGhatName,
  getLocalizedText,
} from '../lib/translations';
import {
  AmenityCategory,
  GODAVARI_GHAT_AMENITIES,
  PUSHKARALU_RULES_AND_PRICING,
  SevaTopicId,
  SolvedPilgrimAnswer,
  buildProblemSolution,
  matchPilgrimProblemQuery,
} from '../data/godavariPilgrimGuide';
import {
  SpeechRecognitionInstance,
  getSpeechLocaleForLanguage,
  getSpeechRecognitionCtor,
} from '../lib/voiceDictation';
import {
  Waves,
  Utensils,
  Bus,
  Users,
  HeartPulse,
  ShieldCheck,
  Mic,
  Square,
  Volume2,
  Search,
  Navigation,
  Ticket,
  PhoneCall,
  Droplets,
  Accessibility,
  Briefcase,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Landmark,
  BookOpen,
  Tag,
  AlertOctagon,
  MapPin,
  WifiOff,
  BookHeart,
} from 'lucide-react';

interface PilgrimSahayakHubProps {
  onNavigateTab: (tab: string) => void;
}

export const PilgrimSahayakHub: React.FC<PilgrimSahayakHubProps> = ({
  onNavigateTab,
}) => {
  const {
    ghats,
    parkingLots,
    language,
    setLanguage,
    setActiveRouteGhat,
    setSelectedGhat,
    setShowBookingModal,
    setShowSosModal,
    speakSafetyAlert,
    isTtsSpeaking,
    ttsActiveAlertId,
    ttsLanguage,
    stopTts,
    accessibilityMode,
    toggleAccessibilityMode,
    iconicMode,
    event,
  } = usePushkar();

  const [simpleMode, setSimpleMode] = useState<boolean>(true);
  const [queryText, setQueryText] = useState('');
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [activeTopic, setActiveTopic] = useState<SevaTopicId>('safe-dip');
  const [solvedAnswer, setSolvedAnswer] = useState<SolvedPilgrimAnswer | null>(null);
  const [selectedAmenityGhatId, setSelectedAmenityGhatId] = useState<string>('saraswati-ghat');
  const [amenityFilter, setAmenityFilter] = useState<AmenityCategory>('all');
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const sortedSafeGhats = useMemo(
    () => [...ghats].sort((a, b) => a.density - b.density),
    [ghats]
  );
  const bestGhat = sortedSafeGhats[0] || ghats[0];
  const openParkingLot = useMemo(
    () =>
      parkingLots.find((p) => p.status === 'available') ||
      parkingLots.find((p) => p.status === 'near_capacity') ||
      parkingLots[0],
    [parkingLots]
  );

  const activeSolution = useMemo(
    () =>
      solvedAnswer ||
      buildProblemSolution(activeTopic, ghats, parkingLots, language),
    [solvedAnswer, activeTopic, ghats, parkingLots, language]
  );

  const handleSelectTopic = (topic: SevaTopicId) => {
    setActiveTopic(topic);
    setSolvedAnswer(buildProblemSolution(topic, ghats, parkingLots, language));
    setVoiceError(null);
  };

  const handleSolveQuery = (raw: string, autoSpeak = false) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    const solution = matchPilgrimProblemQuery(trimmed, ghats, parkingLots, language);
    setActiveTopic(solution.topic);
    setSolvedAnswer(solution);
    if (solution.amenityCategory) {
      setAmenityFilter(solution.amenityCategory);
    }
    if (autoSpeak) {
      speakSafetyAlert(solution.spokenScript, ttsLanguage, 'sahayak-answer');
    }
  };

  const toggleVoiceProblemMic = () => {
    if (isListeningVoice) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      recognitionRef.current = null;
      setIsListeningVoice(false);
      return;
    }

    setVoiceError(null);
    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      setVoiceError(
        getLocalizedText(
          {
            en: 'Voice input is not supported in this browser. Tap any picture button below or type your question.',
            te: 'ఈ బ్రౌజర్‌లో వాయిస్ అందుబాటులో లేదు. క్రింది బొమ్మ కార్డులను నొక్కండి లేదా టైప్ చేయండి.',
            hi: 'इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। नीचे दिए गए चित्र कार्ड दबाएं या टाइप करें।',
            mr: 'या ब्राउझरमध्ये आवाज ओळख उपलब्ध नाही. खालील चित्र कार्ड दाबा किंवा टाइप करा.',
          },
          language
        )
      );
      return;
    }

    try {
      const recognition = new SpeechCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = getSpeechLocaleForLanguage(language);

      let latestText = '';
      recognition.onresult = (ev) => {
        let combined = '';
        for (let i = 0; i < ev.results.length; i++) {
          const piece = ev.results[i]?.[0]?.transcript || '';
          combined += (combined ? ' ' : '') + piece.trim();
        }
        latestText = combined.trim();
        setQueryText(latestText);
      };

      recognition.onerror = () => {
        setIsListeningVoice(false);
        setVoiceError(
          getLocalizedText(
            {
              en: 'Could not hear clearly. Please allow microphone access or tap any help card below.',
              te: 'సరిగా వినిపించలేదు. దయచేసి మైక్రోఫోన్ అనుమతి ఇవ్వండి లేదా క్రింది కార్డును నొక్కండి.',
              hi: 'साफ सुनाई नहीं दिया। कृपया माइक्रोफोन अनुमति दें या नीचे का कार्ड चुनें।',
              mr: 'स्पष्ट ऐकू आले नाही. कृपया मायक्रोफोन परवानगी द्या किंवा खालील कार्ड निवडा.',
            },
            language
          )
        );
      };

      recognition.onend = () => {
        setIsListeningVoice(false);
        recognitionRef.current = null;
        if (latestText) {
          handleSolveQuery(latestText, true);
        }
      };

      recognitionRef.current = recognition;
      setIsListeningVoice(true);
      recognition.start();
    } catch {
      setIsListeningVoice(false);
      setVoiceError('Microphone could not start. Tap any card below for instant help.');
    }
  };

  const handleSpeakText = (text: string, id: string) => {
    if (isTtsSpeaking && ttsActiveAlertId === id) {
      stopTts();
      return;
    }
    speakSafetyAlert(text, ttsLanguage, id);
  };

  const handlePrimarySolutionAction = (sol: SolvedPilgrimAnswer) => {
    switch (sol.primaryActionType) {
      case 'route-best-ghat':
        if (sol.recommendedGhat) setActiveRouteGhat(sol.recommendedGhat);
        else if (bestGhat) setActiveRouteGhat(bestGhat);
        break;
      case 'book-best-ghat':
        if (sol.recommendedGhat) setSelectedGhat(sol.recommendedGhat);
        else if (bestGhat) setSelectedGhat(bestGhat);
        setShowBookingModal(true);
        break;
      case 'tab-parking':
        onNavigateTab('parking');
        break;
      case 'tab-missing':
        onNavigateTab('missing');
        break;
      case 'open-sos':
        setShowSosModal(true);
        break;
      case 'open-amenities':
        setActiveTopic('amenities');
        document
          .getElementById('godavari-amenities-finder')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 'open-rules':
        setActiveTopic('rules-pricing');
        document
          .getElementById('godavari-rules-shield')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 'tab-factcheck':
        onNavigateTab('factcheck');
        break;
    }
  };

  const handleSecondarySolutionAction = (tabOrModal?: string, ghat?: typeof bestGhat) => {
    if (!tabOrModal) return;
    if (tabOrModal === 'book-modal') {
      if (ghat) setSelectedGhat(ghat);
      else if (bestGhat) setSelectedGhat(bestGhat);
      setShowBookingModal(true);
      return;
    }
    onNavigateTab(tabOrModal);
  };

  const problemTiles: {
    id: SevaTopicId;
    icon: React.ReactNode;
    accentClass: string;
    title: Record<Language, string>;
    plainHint: Record<Language, string>;
    metricHint: string;
    spokenIntro: Record<Language, string>;
  }[] = [
    {
      id: 'safe-dip',
      icon: <Waves className="w-6 h-6 text-emerald-700 dark:text-emerald-400" />,
      accentClass: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30',
      title: {
        en: 'Safe & Empty Ghat Now',
        te: 'ఖాళీ & సురక్షిత ఘాట్',
        hi: 'खाली व सुरक्षित घाट',
        mr: 'रिकामे व सुरक्षित घाट',
      },
      plainHint: {
        en: `${bestGhat ? getLocalizedGhatName(bestGhat, 'en').split('(')[0].trim() : 'Saraswati Ghat'} · Short ${bestGhat?.waitTimeMins || 8}m wait`,
        te: `${bestGhat ? getLocalizedGhatName(bestGhat, 'te').split('(')[0].trim() : 'సరస్వతి ఘాట్'} · ${bestGhat?.waitTimeMins || 8} నిమిషాల వేచి`,
        hi: `${bestGhat ? getLocalizedGhatName(bestGhat, 'hi').split('(')[0].trim() : 'सरस्वती घाट'} · ${bestGhat?.waitTimeMins || 8} मिनट प्रतीक्षा`,
        mr: `${bestGhat ? getLocalizedGhatName(bestGhat, 'mr').split('(')[0].trim() : 'सरस्वती घाट'} · ${bestGhat?.waitTimeMins || 8} मिनिटे वेळ`,
      },
      metricHint: `${bestGhat?.density || 1.4} ppl/m² · ${bestGhat?.waterDepthFt || 3.8} ft`,
      spokenIntro: {
        en: `Tap to view the calmest and safest bathing ghat right now: ${bestGhat?.name || 'Saraswati Ghat'}, wait time ${bestGhat?.waitTimeMins || 8} minutes.`,
        te: `ప్రస్తుతం తక్కువ రద్దీ గల సురక్షిత ఘాట్: ${bestGhat?.teluguName || 'సరస్వతి ఘాట్'}. వేచి ఉండే సమయం ${bestGhat?.waitTimeMins || 8} నిమిషాలు.`,
        hi: `अभी सबसे शांत और सुरक्षित स्नान घाट: ${bestGhat?.hindiName || 'सरस्वती घाट'}। प्रतीक्षा समय ${bestGhat?.waitTimeMins || 8} मिनट।`,
        mr: `सध्या सर्वात शांत आणि सुरक्षित स्नान घाट: ${bestGhat?.marathiName || 'सरस्वती घाट'}. प्रतीक्षा वेळ ${bestGhat?.waitTimeMins || 8} मिनिटे.`,
      },
    },
    {
      id: 'amenities',
      icon: <Utensils className="w-6 h-6 text-blue-700 dark:text-blue-400" />,
      accentClass: 'border-blue-300 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/30',
      title: {
        en: 'Water, Toilets & Free Food',
        te: 'నీరు, టాయిలెట్లు & ఉచిత భోజనం',
        hi: 'पानी, शौचालय व मुफ़्त भोजन',
        mr: 'पाणी, स्वच्छतागृह व मोफत भोजन',
      },
      plainHint: {
        en: 'RO water, 200+ changing rooms, free Annadanam & lockers',
        te: 'ఉచిత మంచినీరు, బట్టల గదులు, అన్నదానం & లగేజీ స్టాండ్',
        hi: 'निःशुल्क आरओ जल, वस्त्र कक्ष, अन्नदान व सामान घर',
        mr: 'मोफत पाणी, कपडे बदलण्याची खोली, अन्नदान व सामान कक्ष',
      },
      metricHint: '6 Godavari Ghats · 24/7 Free RO & Meals',
      spokenIntro: {
        en: 'Find free RO drinking water, clean toilets, women changing rooms, free Annadanam meals, and wheelchair ramps at every Godavari Ghat.',
        te: 'ప్రతి గోదావరి ఘాట్ వద్ద ఉచిత మంచినీరు, టాయిలెట్లు, మహిళల గదులు, ఉచిత అన్నదానం మరియు వీల్ చైర్ సదుపాయాలు చూడండి.',
        hi: 'हर गोदावरी घाट पर निःशुल्क आरओ पानी, शौचालय, महिला वस्त्र कक्ष और मुफ़्त अन्नदान भोजन की जानकारी देखें।',
        mr: 'प्रत्येक गोदावरी घाटावर मोफत पाणी, स्वच्छतागृहे, कपडे बदलण्याची सोय व मोफत अन्नदान पहा.',
      },
    },
    {
      id: 'transport',
      icon: <Bus className="w-6 h-6 text-orange-700 dark:text-orange-400" />,
      accentClass: 'border-orange-300 dark:border-orange-800 bg-orange-50/70 dark:bg-orange-950/30',
      title: {
        en: 'Parking, Train & Free Bus',
        te: 'పార్కింగ్, రైలు & ఉచిత బస్సు',
        hi: 'पार्किंग, ट्रेन व मुफ़्त बस',
        mr: 'पार्किंग, रेल्वे व मोफत बस',
      },
      plainHint: {
        en: `${openParkingLot ? `${openParkingLot.totalSlots - openParkingLot.occupiedSlots} free slots` : 'Free electric shuttles every 5m'}`,
        te: 'పార్కింగ్ నుండి ప్రతి 5 నిమిషాలకు ఉచిత ఎలక్ట్రిక్ బస్సు',
        hi: 'पार्किंग से हर 5 मिनट में मुफ़्त इलेक्ट्रिक शटल बस',
        mr: 'पार्किंगपासून दर ५ मिनिटांनी मोफत इलेक्ट्रिक शटल बस',
      },
      metricHint: `${parkingLots.length} Satellite Hubs · 135 Free Shuttles`,
      spokenIntro: {
        en: 'Check open parking lots and board free government electric shuttle buses directly to the Godavari Ghats.',
        te: 'ఖాళీ పార్కింగ్ ప్రదేశాలు మరియు ఘాట్లకు వెళ్లే ఉచిత ఎలక్ట్రిక్ బస్సుల వివరాలు తెలుసుకోండి.',
        hi: 'खाली पार्किंग स्थल और घाट तक जाने वाली निःशुल्क इलेक्ट्रिक बसों की जानकारी देखें।',
        mr: 'रिकाम्या पार्किंग जागा व घाटाकडे जाणाऱ्या मोफत इलेक्ट्रिक बस पहा.',
      },
    },
    {
      id: 'lost-family',
      icon: <Users className="w-6 h-6 text-amber-700 dark:text-amber-400" />,
      accentClass: 'border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30',
      title: {
        en: 'Lost Person or Missing Bag',
        te: 'తప్పిపోయిన వారు / బ్యాగు సహాయం',
        hi: 'खोया व्यक्ति या सामान मदद',
        mr: 'हरवलेली व्यक्ती किंवा बॅग मदत',
      },
      plainHint: {
        en: 'Photo search, Family QR wristband & Police Helpdesk 1077',
        te: 'ఫోటో శోధన, కుటుంబ QR ట్యాగ్ & పోలీస్ సహాయం 1077',
        hi: 'फोटो खोज, परिवार QR टैग व पुलिस हेल्पलाइन 1077',
        mr: 'फोटो शोध, कुटुंब QR टॅग व पोलीस मदत १०७७',
      },
      metricHint: 'Instant Photo Match · Toll-Free 1077',
      spokenIntro: {
        en: 'If a family member, child, elder, or bag is missing, use Lost and Found photo search, create a family QR tag, or call 1077.',
        te: 'కుటుంబ సభ్యులు, పిల్లలు, పెద్దలు లేదా బ్యాగు తప్పిపోతే వెంటనే తప్పిపోయిన వారి విభాగంలో ఫోటో నమోదు చేయండి లేదా 1077 కు కాల్ చేయండి.',
        hi: 'यदि परिवार का कोई सदस्य, बच्चा, बुजुर्ग या सामान खो गया है, तो तुरंत खोया-पाया में दर्ज करें या 1077 पर कॉल करें।',
        mr: 'कुटुंबातील व्यक्ती, मुल, ज्येष्ठ किंवा बॅग हरवल्यास त्वरित हरवले व सापडले विभागात नोंदवा किंवा १०७७ वर कॉल करा.',
      },
    },
    {
      id: 'medical-sos',
      icon: <HeartPulse className="w-6 h-6 text-red-700 dark:text-red-400" />,
      accentClass: 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30',
      title: {
        en: 'Doctor, Ambulance & SOS',
        te: 'డాక్టర్, అంబులెన్స్ (108) & SOS',
        hi: 'डॉक्टर, एम्बुलेंस (108) व SOS',
        mr: 'डॉक्टर, रुग्णवाहिका (१०८) व SOS',
      },
      plainHint: {
        en: 'First-Aid camp 15–60m away · 1-Tap SOS & Rescue Boat',
        te: 'ప్రతి ఘాట్ వద్ద ప్రథమ చికిత్స & 1-ట్యాప్ అత్యవసర SOS',
        hi: 'हर घाट पर प्राथमिक उपचार शिविर व 1-टैप SOS सहायता',
        mr: 'प्रत्येक घाटावर प्रथमोपचार शिबिर व १-टॅप SOS मदत',
      },
      metricHint: '108 Ambulance · 112 Police · 1077 SDRF',
      spokenIntro: {
        en: 'Emergency help: First-aid camps are 15 to 60 meters from every Ghat. Tap Send Emergency SOS or call 108 for ambulance and 112 for police.',
        te: 'అత్యవసర సహాయం: ప్రతి ఘాట్ వద్ద వైద్య శిబిరం ఉంది. వెంటనే SOS నొక్కండి లేదా 108 అంబులెన్స్, 112 పోలీసులకు కాల్ చేయండి.',
        hi: 'आपातकालीन मदद: हर घाट के पास चिकित्सा शिविर है। तुरंत SOS भेजें या एम्बुलेंस के लिए 108 और पुलिस के लिए 112 पर कॉल करें।',
        mr: 'तात्काळ मदत: प्रत्येक घाटाजवळ वैद्यकीय शिबिर आहे. त्वरित SOS पाठवा किंवा रुग्णवाहिकेसाठी १०८ वर कॉल करा.',
      },
    },
    {
      id: 'rules-pricing',
      icon: <ShieldCheck className="w-6 h-6 text-slate-800 dark:text-slate-200" />,
      accentClass: 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950',
      title: {
        en: 'Timings, Free Rules & Rumors',
        te: 'స్నాన వేళలు, ఉచిత నియమాలు & పుకార్లు',
        hi: 'स्नान समय, मुफ़्त नियम व अफवाह जांच',
        mr: 'स्नान वेळ, मोफत नियम व अफवा तपासणी',
      },
      plainHint: {
        en: 'What is 100% Free, Muhurat timings & don’t pay touts',
        te: 'ఏవి 100% ఉచితం, శుభ సమయాలు & దళారుల నుండి రక్షణ',
        hi: 'क्या 100% मुफ़्त है, शुभ मुहूर्त व ठगी से बचाव',
        mr: 'काय १००% मोफत आहे, शुभ मुहूर्त व फसवणूक टाळा',
      },
      metricHint: 'Anti-Touting Shield · Official Rates',
      spokenIntro: {
        en: 'Learn what services are 100% free during Godavari Pushkaralu 2027, check auspicious bathing timings, and verify any WhatsApp rumors.',
        te: 'గోదావరి పుష్కరాలలో ఏ సేవలు 100% ఉచితమో తెలుసుకోండి, శుభ సమయాలు మరియు అధికారిక నియమాలను తనిఖీ చేయండి.',
        hi: 'जानें कि गोदावरी पुष्करालु 2027 में कौन-सी सेवाएं 100% मुफ़्त हैं, शुभ समय देखें और अफवाहों की जांच करें।',
        mr: 'गोदावरी पुष्कराळू २०२७ मध्ये कोणत्या सेवा १००% मोफत आहेत ते जाणून घ्या, शुभ वेळ पहा व अफवा तपासा.',
      },
    },
  ];

  const selectedAmenityGhat =
    ghats.find((g) => g.id === selectedAmenityGhatId) || ghats[0];
  const selectedAmenityInfo =
    GODAVARI_GHAT_AMENITIES.find((a) => a.ghatId === selectedAmenityGhatId) ||
    GODAVARI_GHAT_AMENITIES[0];

  const quickQuestions: { label: Record<Language, string>; query: string }[] = [
    {
      label: {
        en: 'Which Ghat has least crowd?',
        te: 'తక్కువ రద్దీ ఘాట్ ఏది?',
        hi: 'सबसे कम भीड़ वाला घाट?',
        mr: 'सर्वात कमी गर्दीचा घाट कोणता?',
      },
      query: 'safe ghat least crowd',
    },
    {
      label: {
        en: 'Free food & drinking water',
        te: 'ఉచిత భోజనం & మంచినీరు',
        hi: 'मुफ़्त भोजन और पानी',
        mr: 'मोफत जेवण व पिण्याचे पाणी',
      },
      query: 'free food annadanam drinking water',
    },
    {
      label: {
        en: 'Toilets & women changing rooms',
        te: 'టాయిలెట్లు & బట్టల గదులు',
        hi: 'शौचालय व कपड़े बदलने का कक्ष',
        mr: 'स्वच्छतागृह व कपडे बदलण्याची सोय',
      },
      query: 'toilet changing room',
    },
    {
      label: {
        en: 'Parking & free shuttle bus',
        te: 'పార్కింగ్ & ఉచిత బస్సు',
        hi: 'पार्किंग व मुफ़्त शटल बस',
        mr: 'पार्किंग व मोफत शटल बस',
      },
      query: 'parking bus shuttle',
    },
    {
      label: {
        en: 'What is free? Any fees?',
        te: 'ఏవి ఉచితం? ధరలు ఏమిటి?',
        hi: 'क्या मुफ़्त है? सरकारी शुल्क?',
        mr: 'काय मोफत आहे? अधिकृत दर?',
      },
      query: 'free rules price purohit',
    },
  ];

  return (
    <section
      aria-label="Godavari Pushkaralu 2027 Pilgrim Help Desk"
      className="mb-6 p-5 sm:p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-5"
    >
      {/* Top Bar: Plain Heading + 1-Tap Language Pills + Simple/Detailed Mode */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        {iconicMode ? (
          <div className="flex items-center gap-3" aria-label="Godavari Pushkaralu 2027 Pilgrim Help Desk">
            <div className="w-12 h-12 rounded-xl bg-orange-100 dark:bg-orange-950/60 border border-orange-300 dark:border-orange-700 flex items-center justify-center">
              <Landmark className="w-7 h-7 text-orange-600 dark:text-orange-400" />
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center">
              <Waves className="w-7 h-7 text-emerald-700 dark:text-emerald-400" />
            </div>
          </div>
        ) : (
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Landmark className="w-5 h-5 text-orange-600 dark:text-orange-400 shrink-0" />
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                {getLocalizedText(
                  {
                    en:
                      event === 'godavari'
                        ? 'Godavari Pushkaralu 2027 · Pilgrim Problem Solver'
                        : 'Pilgrim Companion · Solve Any Problem in 1 Tap',
                    te: 'గోదావరి పుష్కరాలు 2027 · భక్తుల సహాయ కేంద్రం (1-ట్యాప్ పరిష్కారం)',
                    hi: 'गोदावरी पुष्करालु 2027 · तीर्थयात्री सहायता केंद्र (1-टैप समाधान)',
                    mr: 'गोदावरी पुष्कराळू २०२७ · भाविक मदत केंद्र (१-टॅप उपाय)',
                  },
                  language
                )}
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              {getLocalizedText(
                {
                  en: 'Tap any picture card or speak in your language — find safe Ghats, free water, toilets, Annadanam food, buses, or emergency help directly inside this app.',
                  te: 'మాట్లాడండి లేదా ఏదైనా బొమ్మను నొక్కండి — ఖాళీ ఘాట్, మంచినీరు, టాయిలెట్లు, ఉచిత అన్నదానం, బస్సులు మరియు అత్యవసర సహాయం యాప్‌లోనే పొందండి.',
                  hi: 'बोलें या किसी भी चित्र कार्ड को दबाएं — खाली घाट, पेयजल, शौचालय, मुफ़्त अन्नदान, बस व आपातकालीन मदद यहीं प्राप्त करें।',
                  mr: 'बोला किंवा कोणतेही चित्र कार्ड दाबा — मोकळा घाट, पाणी, स्वच्छतागृह, मोफत अन्नदान, बस व तात्काळ मदत थेट ॲपमध्ये मिळवा.',
                },
                language
              )}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* 1-Tap Native Language Pills for Uneducated & Multilingual Pilgrims */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl"
            role="group"
            aria-label="Choose Pilgrim Language"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = language === opt.code;
              return (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  aria-label={`${opt.name} (${opt.nativeName})`}
                  title={`${opt.name} (${opt.nativeName})`}
                  className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-orange-600 text-white'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  {iconicMode ? opt.shortCode : opt.nativeName}
                </button>
              );
            })}
          </div>

          {!iconicMode && (
            <button
              type="button"
              onClick={() => setSimpleMode((prev) => !prev)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer ${
                simpleMode
                  ? 'bg-slate-900 dark:bg-blue-700 text-white border-slate-900 dark:border-blue-600'
                  : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
            >
              {simpleMode
                ? getLocalizedText(
                    {
                      en: 'Mode: Simple & Clear',
                      te: 'సులభ విధానం',
                      hi: 'सरल मोड',
                      mr: 'सोपा मोड',
                    },
                    language
                  )
                : getLocalizedText(
                    {
                      en: 'Mode: Full Metrics',
                      te: 'పూర్తి వివరాలు',
                      hi: 'विस्तृत डेटा',
                      mr: 'सविस्तर माहिती',
                    },
                    language
                  )}
            </button>
          )}

          <button
            type="button"
            onClick={toggleAccessibilityMode}
            aria-label="Toggle Big Text mode for elders"
            className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-bold whitespace-nowrap cursor-pointer ${
              accessibilityMode
                ? 'bg-amber-600 border-amber-700 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700'
            }`}
            title="Large text & high contrast for elders"
          >
            {iconicMode ? 'A+' : accessibilityMode ? 'Big Text: ON' : 'A+ Big Text'}
          </button>
        </div>
      </div>

      {/* Speak or Ask Anything Bar */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSolveQuery(queryText, false);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <button
            type="button"
            onClick={toggleVoiceProblemMic}
            aria-label={isListeningVoice ? 'Stop listening' : 'Speak Your Problem'}
            title={isListeningVoice ? 'Stop listening' : 'Speak Your Problem'}
            className={`${
              iconicMode ? 'min-h-[56px] min-w-[72px] px-6' : 'min-h-[48px] px-4 py-2.5'
            } rounded-xl font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isListeningVoice
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-orange-600 hover:bg-orange-700 text-white'
            }`}
          >
            {isListeningVoice ? (
              <>
                <Square className={`${iconicMode ? 'w-7 h-7' : 'w-4 h-4'} fill-current`} />
                {!iconicMode && (
                  <span>
                    {getLocalizedText(
                      {
                        en: 'Listening... Tap to Stop',
                        te: 'వింటోంది... ఆపడానికి నొక్కండి',
                        hi: 'सुन रहे हैं... रोकने के लिए दबाएं',
                        mr: 'ऐकत आहे... थांबवण्यासाठी दाबा',
                      },
                      language
                    )}
                  </span>
                )}
              </>
            ) : (
              <>
                <Mic className={`${iconicMode ? 'w-7 h-7' : 'w-4 h-4'}`} />
                {!iconicMode && (
                  <span>
                    {getLocalizedText(
                      {
                        en: 'Speak Your Problem',
                        te: 'మీ సమస్యను మాట్లాడండి',
                        hi: 'अपनी समस्या बोलें',
                        mr: 'तुमची समस्या बोला',
                      },
                      language
                    )}
                  </span>
                )}
              </>
            )}
          </button>

          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              aria-label="Ask a pilgrim help question"
              placeholder={
                iconicMode
                  ? '...'
                  : getLocalizedText(
                      {
                        en: 'Type or speak: "Empty ghat", "Drinking water", "Free food", "Bus parking", "Lost child"...',
                        te: 'టైప్ చేయండి లేదా మాట్లాడండి: "ఖాళీ ఘాట్", "మంచినీరు", "ఉచిత భోజనం", "బస్సు", "తప్పిపోయారు"...',
                        hi: 'बोलें या लिखें: "खाली घाट", "पीने का पानी", "मुफ़्त खाना", "पार्किंग", "खोया व्यक्ति"...',
                        mr: 'बोला किंवा लिहा: "मोकळा घाट", "पिण्याचे पाणी", "मोफत जेवण", "बस पार्किंग", "हरवले"...',
                      },
                      language
                    )
              }
              className="w-full min-h-[48px] pl-10 pr-24 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-orange-500"
            />
            <button
              type="submit"
              aria-label="Find Help"
              title="Find Help"
              className={`absolute right-1.5 min-h-[38px] ${
                iconicMode ? 'px-3 min-w-[44px] flex items-center justify-center' : 'px-3.5 py-1.5'
              } bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white rounded-lg text-xs font-bold cursor-pointer`}
            >
              {iconicMode ? (
                <Search className="w-5 h-5" />
              ) : (
                getLocalizedText(
                  { en: 'Find Help', te: 'వెతకండి', hi: 'खोजें', mr: 'शोधा' },
                  language
                )
              )}
            </button>
          </div>
        </form>

        {/* Quick 1-Tap Problem Chips (hidden in Iconic Mode so non-readers use the visual icon grid) */}
        {!iconicMode && (
          <div className="flex flex-wrap items-center gap-2">
            {quickQuestions.map((qq, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setQueryText(qq.label[language] || qq.label.en);
                  handleSolveQuery(qq.query, false);
                }}
                className="min-h-[36px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:border-orange-500 text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
              >
                {qq.label[language] || qq.label.en}
              </button>
            ))}
          </div>
        )}

        {voiceError && (
          <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
            {voiceError}
          </p>
        )}
      </div>

      {/* 6 Big Visual Problem-Solver Tiles (Each with Built-in 1-Tap Listen Button) */}
      <div className={`grid ${iconicMode ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'}`}>
        {problemTiles.map((tile) => {
          const isSelected = activeTopic === tile.id;
          const localizedTitle = tile.title[language] || tile.title.en;
          const localizedHint = tile.plainHint[language] || tile.plainHint.en;
          const spoken = tile.spokenIntro[language] || tile.spokenIntro.en;
          const isSpeakingThis = isTtsSpeaking && ttsActiveAlertId === `tile-${tile.id}`;

          return (
            <div
              key={tile.id}
              onClick={() => handleSelectTopic(tile.id)}
              role="button"
              tabIndex={0}
              aria-label={localizedTitle}
              title={localizedTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleSelectTopic(tile.id);
                }
              }}
              className={`relative p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                iconicMode ? 'min-h-[104px] items-center justify-center' : ''
              } ${
                isSelected
                  ? 'border-orange-600 ring-2 ring-orange-500/30 bg-white dark:bg-slate-900 shadow-sm'
                  : `${tile.accentClass} hover:border-slate-400 dark:hover:border-slate-600`
              }`}
            >
              {iconicMode ? (
                <>
                  <div className="w-14 h-14 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center">
                    <span className="scale-150">{tile.icon}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeakText(spoken, `tile-${tile.id}`);
                    }}
                    title="Listen in your language"
                    aria-label={`Listen: ${localizedTitle}`}
                    className={`absolute top-2 right-2 min-w-[36px] min-h-[36px] rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
                      isSpeakingThis
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-amber-300 hover:border-orange-500'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shrink-0">
                      {tile.icon}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                        {localizedTitle}
                      </h3>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                        {localizedHint}
                      </p>
                      {!simpleMode && (
                        <p className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-1">
                          {tile.metricHint}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSpeakText(spoken, `tile-${tile.id}`);
                    }}
                    title="Listen in your language"
                    aria-label={`Listen: ${localizedTitle}`}
                    className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isSpeakingThis
                        ? 'bg-red-600 border-red-600 text-white'
                        : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-amber-300 hover:border-orange-500'
                    }`}
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Instant Solution Card */}
      <div className="p-4 sm:p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          {iconicMode ? (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-700 dark:text-emerald-400" />
              </div>
              {problemTiles.find((pt) => pt.id === activeTopic)?.icon}
            </div>
          ) : (
            <div className="space-y-1.5 flex-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {getLocalizedText(
                    {
                      en: 'Direct In-App Solution',
                      te: 'తక్షణ పరిష్కారం',
                      hi: 'तत्काल समाधान',
                      mr: 'त्वरित उपाय',
                    },
                    language
                  )}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {activeSolution.headline}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeSolution.plainSummary}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                handleSpeakText(activeSolution.spokenScript, 'sahayak-answer')
              }
              aria-label="Listen Aloud"
              title="Listen Aloud"
              className={`${
                iconicMode ? 'min-h-[52px] min-w-[60px] px-5' : 'min-h-[42px] px-3.5 py-2'
              } rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isTtsSpeaking && ttsActiveAlertId === 'sahayak-answer'
                  ? 'bg-red-600 border-red-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-amber-300 hover:border-orange-500'
              }`}
            >
              <Volume2 className={`${iconicMode ? 'w-7 h-7' : 'w-4 h-4'}`} />
              {!iconicMode && (
                <span>
                  {isTtsSpeaking && ttsActiveAlertId === 'sahayak-answer'
                    ? getLocalizedText(
                        { en: 'Stop Voice', te: 'ఆపండి', hi: 'रोकें', mr: 'थांबवा' },
                        language
                      )
                    : getLocalizedText(
                        { en: 'Listen Aloud', te: 'వినండి', hi: 'सुनें', mr: 'ऐका' },
                        language
                      )}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handlePrimarySolutionAction(activeSolution)}
              aria-label={activeSolution.primaryActionLabel}
              title={activeSolution.primaryActionLabel}
              className={`${
                iconicMode ? 'min-h-[52px] min-w-[60px] px-5' : 'min-h-[42px] px-4 py-2'
              } rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer`}
            >
              {!iconicMode && <span>{activeSolution.primaryActionLabel}</span>}
              <ArrowRight className={`${iconicMode ? 'w-7 h-7' : 'w-4 h-4'}`} />
            </button>

            {activeSolution.secondaryLabel && (
              <button
                type="button"
                onClick={() =>
                  handleSecondarySolutionAction(
                    activeSolution.secondaryTab,
                    activeSolution.recommendedGhat
                  )
                }
                aria-label={activeSolution.secondaryLabel}
                title={activeSolution.secondaryLabel}
                className={`${
                  iconicMode ? 'min-h-[52px] min-w-[60px] px-5' : 'min-h-[42px] px-3.5 py-2'
                } rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600 text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer`}
              >
                {iconicMode ? <Ticket className="w-7 h-7" /> : <span>{activeSolution.secondaryLabel}</span>}
              </button>
            )}
          </div>
        </div>

        {/* Topic-Specific In-App Interactive Resolvers */}
        {activeTopic === 'amenities' && selectedAmenityInfo && (
          <div
            id="godavari-amenities-finder"
            className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              {iconicMode ? (
                <MapPin className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              ) : (
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>
                    {getLocalizedText(
                      {
                        en: 'Select a Godavari Ghat to see Free Facilities & Meals:',
                        te: 'ఉచిత వసతులు & అన్నదానం చూడటానికి ఘాట్ ఎంచుకోండి:',
                        hi: 'निःशुल्क सुविधाएं देखने के लिए गोदावरी घाट चुनें:',
                        mr: 'मोफत सुविधा पाहण्यासाठी गोदावरी घाट निवडा:',
                      },
                      language
                    )}
                  </span>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  const gName = selectedAmenityGhat
                    ? getLocalizedGhatName(selectedAmenityGhat, ttsLanguage as Language)
                    : 'Saraswati Ghat';
                  handleSpeakText(
                    `${gName}: ${selectedAmenityInfo.waterStall}. ${selectedAmenityInfo.toiletsAndChanging}. ${selectedAmenityInfo.freeAnnadanam}.`,
                    'amenities-readout'
                  );
                }}
                aria-label="Read Ghat Facilities"
                title="Read Ghat Facilities"
                className="min-h-[40px] px-3 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-amber-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Volume2 className={`${iconicMode ? 'w-5 h-5' : 'w-3.5 h-3.5'}`} />
                {!iconicMode && <span>Read Ghat Facilities</span>}
              </button>
            </div>

            {/* Ghat Selector Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {ghats.map((g, idx) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedAmenityGhatId(g.id)}
                  aria-label={getLocalizedGhatName(g, language)}
                  title={getLocalizedGhatName(g, language)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap cursor-pointer ${
                    selectedAmenityGhat?.id === g.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700 hover:border-blue-500'
                  }`}
                >
                  {iconicMode ? `#${idx + 1}` : getLocalizedGhatName(g, language).split('(')[0].trim()}
                </button>
              ))}
            </div>

            {/* Facility Category Filter */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              {(
                [
                  { id: 'all', label: 'All Free Services', icon: CheckCircle2 },
                  { id: 'water', label: 'Drinking Water', icon: Droplets },
                  { id: 'toilets', label: 'Toilets & Changing', icon: Sparkles },
                  { id: 'food', label: 'Free Annadanam', icon: Utensils },
                  { id: 'cloakroom', label: 'Bag Cloakroom', icon: Briefcase },
                  { id: 'elder', label: 'Wheelchair & Elders', icon: Accessibility },
                ] as { id: AmenityCategory; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((cat) => {
                const CatIcon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAmenityFilter(cat.id)}
                    aria-label={cat.label}
                    title={cat.label}
                    className={`${
                      iconicMode ? 'min-w-[48px] min-h-[44px] flex items-center justify-center' : 'px-2.5 py-1'
                    } rounded-lg font-semibold cursor-pointer ${
                      amenityFilter === cat.id
                        ? 'bg-slate-900 text-white dark:bg-orange-600'
                        : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {iconicMode ? <CatIcon className="w-6 h-6" /> : cat.label}
                  </button>
                );
              })}
            </div>

            {!iconicMode && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {(amenityFilter === 'all' || amenityFilter === 'water') && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-bold text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                      <Droplets className="w-4 h-4 shrink-0" />
                      <span>Drinking Water &amp; ORS</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedAmenityInfo.waterStall}
                    </p>
                  </div>
                )}

                {(amenityFilter === 'all' || amenityFilter === 'toilets') && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <span>Toilets &amp; Changing Rooms</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedAmenityInfo.toiletsAndChanging}
                    </p>
                  </div>
                )}

                {(amenityFilter === 'all' || amenityFilter === 'food') && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-bold text-orange-700 dark:text-orange-400 flex items-center gap-1.5">
                      <Utensils className="w-4 h-4 shrink-0" />
                      <span>Free Annadanam (Meals)</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedAmenityInfo.freeAnnadanam}
                    </p>
                  </div>
                )}

                {(amenityFilter === 'all' || amenityFilter === 'cloakroom') && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                      <Briefcase className="w-4 h-4 shrink-0" />
                      <span>Bag &amp; Footwear Cloakroom</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedAmenityInfo.cloakroom}
                    </p>
                  </div>
                )}

                {(amenityFilter === 'all' || amenityFilter === 'elder') && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                      <Accessibility className="w-4 h-4 shrink-0" />
                      <span>Elder &amp; Wheelchair Support</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedAmenityInfo.elderAndWheelchair}
                    </p>
                  </div>
                )}

                {amenityFilter === 'all' && (
                  <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
                    <div className="font-bold text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                      <Bus className="w-4 h-4 shrink-0" />
                      <span>Nearest Shuttle / Walk</span>
                    </div>
                    <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                      {selectedAmenityInfo.shuttleDrop}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTopic === 'medical-sos' && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2.5 text-xs">
            <a
              href="tel:108"
              aria-label="Call 108 Ambulance"
              className="min-h-[46px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-bold flex items-center gap-2 whitespace-nowrap font-mono"
            >
              <HeartPulse className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'}`} />
              <span>{iconicMode ? '108' : 'Call 108 Ambulance'}</span>
            </a>
            <a
              href="tel:112"
              aria-label="Call 112 Police"
              className="min-h-[46px] px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-600 text-white font-bold flex items-center gap-2 whitespace-nowrap font-mono"
            >
              <PhoneCall className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'}`} />
              <span>{iconicMode ? '112' : 'Call 112 Police'}</span>
            </a>
            <a
              href="tel:1077"
              aria-label="Call 1077 Disaster Helpline"
              className="min-h-[46px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center gap-2 whitespace-nowrap font-mono"
            >
              <ShieldCheck className={`${iconicMode ? 'w-6 h-6' : 'w-4 h-4'}`} />
              <span>{iconicMode ? '1077' : 'Call 1077 Disaster Helpline'}</span>
            </a>
          </div>
        )}

        {activeTopic === 'rules-pricing' && !iconicMode && (
          <div
            id="godavari-rules-shield"
            className="pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs"
          >
            {PUSHKARALU_RULES_AND_PRICING.map((rule) => (
              <div
                key={rule.id}
                className={`p-3.5 rounded-xl border space-y-1 ${
                  rule.isFree
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                }`}
              >
                <div className="font-extrabold text-slate-900 dark:text-white">
                  {rule.title[language] || rule.title.en}
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {rule.detail[language] || rule.detail.en}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick In-App Navigation Shortcuts (Icon-only enlarged buttons in Iconic Mode) */}
      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2 text-xs">
        {!iconicMode && (
          <span className="font-bold text-slate-500 dark:text-slate-400 mr-1">
            {getLocalizedText(
              {
                en: 'More Help Tools:',
                te: 'మరిన్ని సేవలు:',
                hi: 'अन्य सेवाएं:',
                mr: 'इतर सेवा:',
              },
              language
            )}
          </span>
        )}
        {[
          { tab: 'live-routes', icon: Navigation, color: 'text-orange-600 dark:text-orange-400', label: 'Road & Ghat Map' },
          { tab: 'offline-map', icon: WifiOff, color: 'text-emerald-600 dark:text-emerald-400', label: 'Offline Vector Map' },
          { tab: 'emergency-guide', icon: BookHeart, color: 'text-red-600 dark:text-red-400', label: 'Offline Emergency Guide' },
          { tab: 'passes', icon: Ticket, color: 'text-emerald-600 dark:text-emerald-400', label: 'My Dip Pass' },
          { tab: 'sankalpa-tags', icon: Tag, color: 'text-blue-600 dark:text-blue-400', label: 'Family Wristband QR' },
          { tab: 'audio', icon: Volume2, color: 'text-amber-600 dark:text-amber-400', label: 'Sacred Audio Guide' },
          { tab: 'factcheck', icon: AlertOctagon, color: 'text-red-600 dark:text-red-400', label: 'Rumor Check' },
          { tab: 'profile', icon: BookOpen, color: 'text-orange-600 dark:text-orange-400', label: 'My Profile & Rituals' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigateTab(item.tab)}
              aria-label={item.label}
              title={item.label}
              className={`${
                iconicMode ? 'min-w-[52px] min-h-[48px] justify-center' : 'px-3 py-1.5'
              } rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap`}
            >
              <Icon className={`${iconicMode ? 'w-6 h-6' : 'w-3.5 h-3.5'} ${item.color}`} />
              {!iconicMode && <span>{item.label}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
};
