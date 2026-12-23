import React, { useState } from 'react';
import { usePushkar } from '../context/PushkarContext';
import {
  Volume2,
  VolumeX,
  Radio,
  Sparkles,
  ShieldCheck,
  CheckCircle,
  HelpCircle,
  Play,
  Pause,
} from 'lucide-react';

export const PilgrimAudioGuide: React.FC = () => {
  const { event, language, setLanguage, ghats } = usePushkar();
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);

  const guides = [
    {
      id: 'guide-1',
      title: {
        en: 'Current Bathing Safety & Least Crowded Ghat Advisory',
        te: 'ప్రస్తుత రద్దీ సమాచారం మరియు సురక్షిత స్నాన మార్గదర్శకాలు',
        hi: 'वर्तमान भीड़ स्थिति एवं सुरक्षित स्नान परामर्श',
        mr: 'सध्याची गर्दी व सुरक्षित स्नान मार्गदर्शक',
      },
      duration: '45s',
      category: 'Crowd Safety',
      text: {
        en: 'Attention beloved devotees: Pushkar Main Ghat and Kotilingala Ghat are currently experiencing high volume. For a peaceful, safe holy dip with elderly family members and children, please proceed towards Saraswati Ghat or Markandeya Ghat. Water flow is mild, depth is 3.8 feet with safe iron barricades, and wait time is under 10 minutes.',
        te: 'భక్తులకు విజ్ఞప్తి: ప్రధాన పుష్కర ఘాట్ మరియు కోటిలింగాల ఘాట్ వద్ద రద్దీ ఎక్కువగా ఉంది. కుటుంబ సమేతంగా పవిత్ర స్నానం ఆచరించడానికి సరస్వతి ఘాట్ లేదా మార్కండేయ ఘాట్ వైపు వెళ్లండి. అక్కడ నీటి ప్రవాహం నెమ్మదిగా ఉండి రక్షణ కంచెలు ఏర్పాటు చేయబడ్డాయి.',
        hi: 'श्रद्धालुओं से अनुरोध: मुख्य पुष्कर घाट पर भीड़ अधिक है। शांतिपूर्ण एवं सुरक्षित पवित्र स्नान के लिए कृपया सरस्वती घाट अथवा मार्कंडेय घाट की ओर प्रस्थान करें। वहां जल प्रवाह धीमा है और कतार में प्रतीक्षा समय 10 मिनट से कम है।',
        mr: 'भाविकांना नम्र विनंती: मुख्य पुष्कर घाट आणि कोटिशिवलिंग घाटावर प्रचंड गर्दी आहे. वृद्ध व लहान मुलांसमवेत सुरक्षित स्नानासाठी कृपया सरस्वती घाट किंवा मार्कंडेय घाटाकडे जावे. तिथे पाण्याचा प्रवाह संथ असून सुरक्षित लोखंडी जाळ्या लावल्या आहेत व रांगेतील वेळ १० मिनिटांपेक्षा कमी आहे.',
      },
    },
    {
      id: 'guide-2',
      title: {
        en: 'Auspicious Muhurat & Holy Dip Ritual Procedures',
        te: 'ముహూర్త ప్రాశస్త్యం మరియు పవిత్ర స్నాన విధి విధానాలు',
        hi: 'शुभ मुहूर्त एवं पवित्र पुष्कर स्नान विधि',
        mr: 'शुभ मुहूर्त व पवित्र स्नान विधी नियम',
      },
      duration: '1m 15s',
      category: 'Sacred Rituals',
      text: {
        en: 'The Godavari Pushkaralu occurs once every 12 years when Jupiter enters the Zodiac sign of Leo (Simha Rasi). Take three respectful dips facing East towards the morning sun, offer holy arghya to Lord Surya, and ensure you do not step past the red floating danger buoys. Respect the holy river by avoiding soap or plastic offerings.',
        te: 'గురుడు సింహరాశిలో ప్రవేశించినప్పుడు 12 సంవత్సరాలకు ఒకసారి జరిగే మహా పవిత్ర గోదావరి పుష్కర స్నానం. తూర్పు దిక్కుగా చూస్తూ సూర్య భగవానుడికి అర్ఘ్యం సమర్పించి మూడు మునకలు వేయండి. ఎర్రటి రక్షణ బల్లెలు దాటి లోతైన నీటిలోకి వెళ్లవద్దు.',
        hi: 'बृहस्पति के सिंह राशि में प्रवेश पर 12 वर्षों में एक बार महा पुष्कर पर्व आता है। पूर्व दिशा की ओर मुख करके भगवान सूर्य को अर्घ्य दें और तीन बार पावन डुबकी लगाएं। सुरक्षा रस्सियों के पार न जाएं और नदी की पवित्रता बनाए रखें।',
        mr: 'बृहस्पतीने सिंह राशीत प्रवेश केल्यावर १२ वर्षांतून एकदा गोदावरी पुष्कर पर्व साजरे होते. सूर्यदेवाकडे तोंड करून पावन अर्घ्य द्यावे व तीन वेळा पवित्र डुबकी मारावी. लाल रंगाच्या तरंगणाऱ्या सुरक्षा खुणांच्या पलीकडे जाऊ नये आणि नदीत प्लास्टिक किंवा साबण वापरू नये.',
      },
    },
    {
      id: 'guide-3',
      title: {
        en: 'Lost Family Member Protocol & Free Child Wristbands',
        te: 'తప్పిపోయిన కుటుంబ సభ్యుల సహాయం & పిల్లల రక్షణ రిస్ట్ బ్యాండ్లు',
        hi: 'परिवार से बिछड़ने पर सहायता एवं बाल सुरक्षा बैंड',
        mr: 'कुटुंबीय हरवल्यास मदत व मोफत बाल सुरक्षा पट्ट्या',
      },
      duration: '50s',
      category: 'Child & Elder Protection',
      text: {
        en: 'If any family member gets separated in the crowd, immediately reach the nearest police watchtower or volunteer booth. Free waterproof wristbands with your phone number are available at entry gates for all children. Instruct children to stay near uniformed volunteers if lost.',
        te: 'రద్దీలో కుటుంబ సభ్యులు ఎవరైనా తప్పిపోతే వెంటనే సమీప పోలీస్ సహాయ కేంద్రం లేదా స్వచ్ఛంద సేవకులను సంప్రదించండి. ప్రవేశ ద్వారాల వద్ద పిల్లలకు ఉచిత ఫోన్ నంబర్ రిస్ట్ బ్యాండ్లు అందుబాటులో ఉన్నాయి.',
        hi: 'यदि भीड़ में कोई परिजन बिछड़ जाए तो तुरंत नजदीकी पुलिस सहायता केंद्र या स्वयंसेवक से संपर्क करें। प्रवेश द्वारों पर बच्चों के लिए फोन नंबर वाले वाटरप्रूफ सुरक्षा बैंड निःशुल्क उपलब्ध हैं।',
        mr: 'गर्दीत कुटुंबातील कोणी हरवल्यास तात्काळ जवळच्या पोलीस मनोऱ्यावर किंवा मदत केंद्रात संपर्क साधावा. प्रवेशद्वारांवर मुलांसाठी पालकांचा फोन नंबर लिहिलेल्या मोफत वॉटरप्रूफ सुरक्षा पट्ट्या उपलब्ध आहेत.',
      },
    },
  ];

  const handlePlayVoice = (guide: typeof guides[0]) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    if (playingTrackId === guide.id) {
      setPlayingTrackId(null);
      return;
    }

    const scriptText = (guide.text as Record<string, string>)[language] || guide.text.en;
    const utterance = new SpeechSynthesisUtterance(scriptText);

    if (language === 'te') {
      utterance.lang = 'te-IN';
    } else if (language === 'hi') {
      utterance.lang = 'hi-IN';
    } else if (language === 'mr') {
      utterance.lang = 'mr-IN';
    } else {
      utterance.lang = 'en-IN';
    }

    utterance.onend = () => setPlayingTrackId(null);
    utterance.onerror = () => setPlayingTrackId(null);

    setPlayingTrackId(guide.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-6 mb-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            <Radio className="w-5 h-5 text-orange-400" />
            <span>Sahayak Multilingual Audio & Pilgrim Bulletins</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Listen to official high-clarity voice advisories in your native language
          </p>
        </div>

        {/* Language Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl">
          <button
            onClick={() => setLanguage('te')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              language === 'te' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            తెలుగు (Telugu)
          </button>
          <button
            onClick={() => setLanguage('hi')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              language === 'hi' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            हिंदी (Hindi)
          </button>
          <button
            onClick={() => setLanguage('en')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              language === 'en' ? 'bg-orange-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            English
          </button>
        </div>
      </div>

      {/* Audio Cards */}
      <div className="space-y-4">
        {guides.map((guide) => {
          const isPlaying = playingTrackId === guide.id;
          return (
            <div
              key={guide.id}
              className={`p-5 rounded-2xl border transition-all ${
                isPlaying
                  ? 'bg-slate-900 border-orange-500 shadow-lg shadow-orange-500/10'
                  : 'bg-slate-900/80 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="text-xs text-orange-400 font-medium">
                    {guide.category} · Duration: {guide.duration}
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {(guide.title as Record<string, string>)[language] || guide.title.en}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed max-w-2xl pt-1">
                    "{(guide.text as Record<string, string>)[language] || guide.text.en}"
                  </p>
                </div>

                <button
                  onClick={() => handlePlayVoice(guide)}
                  className={`py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer shadow ${
                    isPlaying
                      ? 'bg-red-600 text-white animate-pulse'
                      : 'bg-orange-600 hover:bg-orange-700 text-white'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>Stop Audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-4 h-4" />
                      <span>Play Speech</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
