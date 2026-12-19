import { useEffect, useRef, useState } from 'react'
import {
  Leaf,
  Camera,
  Mic,
  MicOff,
  Sprout,
  CloudSun,
  TrendingUp,
  MessageCircle,
} from 'lucide-react'
import './App.css'
import { getWeather, getMarket } from './services/farmApi'

const CROP_AI_API_URL = 'https://musananjireddy--agrisethu-crop-ai-api.modal.run'
const PHOTO_CROSSCHECK_TIMEOUT_MS = 45_000
const VOICE_MINIMUM_LISTEN_MS = 5_000
const FARM_API_URL = import.meta.env.VITE_FARM_API_URL
  || (import.meta.env.DEV
    ? '/farm-api'
    : 'https://musananjireddy--agrisethu-farm-api-api.modal.run')

const copy = {
  en: {
    brandName: 'AgriSethu',
    heading: 'How can we help you today?',
    support: 'Get simple help for your crop, weather, and market information.',
    checkCrop: 'Check My Crop',
    weather: {
      title: 'Weather',
      temperature: 'Temperature',
      humidity: 'Humidity',
      condition: 'Weather',
      wind: 'Wind',
      rain: 'Rain (last 1h)',
    },
    market: {
      title: 'Market Prices',
      market: 'Market',
      average: 'Average Price',
      minimum: 'Minimum',
      maximum: 'Maximum',
      trend: 'Trend',
      latestDate: 'Latest Date',
      source: 'Source',
    },
    chat: {
      title: 'Farmer Chat',
      close: 'Close',
    },
    cards: [
      { title: 'Crop Health', text: 'Check your crop' },
      { title: 'Weather', text: 'Know your farm weather' },
      { title: 'Market Prices', text: 'See current prices' },
      { title: 'Farmer Chat', text: 'Ask your farming questions' },
    ],
  },
  te: {
    brandName: '\u0c05\u0c17\u0c4d\u0c30\u0c3f\u0c38\u0c47\u0c24\u0c41',
    heading: '\u0c08\u0c30\u0c4b\u0c1c\u0c41 \u0c2e\u0c47\u0c2e\u0c41 \u0c2e\u0c40\u0c15\u0c41 \u0c0e\u0c32\u0c3e \u0c38\u0c39\u0c3e\u0c2f\u0c02 \u0c1a\u0c47\u0c2f\u0c17\u0c32\u0c2e\u0c41?',
    support: '\u0c2e\u0c40 \u0c2a\u0c02\u0c1f, \u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23\u0c02 \u0c2e\u0c30\u0c3f\u0c2f\u0c41 \u0c2e\u0c3e\u0c30\u0c4d\u0c15\u0c46\u0c1f\u0c4d \u0c38\u0c2e\u0c3e\u0c1a\u0c3e\u0c30\u0c02 \u0c15\u0c4b\u0c38\u0c02 \u0c38\u0c41\u0c32\u0c2d\u0c2e\u0c48\u0c28 \u0c38\u0c39\u0c3e\u0c2f\u0c02 \u0c2a\u0c4a\u0c02\u0c26\u0c02\u0c21\u0c3f.',
    checkCrop: '\u0c28\u0c3e \u0c2a\u0c02\u0c1f\u0c28\u0c41 \u0c2a\u0c30\u0c3f\u0c36\u0c40\u0c32\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f',
    weather: {
      title: '\u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23\u0c02',
      temperature: '\u0c09\u0c37\u0c4d\u0c23\u0c4b\u0c17\u0c4d\u0c30\u0c24',
      humidity: '\u0c24\u0c47\u0c2e',
      condition: '\u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23 \u0c2a\u0c30\u0c3f\u0c38\u0c4d\u0c25\u0c3f\u0c24\u0c3f',
      wind: '\u0c17\u0c3e\u0c32\u0c3f \u0c35\u0c47\u0c17\u0c02',
      rain: '\u0c35\u0c30\u0c4d\u0c37\u0c2a\u0c3e\u0c24\u0c02 (1 \u0c17\u0c02\u0c1f\u0c32\u0c4b)',
    },
    market: {
      title: '\u0c2e\u0c3e\u0c30\u0c4d\u0c15\u0c46\u0c1f\u0c4d \u0c27\u0c30\u0c32\u0c41',
      market: '\u0c2e\u0c3e\u0c30\u0c4d\u0c15\u0c46\u0c1f\u0c4d',
      average: '\u0c38\u0c3e\u0c27\u0c3e\u0c30\u0c23 \u0c27\u0c30',
      minimum: '\u0c15\u0c28\u0c40\u0c38 \u0c27\u0c30',
      maximum: '\u0c17\u0c30\u0c3f\u0c37\u0c4d\u0c20 \u0c27\u0c30',
      trend: '\u0c27\u0c4b\u0c30\u0c23\u0c3f',
      latestDate: '\u0c07\u0c24\u0c40\u0c35\u0c32\u0c3f \u0c24\u0c47\u0c26\u0c40',
      source: '\u0c2e\u0c42\u0c32\u0c02',
    },
    chat: {
      title: '\u0c30\u0c48\u0c24\u0c41 \u0c38\u0c39\u0c3e\u0c2f\u0c15\u0c41\u0c21\u0c3f\u0c24\u0c4b \u0c1a\u0c3e\u0c1f\u0c4d',
      close: '\u0c2e\u0c42\u0c38\u0c3f\u0c35\u0c47\u0c2f\u0c02\u0c21\u0c3f',
    },
    cards: [
      { title: '\u0c2a\u0c02\u0c1f \u0c06\u0c30\u0c4b\u0c17\u0c4d\u0c2f\u0c02', text: '\u0c2e\u0c40 \u0c2a\u0c02\u0c1f\u0c28\u0c41 \u0c2a\u0c30\u0c3f\u0c36\u0c40\u0c32\u0c3f\u0c02\u0c1a\u0c02\u0c21\u0c3f' },
      { title: '\u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23\u0c02', text: '\u0c2e\u0c40 \u0c35\u0c4d\u0c2f\u0c35\u0c38\u0c3e\u0c2f \u0c35\u0c3e\u0c24\u0c3e\u0c35\u0c30\u0c23\u0c3e\u0c28\u0c4d\u0c28\u0c3f \u0c24\u0c46\u0c32\u0c41\u0c38\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f' },
      { title: '\u0c2e\u0c3e\u0c30\u0c4d\u0c15\u0c46\u0c1f\u0c4d \u0c27\u0c30\u0c32\u0c41', text: '\u0c2a\u0c4d\u0c30\u0c38\u0c4d\u0c24\u0c41\u0c24 \u0c27\u0c30\u0c32\u0c28\u0c41 \u0c1a\u0c42\u0c21\u0c02\u0c21\u0c3f' },
      { title: '\u0c30\u0c48\u0c24\u0c41 \u0c38\u0c39\u0c3e\u0c2f\u0c15\u0c41\u0c21\u0c41', text: '\u0c2e\u0c40 \u0c35\u0c4d\u0c2f\u0c35\u0c38\u0c3e\u0c2f \u0c2a\u0c4d\u0c30\u0c36\u0c4d\u0c28\u0c32\u0c28\u0c41 \u0c05\u0c21\u0c17\u0c02\u0c21\u0c3f' },
    ],
  },
  hi: {
    brandName: '\u090f\u0917\u094d\u0930\u093f\u0938\u0947\u0924\u0941',
    heading: '\u0906\u091c \u0939\u092e \u0906\u092a\u0915\u0940 \u0915\u0948\u0938\u0947 \u092e\u0926\u0926 \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902?',
    support: '\u0905\u092a\u0928\u0940 \u092b\u0938\u0932, \u092e\u094c\u0938\u092e \u0914\u0930 \u092c\u093e\u091c\u093e\u0930 \u0915\u0940 \u091c\u093e\u0928\u0915\u093e\u0930\u0940 \u0915\u0947 \u0932\u093f\u090f \u0906\u0938\u093e\u0928 \u092e\u0926\u0926 \u092a\u093e\u090f\u0902\u0964',
    checkCrop: '\u092e\u0947\u0930\u0940 \u092b\u0938\u0932 \u091c\u093e\u0902\u091a\u0947\u0902',
    weather: {
      title: '\u092e\u094c\u0938\u092e',
      temperature: '\u0924\u093e\u092a\u092e\u093e\u0928',
      humidity: '\u0928\u092e\u0940',
      condition: '\u092e\u094c\u0938\u092e \u0915\u0940 \u0938\u094d\u0925\u093f\u0924\u093f',
      wind: '\u0939\u0935\u093e \u0915\u0940 \u0917\u0924\u093f',
      rain: '\u092c\u093e\u0930\u093f\u0936 (1 \u0918\u0902\u091f\u0947 \u092e\u0947\u0902)',
    },
    market: {
      title: '\u092c\u093e\u091c\u093e\u0930 \u092d\u093e\u0935',
      market: '\u092c\u093e\u091c\u093e\u0930',
      average: '\u0914\u0938\u0924 \u092d\u093e\u0935',
      minimum: '\u0928\u094d\u092f\u0942\u0928\u0924\u092e',
      maximum: '\u0905\u0927\u093f\u0915\u0924\u092e',
      trend: '\u0930\u0941\u091d\u093e\u0928',
      latestDate: '\u0928\u0935\u0940\u0928\u0924\u092e \u0924\u093e\u0930\u0940\u0916',
      source: '\u0938\u094d\u0930\u094b\u0924',
    },
    chat: {
      title: '\u0915\u093f\u0938\u093e\u0928 \u091a\u0948\u091f',
      close: '\u092c\u0902\u0926 \u0915\u0930\u0947\u0902',
    },
    cards: [
      { title: '\u092b\u0938\u0932 \u0938\u094d\u0935\u093e\u0938\u094d\u0925\u094d\u092f', text: '\u0905\u092a\u0928\u0940 \u092b\u0938\u0932 \u0915\u0940 \u091c\u093e\u0902\u091a \u0915\u0930\u0947\u0902' },
      { title: '\u092e\u094c\u0938\u092e', text: '\u0905\u092a\u0928\u0947 \u0916\u0947\u0924 \u0915\u093e \u092e\u094c\u0938\u092e \u091c\u093e\u0928\u0947\u0902' },
      { title: '\u092c\u093e\u091c\u093e\u0930 \u092d\u093e\u0935', text: '\u0935\u0930\u094d\u0924\u092e\u093e\u0928 \u092d\u093e\u0935 \u0926\u0947\u0916\u0947\u0902' },
      { title: '\u0915\u093f\u0938\u093e\u0928 \u0938\u0939\u093e\u092f\u0915', text: '\u0905\u092a\u0928\u0947 \u0916\u0947\u0924\u0940 \u0915\u0947 \u0938\u0935\u093e\u0932 \u092a\u0942\u091b\u0947\u0902' },
    ],
  },
}

const analysisUi = {
  en: {
    kicker: 'AI CROP DIAGNOSIS',
    title: 'What may be wrong with your crop?',
    completed: '✓ Completed',
    analyze: 'Get crop advice',
    analyzing: 'Analyzing...',
    cropInputLabel: 'Crop name (optional, if known)',
    cropInputPlaceholder: 'For example: paddy, tomato, soybean, or cotton',
    cropInputHelp: 'Enter any crop name if known. It is treated as correct and is not replaced by a guess from the photo.',
    growthStageInputLabel: 'Growth stage (optional)',
    growthStagePlaceholder: 'For example: flowering, 70 days after planting',
    descriptionLabel: 'Describe what is happening to your crop',
    descriptionPlaceholder: 'Example: Half my paddy field turned yellow two weeks before harvest...',
    descriptionHelp: 'Include the crop, growth stage, affected area, recent weather, and anything applied. For photos, show the affected leaf clearly and include the whole plant if possible.',
    weatherInputLabel: 'Recent weather (optional)',
    weatherPlaceholder: 'For example: heavy rain for three days',
    recentSpraysLabel: 'Recent sprays, fertilisers, or other treatments (optional)',
    recentSpraysPlaceholder: 'Include the product or input and when it was applied, if known',
    pesticideQuestionLabel: 'Pest or pesticide question (optional)',
    pesticideQuestionPlaceholder: 'What would you like the agriculture officer to check about this problem or a product?',
    pesticideMarketNote: 'Telangana retailer brands and shop stock are not connected. Matches show registered active ingredients/formulations only. This app does not provide application rates or weather-based spray timing; verify the current product label and timing with a local agriculture officer.',
    symptomReductionTimeNote: 'The official-use reference does not say how quickly symptoms should improve. Do not treat the pre-harvest interval as a recovery time; ask an agriculture officer about expected progress after a confirmed diagnosis.',
    voiceStart: 'Speak',
    voiceStop: 'Stop speaking',
    voiceUnsupported: 'Voice input is not supported in this browser. Please type your description.',
    voicePermission: 'Allow microphone access to use voice input.',
    voiceError: 'Could not hear that clearly. Please try again or type your description.',
    voiceServiceUnavailable: 'The browser speech service could not connect. This can happen even when your internet works; try again or use Chrome or Edge.',
    addPhoto: 'Add a clear photo (needed for pesticide advice)',
    photoPesticideHelp: 'The photo is sent to Gemini and Hugging Face for analysis. A close-up of one leaf is not enough by itself; share the whole plant and nearby affected and healthy plants. Verify any product against its local label with an agriculture officer.',
    photoCrosscheckChecking: 'Checking the photo with the optional Hugging Face model...',
    photoCrosscheckUsed: 'A Hugging Face photo assessment was included only as a weak hint; it is not a confirmed diagnosis.',
    photoCrosscheckUnavailable: 'The optional Hugging Face photo check could not run. The diagnosis still uses your report and Gemini photo review.',
    removePhoto: 'Remove photo',
    inputRequired: 'Describe the problem or add a photo before continuing.',
    causes: 'Likely causes, ranked',
    photoQuality: 'Photo assessment',
    cause: 'Cause',
    confidence: 'Confidence',
    confidenceValues: { High: 'High', Medium: 'Medium', Low: 'Low' },
    symptomSummary: 'What happened',
    severity: 'Damage level',
    severityValues: { Mild: 'Mild', Moderate: 'Moderate', Severe: 'Severe', Unclear: 'Unclear' },
    whyFits: 'Why it fits',
    whatToCheck: 'What to check next',
    confidenceNotes: 'Confidence and limitations',
    crop: 'Crop',
    cropIdentificationConfidence: 'Crop identification confidence',
    cropNotIdentified: 'Could not identify from this photo',
    cropConfidenceValues: { High: 'High', Medium: 'Medium', Low: 'Low', Unclear: 'Unclear' },
    growthStage: 'Growth stage',
    firstStep: 'Safe cultural actions',
    pesticideGuidance: 'Pesticide match for this crop and problem',
    officialMatches: 'Official crop-and-target matches (not confirmation or a spray order)',
    tentativeCandidate: 'Tentative match for a possible cause',
    preferredOption: 'Preferred to check first',
    selectionReason: 'Shown first only because its listed harvest waiting period is shortest; this is not an efficacy ranking.',
    activeIngredient: 'Active ingredient / formulation strength',
    matchedTarget: 'Listed target',
    preHarvestInterval: 'Listed pre-harvest waiting period',
    days: 'days',
    referenceDate: 'Reference date',
    sourcePage: 'Page',
    stockNotConnected: 'Shop stock is not shown in this app. Ask a local retailer about availability.',
    pesticideTypeHelpTitle: 'Simple note before spraying',
    pesticideTypeHelp: 'Fertilizer is plant food; it does not kill pests or treat disease. N-P-K numbers tell what nutrients are in fertilizer, not how much pesticide to spray. A listed match means the official reference includes this crop and target; it does not confirm the diagnosis. Ask an agriculture officer before spraying.',
    pesticideDisclaimer: 'These are official use matches, not a ranking of effectiveness or an instruction to spray. Verify the current label lists this crop and target. Never use a product if its harvest waiting period is longer than the time remaining before harvest. Follow the label; no dose or brand is provided.',
    consultExpert: 'Consult a local agriculture officer',
    expertReason: 'Why expert help is needed',
    labelVerification: 'Verify before using a product',
    safetyNotes: 'Safety notes',
    followUp: 'One question to help narrow this down',
    moreInfo: 'More information is needed',
    outcomeLabel: 'What happened after the last step? (optional)',
    outcomePlaceholder: 'For example: Water is still standing around the roots.',
    noCauses: 'There is not enough information to rank likely causes yet.',
    errorTitle: 'Diagnosis unavailable',
    listen: '🔊 Listen',
    pause: '⏸ Pause',
    resume: '▶ Resume',
    restart: '↻ Restart',
    stop: '⏹ Stop',
  },
  te: {
    kicker: 'AI పంట నిర్ధారణ',
    title: 'మీ పంటకు ఏమై ఉండవచ్చు?',
    completed: '✓ పూర్తయింది',
    analyze: 'పంట సలహా పొందండి',
    analyzing: 'విశ్లేషిస్తోంది...',
    cropInputLabel: 'పంట పేరు (తెలిస్తే, ఐచ్ఛికం)',
    cropInputPlaceholder: 'ఉదాహరణ: వరి, టమాటా, సోయాబీన్ లేదా పత్తి',
    cropInputHelp: 'తెలిస్తే ఏ పంట పేరైనా ఇవ్వండి. మీరు తెలిపిన పేరును ఫోటో ఆధారంగా మార్చము.',
    growthStageInputLabel: 'పెరుగుదల దశ (ఐచ్ఛికం)',
    growthStagePlaceholder: 'ఉదాహరణ: పూత దశ, నాటిన 70 రోజులు',
    descriptionLabel: 'మీ పంటలో ఏమి జరుగుతుందో వివరించండి',
    descriptionPlaceholder: 'ఉదాహరణ: కోతకు రెండు వారాల ముందు నా వరి పొలంలో సగం పసుపు రంగులోకి మారింది...',
    descriptionHelp: 'పంట, పెరుగుదల దశ, ప్రభావితమైన ప్రాంతం, ఇటీవలి వాతావరణం, వాడిన మందులు లేదా ఎరువుల వివరాలు చెప్పండి. ఫోటోలో ప్రభావిత ఆకును స్పష్టంగా, వీలైతే మొత్తం మొక్కను చూపించండి.',
    weatherInputLabel: 'ఇటీవలి వాతావరణం (ఐచ్ఛికం)',
    weatherPlaceholder: 'ఉదాహరణ: మూడు రోజులుగా భారీ వర్షం',
    recentSpraysLabel: 'ఇటీవల పిచికారీ చేసిన మందులు లేదా వాడిన ఎరువులు (ఐచ్ఛికం)',
    recentSpraysPlaceholder: 'తెలిస్తే ఉత్పత్తి పేరు, ఎప్పుడు వాడారో చెప్పండి',
    pesticideQuestionLabel: 'తెగులు లేదా మందు గురించి ప్రశ్న (ఐచ్ఛికం)',
    pesticideQuestionPlaceholder: 'ఈ సమస్య లేదా ఉత్పత్తి గురించి వ్యవసాయ అధికారి ఏమి పరిశీలించాలో చెప్పండి',
    pesticideMarketNote: 'తెలంగాణ దుకాణాల బ్రాండ్లు, నిల్వ వివరాలు అందుబాటులో లేవు. సరిపోలికల్లో నమోదు చేసిన క్రియాశీల పదార్థం/ఫార్ములేషన్ మాత్రమే చూపిస్తాము. మందు మోతాదు లేదా వాతావరణం ఆధారిత పిచికారీ సమయం ఇవ్వము; ప్రస్తుత ఉత్పత్తి లేబుల్, సమయాన్ని స్థానిక వ్యవసాయ అధికారితో నిర్ధారించండి.',
    symptomReductionTimeNote: 'అధికారిక వినియోగ సూచనలో లక్షణాలు ఎంత త్వరగా తగ్గుతాయో లేదు. కోతకు ముందు విరామాన్ని వ్యాధి తగ్గే సమయంగా భావించవద్దు; నిర్ధారిత కారణం తర్వాత ఆశించే మార్పుల గురించి వ్యవసాయ అధికారిని అడగండి.',
    voiceStart: 'మాట్లాడండి',
    voiceStop: 'మాట్లాడటం ఆపండి',
    voiceUnsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ ఇన్‌పుట్ అందుబాటులో లేదు. దయచేసి టైప్ చేయండి.',
    voicePermission: 'వాయిస్ ఇన్‌పుట్ కోసం మైక్రోఫోన్ అనుమతించండి.',
    voiceError: 'మీ మాటలు స్పష్టంగా వినిపించలేదు. మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.',
    voiceServiceUnavailable: 'బ్రౌజర్ వాయిస్ సేవకు కనెక్ట్ కాలేకపోయింది. ఇంటర్నెట్ పనిచేస్తున్నా ఇది జరగవచ్చు; మళ్లీ ప్రయత్నించండి లేదా Chrome/Edge ఉపయోగించండి.',
    addPhoto: 'స్పష్టమైన ఫోటో జోడించండి (మందు సూచనకు అవసరం)',
    photoPesticideHelp: 'ఫోటోను Gemini, Hugging Face విశ్లేషణ సేవలకు పంపుతాము. ఒకే ఆకు దగ్గరి ఫోటో సరిపోదు; మొత్తం మొక్కను, పక్కనున్న ఆరోగ్యంగా ఉన్న మరియు ప్రభావిత మొక్కలను చూపండి. ఏ ఉత్పత్తి వాడే ముందు స్థానిక లేబుల్‌ను వ్యవసాయ అధికారితో ధృవీకరించండి.',
    photoCrosscheckChecking: 'ఐచ్ఛిక Hugging Face నమూనాతో ఫోటోను పరిశీలిస్తున్నాము...',
    photoCrosscheckUsed: 'Hugging Face ఫోటో అంచనాను బలహీనమైన సూచనగా మాత్రమే వాడాము; ఇది నిర్ధారిత నిర్ధారణ కాదు.',
    photoCrosscheckUnavailable: 'ఐచ్ఛిక Hugging Face ఫోటో పరిశీలన పనిచేయలేదు. అయినా మీ వివరాలు, Gemini ఫోటో పరిశీలనతో అంచనా కొనసాగింది.',
    removePhoto: 'ఫోటో తొలగించండి',
    inputRequired: 'కొనసాగించడానికి సమస్యను వివరించండి లేదా ఫోటో జోడించండి.',
    causes: 'అవకాశమున్న కారణాలు — ఎక్కువ అవకాశం నుంచి',
    photoQuality: 'ఫోటో పరిశీలన',
    cause: 'కారణం',
    confidence: 'నమ్మక స్థాయి',
    confidenceValues: { High: 'అధికం', Medium: 'మధ్యస్థం', Low: 'తక్కువ' },
    symptomSummary: 'ఏం జరిగింది',
    severity: 'నష్టం స్థాయి',
    severityValues: { Mild: 'తక్కువ', Moderate: 'మధ్యస్థం', Severe: 'తీవ్రమైన', Unclear: 'స్పష్టత లేదు' },
    whyFits: 'ఇది ఎందుకు సరిపోతుంది',
    whatToCheck: 'తర్వాత ఏమి చూడాలి',
    confidenceNotes: 'నమ్మక స్థాయి, పరిమితులు',
    crop: 'పంట',
    cropIdentificationConfidence: 'ఫోటోలో పంట గుర్తింపు నమ్మకం',
    cropNotIdentified: 'ఈ ఫోటోతో పంటను గుర్తించలేకపోయాం',
    cropConfidenceValues: { High: 'అధికం', Medium: 'మధ్యస్థం', Low: 'తక్కువ', Unclear: 'స్పష్టత లేదు' },
    growthStage: 'పంట దశ',
    firstStep: 'సురక్షితమైన సాగు చర్యలు',
    pesticideGuidance: 'ఈ పంట, సమస్యకు మందు సరిపోలిక',
    officialMatches: 'పంట, సమస్యకు సరిపోలిన అధికారిక వినియోగాలు (నిర్ధారణ లేదా పిచికారీ ఆదేశం కాదు)',
    tentativeCandidate: 'సాధ్యమైన కారణానికి తాత్కాలిక సరిపోలిక',
    preferredOption: 'ముందుగా పరిశీలించండి',
    selectionReason: 'కోతకు ముందు నమోదు చేసిన విరామం తక్కువగా ఉండటంతో మాత్రమే ముందుగా చూపించాం; ఇది ప్రభావ ర్యాంకింగ్ కాదు.',
    activeIngredient: 'క్రియాశీల పదార్థం / ఫార్ములేషన్ శాతం',
    matchedTarget: 'సూచనలో ఉన్న సమస్య',
    preHarvestInterval: 'కోతకు ముందు నమోదు చేసిన విరామం',
    days: 'రోజులు',
    referenceDate: 'సూచన తేదీ',
    sourcePage: 'పేజీ',
    stockNotConnected: 'ఈ యాప్‌లో దుకాణాల నిల్వ వివరాలు లేవు. స్థానిక దుకాణంలో లభ్యత అడగండి.',
    pesticideTypeHelpTitle: 'పిచికారీకి ముందు సులభమైన సూచన',
    pesticideTypeHelp: 'ఎరువు మొక్కకు ఆహారం; అది పురుగులు చంపే లేదా వ్యాధికి వాడే మందు కాదు. N-P-K సంఖ్యలు ఎరువులోని పోషకాలను చూపిస్తాయి; పిచికారీ మోతాదును కాదు. సరిపోలిక అంటే అధికారిక సూచనలో ఈ పంట, లక్ష్యం ఉన్నాయని మాత్రమే; నిర్ధారణ అయిందని కాదు. పిచికారీకి ముందు వ్యవసాయ అధికారిని అడగండి.',
    pesticideDisclaimer: 'ఇవి అధికారిక వినియోగ సరిపోలికలు మాత్రమే; ప్రభావ ర్యాంకింగ్ లేదా పిచికారీ ఆదేశం కాదు. ప్రస్తుత లేబుల్‌లో ఈ పంట, సమస్య ఉన్నాయో చూడండి. కోతకు మిగిలిన సమయం కంటే కోత విరామం ఎక్కువైతే ఆ మందు వాడవద్దు. లేబుల్‌నే అనుసరించండి; మోతాదు లేదా బ్రాండ్ ఇవ్వబడదు.',
    consultExpert: 'స్థానిక వ్యవసాయ విస్తరణ అధికారిని సంప్రదించండి',
    expertReason: 'నిపుణుల సహాయం ఎందుకు అవసరం',
    labelVerification: 'ఉత్పత్తి వాడే ముందు ధృవీకరించండి',
    safetyNotes: 'భద్రతా సూచనలు',
    followUp: 'కారణాన్ని గుర్తించడానికి ఒక ప్రశ్న',
    moreInfo: 'మరింత సమాచారం అవసరం',
    outcomeLabel: 'చివరి సూచన తర్వాత ఏమైంది? (ఐచ్ఛికం)',
    outcomePlaceholder: 'ఉదాహరణ: వేర్ల దగ్గర ఇంకా నీరు నిలిచి ఉంది.',
    noCauses: 'కారణాలను క్రమంగా చెప్పడానికి ఇంకా సరిపడ సమాచారం లేదు.',
    errorTitle: 'నిర్ధారణ అందుబాటులో లేదు',
    listen: '🔊 వినండి',
    pause: '⏸ ఆపండి',
    resume: '▶ కొనసాగించండి',
    restart: '↻ మొదటి నుండి',
    stop: '⏹ ఆపివేయండి',
  },
  hi: {
    kicker: 'AI फसल निदान',
    title: 'आपकी फसल में क्या समस्या हो सकती है?',
    completed: '✓ पूरा हुआ',
    analyze: 'फसल की सलाह पाएं',
    analyzing: 'जांच की जा रही है...',
    cropInputLabel: 'फसल का नाम (पता हो तो, वैकल्पिक)',
    cropInputPlaceholder: 'उदाहरण: धान, टमाटर, सोयाबीन या कपास',
    cropInputHelp: 'पता हो तो किसी भी फसल का नाम दें। आपके बताए नाम को फोटो के अनुमान से नहीं बदला जाएगा।',
    growthStageInputLabel: 'फसल की अवस्था (वैकल्पिक)',
    growthStagePlaceholder: 'उदाहरण: फूल आने का समय, रोपाई के 70 दिन बाद',
    descriptionLabel: 'अपनी फसल में क्या हो रहा है बताएं',
    descriptionPlaceholder: 'उदाहरण: कटाई से दो हफ्ते पहले मेरे धान के खेत का आधा हिस्सा पीला पड़ गया...',
    descriptionHelp: 'फसल, उसकी अवस्था, प्रभावित हिस्सा, हाल का मौसम और आपने क्या डाला है—यह बताएं। फोटो में प्रभावित पत्ती साफ़ दिखाएं और हो सके तो पूरा पौधा भी शामिल करें।',
    weatherInputLabel: 'हाल का मौसम (वैकल्पिक)',
    weatherPlaceholder: 'उदाहरण: तीन दिन से तेज बारिश',
    recentSpraysLabel: 'हाल में छिड़की दवा, खाद या अन्य उपचार (वैकल्पिक)',
    recentSpraysPlaceholder: 'पता हो तो उत्पाद और इस्तेमाल का समय बताएं',
    pesticideQuestionLabel: 'कीट या दवा से जुड़ा सवाल (वैकल्पिक)',
    pesticideQuestionPlaceholder: 'इस समस्या या उत्पाद के बारे में कृषि अधिकारी से क्या जांच करवाना चाहते हैं?',
    pesticideMarketNote: 'तेलंगाना के खुदरा ब्रांड और दुकान का स्टॉक उपलब्ध नहीं है। मिलान में केवल पंजीकृत सक्रिय घटक/फॉर्मूलेशन दिखते हैं। यह ऐप मात्रा या मौसम के आधार पर छिड़काव का समय नहीं बताता; मौजूदा उत्पाद लेबल और समय की पुष्टि स्थानीय कृषि अधिकारी से करें।',
    symptomReductionTimeNote: 'आधिकारिक उपयोग संदर्भ में लक्षण कम होने का समय नहीं दिया गया है। कटाई-पूर्व अंतराल को ठीक होने का समय न समझें; पुष्टि किए गए कारण के बाद अपेक्षित बदलाव के बारे में कृषि अधिकारी से पूछें।',
    voiceStart: 'बोलें',
    voiceStop: 'बोलना बंद करें',
    voiceUnsupported: 'इस ब्राउज़र में आवाज़ से लिखना उपलब्ध नहीं है। कृपया टाइप करें।',
    voicePermission: 'आवाज़ से लिखने के लिए माइक्रोफ़ोन की अनुमति दें।',
    voiceError: 'आपकी बात साफ़ सुनाई नहीं दी। फिर से बोलें या टाइप करें।',
    voiceServiceUnavailable: 'ब्राउज़र की आवाज़ सेवा से कनेक्ट नहीं हो पाया। इंटरनेट चलने पर भी ऐसा हो सकता है; फिर कोशिश करें या Chrome/Edge उपयोग करें।',
    addPhoto: 'साफ़ फोटो जोड़ें (दवा की सलाह के लिए जरूरी)',
    photoPesticideHelp: 'फोटो Gemini और Hugging Face विश्लेषण सेवाओं को भेजा जाता है। केवल एक पत्ती का पास से फोटो काफी नहीं है; पूरा पौधा और पास के स्वस्थ व प्रभावित पौधे दिखाएं। किसी भी उत्पाद से पहले स्थानीय लेबल की कृषि अधिकारी से पुष्टि करें।',
    photoCrosscheckChecking: 'वैकल्पिक Hugging Face मॉडल से फोटो की जांच हो रही है...',
    photoCrosscheckUsed: 'Hugging Face फोटो आकलन को केवल कमजोर संकेत के रूप में शामिल किया गया; यह पक्का निदान नहीं है।',
    photoCrosscheckUnavailable: 'वैकल्पिक Hugging Face फोटो जांच नहीं चल सकी। निदान फिर भी आपकी जानकारी और Gemini की फोटो जांच पर आधारित है।',
    removePhoto: 'फोटो हटाएं',
    inputRequired: 'आगे बढ़ने के लिए समस्या बताएं या फोटो जोड़ें।',
    causes: 'संभावित कारण — सबसे अधिक संभावना पहले',
    photoQuality: 'फोटो की जांच',
    cause: 'कारण',
    confidence: 'विश्वास स्तर',
    confidenceValues: { High: 'उच्च', Medium: 'मध्यम', Low: 'कम' },
    symptomSummary: 'क्या हुआ',
    severity: 'नुकसान का स्तर',
    severityValues: { Mild: 'हल्का', Moderate: 'मध्यम', Severe: 'गंभीर', Unclear: 'स्पष्ट नहीं' },
    whyFits: 'यह क्यों मेल खाता है',
    whatToCheck: 'आगे क्या जांचें',
    confidenceNotes: 'विश्वास और सीमाएं',
    crop: 'फसल',
    cropIdentificationConfidence: 'फोटो से फसल की पहचान का भरोसा',
    cropNotIdentified: 'इस फोटो से फसल की पहचान नहीं हुई',
    cropConfidenceValues: { High: 'उच्च', Medium: 'मध्यम', Low: 'कम', Unclear: 'स्पष्ट नहीं' },
    growthStage: 'फसल की अवस्था',
    firstStep: 'सुरक्षित खेती के उपाय',
    pesticideGuidance: 'इस फसल और समस्या के लिए दवा का मिलान',
    officialMatches: 'फसल और समस्या के आधिकारिक उपयोग (निदान की पुष्टि या छिड़काव का निर्देश नहीं)',
    tentativeCandidate: 'संभावित कारण के लिए अस्थायी मिलान',
    preferredOption: 'पहले जांचने का विकल्प',
    selectionReason: 'इसे पहले केवल इसलिए दिखाया गया है क्योंकि इसका दर्ज कटाई-पूर्व अंतराल सबसे कम है; यह असर की रैंकिंग नहीं है।',
    activeIngredient: 'सक्रिय घटक / फॉर्मूलेशन की ताकत',
    matchedTarget: 'सूची में दिया गया लक्ष्य',
    preHarvestInterval: 'दर्ज कटाई-पूर्व प्रतीक्षा',
    days: 'दिन',
    referenceDate: 'संदर्भ की तारीख',
    sourcePage: 'पृष्ठ',
    stockNotConnected: 'इस ऐप में दुकान का स्टॉक उपलब्ध नहीं है। स्थानीय विक्रेता से उपलब्धता पूछें।',
    pesticideTypeHelpTitle: 'छिड़काव से पहले आसान बात',
    pesticideTypeHelp: 'खाद पौधे का भोजन है; यह कीड़े मारने या बीमारी के इलाज की दवा नहीं है। N-P-K के अंक खाद के पोषक तत्व बताते हैं, छिड़कने की मात्रा नहीं। मिलान का मतलब है कि आधिकारिक संदर्भ में यह फसल और लक्ष्य दर्ज हैं; इससे निदान की पुष्टि नहीं होती। छिड़कने से पहले कृषि अधिकारी से पूछें।',
    pesticideDisclaimer: 'ये आधिकारिक उपयोग के मिलान हैं, असर की रैंकिंग या छिड़काव का निर्देश नहीं। मौजूदा लेबल पर फसल और समस्या जांचें। कटाई तक बचे समय से कटाई-पूर्व अंतराल अधिक हो तो उस उत्पाद का उपयोग न करें। लेबल का पालन करें; खुराक या ब्रांड नहीं दिया जाता।',
    consultExpert: 'स्थानीय कृषि अधिकारी से सलाह लें',
    expertReason: 'विशेषज्ञ की सलाह क्यों जरूरी है',
    labelVerification: 'उत्पाद इस्तेमाल से पहले जांचें',
    safetyNotes: 'सुरक्षा संबंधी बातें',
    followUp: 'कारण समझने के लिए एक सवाल',
    moreInfo: 'अधिक जानकारी की जरूरत है',
    outcomeLabel: 'पिछले कदम के बाद क्या हुआ? (वैकल्पिक)',
    outcomePlaceholder: 'उदाहरण: जड़ों के पास अभी भी पानी जमा है।',
    noCauses: 'संभावित कारणों को क्रम में बताने के लिए अभी पर्याप्त जानकारी नहीं है।',
    errorTitle: 'निदान उपलब्ध नहीं है',
    listen: '🔊 सुनें',
    pause: '⏸ रोकें',
    resume: '▶ जारी रखें',
    restart: '↻ फिर से शुरू करें',
    stop: '⏹ रोकें',
  },
}

const diagnosisSpeechText = (diagnosis, labels) => {
  const lines = []
  lines.push(`${labels.symptomSummary}: ${diagnosis.symptom_summary}`)
  lines.push(`${labels.severity}: ${labels.severityValues[diagnosis.severity] || diagnosis.severity}`)
  if (diagnosis.crop) lines.push(`${labels.crop}: ${diagnosis.crop}`)
  if (diagnosis.crop_identification_confidence) {
    lines.push(`${labels.cropIdentificationConfidence}: ${labels.cropConfidenceValues[diagnosis.crop_identification_confidence] || diagnosis.crop_identification_confidence}`)
  } else if (diagnosis.photo_quality !== 'no_photo' && !diagnosis.crop) {
    lines.push(`${labels.crop}: ${labels.cropNotIdentified}`)
  }
  if (diagnosis.growth_stage) lines.push(`${labels.growthStage}: ${diagnosis.growth_stage}`)
  if (diagnosis.photo_quality_notes?.length) {
    lines.push(`${labels.photoQuality}: ${diagnosis.photo_quality_notes.join('. ')}`)
  }
  if (diagnosis.confidence_notes?.length) {
    lines.push(`${labels.confidenceNotes}: ${diagnosis.confidence_notes.join('. ')}`)
  }
  lines.push(labels.causes)
  if (diagnosis.top_hypotheses?.length) {
    diagnosis.top_hypotheses.forEach((cause, index) => {
      lines.push(`${index + 1}. ${cause.name}. ${labels.confidence}: ${labels.confidenceValues[cause.confidence] || cause.confidence}. ${cause.why_it_fits}`)
      lines.push(`${labels.whatToCheck}: ${cause.what_to_check}`)
    })
  } else {
    lines.push(labels.noCauses)
  }
  if (diagnosis.cultural_actions?.length) {
    lines.push(labels.firstStep)
    lines.push(...diagnosis.cultural_actions)
  }
  if (diagnosis.label_verification_questions?.length) {
    lines.push(labels.labelVerification)
    lines.push(...diagnosis.label_verification_questions)
  }
  if (diagnosis.pesticide_guidance) {
    lines.push(`${labels.pesticideGuidance}: ${diagnosis.pesticide_guidance}`)
  }
  if (diagnosis.pesticide_recommendations?.length) {
    lines.push(labels.officialMatches)
    diagnosis.pesticide_recommendations.forEach((recommendation) => {
      if (recommendation.tentative) {
        const confidence = labels.confidenceValues[recommendation.diagnosis_confidence]
          || recommendation.diagnosis_confidence
        lines.push(`${labels.tentativeCandidate}. ${labels.confidence}: ${confidence}.`)
      }
      if (recommendation.preferred) {
        lines.push(labels.preferredOption)
        lines.push(labels.selectionReason)
      }
      const waitingPeriod = recommendation.pre_harvest_interval_days == null
        ? ''
        : ` ${labels.preHarvestInterval}: ${recommendation.pre_harvest_interval_days} ${labels.days}.`
      lines.push(
        `${recommendation.crop}: ${recommendation.active_ingredient} ${recommendation.formulation}; ${labels.matchedTarget}: ${recommendation.target}.${waitingPeriod} ${labels.referenceDate}: ${recommendation.source_as_of}`
      )
    })
    lines.push(labels.pesticideDisclaimer)
    lines.push(labels.stockNotConnected)
    lines.push(labels.symptomReductionTimeNote)
  }
  if (diagnosis.needs_more_info && diagnosis.follow_up_question) {
    lines.push(`${labels.followUp}: ${diagnosis.follow_up_question}`)
  }
  if (diagnosis.escalate_to_ext_officer) {
    lines.push(labels.consultExpert)
    if (diagnosis.expert_reason) lines.push(diagnosis.expert_reason)
  }
  if (diagnosis.safety_notes?.length) {
    lines.push(`${labels.safetyNotes}: ${diagnosis.safety_notes.join('. ')}`)
  }
  return lines.join('\n')
}
const cardMeta = [
  { icon: Sprout, className: 'health' },
  { icon: CloudSun, className: 'weather' },
  { icon: TrendingUp, className: 'market' },
  { icon: MessageCircle, className: 'chat' },
]

function App() {
  const analysisAudioRef = useRef(null)
  const analysisSpeechModeRef = useRef(null)
  const voiceRecognitionRef = useRef(null)
  const voiceMinimumTimerRef = useRef(null)
  const voiceStartedAtRef = useRef(0)
  const voiceManualStopRef = useRef(false)
  const voiceNetworkErrorRef = useRef(false)
  const photoCrosscheckRef = useRef(null)
  const [language, setLanguage] = useState('en')
  const [selectedImage, setSelectedImage] = useState(null)
  const [selectedFile, setSelectedFile] = useState(null)
  const [reportedCrop, setReportedCrop] = useState('')
  const [reportedGrowthStage, setReportedGrowthStage] = useState('')
  const [problemText, setProblemText] = useState('')
  const [pesticideQuestion, setPesticideQuestion] = useState('')
  const [recentWeather, setRecentWeather] = useState('')
  const [recentSprays, setRecentSprays] = useState('')
  const [outcomeText, setOutcomeText] = useState('')
  const [diagnosis, setDiagnosis] = useState(null)
  const [diagnosisError, setDiagnosisError] = useState('')
  const [photoCrosscheckStatus, setPhotoCrosscheckStatus] = useState('idle')
  const [diagnosisCrosscheckStatus, setDiagnosisCrosscheckStatus] = useState('none')
  const [isListening, setIsListening] = useState(false)
  const [canStopListening, setCanStopListening] = useState(false)
  const [voiceInputTarget, setVoiceInputTarget] = useState(null)
  const [analysisMessage, setAnalysisMessage] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isSpeechPaused, setIsSpeechPaused] = useState(false)
  const [weatherData, setWeatherData] = useState(null)
  const [marketData, setMarketData] = useState(null)
  const [activeFeature, setActiveFeature] = useState('')
  const [farmDataLoading, setFarmDataLoading] = useState(false)
  const [farmDataError, setFarmDataError] = useState('')
  const [marketCommodity, setMarketCommodity] = useState('Tomato')
  const marketState = 'Telangana'

  const text = copy[language]

  useEffect(() => () => {
    voiceRecognitionRef.current?.stop()
    if (voiceMinimumTimerRef.current) {
      window.clearTimeout(voiceMinimumTimerRef.current)
    }
    photoCrosscheckRef.current?.controller.abort()
    photoCrosscheckRef.current = null
  }, [])

  const handleVoiceInput = async (target) => {
    if (isListening) {
      if (Date.now() - voiceStartedAtRef.current < VOICE_MINIMUM_LISTEN_MS) {
        return
      }
      voiceManualStopRef.current = true
      if (voiceMinimumTimerRef.current) {
        window.clearTimeout(voiceMinimumTimerRef.current)
        voiceMinimumTimerRef.current = null
      }
      voiceRecognitionRef.current?.stop()
      return
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setDiagnosisError(analysisUi[language].voiceUnsupported)
      return
    }

    if (!window.isSecureContext) {
      setDiagnosisError(
        language === 'te'
          ? 'వాయిస్ ఇన్‌పుట్‌కు సురక్షిత కనెక్షన్ అవసరం. http://localhost లేదా https:// ఉపయోగించండి.'
          : language === 'hi'
            ? 'आवाज़ से लिखने के लिए सुरक्षित कनेक्शन चाहिए। http://localhost या https:// उपयोग करें।'
            : 'Voice input requires a secure context. Use http://localhost or https://.',
      )
      return
    }

    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const microphoneStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        })
        microphoneStream.getTracks().forEach((track) => track.stop())
      } catch (error) {
        const denied = error instanceof DOMException
          && (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError')
        setDiagnosisError(denied
          ? analysisUi[language].voicePermission
          : analysisUi[language].voiceError)
        return
      }
    }

    const recognition = new SpeechRecognition()
    recognition.lang = { en: 'en-IN', te: 'te-IN', hi: 'hi-IN' }[language]
    recognition.interimResults = true
    recognition.continuous = true
    recognition.onresult = (event) => {
      const transcripts = []
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        if (event.results[index].isFinal) {
          const transcript = event.results[index][0]?.transcript?.trim()
          if (transcript) transcripts.push(transcript)
        }
      }
      if (transcripts.length > 0) {
        voiceNetworkErrorRef.current = false
        const updateText = target === 'pesticide' ? setPesticideQuestion : setProblemText
        updateText((current) => current
          ? `${current.trim()} ${transcripts.join(' ')}`
          : transcripts.join(' '))
        setDiagnosisError('')
      }
    }
    recognition.onerror = (event) => {
      const labels = analysisUi[language]
      if (event.error === 'no-speech' || event.error === 'aborted') {
        return
      }
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        voiceManualStopRef.current = true
        setDiagnosisError(labels.voicePermission)
      } else if (event.error === 'audio-capture') {
        voiceManualStopRef.current = true
        setDiagnosisError(
          language === 'te'
            ? 'మైక్రోఫోన్ కనబడలేదు లేదా వాడలేదు. కనెక్ట్ చేసి మళ్లీ ప్రయత్నించండి.'
            : language === 'hi'
              ? 'माइक्रोफ़ोन नहीं मिला या उपलब्ध नहीं है। माइक्रोफ़ोन जोड़कर फिर कोशिश करें।'
              : 'No microphone was found or it is unavailable. Connect a microphone and try again.',
        )
      } else if (event.error === 'network') {
        voiceNetworkErrorRef.current = true
      } else {
        voiceManualStopRef.current = true
        setDiagnosisError(labels.voiceError)
      }
    }
    recognition.onend = () => {
      const elapsed = Date.now() - voiceStartedAtRef.current
      if (!voiceManualStopRef.current && elapsed < VOICE_MINIMUM_LISTEN_MS) {
        window.setTimeout(() => {
          if (!voiceManualStopRef.current && voiceRecognitionRef.current === recognition) {
            try {
              recognition.start()
            } catch (error) {
              console.error('Voice input restart error:', error)
            }
          }
        }, 100)
        return
      }

      setIsListening(false)
      setCanStopListening(false)
      setVoiceInputTarget(null)
      if (voiceNetworkErrorRef.current) {
        setDiagnosisError(analysisUi[language].voiceServiceUnavailable)
      }
      voiceNetworkErrorRef.current = false
      if (voiceMinimumTimerRef.current) {
        window.clearTimeout(voiceMinimumTimerRef.current)
        voiceMinimumTimerRef.current = null
      }
      voiceRecognitionRef.current = null
    }

    voiceRecognitionRef.current = recognition
    voiceManualStopRef.current = false
    voiceNetworkErrorRef.current = false
    voiceStartedAtRef.current = Date.now()
    setVoiceInputTarget(target)
    setCanStopListening(false)
    setDiagnosisError('')
    setIsListening(true)
    try {
      recognition.start()
      voiceMinimumTimerRef.current = window.setTimeout(() => {
        setCanStopListening(true)
      }, VOICE_MINIMUM_LISTEN_MS)
    } catch (error) {
      console.error('Voice input error:', error)
      if (voiceMinimumTimerRef.current) {
        window.clearTimeout(voiceMinimumTimerRef.current)
        voiceMinimumTimerRef.current = null
      }
      voiceRecognitionRef.current = null
      setIsListening(false)
      setVoiceInputTarget(null)
      setDiagnosisError(analysisUi[language].voiceError)
    }
  }

  const loadWeather = async () => {
    setActiveFeature('weather')
    setFarmDataLoading(true)
    setFarmDataError('')
    setWeatherData(null)

    try {
      if (!navigator.geolocation) {
        throw new Error('Location is not supported by this browser.')
      }

      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          (error) => {
            const message = error.code === 1
              ? 'Location permission was denied. Allow location access and try again.'
              : error.code === 3
                ? 'Location request timed out. Please try again.'
                : 'Your location is unavailable. Check your device location settings and try again.'
            reject(new Error(message))
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
        )
      })

      const data = await getWeather({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      })
      setWeatherData(data)
    } catch (error) {
      console.error('Weather error:', error)
      setFarmDataError(error instanceof Error ? error.message : 'Unable to load weather data.')
    } finally {
      setFarmDataLoading(false)
    }
  }

  const loadMarket = async () => {
    setActiveFeature('market')
    setFarmDataLoading(true)
    setFarmDataError('')
    setMarketData(null)

    try {
      const data = await getMarket(marketCommodity, marketState)

      if (!data || !data.records_found) {
        setMarketData(null)
        setFarmDataError('No market price data found for this crop.')
        return
      }

      setMarketData({
        commodity: data.commodity || marketCommodity,
        state: data.state || marketState,
        market: data.market || 'N/A',
        modal_price_average: data.modal_price_average ?? 'N/A',
        modal_price_min: data.modal_price_min ?? 'N/A',
        modal_price_max: data.modal_price_max ?? 'N/A',
        trend: data.trend || 'N/A',
        latest_arrival_date: data.latest_arrival_date || 'N/A',
        source: data.source || 'N/A',
      })
    } catch (error) {
      console.error('Market error:', error)
      setFarmDataError(error instanceof Error ? error.message : 'Unable to load market data.')
    } finally {
      setFarmDataLoading(false)
    }
  }

  const requestPhotoCrosscheck = (file, requestedLanguage) => {
    const currentRequest = photoCrosscheckRef.current
    if (currentRequest?.file === file && currentRequest.language === requestedLanguage) {
      if (!currentRequest.settled || currentRequest.result?.hint || !currentRequest.result?.timedOut) {
        return currentRequest.promise
      }
    }

    currentRequest?.controller.abort()
    const controller = new AbortController()
    let timedOut = false
    const timeoutId = window.setTimeout(() => {
      timedOut = true
      controller.abort()
    }, PHOTO_CROSSCHECK_TIMEOUT_MS)
    const formData = new FormData()
    formData.append('file', file)
    formData.append('language', requestedLanguage)

    const entry = {
      file,
      language: requestedLanguage,
      controller,
      promise: null,
      settled: false,
      result: null,
    }
    entry.promise = (async () => {
      try {
        const response = await fetch(`${CROP_AI_API_URL}/api/crop/analyze`, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) {
          throw new Error(data.detail || data.error || `Photo check failed: ${response.status}`)
        }
        if (typeof data.analysis !== 'string' || !data.analysis.trim()) {
          throw new Error('Photo check returned no analysis.')
        }
        return { hint: data.analysis.trim().slice(0, 4000), error: null }
      } catch (error) {
        return { hint: null, error, timedOut }
      } finally {
        window.clearTimeout(timeoutId)
      }
    })()

    photoCrosscheckRef.current = entry
    setPhotoCrosscheckStatus('checking')
    entry.promise.then((result) => {
      entry.settled = true
      entry.result = result
      if (photoCrosscheckRef.current === entry) {
        setPhotoCrosscheckStatus(result.hint ? 'ready' : 'unavailable')
      }
    })
    return entry.promise
  }

  const analyzeCrop = async (requestedLanguage = language) => {
    if (isAnalyzing) return
    const labels = analysisUi[requestedLanguage] || analysisUi.en
    if (!problemText.trim() && !selectedFile) {
      setDiagnosisError(labels.inputRequired)
      return
    }

    setIsAnalyzing(true)
    setDiagnosisError('')

    const formData = new FormData()
    formData.append('symptoms', problemText.trim())
    formData.append('language', { en: 'English', te: 'Telugu', hi: 'Hindi' }[requestedLanguage] || 'English')
    if (reportedCrop.trim()) formData.append('crop', reportedCrop.trim())
    if (reportedGrowthStage.trim()) formData.append('growth_stage', reportedGrowthStage.trim())
    if (pesticideQuestion.trim()) formData.append('pesticide_question', pesticideQuestion.trim())
    if (selectedFile) formData.append('photo', selectedFile)
    const weatherContext = {}
    if (recentWeather.trim()) weatherContext.farmer_reported = recentWeather.trim()
    if (weatherData) weatherContext.local_weather = weatherData
    if (Object.keys(weatherContext).length) formData.append('weather', JSON.stringify(weatherContext))
    if (recentSprays.trim()) formData.append('recent_sprays', recentSprays.trim())
    if (diagnosis) formData.append('history', JSON.stringify(diagnosis))
    if (outcomeText.trim()) formData.append('outcome', outcomeText.trim())

    try {
      let crosscheckUsed = false
      if (selectedFile) {
        const crosscheck = await requestPhotoCrosscheck(selectedFile, requestedLanguage)
        if (crosscheck.hint) {
          formData.append(
            'classifier_hint',
            'Independent Hugging Face image-model assessment (weak, fallible evidence; not ground truth):\n'
              + crosscheck.hint,
          )
          crosscheckUsed = true
        } else {
          console.warn(
            'Hugging Face photo cross-check unavailable; continuing with Gemini diagnosis.',
            crosscheck.error,
          )
        }
      }

      const response = await fetch(`${FARM_API_URL}/diagnose`, {
        method: 'POST',
        body: formData,
      })

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`)
      }

      setDiagnosis(data)
      setDiagnosisCrosscheckStatus(
        selectedFile ? (crosscheckUsed ? 'used' : 'unavailable') : 'none',
      )
      setAnalysisMessage(diagnosisSpeechText(data, labels))
      if (data.crop) {
        const detectedCrop = data.crop.trim()
        const marketCrop = {
          '\u0c1f\u0c2e\u0c3e\u0c1f\u0c3e': 'Tomato',
          '\u0c2c\u0c02\u0c17\u0c3e\u0c33\u0c3e\u0c26\u0c41\u0c02\u0c2a': 'Potato',
          '\u0c2e\u0c4a\u0c15\u0c4d\u0c15\u0c1c\u0c4a\u0c28\u0c4d\u0c28': 'Corn',
          '\u0c06\u0c2a\u0c3f\u0c32\u0c4d': 'Apple',
          '\u0c17\u0c4b\u0c27\u0c41\u0c2e': 'Wheat',
          '\u091f\u092e\u093e\u091f\u0930': 'Tomato',
          '\u0906\u0932\u0942': 'Potato',
          '\u092e\u0915\u094d\u0915\u093e': 'Corn',
          '\u0938\u0947\u092c': 'Apple',
          '\u0917\u0947\u0939\u0942\u0902': 'Wheat',
          pepper_bell: 'Capsicum',
          'pepper bell': 'Capsicum',
          'bell pepper': 'Capsicum',
          capsicum: 'Capsicum',
        }[detectedCrop.toLocaleLowerCase()] || detectedCrop
        setMarketCommodity(marketCrop)
      }

      setMarketData(null)
      setActiveFeature('')
      setFarmDataError('')
    } catch (error) {
      console.error('Crop diagnosis error:', error)
      setDiagnosisError(error instanceof Error ? error.message : 'Crop diagnosis failed. Please try again.')
    } finally {
      setIsAnalyzing(false)
    }
  }

  const speakAnalysis = async () => {
    if (!analysisMessage) return

    analysisSpeechModeRef.current = null

    if (language === 'te' || language === 'hi') {
      try {
        window.speechSynthesis?.cancel()
        if (analysisAudioRef.current) {
          analysisAudioRef.current.pause()
          analysisAudioRef.current.currentTime = 0
        }

        setIsSpeaking(false)
        setIsSpeechPaused(false)

        const formData = new FormData()
        formData.append(
          'text',
          analysisMessage.replace(/\r?\n/g, '. ')
        )

        const response = await fetch(`${CROP_AI_API_URL}/api/tts/${language === 'te' ? 'telugu' : 'hindi'}`, {
          method: 'POST',
          body: formData,
        })

        if (!response.ok) {
          const errorMessage = await response.text()
          throw new Error(errorMessage || 'Speech request failed')
        }

        const audioBlob = await response.blob()
        const audioUrl = URL.createObjectURL(audioBlob)
        const audio = new Audio(audioUrl)

        analysisAudioRef.current = audio
        analysisSpeechModeRef.current = 'audio'

        audio.onplay = () => {
          setIsSpeaking(true)
          setIsSpeechPaused(false)
        }

        audio.onpause = () => {
          if (!audio.ended) {
            setIsSpeaking(false)
            setIsSpeechPaused(true)
          }
        }

        audio.onended = () => {
          analysisSpeechModeRef.current = null
          setIsSpeaking(false)
          setIsSpeechPaused(false)
          URL.revokeObjectURL(audioUrl)
        }

        audio.onerror = () => {
          analysisSpeechModeRef.current = null
          setIsSpeaking(false)
          setIsSpeechPaused(false)
          URL.revokeObjectURL(audioUrl)
        }

        await audio.play()
      } catch (error) {
        console.error(`${language === 'te' ? 'Telugu' : 'Hindi'} TTS error:`, error)
        if (analysisAudioRef.current) {
          analysisAudioRef.current.pause()
          analysisAudioRef.current.currentTime = 0
          analysisAudioRef.current = null
        }
        setIsSpeaking(false)
        setIsSpeechPaused(false)

        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel()
          analysisSpeechModeRef.current = 'synthesis'
          const utterance = new SpeechSynthesisUtterance(
            analysisMessage.replace(/\r?\n/g, '. ')
          )
          utterance.lang = language === 'te' ? 'te-IN' : 'hi-IN'
          utterance.rate = language === 'hi' ? 0.86 : 0.9

          const fallbackVoice = window.speechSynthesis
            .getVoices()
            .find((voice) =>
              voice.lang.toLowerCase().startsWith(language === 'te' ? 'te' : 'hi')
            )
          if (fallbackVoice) utterance.voice = fallbackVoice

          utterance.onstart = () => setIsSpeaking(true)
          utterance.onend = () => {
            analysisSpeechModeRef.current = null
            setIsSpeaking(false)
            setIsSpeechPaused(false)
          }
          utterance.onerror = () => {
            analysisSpeechModeRef.current = null
            setIsSpeaking(false)
            setIsSpeechPaused(false)
          }
          window.speechSynthesis.speak(utterance)
        }
      }

      return
    }

    if (!('speechSynthesis' in window)) return

    window.speechSynthesis.cancel()
    setIsSpeaking(false)
    setIsSpeechPaused(false)

    const speechLanguages = {
      en: 'en-IN',
      hi: 'hi-IN',
    }

    const targetLanguage = speechLanguages[language] || 'en-IN'

    const startSpeech = () => {
      analysisSpeechModeRef.current = 'synthesis'
      const voices = window.speechSynthesis.getVoices()

      const matchingVoice =
        voices.find(
          (voice) =>
            voice.lang.toLowerCase() === targetLanguage.toLowerCase()
        ) ||
        voices.find(
          (voice) =>
            voice.lang
              .toLowerCase()
              .startsWith(targetLanguage.split('-')[0])
        )

      const utterance = new SpeechSynthesisUtterance(
        analysisMessage.replace(/\r?\n/g, '. ')
      )

      utterance.lang = targetLanguage
      utterance.voice = matchingVoice || null
      utterance.rate = language === 'hi' ? 0.86 : 0.9
      utterance.pitch = 1
      utterance.volume = 1

      utterance.onstart = () => {
        setIsSpeaking(true)
        setIsSpeechPaused(false)
      }

      utterance.onend = () => {
        analysisSpeechModeRef.current = null
        setIsSpeaking(false)
        setIsSpeechPaused(false)
      }

      utterance.onerror = () => {
        analysisSpeechModeRef.current = null
        setIsSpeaking(false)
        setIsSpeechPaused(false)
      }

      window.speechSynthesis.speak(utterance)
    }

    const voices = window.speechSynthesis.getVoices()

    if (voices.length > 0) {
      startSpeech()
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null
        startSpeech()
      }
    }
  }

  const pauseAnalysis = () => {
    if (analysisSpeechModeRef.current === 'audio') {
      const audio = analysisAudioRef.current

      if (audio && !audio.paused && !audio.ended) {
        audio.pause()
        setIsSpeaking(false)
        setIsSpeechPaused(true)
      }

      return
    }

    if (
      analysisSpeechModeRef.current === 'synthesis' &&
      'speechSynthesis' in window &&
      window.speechSynthesis.speaking
    ) {
      window.speechSynthesis.pause()
      setIsSpeaking(false)
      setIsSpeechPaused(true)
    }
  }

  const resumeAnalysis = () => {
    if (!isSpeechPaused) return

    if (analysisSpeechModeRef.current === 'audio') {
      const audio = analysisAudioRef.current

      if (audio && audio.paused && !audio.ended) {
        audio.play()
          .then(() => {
            setIsSpeaking(true)
            setIsSpeechPaused(false)
          })
          .catch((error) => {
            console.error('Analysis audio resume error:', error)
          })
      }

      return
    }

    if (
      analysisSpeechModeRef.current !== 'synthesis' ||
      !('speechSynthesis' in window)
    ) return

    const synth = window.speechSynthesis
    synth.resume()

    setTimeout(() => {
      synth.resume()
      setIsSpeaking(true)
      setIsSpeechPaused(false)
    }, 100)
  }

  const stopAnalysis = () => {
    const audio = analysisAudioRef.current
    if (audio) {
      audio.pause()
      audio.currentTime = 0
    }

    window.speechSynthesis?.cancel()
    analysisSpeechModeRef.current = null
    setIsSpeaking(false)
    setIsSpeechPaused(false)
  }

  const restartAnalysis = () => {
    if (!analysisMessage) return

    if (analysisSpeechModeRef.current === 'audio' && analysisAudioRef.current) {
      const audio = analysisAudioRef.current
      audio.pause()
      audio.currentTime = 0
      audio.play()
        .then(() => {
          setIsSpeaking(true)
          setIsSpeechPaused(false)
        })
        .catch((error) => {
          console.error('Analysis audio restart error:', error)
        })
      return
    }

    if (!('speechSynthesis' in window)) {
      speakAnalysis()
      return
    }

    window.speechSynthesis.cancel()
    analysisSpeechModeRef.current = null
    setIsSpeaking(false)
    setIsSpeechPaused(false)

    setTimeout(() => {
      speakAnalysis()
    }, 150)
  }

  const handleFileChange = (event) => {
    const file = event.target.files?.[0]

    if (file) {
      setSelectedFile(file)
      setSelectedImage(URL.createObjectURL(file))
      setDiagnosisError('')
      requestPhotoCrosscheck(file, language)
    } else {
      photoCrosscheckRef.current?.controller.abort()
      photoCrosscheckRef.current = null
      setPhotoCrosscheckStatus('idle')
    }
  }

  const handleLanguageChange = (event) => {
    const nextLanguage = event.target.value
    voiceRecognitionRef.current?.stop()
    voiceManualStopRef.current = true
    if (voiceMinimumTimerRef.current) {
      window.clearTimeout(voiceMinimumTimerRef.current)
    }
    setIsListening(false)
    setCanStopListening(false)
    setVoiceInputTarget(null)
    if (analysisAudioRef.current) {
      analysisAudioRef.current.pause()
      analysisAudioRef.current.currentTime = 0
    }
    window.speechSynthesis?.cancel()
    analysisSpeechModeRef.current = null
    setIsSpeaking(false)
    setIsSpeechPaused(false)
    setLanguage(nextLanguage)

    if (diagnosis && (problemText.trim() || selectedFile)) {
      setAnalysisMessage('')
      setTimeout(() => analyzeCrop(nextLanguage), 0)
    }
  }

  return (
    <div className="page">
      <header className="header">
        <div className="brand">
          <span className="brand-icon" aria-hidden="true">
            <Leaf size={26} strokeWidth={2.2} />
          </span>
          <h1 className="brand-name">{text.brandName}</h1>
        </div>

        <select
          className="language"
          value={language}
          aria-label="Language"
          onChange={handleLanguageChange}
        >
          <option value="en">English</option>
          <option value="te">{'\u0c24\u0c46\u0c32\u0c41\u0c17\u0c41'}</option>
          <option value="hi">{'\u0939\u093f\u0902\u0926\u0940'}</option>
        </select>
      </header>

      <section className="welcome">
        <h2>{text.heading}</h2>
        <p>{text.support}</p>
      </section>


      <section id="crop-health" className="crop-diagnosis">
        <div className="diagnosis-form">
          <label htmlFor="reported-crop" className="diagnosis-label">
            {analysisUi[language].cropInputLabel}
          </label>
          <input
            id="reported-crop"
            className="diagnosis-description crop-name-input"
            type="text"
            value={reportedCrop}
            onChange={(event) => setReportedCrop(event.target.value)}
            placeholder={analysisUi[language].cropInputPlaceholder}
          />
          <p className="diagnosis-help">{analysisUi[language].cropInputHelp}</p>

          <label htmlFor="reported-growth-stage" className="diagnosis-label">
            {analysisUi[language].growthStageInputLabel}
          </label>
          <input
            id="reported-growth-stage"
            className="diagnosis-description"
            type="text"
            value={reportedGrowthStage}
            onChange={(event) => setReportedGrowthStage(event.target.value)}
            placeholder={analysisUi[language].growthStagePlaceholder}
          />

          <label htmlFor="crop-description" className="diagnosis-label">
            {analysisUi[language].descriptionLabel}
          </label>
          <textarea
            id="crop-description"
            className="diagnosis-description"
            lang={{ en: 'en-IN', te: 'te-IN', hi: 'hi-IN' }[language]}
            placeholder={analysisUi[language].descriptionPlaceholder}
            value={problemText}
            onChange={(event) => {
              setProblemText(event.target.value)
              setDiagnosisError('')
            }}
            rows={4}
          />
          <p className="diagnosis-help">{analysisUi[language].descriptionHelp}</p>

          <label htmlFor="pesticide-question" className="diagnosis-label">
            {analysisUi[language].pesticideQuestionLabel}
          </label>
          <textarea
            id="pesticide-question"
            className="diagnosis-description"
            value={pesticideQuestion}
            onChange={(event) => {
              setPesticideQuestion(event.target.value)
              setDiagnosisError('')
            }}
            placeholder={analysisUi[language].pesticideQuestionPlaceholder}
            rows={2}
          />
          <div className="diagnosis-field-actions">
            <button
              type="button"
              className={`voice-control diagnosis-voice${isListening && voiceInputTarget === 'pesticide' ? ' listening' : ''}`}
              onClick={() => handleVoiceInput('pesticide')}
              disabled={isAnalyzing || (isListening && (!canStopListening || voiceInputTarget !== 'pesticide'))}
              aria-pressed={isListening && voiceInputTarget === 'pesticide'}
            >
              {isListening && voiceInputTarget === 'pesticide'
                ? <MicOff size={20} aria-hidden="true" />
                : <Mic size={20} aria-hidden="true" />}
              {isListening && voiceInputTarget === 'pesticide'
                ? analysisUi[language].voiceStop
                : analysisUi[language].voiceStart}
            </button>
          </div>

          <label htmlFor="recent-weather" className="diagnosis-label">
            {analysisUi[language].weatherInputLabel}
          </label>
          <textarea
            id="recent-weather"
            className="diagnosis-description"
            value={recentWeather}
            onChange={(event) => setRecentWeather(event.target.value)}
            placeholder={analysisUi[language].weatherPlaceholder}
            rows={2}
          />

          <label htmlFor="recent-sprays" className="diagnosis-label">
            {analysisUi[language].recentSpraysLabel}
          </label>
          <textarea
            id="recent-sprays"
            className="diagnosis-description"
            value={recentSprays}
            onChange={(event) => setRecentSprays(event.target.value)}
            placeholder={analysisUi[language].recentSpraysPlaceholder}
            rows={2}
          />

          <div className="diagnosis-actions">
            <button
              type="button"
              className={`voice-control diagnosis-voice${isListening && voiceInputTarget === 'symptoms' ? ' listening' : ''}`}
              onClick={() => handleVoiceInput('symptoms')}
              disabled={isAnalyzing || (isListening && (!canStopListening || voiceInputTarget !== 'symptoms'))}
              aria-pressed={isListening && voiceInputTarget === 'symptoms'}
            >
              {isListening && voiceInputTarget === 'symptoms'
                ? <MicOff size={22} aria-hidden="true" />
                : <Mic size={22} aria-hidden="true" />}
              {isListening && voiceInputTarget === 'symptoms'
                ? analysisUi[language].voiceStop
                : analysisUi[language].voiceStart}
            </button>
            <label htmlFor="crop-upload" className="voice-control diagnosis-photo">
              <Camera size={22} aria-hidden="true" />
              {analysisUi[language].addPhoto}
            </label>
            <input
              id="crop-upload"
              type="file"
              accept="image/*"
              className="visually-hidden"
              onChange={handleFileChange}
            />
          </div>
          <p className="diagnosis-help">{analysisUi[language].photoPesticideHelp}</p>

          {selectedImage && (
            <div className="crop-preview">
              <img src={selectedImage} alt={analysisUi[language].addPhoto} />
              <button
                type="button"
                className="remove-photo"
                onClick={() => {
                  photoCrosscheckRef.current?.controller.abort()
                  photoCrosscheckRef.current = null
                  setPhotoCrosscheckStatus('idle')
                  setSelectedFile(null)
                  setSelectedImage(null)
                }}
              >
                {analysisUi[language].removePhoto}
              </button>
            </div>
          )}
          {selectedFile && photoCrosscheckStatus === 'checking' && (
            <p className="diagnosis-help" role="status">
              {analysisUi[language].photoCrosscheckChecking}
            </p>
          )}

          {diagnosis && (
            <label htmlFor="diagnosis-outcome" className="diagnosis-label outcome-label">
              {analysisUi[language].outcomeLabel}
              <textarea
                id="diagnosis-outcome"
                className="diagnosis-description"
                value={outcomeText}
                onChange={(event) => setOutcomeText(event.target.value)}
                placeholder={analysisUi[language].outcomePlaceholder}
                rows={2}
              />
            </label>
          )}

          {diagnosisError && <p className="diagnosis-error" role="alert">{diagnosisError}</p>}

          <button
            type="button"
            className="analyze-button"
            onClick={() => analyzeCrop()}
            disabled={isAnalyzing}
          >
            {isAnalyzing ? analysisUi[language].analyzing : analysisUi[language].analyze}
          </button>
        </div>

        {diagnosis && (
          <div className="analysis-result" aria-live="polite">
            <div className="analysis-result-header">
              <div>
                <span className="analysis-kicker">{analysisUi[language].kicker}</span>
                <h3>{analysisUi[language].title}</h3>
              </div>
              <span className="analysis-status">{analysisUi[language].completed}</span>
            </div>

            <div className="analysis-voice-controls">
              <button
                type="button"
                className="voice-control listen"
                onClick={speakAnalysis}
                disabled={!analysisMessage || isSpeaking}
              >
                {analysisUi[language].listen}
              </button>
              <button type="button" className="voice-control" onClick={pauseAnalysis} disabled={!isSpeaking}>
                {analysisUi[language].pause}
              </button>
              <button type="button" className="voice-control" onClick={resumeAnalysis} disabled={isSpeaking || !analysisMessage}>
                {analysisUi[language].resume}
              </button>
              <button type="button" className="voice-control" onClick={restartAnalysis} disabled={!analysisMessage}>
                {analysisUi[language].restart}
              </button>
              <button type="button" className="voice-control" onClick={stopAnalysis} disabled={!isSpeaking}>
                {analysisUi[language].stop}
              </button>
            </div>

            <section className="symptom-summary">
              <div>
                <h4>{analysisUi[language].symptomSummary}</h4>
                <p>{diagnosis.symptom_summary}</p>
              </div>
              <span className={`severity-badge severity-${diagnosis.severity.toLowerCase()}`}>
                {analysisUi[language].severity}: {analysisUi[language].severityValues[diagnosis.severity] || diagnosis.severity}
              </span>
            </section>

            {diagnosis.photo_quality_notes?.length > 0 && (
              <section className="diagnosis-section">
                <h4>{analysisUi[language].photoQuality}</h4>
                <ul>
                  {diagnosis.photo_quality_notes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}
                </ul>
              </section>
            )}

            {selectedFile && diagnosisCrosscheckStatus === 'used' && (
              <p className="diagnosis-help" role="status">
                {analysisUi[language].photoCrosscheckUsed}
              </p>
            )}
            {selectedFile && diagnosisCrosscheckStatus === 'unavailable' && (
              <p className="diagnosis-help" role="status">
                {analysisUi[language].photoCrosscheckUnavailable}
              </p>
            )}

            {(diagnosis.crop || diagnosis.crop_identification_confidence || diagnosis.growth_stage) && (
              <div className="diagnosis-facts">
                {(diagnosis.crop || diagnosis.crop_identification_confidence) && (
                  <div className="analysis-info-row">
                    <span>{analysisUi[language].crop}</span>
                    <strong>{diagnosis.crop || analysisUi[language].cropNotIdentified}</strong>
                  </div>
                )}
                {diagnosis.crop_identification_confidence && (
                  <div className="analysis-info-row">
                    <span>{analysisUi[language].cropIdentificationConfidence}</span>
                    <strong>
                      {analysisUi[language].cropConfidenceValues[diagnosis.crop_identification_confidence]
                        || diagnosis.crop_identification_confidence}
                    </strong>
                  </div>
                )}
                {diagnosis.growth_stage && (
                  <div className="analysis-info-row">
                    <span>{analysisUi[language].growthStage}</span>
                    <strong>{diagnosis.growth_stage}</strong>
                  </div>
                )}
              </div>
            )}

            {diagnosis.confidence_notes?.length > 0 && (
              <section className="diagnosis-section">
                <h4>{analysisUi[language].confidenceNotes}</h4>
                <ul>
                  {diagnosis.confidence_notes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}
                </ul>
              </section>
            )}

            {diagnosis.needs_more_info && diagnosis.follow_up_question && (
              <div className="diagnosis-follow-up">
                <strong>{analysisUi[language].moreInfo}</strong>
                <p>{diagnosis.follow_up_question}</p>
              </div>
            )}

            <section className="diagnosis-section">
              <h4>{analysisUi[language].causes}</h4>
              {diagnosis.top_hypotheses?.length ? (
                <ol className="cause-list">
                  {diagnosis.top_hypotheses.map((cause, index) => (
                    <li className="cause-card" key={`${cause.name}-${index}`}>
                      <div className="cause-heading">
                        <span className="cause-number">{index + 1}</span>
                        <strong>{cause.name}</strong>
                        <span className={`confidence-badge confidence-${cause.confidence.toLowerCase()}`}>
                          {analysisUi[language].confidence}: {analysisUi[language].confidenceValues[cause.confidence] || cause.confidence}
                        </span>
                      </div>
                      <p><strong>{analysisUi[language].whyFits}: </strong>{cause.why_it_fits}</p>
                      <p className="cause-check">
                        <strong>{analysisUi[language].whatToCheck}: </strong>{cause.what_to_check}
                      </p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p>{analysisUi[language].noCauses}</p>
              )}
            </section>

            <section className="first-step">
              <h4>{analysisUi[language].firstStep}</h4>
              <ul>
                {diagnosis.cultural_actions?.map((action, index) => <li key={`${action}-${index}`}>{action}</li>)}
              </ul>
            </section>

            {diagnosis.label_verification_questions?.length > 0 && (
              <section className="diagnosis-section">
                <h4>{analysisUi[language].labelVerification}</h4>
                <ul>
                  {diagnosis.label_verification_questions.map((question, index) => <li key={`${question}-${index}`}>{question}</li>)}
                </ul>
              </section>
            )}

            <section className="pesticide-guidance">
              <h4>{analysisUi[language].pesticideGuidance}</h4>
              {diagnosis.pesticide_recommendations?.length > 0 && (
                <div className="pesticide-matches">
                  <h5>{analysisUi[language].officialMatches}</h5>
                  {diagnosis.pesticide_recommendations.map((recommendation) => (
                    <div
                      className="pesticide-match"
                      key={`${recommendation.crop}-${recommendation.target}-${recommendation.active_ingredient}-${recommendation.formulation}`}
                    >
                      {recommendation.tentative && (
                        <p>
                          <strong>{analysisUi[language].tentativeCandidate}: </strong>
                          {analysisUi[language].confidenceValues[recommendation.diagnosis_confidence]
                            || recommendation.diagnosis_confidence}
                        </p>
                      )}
                      {recommendation.preferred && (
                        <>
                          <p><strong>{analysisUi[language].preferredOption}</strong></p>
                          <p>{analysisUi[language].selectionReason}</p>
                        </>
                      )}
                      <p>
                        <strong>{analysisUi[language].crop}: </strong>
                        {recommendation.crop}
                      </p>
                      <p>
                        <strong>{analysisUi[language].activeIngredient}: </strong>
                        {recommendation.active_ingredient} {recommendation.formulation}
                      </p>
                      <p>
                        <strong>{analysisUi[language].matchedTarget}: </strong>
                        {recommendation.target}
                      </p>
                      {recommendation.pre_harvest_interval_days != null && (
                        <p>
                          <strong>{analysisUi[language].preHarvestInterval}: </strong>
                          {recommendation.pre_harvest_interval_days} {analysisUi[language].days}
                        </p>
                      )}
                      <p>
                        <a href={recommendation.source_url} target="_blank" rel="noopener noreferrer">
                          {recommendation.source_title}
                          {recommendation.source_page ? ` (${analysisUi[language].sourcePage} ${recommendation.source_page})` : ''}
                          {' '}({analysisUi[language].referenceDate}: {recommendation.source_as_of})
                        </a>
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <p>{diagnosis.pesticide_guidance}</p>
              <p className="pesticide-disclaimer">{analysisUi[language].symptomReductionTimeNote}</p>
              {diagnosis.pesticide_recommendations?.length > 0 && (
                <>
                  <p className="pesticide-disclaimer">{analysisUi[language].pesticideDisclaimer}</p>
                  <p className="pesticide-disclaimer">{analysisUi[language].stockNotConnected}</p>
                </>
              )}
              <p className="pesticide-disclaimer">{analysisUi[language].pesticideMarketNote}</p>
              <details className="pesticide-reference">
                <summary>{analysisUi[language].pesticideTypeHelpTitle}</summary>
                <p>{analysisUi[language].pesticideTypeHelp}</p>
              </details>
            </section>

            {diagnosis.escalate_to_ext_officer && (
              <section className="expert-notice">
                <h4>{analysisUi[language].consultExpert}</h4>
                {diagnosis.expert_reason && (
                  <p><strong>{analysisUi[language].expertReason}: </strong>{diagnosis.expert_reason}</p>
                )}
              </section>
            )}

            {diagnosis.safety_notes?.length > 0 && (
              <section className="diagnosis-section safety-notes">
                <h4>{analysisUi[language].safetyNotes}</h4>
                <ul>
                  {diagnosis.safety_notes.map((note, index) => <li key={`${note}-${index}`}>{note}</li>)}
                </ul>
              </section>
            )}
          </div>
        )}
      </section>
      <section className="cards" aria-label="Features">
        {text.cards.slice(1).map((card, index) => {
          const Icon = cardMeta[index + 1].icon

          return (
            <button type="button" className="card" key={card.title} onClick={() => { if (index === 0) loadWeather(); if (index === 1) loadMarket(); if (index === 2) setActiveFeature('chat') }}>
              <span
                className={`card-icon ${cardMeta[index + 1].className}`}
                aria-hidden="true"
              >
                <Icon size={26} strokeWidth={2.2} />
              </span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </button>
          )
        })}
      </section>

      {activeFeature === 'chat' && (
        <section className="chat-panel">
          <div className="chat-panel-header">
            <h3>{text.chat.title}</h3>
            <button type="button" onClick={() => setActiveFeature('')}>{text.chat.close}</button>
          </div>
          <iframe
            key={language}
            title="Farmer Chatbot"
            src={`https://agri-agent-chatbot-api.vercel.app/?lang=${language}`}
            className="chat-frame"
            allow="microphone; autoplay"
          />
        </section>
      )}

      {(farmDataLoading || farmDataError || weatherData || marketData) && (
        <section className="farm-data-panel">
          {farmDataLoading && <p className="farm-data-message">Loading...</p>}

          {farmDataError && <p className="farm-data-error">{farmDataError}</p>}

          {!farmDataLoading && activeFeature === 'weather' && weatherData && (
            <div>
              <h3>{text.weather.title} — {weatherData.location}</h3>
              <p>{text.weather.temperature}: {weatherData.temperature_c} °C</p>
              <p>{text.weather.humidity}: {weatherData.humidity_percent}%</p>
              <p>{text.weather.condition}: {weatherData.weather}</p>
              <p>{text.weather.wind}: {weatherData.wind_speed_mps} m/s</p>
              <p>{text.weather.rain}: {weatherData.rain_last_1h_mm} mm</p>
            </div>
          )}

          {!farmDataLoading && activeFeature === 'market' && marketData && (
            <div>
              <h3>{text.market.title} — {marketData.commodity} — {marketData.state}</h3>
              <p>{text.market.market}: {marketData.market}</p>
              <p>{text.market.average}: ₹{marketData.modal_price_average} / quintal</p>
              <p>{text.market.minimum}: ₹{marketData.modal_price_min} / quintal</p>
              <p>{text.market.maximum}: ₹{marketData.modal_price_max} / quintal</p>
              <p>{text.market.trend}: {marketData.trend}</p>
              <p>{text.market.latestDate}: {marketData.latest_arrival_date}</p>
              <p>{text.market.source}: {marketData.source}</p>
            </div>
          )}
        </section>
      )}
    </div>
  )
}

export default App



















































