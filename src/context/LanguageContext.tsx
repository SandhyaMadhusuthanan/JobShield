import React, { createContext, useContext, useState, useEffect } from "react";
import { ALL_WORLD_LANGUAGES, WorldLanguage } from "../data/worldLanguages";

export type LanguageCode = string;

export type LanguageInfo = WorldLanguage;

export const SUPPORTED_LANGUAGES: LanguageInfo[] = ALL_WORLD_LANGUAGES;

export interface DetectedLocation {
  city?: string;
  regionName?: string;
  stateCode?: string;
  country?: string;
  isAutoDetected: boolean;
  latitude?: number;
  longitude?: number;
}

// Translations dictionary
export const TRANSLATIONS: Record<LanguageCode, Record<string, string>> = {
  en: {
    appTitle: "JobShield",
    appSubtitle: "AI Employment Fraud Prevention & Verification Network",
    nationalHelpline: "National Cyber Helpline: 1930 (cybercrime.gov.in)",
    seekerTab: "Job Seeker Verification",
    campusTab: "Campus T&P Cell",
    directoryTab: "Verified Employers",
    communityTab: "Community Scam Feed",
    basicPhoneTab: "SMS & USSD Gateway",
    heroBadge: "The Trust Layer for the Employment Ecosystem",
    heroTitle: "Never Lose Money or Identity to a Fake Job Offer",
    heroDesc: "Submit any WhatsApp message, recruiter email, offer letter, or screenshot. JobShield analyzes the full recruitment trail, separates genuine companies from impersonators, and gives you a step-by-step verification path.",
    quickLookupTitle: "Quick Identifier Threat Lookup",
    quickLookupDesc: "Check any recruiter phone number, email domain, UPI handle, or company against the JobShield Threat Blacklist",
    quickLookupPlaceholder: "e.g. +91 98450 12891, tcs.careers.desk@gmail.com, tcs.com",
    quickScanBtn: "Quick Scan",
    ingestionTitle: "Recruitment Evidence Ingestion Studio",
    ingestionDesc: "Submit anything you received: Screenshot, WhatsApp message, email, offer letter, or recruiter details.",
    tabScreenshot: "Upload Screenshot / Offer Letter",
    tabMessage: "Paste Message / Email / Chat Log",
    tabDetails: "Recruiter & Company Details",
    dropzoneTitle: "Click to upload or drag & drop recruitment screenshot",
    dropzoneSubtitle: "WhatsApp chat screenshot, Telegram channel, LinkedIn DM, Offer Letter image, or Email headers",
    generateReportBtn: "Generate Recruitment Trust Report",
    scamCalcTitle: "30-Second Rapid Scam Risk Assessment",
    scamCalcDesc: "Answer 5 quick questions about any job offer or recruiter communication to calculate your immediate fraud risk.",
    zeroFeePolicy: "Zero Fee Policy: Legitimate employers NEVER demand money from candidates.",
    firDossierBtn: "Generate Police / 1930 FIR Draft",
    detectLocationBtn: "Detect Location",
    detectedLocationLabel: "Detected Location",
    bilingualMode: "Bilingual (Native + English)",
    nativeOnlyMode: "Native Language Only",
    englishOnlyMode: "English Only",
    switchLanguage: "Change Language / Region",
  },
  hi: {
    appTitle: "जॉबशील्ड (JobShield)",
    appSubtitle: "एआई भर्ती धोखाधड़ी रोकथाम एवं सत्यापन नेटवर्क",
    nationalHelpline: "राष्ट्रीय साइबर हेल्पलाइन: 1930 (cybercrime.gov.in)",
    seekerTab: "नौकरी सत्यापन (Job Seeker)",
    campusTab: "कॉलेज प्लेसमेंट सेल (Campus)",
    directoryTab: "सत्यापित कंपनियां (Verified Companies)",
    communityTab: "लाइव फ्रॉड रिपोर्ट (Scam Feed)",
    basicPhoneTab: "एसएमएस / यूएसएसडी गेटवे (SMS Verification)",
    heroBadge: "रोजगार पारिस्थितिकी तंत्र के लिए सुरक्षा कवच",
    heroTitle: "फर्जी नौकरी के ऑफर में कभी पैसे या पहचान न गंवाएं",
    heroDesc: "कोई भी व्हाट्सएप संदेश, ईमेल, ऑफर लेटर या स्क्रीनशॉट दर्ज करें। जॉबशील्ड असली कंपनियों और जालसाजों की तुरंत पहचान कर सुरक्षा रिपोर्ट देता है।",
    quickLookupTitle: "त्वरित भर्ती थ्रेट एवं फोन नंबर जांच",
    quickLookupDesc: "किसी भी रिक्रूटर फोन नंबर, ईमेल डोमेन, यूपीआई आईडी या कंपनी की तुरंत जांच करें",
    quickLookupPlaceholder: "उदा. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "त्वरित जांच (Quick Scan)",
    ingestionTitle: "भर्ती साक्ष्य सत्यापन स्टूडियो",
    ingestionDesc: "व्हाट्सएप चैट, ईमेल, ऑफर लेटर या रिक्रूटर विवरण यहां दर्ज करें।",
    tabScreenshot: "स्क्रीनशॉट / ऑफर लेटर अपलोड करें",
    tabMessage: "संदेश / ईमेल टेक्स्ट पेस्ट करें",
    tabDetails: "कंपनी एवं रिक्रूटर विवरण",
    dropzoneTitle: "स्क्रीनशॉट अपलोड करने के लिए क्लिक करें या ड्रैग करें",
    dropzoneSubtitle: "व्हाट्सएप स्क्रीनशॉट, टेलीग्राम चैनल, लिंक्डइन चैट, ऑफर लेटर",
    generateReportBtn: "एआई रिक्रूटमेंट ट्रस्ट रिपोर्ट तैयार करें",
    scamCalcTitle: "30-सेकंड त्वरित फ्रॉड रिस्क कैलकुलेटर",
    scamCalcDesc: "तुरंत धोखाधड़ी के जोखिम का आकलन करने के लिए 5 आसान सवालों के जवाब दें।",
    zeroFeePolicy: "शून्य शुल्क नियम: असली कंपनियां कभी भी उम्मीदवारों से पैसे नहीं मांगती हैं।",
    firDossierBtn: "पुलिस / 1930 साइबर कंप्लेंट ड्राफ्ट तैयार करें",
    detectLocationBtn: "स्थान का पता लगाएं",
    detectedLocationLabel: "पहचाना गया क्षेत्र",
    bilingualMode: "द्विभाषी (हिन्दी + English)",
    nativeOnlyMode: "केवल हिन्दी",
    englishOnlyMode: "Only English",
    switchLanguage: "भाषा एवं राज्य बदलें",
  },
  kn: {
    appTitle: "ಜಾಬ್‌ಶೀಲ್ಡ್ (JobShield)",
    appSubtitle: "ಕೃತಕ ಬುದ್ಧಿಮತ್ತೆ (AI) ಉದ್ಯೋಗ ವಂಚನೆ ತಡೆ ಮತ್ತು ಪರಿಶೀಲನಾ ಜಾಲ",
    nationalHelpline: "ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಸಹಾಯವಾಣಿ: 1930 (cybercrime.gov.in)",
    seekerTab: "ಉದ್ಯೋಗಾಕಾಂಕ್ಷಿ ಪರಿಶೀಲನೆ (Job Seeker)",
    campusTab: "ಕ್ಯಾಂಪಸ್ ಪ್ಲೇಸ್‌ಮೆಂಟ್ (Campus TPO)",
    directoryTab: "ಪರಿಶೀಲಿತ ಕಂಪನಿಗಳು (Verified Directory)",
    communityTab: "ವಂಚನೆ ವರದಿಗಳು (Scam Feed)",
    basicPhoneTab: "ಎಸ್ಎಂಎಸ್ ಪರಿಶೀಲನೆ (SMS Gateway)",
    heroBadge: "ಕರ್ನಾಟಕ ಹಾಗೂ ದೇಶದ ಉದ್ಯೋಗಾಕಾಂಕ್ಷಿಗಳಿಗೆ ನಂಬಿಕಸ್ಥ ರಕ್ಷಣೆ",
    heroTitle: "ನಕಲಿ ಉದ್ಯೋಗದ ಆಫರ್‌ಗಳಿಗೆ ಹಣ ಅಥವಾ ಗುರುತಿನ ದಾಖಲೆಗಳನ್ನು ಕಳೆದುಕೊಳ್ಳಬೇಡಿ",
    heroDesc: "ಯಾವುದೇ ವಾಟ್ಸಾಪ್ ಸಂದೇಶ, ಇಮೇಲ್, ಆಫರ್ ಲೆಟರ್ ಅಥವಾ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಸಲ್ಲಿಸಿ. ಜಾಬ್‌ಶೀಲ್ಡ್ ನೈಜ ಕಂಪನಿಗಳು ಮತ್ತು ವಂಚಕರನ್ನು ತಕ್ಷಣವೇ ಗುರುತಿಸಿ ಪರಿಹಾರ ನೀಡುತ್ತದೆ.",
    quickLookupTitle: "ತ್ವರಿತ ಫೋನ್ ನಂಬರ್ ಮತ್ತು ಇಮೇಲ್ ಪರಿಶೀಲನೆ",
    quickLookupDesc: "ಯಾವುದೇ ನೇಮಕಾತಿದಾರರ ಫೋನ್, ಇಮೇಲ್ ಡೊಮೇನ್, ಯುಪಿಐ ವಿಳಾಸವನ್ನು ಬ್ಲ್ಯಾಕ್‌ಲಿಸ್ಟ್‌ನಲ್ಲಿ ತಕ್ಷಣ ಪರಿಶೀಲಿಸಿ",
    quickLookupPlaceholder: "ಉದಾ. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "ತ್ವರಿತ ಪರಿಶೀಲನೆ (Quick Scan)",
    ingestionTitle: "ನೇಮಕಾತಿ ಸಾಕ್ಷ್ಯ ಪರಿಶೀಲನಾ ಸ್ಟುಡಿಯೋ",
    ingestionDesc: "ವಾಟ್ಸಾಪ್ ಸಂದೇಶ, ಆಫರ್ ಲೆಟರ್ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಅಥವಾ ಇಮೇಲ್ ವಿವರಗಳನ್ನು ಇಲ್ಲಿ ಸಲ್ಲಿಸಿ.",
    tabScreenshot: "ಸ್ಕ್ರೀನ್‌ಶಾಟ್ / ಆಫರ್ ಲೆಟರ್ ಅಪ್ಲೋಡ್ ಮಾಡಿ",
    tabMessage: "ಸಂದೇಶ / ಇಮೇಲ್ ಪಠ್ಯ ನಮೂದಿಸಿ",
    tabDetails: "ಕಂಪನಿ ಮತ್ತು ನೇಮಕಾತಿದಾರರ ವಿವರ",
    dropzoneTitle: "ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಅಪ್ಲೋಡ್ ಮಾಡಲು ಕ್ಲಿಕ್ ಮಾಡಿ ಅಥವಾ ಡ್ರ್ಯಾಗ್ ಮಾಡಿ",
    dropzoneSubtitle: "ವಾಟ್ಸಾಪ್ ಚಾಟ್ ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ಟೆಲಿಗ್ರಾಂ, ಆಫರ್ ಲೆಟರ್ ಚಿತ್ರ",
    generateReportBtn: "AI ನೇಮಕಾತಿ ಭದ್ರತಾ ವರದಿ ಪಡೆಯಿರಿ",
    scamCalcTitle: "30-ಸೆಕೆಂಡುಗಳ ತ್ವರಿತ ವಂಚನೆ ಅಪಾಯ ಪರೀಕ್ಷೆ",
    scamCalcDesc: "ನಿಮ್ಮ ಆಫರ್ ಅಸಲಿಯೋ ನಕಲಿಯೋ ತಿಳಿಯಲು 5 ಸರಳ ಪ್ರಶ್ನೆಗಳಿಗೆ ಉತ್ತರಿಸಿ.",
    zeroFeePolicy: "ಶೂನ್ಯ ಶುಲ್ಕ ನೀತಿ: ನೈಜ ಕಂಪನಿಗಳು ಅಭ್ಯರ್ಥಿಗಳಿಂದ ಯಾವುದೇ ಹಣ ಅಥವಾ ಠೇವಣಿ ಕೇಳುವುದಿಲ್ಲ.",
    firDossierBtn: "ಪೊಲೀಸ್ / 1930 ಸೈಬರ್ ದೂರು ದಾಖಲೆ (FIR Draft) ರಚಿಸಿ",
    detectLocationBtn: "ನನ್ನ ಸ್ಥಳ ಪತ್ತೆಹಚ್ಚಿ",
    detectedLocationLabel: "ಪತ್ತೆಯಾದ ಪ್ರಾಂತ್ಯ",
    bilingualMode: "ದ್ವಿಭಾಷಾ (ಕನ್ನಡ + English)",
    nativeOnlyMode: "ಕನ್ನಡ ಮಾತ್ರ",
    englishOnlyMode: "Only English",
    switchLanguage: "ಭಾಷೆ / ರಾಜ್ಯ ಬದಲಾಯಿಸಿ",
  },
  ta: {
    appTitle: "ஜாப்ஷீல்ட் (JobShield)",
    appSubtitle: "AI வேலைவாய்ப்பு மோசடி தடுப்பு மற்றும் சரிபார்ப்பு நெட்வொர்க்",
    nationalHelpline: "தேசிய சைபர் உதவி எண்: 1930 (cybercrime.gov.in)",
    seekerTab: "வேலை தேடுவோர் சரிபார்ப்பு (Job Seeker)",
    campusTab: "கல்லூரி வேலைவாய்ப்பு பிரிவு (Campus)",
    directoryTab: "சரிபார்க்கப்பட்ட நிறுவனங்கள் (Verified Companies)",
    communityTab: "மோசடி தகவல் ஊட்டம் (Scam Feed)",
    basicPhoneTab: "SMS & USSD சேவை (SMS Gateway)",
    heroBadge: "வேலைவாய்ப்பு பாதுகாப்பு மற்றும் நம்பகத்தன்மை தளம்",
    heroTitle: "போலி வேலை வாய்ப்புகளிடம் பணத்தையோ ஆவணங்களையோ இழக்காதீர்கள்",
    heroDesc: "வாட்ஸ்அப் செய்தி, மின்னஞ்சல், பணி நியமன கடிதம் அல்லது ஸ்கிரீன்ஷாட்டை உள்ளிடுங்கள். ஜாப்ஷீல்ட் போலி நபர்களை உடனே கண்டறியும்.",
    quickLookupTitle: "உடனடி தொலைபேசி & டொமைன் சரிபார்ப்பு",
    quickLookupDesc: "எந்தவொரு தொலைபேசி எண், UPI முகவரி அல்லது நிறுவனத்தை உடனே சரிபார்க்கவும்",
    quickLookupPlaceholder: "எ.கா. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "விரைவு சோதனை (Quick Scan)",
    ingestionTitle: "வேலைவாய்ப்பு ஆதார சரிபார்ப்பு அரங்கம்",
    ingestionDesc: "ஸ்கிரீன்ஷாட், வாட்ஸ்அப் செய்தி, மின்னஞ்சல் அல்லது நிறுவன விவரங்களை உள்ளிடவும்.",
    tabScreenshot: "ஸ்கிரீன்ஷாட் / பணி நியமன கடிதம் பதிவேற்றவும்",
    tabMessage: "செய்தி / மின்னஞ்சல் உரையை ஒட்டவும்",
    tabDetails: "நிறுவனம் & தொடர்பாளர் விவரங்கள்",
    dropzoneTitle: "ஸ்கிரீன்ஷாட்டை பதிவேற்ற கிளிக் செய்யவும் அல்லது இழுத்து விடவும்",
    dropzoneSubtitle: "வாட்ஸ்அப் சாட் ஸ்கிரீன்ஷாட், டெலிகிராம், பணி நியமன கடிதம்",
    generateReportBtn: "AI வேலைவாய்ப்பு நம்பகத்தன்மை அறிக்கை பெறுக",
    scamCalcTitle: "30 வினாடி விரைவு மோசடி மதிப்பீடு",
    scamCalcDesc: "மோசடி அபாயத்தைக் கணக்கிட 5 எளிய கேள்விகளுக்குப் பதிலளிக்கவும்.",
    zeroFeePolicy: "பூஜ்ஜிய கட்டணக் கொள்கை: உண்மையான நிறுவனங்கள் ஒருபோதும் பணம் கேட்பதில்லை.",
    firDossierBtn: "சைபர் கிரைம் / 1930 புகார் வரைவை உருவாக்கவும்",
    detectLocationBtn: "இருப்பிடத்தைக் கண்டறியவும்",
    detectedLocationLabel: "கண்டறியப்பட்ட பகுதி",
    bilingualMode: "இருமொழி (தமிழ் + English)",
    nativeOnlyMode: "தமிழ் மட்டும்",
    englishOnlyMode: "Only English",
    switchLanguage: "மொழி மாற்றவும்",
  },
  te: {
    appTitle: "జాబ్‌షీల్డ్ (JobShield)",
    appSubtitle: "AI ఉద్యోగ మోసాల నివారణ మరియు ధృవీకరణ నెట్‌వర్క్",
    nationalHelpline: "జాతీయ సైబర్ హెల్ప్‌లైన్: 1930 (cybercrime.gov.in)",
    seekerTab: "ఉద్యోగార్ధుల ధృవీకరణ (Job Seeker)",
    campusTab: "క్యాంపస్ ప్లేస్‌మెంట్ విభాగం (Campus)",
    directoryTab: "ధృవీకరించబడిన సంస్థలు (Verified Companies)",
    communityTab: "లైవ్ మోసాల సమాచారం (Scam Feed)",
    basicPhoneTab: "SMS & USSD సేవలు (SMS Gateway)",
    heroBadge: "ఉద్యోగార్థులకు రక్షణ కవచం",
    heroTitle: "నకిలీ ఉద్యోగ ఆఫర్ల వల్ల డబ్బు లేదా గుర్తింపు కార్డులను కోల్పోవద్దు",
    heroDesc: "ఏదైనా వాట్సాప్ సందేశం, ఈమెయిల్, ఆఫర్ లెటర్ లేదా స్క్రీన్‌షాట్ సమర్పించండి. జాబ్‌షీల్డ్ నిజమైన కంపెనీలు మరియు మోసగాళ్లను వెంటనే గుర్తిస్తుంది.",
    quickLookupTitle: "త్వరిత ఫోన్ నంబర్ మరియు ఈమెయిల్ తనిఖీ",
    quickLookupDesc: "ఏదైనా రిక్రూటర్ ఫోన్ నంబర్, ఈమెయిల్ డొమైన్ లేదా UPI వివరాలను వెంటనే ధృవీకరించండి",
    quickLookupPlaceholder: "ఉదా. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "త్వరిత తనిఖీ (Quick Scan)",
    ingestionTitle: "ఉద్యోగ సాక్ష్యాల విశ్లేషణ స్టూడియో",
    ingestionDesc: "వాట్సాప్ సందేశం, ఆఫర్ లెటర్ స్క్రీన్‌షాట్ లేదా ఈమెయిల్ వివరాలను ఇక్కడ సమర్పించండి.",
    tabScreenshot: "స్క్రీన్‌షాట్ / ఆఫర్ లెటర్ అప్‌లోడ్ చేయండి",
    tabMessage: "సందేశం / ఈమెయిల్ టెక్స్ట్‌ను పేస్ట్ చేయండి",
    tabDetails: "కంపెనీ మరియు రిక్రూటర్ వివరాలు",
    dropzoneTitle: "స్క్రీన్‌షాట్ అప్‌లోడ్ చేయడానికి క్లిక్ చేయండి లేదా డ్రాగ్ చేయండి",
    dropzoneSubtitle: "వాట్సాప్ చాట్ స్క్రీన్‌షాట్, టెలిగ్రామ్, ఆఫర్ లెటర్",
    generateReportBtn: "AI ఉద్యోగ భద్రతా నివేదికను పొందండి",
    scamCalcTitle: "30 సెకన్ల మోసం రిస్క్ కాలిక్యులేటర్",
    scamCalcDesc: "మోసం ప్రమాదాన్ని అంచనా వేయడానికి 5 సాధారణ ప్రశ్నలకు సమాధానం ఇవ్వండి.",
    zeroFeePolicy: "జీరో ఫీజు పాలసీ: నిజమైన కంపెనీలు ఎప్పుడూ అభ్యర్థుల నుండి డబ్బులు వసూలు చేయవు.",
    firDossierBtn: "పోలీస్ / 1930 సైబర్ ఫిర్యాదు డ్రాఫ్ట్ రూపొందించండి",
    detectLocationBtn: "స్థానాన్ని గుర్తించండి",
    detectedLocationLabel: "గుర్తించిన ప్రాంతం",
    bilingualMode: "ద్విభాష (తెలుగు + English)",
    nativeOnlyMode: "తెలుగు మాత్రమే",
    englishOnlyMode: "Only English",
    switchLanguage: "భాష మార్చండి",
  },
  mr: {
    appTitle: "जॉबशील्ड (JobShield)",
    appSubtitle: "AI रोजगार फसवणूक प्रतिबंध व पडताळणी नेटवर्क",
    nationalHelpline: "राष्ट्रीय सायबर हेल्पलाइन: 1930 (cybercrime.gov.in)",
    seekerTab: "नोकरी पडताळणी (Job Seeker)",
    campusTab: "कॅम्पस प्लेसमेंट सेल (Campus)",
    directoryTab: "प्रमाणित कंपन्या (Verified Companies)",
    communityTab: "लाईव्ह फ्रॉड अलर्ट (Scam Feed)",
    basicPhoneTab: "एसएमएस गेटवे (SMS Gateway)",
    heroBadge: "महाराष्ट्रातील व देशातील नोकरी शोधणाऱ्यांसाठी सुरक्षा कवच",
    heroTitle: "बनावट नोकरीच्या आमिषात पैसे किंवा ओळख गमावू नका",
    heroDesc: "कोणताही व्हॉट्सॲप मेसेज, ईमेल, ऑफर लेटर किंवा स्क्रीनशॉट सादर करा. जॉबशील्ड खऱ्या कंपन्या आणि फसवणूक करणाऱ्यांची तत्काळ ओळख पटवून देते.",
    quickLookupTitle: "त्वरित फोन नंबर आणि ईमेल पडताळणी",
    quickLookupDesc: "कोणताही फोन नंबर, ईमेल डोमेन किंवा यूपीआई आयडी त्वरित तपासा",
    quickLookupPlaceholder: "उदा. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "त्वरित स्कॅन (Quick Scan)",
    ingestionTitle: "भरती पुरावा पडताळणी स्टुडिओ",
    ingestionDesc: "स्क्रीनशॉट, व्हॉट्सॲप संदेश, ईमेल किंवा भरती तपशील येथे सबमिट करा.",
    tabScreenshot: "स्क्रीनशॉट / ऑफर लेटर अपलोड करा",
    tabMessage: "संदेश / ईमेल मजकूर पेस्ट करा",
    tabDetails: "कंपनी आणि रिक्रूटर तपशील",
    dropzoneTitle: "स्क्रीनशॉट अपलोड करण्यासाठी क्लिक करा किंवा ड्रॅग करा",
    dropzoneSubtitle: "व्हॉट्सॲप स्क्रीनशॉट, टेलिग्राम, ऑफर लेटर",
    generateReportBtn: "AI रिक्रूटमेंट ट्रस्ट रिपोर्ट तयार करा",
    scamCalcTitle: "30-सेकंद जलद फ्रॉड रिस्क कॅल्क्युलेटर",
    scamCalcDesc: "फसवणुकीचा धोका तपासण्यासाठी 5 सोप्या प्रश्नांची उत्तरे द्या.",
    zeroFeePolicy: "शून्य शुल्क धोरण: खऱ्या कंपन्या कधीही उमेदवारांकडून पैसे मागत नाहीत.",
    firDossierBtn: "सायबर क्राईम / 1930 तक्रार मसुदा तयार करा",
    detectLocationBtn: "स्थान शोधा",
    detectedLocationLabel: "ओळखलेला प्रदेश",
    bilingualMode: "द्विभाषिक (मराठी + English)",
    nativeOnlyMode: "फक्त मराठी",
    englishOnlyMode: "Only English",
    switchLanguage: "भाषा व राज्य बदला",
  },
  bn: {
    appTitle: "জবশিল্ড (JobShield)",
    appSubtitle: "AI চাকরি প্রতারণা প্রতিরোধ ও যাচাইকরণ নেটওয়ার্ক",
    nationalHelpline: "জাতীয় সাইবার হেল্পলাইন: 1930 (cybercrime.gov.in)",
    seekerTab: "চাকরি প্রার্থী যাচাইকরণ (Job Seeker)",
    campusTab: "ক্যাম্পাস প্লেসমেন্ট (Campus)",
    directoryTab: "যাচাইকৃত কোম্পানি (Verified Companies)",
    communityTab: "প্রতারণা রিপোর্ট (Scam Feed)",
    basicPhoneTab: "এসএমএস যাচাইকরণ (SMS Gateway)",
    heroBadge: "চাকরিপ্রার্থীদের জন্য নির্ভরযোগ্য সুরক্ষা স্তর",
    heroTitle: "ভুয়ো চাকরির অফারে টাকা বা পরিচয় নথি হারাবেন না",
    heroDesc: "হোয়াটসঅ্যাপ মেসেজ, ইমেল বা অফার লেটার আপলোড করুন। জবশিল্ড আসল কোম্পানি এবং প্রতারকদের সাথে সাথে চিহ্নিত করে।",
    quickLookupTitle: "দ্রুত ফোন নম্বর এবং ডোমেইন যাচাই",
    quickLookupDesc: "যেকোনো ফোন নম্বর, ইমেল বা ইউপিআই আইডি সাথে সাথে চেক করুন",
    quickLookupPlaceholder: "যেমন +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "দ্রুত স্ক্যান (Quick Scan)",
    ingestionTitle: "চাকরির প্রমাণপত্র যাচাইকরণ স্টুডিও",
    ingestionDesc: "হোয়াটসঅ্যাপ চ্যাট, অফার লেটার বা ইমেল তথ্য এখানে দিন।",
    tabScreenshot: "স্ক্রিনশট / অফার লেটার আপলোড করুন",
    tabMessage: "মেসেজ / ইমেল টেক্সট পেস্ট করুন",
    tabDetails: "কোম্পানি ও রিক্রুটার বিবরণ",
    dropzoneTitle: "স্ক্রিনশট আপলোড করতে ক্লিক বা ড্র্যাগ করুন",
    dropzoneSubtitle: "হোয়াটসঅ্যাপ চ্যাট, টেলিগ্রাম, অফার লেটার ছবি",
    generateReportBtn: "AI রিক্রুটমেন্ট ট্রাস্ট রিপোর্ট পান",
    scamCalcTitle: "৩০-সেকেন্ডের দ্রুত প্রতারণা ঝুঁকি মূল্যায়ন",
    scamCalcDesc: "প্রতারণার ঝুঁকি মূল্যায়ন করতে ৫টি সাধারণ প্রশ্নের উত্তর দিন।",
    zeroFeePolicy: "শূন্য ফি নীতি: আসল কোম্পানি কখনোই প্রার্থীদের কাছ থেকে ফি চায় না।",
    firDossierBtn: "সাইবার ক্রাইম / ১৯৩০ অভিযোগ ড্রাফট তৈরি করুন",
    detectLocationBtn: "অবস্থান সনাক্ত করুন",
    detectedLocationLabel: "সনাক্তকৃত অঞ্চল",
    bilingualMode: "দ্বিভাষিক (বাংলা + English)",
    nativeOnlyMode: "শুধু বাংলা",
    englishOnlyMode: "Only English",
    switchLanguage: "ভাষা পরিবর্তন করুন",
  },
  ml: {
    appTitle: "ജോബ്ഷീൽഡ് (JobShield)",
    appSubtitle: "AI തൊഴിൽ തട്ടിപ്പ് തടയലും പരിശോധനാ നെറ്റ്‌വർക്കും",
    nationalHelpline: "ദേശീയ സൈബർ ഹെൽപ്പ്‌ലൈൻ: 1930 (cybercrime.gov.in)",
    seekerTab: "തൊഴിലന്വേഷക പരിശോധന (Job Seeker)",
    campusTab: "ക്യാമ്പസ് പ്ലേസ്‌മെന്റ് (Campus)",
    directoryTab: "സ്ഥിരീകരിച്ച കമ്പനികൾ (Verified Directory)",
    communityTab: "തട്ടിപ്പ് ഫീഡ് (Scam Feed)",
    basicPhoneTab: "എസ്എംഎസ് ഗേറ്റ്‌വേ (SMS Gateway)",
    heroBadge: "തൊഴിലന്വേഷകർക്കുള്ള വിശ്വസനീയ സുരക്ഷാ കവചം",
    heroTitle: "വ്യാജ ജോലി വാഗ്ദാനങ്ങളിൽ പണമോ തിരിച്ചറിയൽ രേഖകളോ നഷ്ടപ്പെടുത്തരുത്",
    heroDesc: "ഏതെങ്കിലും വാട്ട്‌സ്ആപ്പ് സന്ദേശമോ ഇമെയിലോ ഓഫർ ലെറ്ററോ പരിശോധിക്കുക. വ്യാജ റിക്രൂട്ടർമാരെ ജോബ്ഷീൽഡ് കൃത്യമായി കണ്ടെത്തും.",
    quickLookupTitle: "ഫോൺ നമ്പറും ഇമെയിലും വേഗത്തിൽ പരിശോധിക്കുക",
    quickLookupDesc: "റിക്രൂട്ടർ ഫോൺ, ഇമെയിൽ ഡൊമെയ്ൻ അല്ലെങ്കിൽ യുപിഐ വിലാസം ഉടൻ പരിശോധിക്കുക",
    quickLookupPlaceholder: "ഉദാ. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "ദ്രുത പരിശോധന (Quick Scan)",
    ingestionTitle: "തൊഴിൽ തെളിവ് പരിശോധനാ സ്റ്റുഡിയോ",
    ingestionDesc: "സ്ക്രീൻഷോട്ട്, വാട്ട്‌സ്ആപ്പ് സന്ദേശം അല്ലെങ്കിൽ ഓഫർ ലെറ്റർ സമർപ്പിക്കുക.",
    tabScreenshot: "സ്ക്രീൻഷോട്ട് / ഓഫർ ലെറ്റർ അപ്‌ലോഡ് ചെയ്യുക",
    tabMessage: "സന്ദേശം / ഇമെയിൽ ഇവിടെ ഒട്ടിക്കുക",
    tabDetails: "കമ്പനി & റിക്രൂട്ടർ വിവരങ്ങൾ",
    dropzoneTitle: "സ്ക്രീൻഷോട്ട് അപ്‌ലോഡ് ചെയ്യാൻ ക്ലിക്ക് ചെയ്യുക",
    dropzoneSubtitle: "വാട്ട്‌സ്ആപ്പ് ചാറ്റ്, ടെലിഗ്രാം, ഓഫർ ലെറ്റർ ചിത്രം",
    generateReportBtn: "AI തൊഴിൽ സുരക്ഷാ റിപ്പോർട്ട് നേടുക",
    scamCalcTitle: "30-സെക്കൻഡ് ദ്രുത തട്ടിപ്പ് റിസ്ക് കാൽക്കുലേറ്റർ",
    scamCalcDesc: "തട്ടിപ്പ് സാധ്യത അറിയാൻ 5 ലളിതമായ ചോദ്യങ്ങൾക്ക് ഉത്തരം നൽകുക.",
    zeroFeePolicy: "സീറോ ഫീസ് നയം: യഥാർത്ഥ കമ്പനികൾ ഒരിക്കലും പണം ആവശ്യപ്പെടാറില്ല.",
    firDossierBtn: "പോലീസ് / 1930 സൈബർ പരാതി ഡ്രാഫ്റ്റ് സൃഷ്ടിക്കുക",
    detectLocationBtn: "ലൊക്കേഷൻ കണ്ടെത്തുക",
    detectedLocationLabel: "തിരിച്ചറിഞ്ഞ പ്രദേശം",
    bilingualMode: "ദ്വിഭാഷ (മലയാളം + English)",
    nativeOnlyMode: "മലയാളം മാത്രം",
    englishOnlyMode: "Only English",
    switchLanguage: "ഭാഷ മാറ്റുക",
  },
  gu: {
    appTitle: "જોબશીલ્ડ (JobShield)",
    appSubtitle: "AI રોજગાર છેતરપિંડી નિવારણ અને ચકાસણી નેટવર્ક",
    nationalHelpline: "રાષ્ટ્રીય સાયબર હેલ્પલાઇન: 1930 (cybercrime.gov.in)",
    seekerTab: "નોકરી શોધનાર ચકાસણી (Job Seeker)",
    campusTab: "કેમ્પસ પ્લેસમેન્ટ (Campus)",
    directoryTab: "ચકાસાયેલ કંપનીઓ (Verified Companies)",
    communityTab: "છેતરપિંડી ફીડ (Scam Feed)",
    basicPhoneTab: "SMS ગેટવે (SMS Gateway)",
    heroBadge: "નોકરી શોધનારાઓ માટે સુરક્ષા કવચ",
    heroTitle: "નકલી નોકરીની ઓફરમાં પૈસા કે ઓળખ દસ્તાવેજો ગુમાવશો નહીં",
    heroDesc: "કોઈપણ વોટ્સએપ મેસેજ, ઈમેલ કે ઓફર લેટર અપલોડ કરો. જોબશીલ્ડ સાચી કંપનીઓ અને છેતરપિંડી કરનારાઓને ઓળખવામાં મદદ કરશે.",
    quickLookupTitle: "ઝડપી ફોન નંબર અને ઈમેલ ચકાસણી",
    quickLookupDesc: "કોઈપણ ફોન નંબર, ઈમેલ ડોમેન અથવા UPI આઈડી તાત્કાલિક તપાસો",
    quickLookupPlaceholder: "દા.ત. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "ઝડપી સ્કેન (Quick Scan)",
    ingestionTitle: "ભરતી પુરાવા ચકાસણી સ્ટુડિયો",
    ingestionDesc: "વોટ્સએપ મેસેજ, ઈમેલ અથવા ઓફર લેટર અહીં સબમિટ કરો.",
    tabScreenshot: "સ્ક્રીનશોટ / ઓફર લેટર અપલોડ કરો",
    tabMessage: "મેસેજ / ઈમેલ લખાણ પેસ્ટ કરો",
    tabDetails: "કંપની અને રિક્રુટર વિગતો",
    dropzoneTitle: "સ્ક્રીનશોટ અપલોડ કરવા ક્લિક કરો અથવા ખેંચો",
    dropzoneSubtitle: "વોટ્સએપ સ્ક્રીનશોટ, ટેલિગ્રામ, ઓફર લેટર",
    generateReportBtn: "AI ભરતી ટ્રસ્ટ રિપોર્ટ મેળવો",
    scamCalcTitle: "30-સેકન્ડ ઝડપી છેતરપિંડી રિસ્ક કેલ્ક્યુલેટર",
    scamCalcDesc: "છેતરપિંડીના જોખમનું મૂલ્યાંકન કરવા માટે 5 સરળ પ્રશ્નોના જવાબ આપો.",
    zeroFeePolicy: "ઝીરો ફી પોલિસી: અસલી કંપનીઓ ક્યારેય ઉમેદવારો પાસેથી પૈસા માંગતી નથી.",
    firDossierBtn: "સાયબર ક્રાઈમ / 1930 ફરિયાદ ડ્રાફ્ટ બનાવો",
    detectLocationBtn: "સ્થાન શોધો",
    detectedLocationLabel: "શોધાયેલ પ્રદેશ",
    bilingualMode: "દ્વિભાષી (ગુજરાતી + English)",
    nativeOnlyMode: "માત્ર ગુજરાતી",
    englishOnlyMode: "Only English",
    switchLanguage: "ભાષા બદલો",
  },
  pa: {
    appTitle: "ਜੌਬਸ਼ੀਲਡ (JobShield)",
    appSubtitle: "AI ਰੁਜ਼ਗਾਰ ਧੋਖਾਧੜੀ ਰੋਕਥਾਮ ਅਤੇ ਤਸਦੀਕ ਨੈੱਟਵਰਕ",
    nationalHelpline: "ਰਾਸ਼ਟਰੀ ਸਾਈਬਰ ਹੈਲਪਲਾਈਨ: 1930 (cybercrime.gov.in)",
    seekerTab: "ਨੌਕਰੀ ਭਾਲੂ ਤਸਦੀਕ (Job Seeker)",
    campusTab: "ਕਾਲਜ ਪਲੇਸਮੈਂਟ (Campus)",
    directoryTab: "ਤਸਦੀਕਸ਼ੁਦਾ ਕੰਪਨੀਆਂ (Verified Companies)",
    communityTab: "ਧੋਖਾਧੜੀ ਫੀਡ (Scam Feed)",
    basicPhoneTab: "SMS ਗੇਟਵੇ (SMS Gateway)",
    heroBadge: "ਨੌਕਰੀ ਲੱਭਣ ਵਾਲਿਆਂ ਲਈ ਭਰੋਸੇਯੋਗ ਸੁਰੱਖਿਆ ਕਵਚ",
    heroTitle: "ਨਕਲੀ ਨੌਕਰੀ ਦੇ ਆਫਰ ਵਿੱਚ ਪੈਸੇ ਜਾਂ ਪਛਾਣ ਦਸਤਾਵੇਜ਼ ਨਾ ਗਵਾਓ",
    heroDesc: "ਕੋਈ ਵੀ ਵਟਸਐਪ ਸੁਨੇਹਾ, ਈਮੇਲ ਜਾਂ ਆਫਰ ਲੈਟਰ ਜਮ੍ਹਾਂ ਕਰੋ। ਜੌਬਸ਼ੀਲਡ ਅਸਲ ਕੰਪਨੀਆਂ ਅਤੇ ਧੋਖੇਬਾਜ਼ਾਂ ਦੀ ਤੁਰੰਤ ਪਛਾਣ ਕਰਦਾ ਹੈ।",
    quickLookupTitle: "ਤੁਰੰਤ ਫੋਨ ਨੰਬਰ ਅਤੇ ਈਮੇਲ ਜਾਂਚ",
    quickLookupDesc: "ਕਿਸੇ ਵੀ ਰਿਕਰੂਟਰ ਫੋਨ, ਈਮੇਲ ਜਾਂ UPI ਆਈਡੀ ਦੀ ਤੁਰੰਤ ਜਾਂਚ ਕਰੋ",
    quickLookupPlaceholder: "ਉਦਾ. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "ਤੁਰੰਤ ਜਾਂਚ (Quick Scan)",
    ingestionTitle: "ਭਰਤੀ ਸਬੂਤ ਤਸਦੀਕ ਸਟੂਡੀਓ",
    ingestionDesc: "ਸਕ੍ਰੀਨਸ਼ਾਟ, ਸੁਨੇਹਾ ਜਾਂ ਆਫਰ ਲੈਟਰ ਦੇ ਵੇਰਵੇ ਇੱਥੇ ਦਰਜ ਕਰੋ।",
    tabScreenshot: "ਸਕ੍ਰੀਨਸ਼ਾਟ / ਆਫਰ ਲੈਟਰ ਅਪਲੋਡ ਕਰੋ",
    tabMessage: "ਸੁਨੇਹਾ / ਈਮੇਲ ਟੈਕਸਟ ਪੇਸਟ ਕਰੋ",
    tabDetails: "ਕੰਪਨੀ ਅਤੇ ਭਰਤੀ ਕਰਤਾ ਵੇਰਵੇ",
    dropzoneTitle: "ਸਕ੍ਰੀਨਸ਼ਾਟ ਅਪਲੋਡ ਕਰਨ ਲਈ ਕਲਿੱਕ ਜਾਂ ਡਰੈਗ ਕਰੋ",
    dropzoneSubtitle: "ਵਟਸਐਪ ਚੈਟ, ਟੈਲੀਗ੍ਰਾਮ, ਆਫਰ ਲੈਟਰ ਤਸਵੀਰ",
    generateReportBtn: "AI ਭਰਤੀ ਟਰੱਸਟ ਰਿਪੋਰਟ ਤਿਆਰ ਕਰੋ",
    scamCalcTitle: "30-ਸਕਿੰਟ ਤੇਜ਼ ਘਪਲਾ ਜੋਖਮ ਮੁਲਾਂਕਣ",
    scamCalcDesc: "ਜੋਖਮ ਜਾਣਨ ਲਈ 5 ਆਸਾਨ ਸਵਾਲਾਂ ਦੇ ਜਵਾਬ ਦਿਓ।",
    zeroFeePolicy: "ਜ਼ੀਰੋ ਫੀਸ ਨੀਤੀ: ਅਸਲ ਕੰਪਨੀਆਂ ਕਦੇ ਵੀ ਉਮੀਦਵਾਰਾਂ ਤੋਂ ਫੀਸ ਨਹੀਂ ਮੰਗਦੀਆਂ।",
    firDossierBtn: "ਸਾਈਬਰ ਕ੍ਰਾਈਮ / 1930 ਸ਼ਿਕਾਇਤ ਡਰਾਫਟ ਬਣਾਓ",
    detectLocationBtn: "ਟਿਕਾਣਾ ਲੱਭੋ",
    detectedLocationLabel: "ਪਛਾਣਿਆ ਖੇਤਰ",
    bilingualMode: "ਦੋਭਾਸ਼ੀ (ਪੰਜਾਬੀ + English)",
    nativeOnlyMode: "ਸਿਰਫ਼ ਪੰਜਾਬੀ",
    englishOnlyMode: "Only English",
    switchLanguage: "ਭਾਸ਼ਾ ਬਦਲੋ",
  },
  or: {
    appTitle: "ଜବ୍‌ଶିଲ୍ଡ (JobShield)",
    appSubtitle: "AI ଚାକିରି ପ୍ରତାରଣା ନିବାରଣ ଏବଂ ଯାଞ୍ଚ ନେଟୱାର୍କ",
    nationalHelpline: "ଜାତୀୟ ସାଇବର ହେଲ୍ପଲାଇନ୍: 1930 (cybercrime.gov.in)",
    seekerTab: "ଚାକିରି ପ୍ରାର୍ଥୀ ଯାଞ୍ଚ (Job Seeker)",
    campusTab: "କ୍ୟାମ୍ପସ ପ୍ଲେସମେଣ୍ଟ (Campus)",
    directoryTab: "ଯାଞ୍ଚ ହୋଇଥିବା କମ୍ପାନୀ (Verified Companies)",
    communityTab: "ପ୍ରତାରଣା ଫିଡ୍ (Scam Feed)",
    basicPhoneTab: "SMS ଗେଟୱେ (SMS Gateway)",
    heroBadge: "ନିଯୁକ୍ତି ସୁରକ୍ଷା କବଚ",
    heroTitle: "ନକଲି ଚାକିରି ଅଫରରେ ଟଙ୍କା କିମ୍ବା ପରିଚୟ ପତ୍ର ହରାନ୍ତୁ ନାହିଁ",
    heroDesc: "ହ୍ୱାଟ୍ସଆପ୍ ମେସେଜ୍, ଇମେଲ୍ ବା ଅଫର ଲେଟର ଯାଞ୍ଚ କରନ୍ତୁ। ଜବ୍‌ଶିଲ୍ଡ ଅସଲି କମ୍ପାନୀ ଓ ଠକଙ୍କୁ ଚିହ୍ନଟ କରେ।",
    quickLookupTitle: "ତୁରନ୍ତ ଫୋନ୍ ନମ୍ବର ଏବଂ ଡୋମେନ୍ ଯାଞ୍ଚ",
    quickLookupDesc: "ଯେକୌଣସି ଫୋନ୍ ନମ୍ବର କିମ୍ବା ଇମେଲ୍ ଯାଞ୍ଚ କରନ୍ତୁ",
    quickLookupPlaceholder: "ଯଥା: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "ତୁରନ୍ତ ଯାଞ୍ଚ (Quick Scan)",
    ingestionTitle: "ଚାକିରି ପ୍ରମାଣପତ୍ର ଯାଞ୍ଚ ଷ୍ଟୁଡିଓ",
    ingestionDesc: "ସ୍କ୍ରିନସଟ୍, ମେସେଜ୍ ବା ଅଫର ଲେଟର ବିବରଣୀ ପ୍ରଦାନ କରନ୍ତୁ।",
    tabScreenshot: "ସ୍କ୍ରିନସଟ୍ / ଅଫର ଲେଟର ଅପଲୋଡ୍ କରନ୍ତୁ",
    tabMessage: "ମେସେଜ୍ / ଇମେଲ୍ ଟେକ୍ସଟ୍ ପେଷ୍ଟ କରନ୍ତୁ",
    tabDetails: "କମ୍ପାନୀ ଓ ରିକ୍ରୁଟର ବିବରଣୀ",
    dropzoneTitle: "ସ୍କ୍ରିନସଟ୍ ଅପଲୋଡ୍ କରିବାକୁ କ୍ଲିକ୍ କରନ୍ତୁ",
    dropzoneSubtitle: "ହ୍ୱାଟ୍ସଆପ୍ ଚାଟ୍, ଟେଲିଗ୍ରାମ, ଅଫର ଲେଟର ଛବି",
    generateReportBtn: "AI ନିଯୁକ୍ତି ଟ୍ରଷ୍ଟ ରିପୋର୍ଟ ପାଆନ୍ତୁ",
    scamCalcTitle: "୩୦ ସେକେଣ୍ଡ ଠକେଇ ବିପଦ ମୂଲ୍ୟାଙ୍କନ",
    scamCalcDesc: "ଠକେଇ ବିପଦ ଆକଳନ ପାଇଁ ୫ଟି ପ୍ରଶ୍ନର ଉତ୍ତର ଦିଅନ୍ତୁ।",
    zeroFeePolicy: "ଶୂନ୍ୟ ଶୁଳ୍କ ନୀତି: ପ୍ରକୃତ କମ୍ପାନୀ କେବେ ବି ପ୍ରାର୍ଥୀଙ୍କଠାରୁ ଟଙ୍କା ନିଅନ୍ତି ନାହିଁ।",
    firDossierBtn: "ସାଇବର ଅଭିଯୋଗ ଡ୍ରାଫ୍ଟ ତିଆରି କରନ୍ତୁ",
    detectLocationBtn: "ଅବସ୍ଥାନ ଖୋଜନ୍ତୁ",
    detectedLocationLabel: "ଚିହ୍ନଟ ଅଞ୍ଚଳ",
    bilingualMode: "ଦ୍ୱିଭାଷୀ (ଓଡ଼ିଆ + English)",
    nativeOnlyMode: "କେବଳ ଓଡ଼ିଆ",
    englishOnlyMode: "Only English",
    switchLanguage: "ଭାଷା ବଦଳାନ୍ତୁ",
  },
  as: {
    appTitle: "জবশ্বিল্ড (JobShield)",
    appSubtitle: "AI নিযুক্তি প্ৰতাৰণা প্ৰতিৰোধ আৰু সত্যাপন নেটৱৰ্ক",
    nationalHelpline: "ৰাষ্ট্ৰীয় চাইবাৰ হেল্পলাইন: 1930 (cybercrime.gov.in)",
    seekerTab: "চাকৰি প্ৰাৰ্থী সত্যাপন (Job Seeker)",
    campusTab: "ক্যাম্পাছ প্লেচমেণ্ট (Campus)",
    directoryTab: "সত্যাপন কৰা প্ৰতিষ্ঠান (Verified Companies)",
    communityTab: "প্ৰতাৰণা সতৰ্কতা (Scam Feed)",
    basicPhoneTab: "SMS সেৱা (SMS Gateway)",
    heroBadge: "চাকৰি প্ৰাৰ্থীৰ বিশ্বাসযোগ্য সুৰক্ষা কৱচ",
    heroTitle: "ভুৱা চাকৰি অফাৰত পইচা বা পৰিচয় নথি নেহেৰুৱাব",
    heroDesc: "হোৱাটছএপ মেছেজ, ইমেইল বা অফাৰ লেটাৰ পৰীক্ষা কৰক। জবশ্বিল্ডে ভুৱা নিযুক্তি কাৰীক চিনাক্ত কৰে।",
    quickLookupTitle: "দ্ৰুত ফোন নম্বৰ আৰু ডমেইন সত্যাপন",
    quickLookupDesc: "যিকোনো ফোন নম্বৰ বা ইমেইল তৎক্ষণাৎ পৰীক্ষা কৰক",
    quickLookupPlaceholder: "যেনে +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "দ্ৰুত স্কেন (Quick Scan)",
    ingestionTitle: "নিযুক্তি প্ৰমাণ সত্যাপন ষ্টুডিঅ'",
    ingestionDesc: "স্ক্ৰীণশ্বট, মেছেজ বা অফাৰ লেটাৰ দাখিল কৰক।",
    tabScreenshot: "স্ক্ৰীণশ্বট / অফাৰ লেটাৰ আপলোড কৰক",
    tabMessage: "মেছেজ / ইমেইল পেষ্ট কৰক",
    tabDetails: "প্ৰতিষ্ঠান আৰু নিযুক্তি কাৰীৰ তথ্য",
    dropzoneTitle: "স্ক্ৰীণশ্বট আপলোড কৰিবলৈ ক্লিক কৰক",
    dropzoneSubtitle: "হোৱাটছএপ চ্যাট, টেলিগ্ৰাম, অফাৰ লেটাৰ ছবি",
    generateReportBtn: "AI নিযুক্তি ট্ৰাষ্ট ৰিপোৰ্ট প্ৰস্তুত কৰক",
    scamCalcTitle: "৩০-ছেকেণ্ডৰ প্ৰতাৰণা আশংকা মূল্যাংকন",
    scamCalcDesc: "আশংকা পৰীক্ষা কৰিবলৈ ৫টা প্ৰশ্নৰ উত্তৰ দিয়ক।",
    zeroFeePolicy: "শূন্য মাছুল নীতি: আচল কোম্পানীয়ে প্ৰাৰ্থীৰ পৰা কেতিয়াও পইচা নিবিচাৰে।",
    firDossierBtn: "চাইবাৰ অভিযোগ ড্ৰাফ্ট প্ৰস্তুত কৰক",
    detectLocationBtn: "স্থান চিনাক্ত কৰক",
    detectedLocationLabel: "চিনাক্ত অঞ্চল",
    bilingualMode: "দ্বিভাষিক (অসমীয়া + English)",
    nativeOnlyMode: "কেৱল অসমীয়া",
    englishOnlyMode: "Only English",
    switchLanguage: "ভাষা সলনি কৰক",
  },
  ur: {
    appTitle: "جاب شیلڈ (JobShield)",
    appSubtitle: "اے آئی ملازمت کے دھوکے کی روک تھام اور تصدیقی نیٹ ورک",
    nationalHelpline: "قومی سائبر ہیلپ لائن: 1930 (cybercrime.gov.in)",
    seekerTab: "ملازمت کے متلاشی افراد کی تصدیق (Job Seeker)",
    campusTab: "کیمپس پلیسمنٹ (Campus)",
    directoryTab: "تصدیق شدہ کمپنیاں (Verified Companies)",
    communityTab: "اسکیم الرٹس (Scam Feed)",
    basicPhoneTab: "ایس ایم ایس گیٹ وے (SMS Gateway)",
    heroBadge: "ملازمت کے متلاشیوں کے لیے حفاظتی ڈھال",
    heroTitle: "جعلی نوکری کی پیشکش میں کبھی رقم یا شناختی دستاویزات نہ کھوئیں",
    heroDesc: "کوئی بھی واٹس ایپ میسج، ای میل یا آفر لیٹر اپ لوڈ کریں۔ جاب شیلڈ فوری طور پر اصلی اور جعلی کی شناخت کرتی ہے۔",
    quickLookupTitle: "فوری فون نمبر اور ای میل چیک",
    quickLookupDesc: "کسی بھی بھرتی کنندہ کے فون یا ای میل ڈومین کی فوری جانچ کریں",
    quickLookupPlaceholder: "مثال +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "فوری اسکین (Quick Scan)",
    ingestionTitle: "بھرتی کے ثبوت کی تصدیق اسٹوڈیو",
    ingestionDesc: "اسکرین شاٹ، میسج یا آفر لیٹر کی تفصیلات یہاں درج کریں۔",
    tabScreenshot: "اسکرین شاٹ / آفر لیٹر اپ لوڈ کریں",
    tabMessage: "میسج / ای میل کا متن چسپاں کریں",
    tabDetails: "کمپنی اور بھرتی کنندہ کی تفصیلات",
    dropzoneTitle: "اسکرین شاٹ اپ لوڈ کرنے کے لیے کلک کریں",
    dropzoneSubtitle: "واٹس ایپ چیٹ، ٹیلیگرام، آفر لیٹر تصویر",
    generateReportBtn: "اے آئی بھرتی ٹرسٹ رپورٹ بنائیں",
    scamCalcTitle: "30 سیکنڈ فراڈ رسک کیلکولیٹر",
    scamCalcDesc: "دھوکے کا خطرہ جانچنے کے لیے 5 آسان سوالات کے جوابات دیں۔",
    zeroFeePolicy: "زیرو فیس پالیسی: اصلی کمپنیاں کبھی بھی امیدواروں سے رقم نہیں مانگتیں۔",
    firDossierBtn: "سائبر کرائم شکایت ڈرافٹ بنائیں",
    detectLocationBtn: "مقام معلوم کریں",
    detectedLocationLabel: "شناخت شدہ خطہ",
    bilingualMode: "دو لسانی (اردو + English)",
    nativeOnlyMode: "صرف اردو",
    englishOnlyMode: "Only English",
    switchLanguage: "زبان تبدیل کریں",
  },
  sa: {
    appTitle: "जॉबशील्ड (JobShield)",
    appSubtitle: "एआई उद्योग वञ्चना निवारण एवं प्रमाणीकरण तन्त्रम्",
    nationalHelpline: "राष्ट्रिय साइबर हेल्पलाइन: 1930 (cybercrime.gov.in)",
    seekerTab: "उद्योगान्वेषक प्रमाणीकरणम् (Job Seeker)",
    campusTab: "परिसर नियुक्ति कक्षः (Campus)",
    directoryTab: "प्रमाणीकृताः संस्थाः (Verified Companies)",
    communityTab: "वञ्चना सूचिका (Scam Feed)",
    basicPhoneTab: "एसएमएस सेवा (SMS Gateway)",
    heroBadge: "उद्योगार्थिनां रक्षककवचम्",
    heroTitle: "मिथ्योद्योगावसरेषु धनं वा परिचयं मा नाशयन्तु",
    heroDesc: "किमपि सन्देशं, ईमेलं, नियुक्तिपत्रं वा प्रेषयन्तु। जॉबशील्ड तत्क्षणं सत्यं वञ्चकं च परीक्षते।",
    quickLookupTitle: "शीघ्र दूरभाष ईमेल अन्वेषणम्",
    quickLookupDesc: "कस्यापि दूरभाषसङ्ख्यायाः ईमेलस्य वा शीघ्रं परीक्षणं कुर्वन्तु",
    quickLookupPlaceholder: "यथा +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "शीघ्र परीक्षणम् (Quick Scan)",
    ingestionTitle: "उद्योग साक्ष्य परीक्षण पीठम्",
    ingestionDesc: "चित्रं, सन्देशं, नियुक्तिपत्रविवरणं वा अत्र योजयन्तु।",
    tabScreenshot: "चित्रं / नियुक्तिपत्रं उपारोपयन्तु",
    tabMessage: "सन्देशं / ईमेलपाठं स्थापयन्तु",
    tabDetails: "संस्था एवं नियोजकविवरणम्",
    dropzoneTitle: "चित्रोपारोपणाय क्लिक् कुर्वन्तु",
    dropzoneSubtitle: "वाट्सएप, टेलीग्राम, नियुक्तिपत्रचित्रम्",
    generateReportBtn: "एआई विश्वासपत्रं प्राप्नुवन्तु",
    scamCalcTitle: "३०-क्षण वञ्चना सङ्कट गणकम्",
    scamCalcDesc: "सङ्कटमूल्याङ्कनाय ५ प्रश्नानाम् उत्तरं ददतु।",
    zeroFeePolicy: "शून्यशुल्क नीतिः: सत्याः संस्थाः कदापि धनं न याचन्ते।",
    firDossierBtn: "साइबर अभियोग प्रारूपं रचयन्तु",
    detectLocationBtn: "स्थानं ज्ञायताम्",
    detectedLocationLabel: "ज्ञातं मण्डलम्",
    bilingualMode: "द्विभाषीयम् (संस्कृतम् + English)",
    nativeOnlyMode: "केवलं संस्कृतम्",
    englishOnlyMode: "Only English",
    switchLanguage: "भाषां परिवर्तयन्तु",
  },
  es: {
    appTitle: "JobShield",
    appSubtitle: "Infraestructura de IA para la Prevención de Fraudes de Empleo",
    nationalHelpline: "Línea Nacional de Ciberdelitos: 1930 (cybercrime.gov.in)",
    seekerTab: "Verificación de Empleo (Job Seeker)",
    campusTab: "Portal Universitario (Campus T&P)",
    directoryTab: "Empresas Verificadas (Verified Employers)",
    communityTab: "Alertas de Fraude (Threat Feed)",
    basicPhoneTab: "Puerta de Enlace SMS/USSD",
    heroBadge: "Capa de Confianza para el Ecosistema de Empleo",
    heroTitle: "Nunca pierdas dinero ni identidad por una oferta de trabajo falsa",
    heroDesc: "Envía cualquier mensaje de WhatsApp, correo de reclutador, carta de oferta o captura de pantalla. JobShield analiza la pista y te protege contra estafadores.",
    quickLookupTitle: "Búsqueda Rápida de Amenazas",
    quickLookupDesc: "Verifica cualquier teléfono, dominio de correo, UPI o empresa contra la lista negra",
    quickLookupPlaceholder: "ej. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Escaneo Rápido (Quick Scan)",
    ingestionTitle: "Estudio de Ingesta de Evidencia de Reclutamiento",
    ingestionDesc: "Envía capturas de pantalla, mensajes, correos o detalles del reclutador.",
    tabScreenshot: "Subir Captura / Carta de Oferta",
    tabMessage: "Pegar Mensaje / Correo / Registro de Chat",
    tabDetails: "Detalles del Reclutador y Empresa",
    dropzoneTitle: "Haz clic para subir o arrastra la captura de pantalla",
    dropzoneSubtitle: "Captura de WhatsApp, Telegram, LinkedIn DM o Carta de Oferta",
    generateReportBtn: "Generar Reporte de Confianza AI",
    scamCalcTitle: "Evaluación Rápida de Riesgo de Estafa en 30 Segundos",
    scamCalcDesc: "Responde 5 preguntas rápidas para calcular tu riesgo de fraude inmediato.",
    zeroFeePolicy: "Política de Cero Comisiones: Las empresas legítimas NUNCA cobran a los candidatos.",
    firDossierBtn: "Generar Borrador de Denuncia Policial / 1930",
    detectLocationBtn: "Detectar Ubicación",
    detectedLocationLabel: "Región Detectada",
    bilingualMode: "Bilingüe (Español + English)",
    nativeOnlyMode: "Solo Español",
    englishOnlyMode: "English Only",
    switchLanguage: "Cambiar Idioma / Región",
  },
  fr: {
    appTitle: "JobShield",
    appSubtitle: "Infrastructure IA de Prévention des Fraudes au Recrutement",
    nationalHelpline: "Ligne Nationale Cybercriminalité: 1930 (cybercrime.gov.in)",
    seekerTab: "Vérification Candidat (Job Seeker)",
    campusTab: "Cellule Campus (Campus T&P)",
    directoryTab: "Employeurs Vérifiés (Verified Employers)",
    communityTab: "Flux des Arnaques (Scam Feed)",
    basicPhoneTab: "Passerelle SMS/USSD",
    heroBadge: "Couche de Confiance pour l'Écosystème de l'Emploi",
    heroTitle: "Ne perdez jamais d'argent ou d'identité face à une fausse offre",
    heroDesc: "Soumettez tout message WhatsApp, e-mail, lettre d'offre ou capture d'écran. JobShield analyse la piste et identifie les imposteurs.",
    quickLookupTitle: "Recherche Rapide de Menaces",
    quickLookupDesc: "Vérifiez tout numéro de téléphone, domaine email ou identifiant UPI",
    quickLookupPlaceholder: "ex. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Analyse Rapide (Quick Scan)",
    ingestionTitle: "Studio d'Ingestion des Preuves de Recrutement",
    ingestionDesc: "Soumettez captures d'écran, messages, e-mails ou détails de l'offre.",
    tabScreenshot: "Téléverser Capture / Lettre d'Offre",
    tabMessage: "Coller Message / Email / Chat",
    tabDetails: "Détails Recruteur & Entreprise",
    dropzoneTitle: "Cliquez pour téléverser ou glissez-déposez la capture",
    dropzoneSubtitle: "Capture WhatsApp, Telegram, LinkedIn ou Lettre d'Offre",
    generateReportBtn: "Générer le Rapport de Confiance IA",
    scamCalcTitle: "Évaluation Rapide du Risque d'Arnaque en 30s",
    scamCalcDesc: "Répondez à 5 questions simples pour calculer votre risque de fraude.",
    zeroFeePolicy: "Politique Zéro Frais: Les vrais employeurs ne demandent JAMAIS d'argent.",
    firDossierBtn: "Générer Dossier de Plainte Police / 1930",
    detectLocationBtn: "Détecter Emplacement",
    detectedLocationLabel: "Région Détectée",
    bilingualMode: "Bilingue (Français + English)",
    nativeOnlyMode: "Français Uniquement",
    englishOnlyMode: "English Only",
    switchLanguage: "Changer de Langue",
  },
  de: {
    appTitle: "JobShield",
    appSubtitle: "KI-Infrastruktur zur Verhinderung von Einstellungsbetrug",
    nationalHelpline: "Nationale Cyber-Hotline: 1930 (cybercrime.gov.in)",
    seekerTab: "Bewerber-Verifizierung (Job Seeker)",
    campusTab: "Campus-Portal (Campus T&P)",
    directoryTab: "Verifizierte Arbeitgeber (Verified Employers)",
    communityTab: "Betrugs-Feed (Scam Feed)",
    basicPhoneTab: "SMS/USSD-Gateway",
    heroBadge: "Vertrauensschicht für den Arbeitsmarkt",
    heroTitle: "Verlieren Sie niemals Geld oder Identität durch gefälschte Jobangebote",
    heroDesc: "Reichen Sie WhatsApp-Nachrichten, E-Mails, Angebotsschreiben oder Screenshots ein. JobShield analysiert den Bewerbungsprozess zuverlässig.",
    quickLookupTitle: "Schnelle Bedrohungsprüfung",
    quickLookupDesc: "Überprüfen Sie Telefonnummern, E-Mail-Domains oder UPI-IDs",
    quickLookupPlaceholder: "z.B. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Schnell-Scan (Quick Scan)",
    ingestionTitle: "Beweisaufnahme-Studio für Rekrutierung",
    ingestionDesc: "Übermitteln Sie Screenshots, Nachrichten, E-Mails oder Details.",
    tabScreenshot: "Screenshot / Angebotsschreiben hochladen",
    tabMessage: "Nachricht / E-Mail / Chat einfügen",
    tabDetails: "Details zu Recruiter & Unternehmen",
    dropzoneTitle: "Klicken zum Hochladen oder Screenshot hierher ziehen",
    dropzoneSubtitle: "WhatsApp-Chat, Telegram, LinkedIn DM oder Angebotsschreiben",
    generateReportBtn: "KI-Vertrauensbericht erstellen",
    scamCalcTitle: "30-Sekunden Schnellbewertung des Betrugsrisikos",
    scamCalcDesc: "Beantworten Sie 5 kurze Fragen, um Ihr Risiko zu berechnen.",
    zeroFeePolicy: "Null-Gebühren-Richtlinie: Echte Arbeitgeber verlangen NIEMALS Geld.",
    firDossierBtn: "Polizei-Beschwerdeentwurf / 1930 erstellen",
    detectLocationBtn: "Standort erkennen",
    detectedLocationLabel: "Erkannte Region",
    bilingualMode: "Zweisprachig (Deutsch + English)",
    nativeOnlyMode: "Nur Deutsch",
    englishOnlyMode: "English Only",
    switchLanguage: "Sprache ändern",
  },
  ar: {
    appTitle: "جوب شيلد (JobShield)",
    appSubtitle: "البنية التحتية للذكاء الاصطناعي لمنع الاحتيال في التوظيف",
    nationalHelpline: "خط مساعدة الجرائم الإلكترونية: 1930 (cybercrime.gov.in)",
    seekerTab: "التحقق من وظائف الباحثين (Job Seeker)",
    campusTab: "بوابة التوظيف الجامعي (Campus)",
    directoryTab: "أصحاب العمل المعتمدون (Verified Employers)",
    communityTab: "موجز بلاغات الاحتيال (Scam Feed)",
    basicPhoneTab: "بوابة SMS و USSD",
    heroBadge: "طبقة الأمان والموثوقية لمنظومة التوظيف",
    heroTitle: "لا تخسر أموالك أو هويتك أبدًا بسبب عروض العمل الوهمية",
    heroDesc: "أرسل أي رسالة واتساب أو بريد إلكتروني أو خطاب عرض عمل. يقوم JobShield بتحليل سجل التوظيف وكشف المحتالين فورًا.",
    quickLookupTitle: "الفحص السريع للتهديدات",
    quickLookupDesc: "تحقق من أي رقم هاتف أو نطاق بريد إلكتروني أو معرف دفع",
    quickLookupPlaceholder: "مثال +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "فحص سريع (Quick Scan)",
    ingestionTitle: "استوديو فحص أدلة التوظيف",
    ingestionDesc: "أرسل لقطات شاشة أو رسائل أو رسائل بريد إلكتروني أو تفاصيل جهة التوظيف.",
    tabScreenshot: "تحميل لقطة شاشة / خطاب العرض",
    tabMessage: "لصق نص الرسالة أو البريد الإلكتروني",
    tabDetails: "تفاصيل جهة التوظيف والشركة",
    dropzoneTitle: "انقر للتحميل أو اسحب لقطة الشاشة هنا",
    dropzoneSubtitle: "محادثة واتساب، تيليجرام، أو خطاب عرض العمل",
    generateReportBtn: "إنشاء تقرير الثقة بالذكاء الاصطناعي",
    scamCalcTitle: "تقييم مخاطر الاحتيال السريع في 30 ثانية",
    scamCalcDesc: "أجب عن 5 أسئلة سريعة لحساب درجة مخاطر الاحتيال المباشرة.",
    zeroFeePolicy: "سياسة الرسوم الصفرية: الشركات الحقيقية لا تطلب أموالاً من المتقدمين أبدًا.",
    firDossierBtn: "إنشاء مسودة بلاغ الجرائم الإلكترونية",
    detectLocationBtn: "تحديد الموقع",
    detectedLocationLabel: "المنطقة المحددة",
    bilingualMode: "ثنائي اللغة (العربية + English)",
    nativeOnlyMode: "العربية فقط",
    englishOnlyMode: "English Only",
    switchLanguage: "تغيير اللغة والمنطقة",
  },
  ja: {
    appTitle: "JobShield (ジョブシールド)",
    appSubtitle: "AI雇用詐欺防止および求人検証ネットワーク",
    nationalHelpline: "国家サイバー犯罪ヘルプライン: 1930 (cybercrime.gov.in)",
    seekerTab: "求職者検証 (Job Seeker)",
    campusTab: "大学就職支援 (Campus T&P)",
    directoryTab: "認証済み企業 (Verified Employers)",
    communityTab: "詐欺アラート (Threat Feed)",
    basicPhoneTab: "SMS/USSD ゲートウェイ",
    heroBadge: "求人市場の信頼と安全を支えるインフラ",
    heroTitle: "偽の求人オファーでお金や個人情報を失わないために",
    heroDesc: "WhatsAppメッセージ、メール、内定通知書、スクリーンショットを送信してください。JobShieldが正規企業と詐欺師を瞬時に判別します。",
    quickLookupTitle: "クイック脅威スキャン",
    quickLookupDesc: "電話番号、メールアドレス、UPI IDをブラックリストと照合",
    quickLookupPlaceholder: "例: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "クイックスキャン (Quick Scan)",
    ingestionTitle: "求人証拠分析スタジオ",
    ingestionDesc: "スクリーンショット、メール、オファーレターを送信してください。",
    tabScreenshot: "スクショ / 内定通知書をアップロード",
    tabMessage: "メッセージ / メールのテキストを貼り付け",
    tabDetails: "採用担当者および企業情報",
    dropzoneTitle: "クリックしてアップロードまたは画像をドラッグ＆ドロップ",
    dropzoneSubtitle: "WhatsAppチャット、Telegram、LinkedInメッセージ、オファー画像",
    generateReportBtn: "AI求人信頼性レポートを生成",
    scamCalcTitle: "30秒高速詐欺リスク診断",
    scamCalcDesc: "5つの簡単な質問に答えて即座にリスクを判定します。",
    zeroFeePolicy: "ゼロ手数料ポリシー: 正規企業が求職者にお金を請求することは絶対にありません。",
    firDossierBtn: "サイバー犯罪被害届ドラフトを作成",
    detectLocationBtn: "現在地を検出",
    detectedLocationLabel: "検出された地域",
    bilingualMode: "バイリンガル (日本語 + English)",
    nativeOnlyMode: "日本語のみ",
    englishOnlyMode: "English Only",
    switchLanguage: "言語を変更",
  },
  "zh-CN": {
    appTitle: "JobShield (求职护盾)",
    appSubtitle: "AI 防范招聘欺诈与求职验证网络",
    nationalHelpline: "国家网络犯罪热线: 1930 (cybercrime.gov.in)",
    seekerTab: "求职者验证 (Job Seeker)",
    campusTab: "高校就业指导中心 (Campus)",
    directoryTab: "已认证企业名录 (Verified Employers)",
    communityTab: "欺诈情报预警 (Scam Feed)",
    basicPhoneTab: "短信/USSD 通道 (SMS Gateway)",
    heroBadge: "全球求职生态信任与安全防护层",
    heroTitle: "谨防虚假录用通知，远离钱财与身份信息被盗风险",
    heroDesc: "上传任何微信/WhatsApp消息、招聘邮件、录取通知书或截图。JobShield 智能分析招聘全流程并秒级识别冒牌骗子。",
    quickLookupTitle: "快速安全威胁查询",
    quickLookupDesc: "输入任何招聘者电话、邮箱域名或公司名称查询黑名单",
    quickLookupPlaceholder: "例如: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "快速检测 (Quick Scan)",
    ingestionTitle: "招聘证据审核工作台",
    ingestionDesc: "提交截图、聊天记录、邮件或录取通知书信息。",
    tabScreenshot: "上传截图 / Offer 通知书",
    tabMessage: "粘贴消息 / 邮件文本",
    tabDetails: "招聘者与企业详情",
    dropzoneTitle: "点击上传或拖拽截图文件到此处",
    dropzoneSubtitle: "WhatsApp、微信、邮件、领英私信或 Offer 截图",
    generateReportBtn: "生成 AI 招聘信任评估报告",
    scamCalcTitle: "30秒快速防骗风险自测",
    scamCalcDesc: "回答 5 个简单问题即刻测算求职欺诈风险指数。",
    zeroFeePolicy: "零费用保证：正规企业绝不会向求职者索要任何押金或培训费。",
    firDossierBtn: "生成报案 / 网络欺诈举报材料",
    detectLocationBtn: "自动定位地区",
    detectedLocationLabel: "已识别地区",
    bilingualMode: "双语对照 (中文 + English)",
    nativeOnlyMode: "仅中文",
    englishOnlyMode: "English Only",
    switchLanguage: "切换语言与地区",
  },
  "zh-TW": {
    appTitle: "JobShield (求職護盾)",
    appSubtitle: "AI 防範求職詐騙與職缺驗證網絡",
    nationalHelpline: "國家網路犯罪專線: 1930 (cybercrime.gov.in)",
    seekerTab: "求職者驗證 (Job Seeker)",
    campusTab: "大專就業輔導中心 (Campus)",
    directoryTab: "已認證企業名錄 (Verified Employers)",
    communityTab: "詐騙情資即時通報 (Scam Feed)",
    basicPhoneTab: "簡訊/USSD 通道 (SMS Gateway)",
    heroBadge: "求職生態信任與安全防護核心",
    heroTitle: "切勿因假職缺而損失金錢或個人身分證件",
    heroDesc: "提交任何訊息、招聘信件、錄取通知書或截圖。JobShield 深度分析真偽，即時阻斷冒名詐騙。",
    quickLookupTitle: "快速威脅比對查詢",
    quickLookupDesc: "輸入任何電話、Email 網域或企業名稱查詢黑名單",
    quickLookupPlaceholder: "例: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "快速掃描 (Quick Scan)",
    ingestionTitle: "招聘佐證查驗工作室",
    ingestionDesc: "提交截圖、訊息、電子郵件或錄用通知書。",
    tabScreenshot: "上傳截圖 / 錄取通知書",
    tabMessage: "貼上訊息 / 郵件文字",
    tabDetails: "招聘人員與公司資訊",
    dropzoneTitle: "點擊上傳或將截圖拖曳至此處",
    dropzoneSubtitle: "通訊軟體、LinkedIn 或 Offer Letter 截圖",
    generateReportBtn: "產出 AI 職缺信任報告",
    scamCalcTitle: "30秒快速防詐風險評估",
    scamCalcDesc: "回答 5 個問題快速計算潛在詐騙風險。",
    zeroFeePolicy: "零收費政策：正派企業絕不向求職者收取任何費用。",
    firDossierBtn: "產情報案 / 1930 報案存證檔案",
    detectLocationBtn: "自動偵測所在地區",
    detectedLocationLabel: "已偵測地區",
    bilingualMode: "雙語對照 (繁體中文 + English)",
    nativeOnlyMode: "僅繁體中文",
    englishOnlyMode: "English Only",
    switchLanguage: "切換語言與地區",
  },
  pt: {
    appTitle: "JobShield",
    appSubtitle: "Rede de Inteligência Artificial para Prevenção de Golpes de Emprego",
    nationalHelpline: "Linha de Ajuda contra Crimes Virtuais: 1930",
    seekerTab: "Verificação de Vagas (Job Seeker)",
    campusTab: "Central de Carreiras (Campus)",
    directoryTab: "Empresas Verificadas (Verified Employers)",
    communityTab: "Feed de Golpes (Scam Feed)",
    basicPhoneTab: "Gateway SMS/USSD",
    heroBadge: "Camada de Confiança para o Mercado de Trabalho",
    heroTitle: "Nunca perca dinheiro ou identidade para ofertas de emprego falsas",
    heroDesc: "Envie qualquer mensagem de WhatsApp, e-mail de recrutador ou carta de oferta. JobShield analisa e alerta contra golpistas.",
    quickLookupTitle: "Consulta Rápida de Ameaças",
    quickLookupDesc: "Consulte telefones, domínios de e-mail ou chaves de pagamento na lista de ameaças",
    quickLookupPlaceholder: "ex. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Varredura Rápida",
    ingestionTitle: "Estúdio de Ingestão de Evidências",
    ingestionDesc: "Envie capturas de tela, e-mails, conversas ou detalhes da vaga.",
    tabScreenshot: "Enviar Captura de Tela / Carta de Oferta",
    tabMessage: "Colar Mensagem / Texto de E-mail",
    tabDetails: "Detalhes do Recrutador e Empresa",
    dropzoneTitle: "Clique para enviar ou arraste a captura de tela",
    dropzoneSubtitle: "Captura de WhatsApp, Telegram, LinkedIn ou Carta de Oferta",
    generateReportBtn: "Gerar Relatório de Confiança AI",
    scamCalcTitle: "Calculadora de Risco de Golpe em 30 Segundos",
    scamCalcDesc: "Responda a 5 perguntas para calcular seu risco imediato.",
    zeroFeePolicy: "Garantia de Taxa Zero: Empresas legítimas NUNCA cobram taxas de candidatos.",
    firDossierBtn: "Gerar Minuta de Denúncia Policial",
    detectLocationBtn: "Detectar Localização",
    detectedLocationLabel: "Região Detectada",
    bilingualMode: "Bilingue (Português + English)",
    nativeOnlyMode: "Apenas Português",
    englishOnlyMode: "English Only",
    switchLanguage: "Alterar Idioma",
  },
  ru: {
    appTitle: "JobShield",
    appSubtitle: "ИИ-сеть по предотвращению мошенничества при трудоустройстве",
    nationalHelpline: "Кибер-горячая линия: 1930",
    seekerTab: "Проверка вакансий (Job Seeker)",
    campusTab: "Центр карьеры (Campus)",
    directoryTab: "Проверенные работодатели (Verified Employers)",
    communityTab: "Лента мошенничеств (Scam Feed)",
    basicPhoneTab: "SMS/USSD Шлюз",
    heroBadge: "Уровень доверия и безопасности для соискателей",
    heroTitle: "Не теряйте деньги и личные данные из-за фальшивых офферов",
    heroDesc: "Загрузите любое сообщение из WhatsApp, письмо рекрутера или оффер. JobShield мгновенно распознает мошенников.",
    quickLookupTitle: "Быстрая проверка угроз",
    quickLookupDesc: "Проверьте номер телефона, домен почты или реквизиты по черному списку",
    quickLookupPlaceholder: "напр. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Быстрое сканирование",
    ingestionTitle: "Студия проверки материалов найма",
    ingestionDesc: "Отправьте скриншоты, текст переписки, оффер или контакты.",
    tabScreenshot: "Загрузить скриншот / Оффер",
    tabMessage: "Вставить текст сообщения / письма",
    tabDetails: "Данные рекрутера и компании",
    dropzoneTitle: "Нажмите для загрузки или перетащите скриншот",
    dropzoneSubtitle: "Скриншот из WhatsApp, Telegram, LinkedIn или фото оффера",
    generateReportBtn: "Создать ИИ-отчет о надежности",
    scamCalcTitle: "30-секундный тест на риск мошенничества",
    scamCalcDesc: "Ответьте на 5 вопросов, чтобы мгновенно оценить риски.",
    zeroFeePolicy: "Политика нулевых сборов: Настоящие компании НИКОГДА не требуют денег с кандидатов.",
    firDossierBtn: "Сформировать заявление в полицию",
    detectLocationBtn: "Определить регион",
    detectedLocationLabel: "Определенный регион",
    bilingualMode: "Двуязычный (Русский + English)",
    nativeOnlyMode: "Только Русский",
    englishOnlyMode: "English Only",
    switchLanguage: "Сменить язык",
  },
  ko: {
    appTitle: "JobShield (잡실드)",
    appSubtitle: "AI 채용 사기 방지 및 구직 검증 네트워크",
    nationalHelpline: "사이버 범죄 헬프라인: 1930",
    seekerTab: "구직자 검증 (Job Seeker)",
    campusTab: "대학 취업지원센터 (Campus)",
    directoryTab: "인증 기업 디렉토리 (Verified Employers)",
    communityTab: "사기 제보 피드 (Scam Feed)",
    basicPhoneTab: "SMS/USSD 게이트웨이",
    heroBadge: "채용 시장의 신뢰와 안전을 위한 AI 방패",
    heroTitle: "가짜 취업 제안으로 금전이나 개인정보를 잃지 마세요",
    heroDesc: "메시지, 이메일, 합격 통지서 또는 캡처본을 제출하세요. JobShield가 진짜 기업과 사칭범을 즉시 판별합니다.",
    quickLookupTitle: "위협 식별자 빠른 조회",
    quickLookupDesc: "채용 담당자 번호, 이메일 도메인 등을 블랙리스트와 즉시 대조",
    quickLookupPlaceholder: "예: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "빠른 스캔 (Quick Scan)",
    ingestionTitle: "채용 증거 분석 스튜디오",
    ingestionDesc: "스크린샷, 메시지, 이메일 또는 오퍼레터를 업로드하세요.",
    tabScreenshot: "스크린샷 / 오퍼레터 업로드",
    tabMessage: "메시지 / 이메일 텍스트 붙여넣기",
    tabDetails: "채용 담당자 및 기업 정보",
    dropzoneTitle: "클릭하여 업로드하거나 스크린샷을 드래그하세요",
    dropzoneSubtitle: "메신저 캡처, 텔레그램, 링크드인 또는 합격 통지서",
    generateReportBtn: "AI 채용 신뢰도 분석 보고서 생성",
    scamCalcTitle: "30초 빠른 사기 위험도 진단",
    scamCalcDesc: "5가지 질문에 답하여 채용 사기 위험도를 즉시 계산하세요.",
    zeroFeePolicy: "수수료 0원 정책: 정식 기업은 구직자에게 절대 금전을 요구하지 않습니다.",
    firDossierBtn: "사이버 신고서 초안 작성",
    detectLocationBtn: "위치 감지",
    detectedLocationLabel: "감지된 지역",
    bilingualMode: "이중 언어 (한국어 + English)",
    nativeOnlyMode: "한국어 전용",
    englishOnlyMode: "English Only",
    switchLanguage: "언어 변경",
  },
  it: {
    appTitle: "JobShield",
    appSubtitle: "Rete AI di Prevenzione delle Truffe sul Lavoro",
    nationalHelpline: "Linea Nazionale Cybercrime: 1930",
    seekerTab: "Verifica Offerte di Lavoro (Job Seeker)",
    campusTab: "Polo Universitario (Campus)",
    directoryTab: "Aziende Verificate (Verified Employers)",
    communityTab: "Feed Segnalazioni Truffe (Scam Feed)",
    basicPhoneTab: "Gateway SMS/USSD",
    heroBadge: "Sicurezza e Trasparenza per il Mercato del Lavoro",
    heroTitle: "Non perdere denaro o identità a causa di false offerte di lavoro",
    heroDesc: "Invia messaggi WhatsApp, e-mail di reclutatori o lettere di assunzione. JobShield smaschera gli impostori in tempo reale.",
    quickLookupTitle: "Verifica Rapida Minacce",
    quickLookupDesc: "Controlla numeri di telefono, domini e-mail o aziende",
    quickLookupPlaceholder: "es. +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Scansione Rapida",
    ingestionTitle: "Studio di Analisi Prove di Assunzione",
    ingestionDesc: "Carica screenshot, e-mail o dettagli del reclutatore.",
    tabScreenshot: "Carica Screenshot / Lettera d'Offerta",
    tabMessage: "Incolla Testo Messaggio / E-mail",
    tabDetails: "Dettagli Reclutatore & Azienda",
    dropzoneTitle: "Clicca per caricare o trascina lo screenshot qui",
    dropzoneSubtitle: "Screenshot WhatsApp, Telegram, LinkedIn o Lettera d'Offerta",
    generateReportBtn: "Genera Report di Affidabilità AI",
    scamCalcTitle: "Valutazione Rischio Truffa in 30 Secondi",
    scamCalcDesc: "Rispondi a 5 semplici domande per calcolare il rischio immediato.",
    zeroFeePolicy: "Politica Zero Costi: Le aziende serie non chiedono MAI denaro ai candidati.",
    firDossierBtn: "Genera Bozza Denuncia Polizia Postale",
    detectLocationBtn: "Rileva Posizione",
    detectedLocationLabel: "Regione Rilevata",
    bilingualMode: "Bilingue (Italiano + English)",
    nativeOnlyMode: "Solo Italiano",
    englishOnlyMode: "English Only",
    switchLanguage: "Cambia Lingua",
  },
  tr: {
    appTitle: "JobShield",
    appSubtitle: "Yapay Zeka İş İlanı Dolandırıcılığı Önleme ve Doğrulama Ağı",
    nationalHelpline: "Siber Suçlar Yardım Hattı: 1930",
    seekerTab: "İş Arayan Doğrulama (Job Seeker)",
    campusTab: "Kampüs Kariyer Merkezi (Campus)",
    directoryTab: "Doğrulanmış İşverenler (Verified Employers)",
    communityTab: "Dolandırıcılık Bildirimleri (Scam Feed)",
    basicPhoneTab: "SMS/USSD Ağ Geçidi",
    heroBadge: "İstihdam Ekosistemi için Güvenlik Kalkanı",
    heroTitle: "Sahte iş teklifleri yüzünden paranızı veya kimliğinizi kaybetmeyin",
    heroDesc: "WhatsApp mesajı, e-posta veya teklif mektubu gönderin. JobShield sahte ilanları anında tespit eder.",
    quickLookupTitle: "Hızlı Tehdit Sorgulama",
    quickLookupDesc: "Telefon numaralarını, e-posta alan adlarını kara listede sorgulayın",
    quickLookupPlaceholder: "örn: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Hızlı Tara",
    ingestionTitle: "İşe Alım Kanıt İnceleme Stüdyosu",
    ingestionDesc: "Ekran görüntüsü, mesaj veya teklif mektubu ayrıntılarını iletin.",
    tabScreenshot: "Ekran Görüntüsü / Teklif Mektubu Yükle",
    tabMessage: "Mesaj / E-posta Metnini Yapıştır",
    tabDetails: "İşe Alım Sorumlusu & Şirket Bilgileri",
    dropzoneTitle: "Yüklemek için tıklayın veya ekran görüntüsünü sürükleyin",
    dropzoneSubtitle: "WhatsApp, Telegram, LinkedIn mesajı veya iş teklifi görseli",
    generateReportBtn: "Yapay Zeka Güven Raporu Oluştur",
    scamCalcTitle: "30 Saniyede Hızlı Dolandırıcılık Risk Testi",
    scamCalcDesc: "5 basit soruya yanıt vererek dolandırıcılık riskinizi ölçün.",
    zeroFeePolicy: "Sıfır Ücret Politikası: Gerçek şirketler adaylardan ASLA para talep etmez.",
    firDossierBtn: "Siber Suç Şikayet Taslağı Oluştur",
    detectLocationBtn: "Konum Tespit Et",
    detectedLocationLabel: "Tespit Edilen Bölge",
    bilingualMode: "İki Dilli (Türkçe + English)",
    nativeOnlyMode: "Sadece Türkçe",
    englishOnlyMode: "English Only",
    switchLanguage: "Dili Değiştir",
  },
  vi: {
    appTitle: "JobShield",
    appSubtitle: "Mạng Lưới AI Ngăn Chặn Lừa Đảo Tuyển Dụng & Xác Thực Việc Làm",
    nationalHelpline: "Đường dây nóng An ninh mạng: 1930",
    seekerTab: "Xác Thực Ứng Viên (Job Seeker)",
    campusTab: "Cổng Hướng Nghiệp Đại Học (Campus)",
    directoryTab: "Nhà Tuyển Dụng Xác Minh (Verified Employers)",
    communityTab: "Cảnh Báo Lừa Đảo (Scam Feed)",
    basicPhoneTab: "Cổng SMS / USSD",
    heroBadge: "Lớp Bảo Vệ & Tin Cậy Cho Thị Trường Việc Làm",
    heroTitle: "Không bao giờ để mất tiền hoặc thông tin vì thư mời làm việc giả mạo",
    heroDesc: "Gửi tin nhắn WhatsApp, Zalo, email hay thư mời nhận việc. JobShield sẽ phân tích và phát hiện kẻ mạo danh ngay tức thì.",
    quickLookupTitle: "Tra Cứu Nhanh Mối Đe Dọa",
    quickLookupDesc: "Kiểm tra số điện thoại, email hay tên công ty trong danh sách cảnh báo",
    quickLookupPlaceholder: "ví dụ: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Quét Nhanh",
    ingestionTitle: "Phòng Thu Thập Bằng Chứng Tuyển Dụng",
    ingestionDesc: "Gửi ảnh chụp màn hình, email, tin nhắn hay thông tin tuyển dụng.",
    tabScreenshot: "Tải Ảnh Chụp Màn Hình / Thư Nhận Việc",
    tabMessage: "Dán Nội Dung Tin Nhắn / Email",
    tabDetails: "Thông Tin Nhà Tuyển Dụng & Doanh Nghiệp",
    dropzoneTitle: "Nhấn để tải lên hoặc kéo thả ảnh chụp màn hình vào đây",
    dropzoneSubtitle: "Ảnh chụp tin nhắn WhatsApp, Zalo, Telegram, LinkedIn hay thư mời",
    generateReportBtn: "Tạo Báo Cáo Tin Cậy AI",
    scamCalcTitle: "Đánh Giá Rủi Ro Lừa Đảo Trong 30 Giây",
    scamCalcDesc: "Trả lời 5 câu hỏi nhanh để tính toán nguy cơ lừa đảo việc làm.",
    zeroFeePolicy: "Chính Sách 0 Đồng: Doanh nghiệp chân chính KHÔNG BAO GIỜ thu phí ứng viên.",
    firDossierBtn: "Tạo Hồ Sơ Tố Giác Tội Phạm Mạng",
    detectLocationBtn: "Xác Định Vị Trí",
    detectedLocationLabel: "Khu Vực Đã Nhận Diện",
    bilingualMode: "Song Ngữ (Tiếng Việt + English)",
    nativeOnlyMode: "Chỉ Tiếng Việt",
    englishOnlyMode: "English Only",
    switchLanguage: "Đổi Ngôn Ngữ",
  },
  id: {
    appTitle: "JobShield",
    appSubtitle: "Jaringan AI Pencegahan Penipuan Kerja & Verifikasi Lowongan",
    nationalHelpline: "Saluran Bantuan Kejahatan Siber: 1930",
    seekerTab: "Verifikasi Pencari Kerja (Job Seeker)",
    campusTab: "Pusat Karir Kampus (Campus)",
    directoryTab: "Perusahaan Terverifikasi (Verified Employers)",
    communityTab: "Laporan Penipuan (Scam Feed)",
    basicPhoneTab: "Gerbang SMS/USSD",
    heroBadge: "Lapisan Kepercayaan untuk Ekosistem Ketenagakerjaan",
    heroTitle: "Jangan pernah kehilangan uang atau identitas akibat lowongan kerja palsu",
    heroDesc: "Kirim pesan WhatsApp, email perekrut, atau surat penawaran. JobShield membedakan perusahaan resmi dari penipu secara instan.",
    quickLookupTitle: "Pencarian Cepat Ancaman",
    quickLookupDesc: "Cek nomor telepon, domain email, atau nama perusahaan di daftar hitam",
    quickLookupPlaceholder: "cth: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Pindai Cepat",
    ingestionTitle: "Studio Verifikasi Bukti Perekrutan",
    ingestionDesc: "Unggah tangkapan layar, email, atau rincian tawaran kerja.",
    tabScreenshot: "Unggah Screenshot / Surat Penawaran",
    tabMessage: "Tempel Teks Pesan / Email",
    tabDetails: "Detail Perekrut & Perusahaan",
    dropzoneTitle: "Klik untuk mengunggah atau seret tangkapan layar ke sini",
    dropzoneSubtitle: "Tangkapan layar WhatsApp, Telegram, LinkedIn, atau surat tawaran",
    generateReportBtn: "Buat Laporan Kepercayaan AI",
    scamCalcTitle: "Kalkulator Cepat Risiko Penipuan 30 Detik",
    scamCalcDesc: "Jawab 5 pertanyaan untuk mengetahui tingkat risiko penipuan kerja.",
    zeroFeePolicy: "Kebijakan Bebas Biaya: Perusahaan resmi TIDAK PERNAH memungut biaya dari pelamar.",
    firDossierBtn: "Buat Draf Laporan Kepolisian Siber",
    detectLocationBtn: "Deteksi Lokasi",
    detectedLocationLabel: "Wilayah Terdeteksi",
    bilingualMode: "Dwibahasa (Bahasa Indonesia + English)",
    nativeOnlyMode: "Hanya Bahasa Indonesia",
    englishOnlyMode: "English Only",
    switchLanguage: "Ganti Bahasa",
  },
  sw: {
    appTitle: "JobShield",
    appSubtitle: "Mtandao wa AI wa Kuzuia Utapeli wa Ajira na Uhakiki wa Kazi",
    nationalHelpline: "Nambari ya Dharura ya Uhalifu wa Mtandao: 1930",
    seekerTab: "Uhakiki wa Watafuta Kazi (Job Seeker)",
    campusTab: "Ofisi ya Ajira ya Vyuo Vikuu (Campus)",
    directoryTab: "Waajiri Waliothibitishwa (Verified Employers)",
    communityTab: "Taarifa za Utapeli (Scam Feed)",
    basicPhoneTab: "Mlango wa SMS/USSD",
    heroBadge: "Ngao ya Ulinzi na Imani kwa Soko la Ajira",
    heroTitle: "Usipoteze pesa au utambulisho wako kwa ofa ghushi za kazi",
    heroDesc: "Tuma ujumbe wowote wa WhatsApp, barua pepe, au barua ya ofa. JobShield inatambua matapeli papo hapo.",
    quickLookupTitle: "Uchunguzi wa Haraka wa Vitisho",
    quickLookupDesc: "Kagua nambari za simu, barua pepe au majina ya makampuni kwenye orodha nyeusi",
    quickLookupPlaceholder: "mfano: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "Changanua Haraka",
    ingestionTitle: "Kituo cha Ushahidi wa Ajira",
    ingestionDesc: "Wasilisha picha za skrini, barua pepe, au maelezo ya kazi.",
    tabScreenshot: "Pakia Picha ya Skrini / Barua ya Ofa",
    tabMessage: "Bandika Ujumbe / Maandishi ya Barua Pepe",
    tabDetails: "Maelezo ya Mwajiri na Kampuni",
    dropzoneTitle: "Bofya kupakia au kokota picha ya skrini hapa",
    dropzoneSubtitle: "Picha ya WhatsApp, Telegram, LinkedIn au barua ya ofa",
    generateReportBtn: "Tengeneza Ripoti ya Imani ya AI",
    scamCalcTitle: "Kikokotoo cha Haraka cha Hatari ya Utapeli (Sekunde 30)",
    scamCalcDesc: "Jibu maswali 5 ili kukadiria kiwango chako cha hatari ya kutapeliwa.",
    zeroFeePolicy: "Sera ya Ada Sifuri: Waajiri halisi HAWAOMBI pesa kutoka kwa waombaji kazi kamwe.",
    firDossierBtn: "Tengeneza Rasimu ya Ripoti ya Polisi",
    detectLocationBtn: "Gundua Eneo Lako",
    detectedLocationLabel: "Eneo Lililotambuliwa",
    bilingualMode: "Lugha Mbili (Kiswahili + English)",
    nativeOnlyMode: "Kiswahili Pekee",
    englishOnlyMode: "English Only",
    switchLanguage: "Badilisha Lugha",
  },
  ne: {
    appTitle: "जबशील्ड (JobShield)",
    appSubtitle: "AI रोजगारी ठगी रोकथाम तथा प्रमाणीकरण नेटवर्क",
    nationalHelpline: "साइबर हेल्पलाइन: 1930",
    seekerTab: "रोजगार खोजी प्रमाणीकरण (Job Seeker)",
    campusTab: "क्याम्पस प्लेसमेन्ट (Campus)",
    directoryTab: "प्रमाणित कम्पनीहरू (Verified Employers)",
    communityTab: "ठगी सतर्कता (Scam Feed)",
    basicPhoneTab: "SMS गेटवे (SMS Gateway)",
    heroBadge: "रोजगारी सुरक्षा र विश्वासको तह",
    heroTitle: "नक्कली जागिरको प्रलोभनमा पैसा वा पहिचान नगुमाउनुहोस्",
    heroDesc: "कुनै पनि ह्वाट्सएप सन्देश, इमेल वा अफर लेटर यहाँ जाँच गर्नुहोस्। जबशील्डले तुरुन्तै ठगी पहिचान गर्दछ।",
    quickLookupTitle: "द्रुत फोन नम्बर र इमेल जाँच",
    quickLookupDesc: "कुनै पनि रिक्रुटर्स फोन नम्बर वा इमेल कालोसूचीमा जाँच गर्नुहोस्",
    quickLookupPlaceholder: "जस्तै: +91 98450 12891, tcs.careers.desk@gmail.com",
    quickScanBtn: "द्रुत स्क्यान (Quick Scan)",
    ingestionTitle: "रोजगारी प्रमाण विश्लेषण स्टुडियो",
    ingestionDesc: "स्क्रिनसट, सन्देश वा अफर लेटर विवरण पेश गर्नुहोस्।",
    tabScreenshot: "स्क्रिनसट / अफर लेटर अपलोड गर्नुहोस्",
    tabMessage: "सन्देश / इमेल पाठ यहाँ टाँस्नुहोस्",
    tabDetails: "कम्पनी र रिक्रुटर्स विवरण",
    dropzoneTitle: "अपलोड गर्न क्लिक गर्नुहोस् वा फाइल तान्नुहोस्",
    dropzoneSubtitle: "ह्वाट्सएप च्याट, टेलिग्राम वा अफर लेटरको तस्बिर",
    generateReportBtn: "AI रोजगारी सुरक्षा प्रतिवेदन पाउनुहोस्",
    scamCalcTitle: "३०-सेकेन्ड द्रुत ठगी जोखिम मूल्याङ्कन",
    scamCalcDesc: "जोखिम थाहा पाउन ५ सजिला प्रश्नहरूको उत्तर दिनुहोस्।",
    zeroFeePolicy: "शून्य शुल्क नीति: वास्तविक कम्पनीहरूले उम्मेदवारहरूबाट कहिल्यै पैसा माग्दैनन्।",
    firDossierBtn: "साइबर उजुरी मस्यौदा तयार गर्नुहोस्",
    detectLocationBtn: "स्थान पत्ता लगाउनुहोस्",
    detectedLocationLabel: "पत्ता लागेको क्षेत्र",
    bilingualMode: "द्विभाषी (नेपाली + English)",
    nativeOnlyMode: "नेपाली मात्र",
    englishOnlyMode: "English Only",
    switchLanguage: "भाषा परिवर्तन गर्नुहोस्",
  },
};

export interface LanguageContextType {
  currentLanguage: LanguageCode;
  displayMode: "bilingual" | "native_only" | "english_only";
  detectedLocation: DetectedLocation | null;
  isDetectingLocation: boolean;
  availableLanguages: LanguageInfo[];
  setLanguage: (lang: LanguageCode) => void;
  setDisplayMode: (mode: "bilingual" | "native_only" | "english_only") => void;
  detectUserLocation: () => Promise<void>;
  addCustomLanguage: (customLang: WorldLanguage) => void;
  t: (key: string) => string;
  renderText: (key: string, customEnglishFallback?: string) => React.ReactNode;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

// Helper to deduce Indian State / Language from coordinates
function getLanguageFromCoordinates(lat: number, lng: number): { lang: LanguageCode; region: string; city: string } {
  // Karnataka (approx lat 11.5 - 18.5, lng 74 - 78.5)
  if (lat >= 11.5 && lat <= 18.5 && lng >= 74.0 && lng <= 78.6) {
    return { lang: "kn", region: "Karnataka", city: "Bengaluru / Karnataka" };
  }
  // Tamil Nadu (lat 8.0 - 13.5, lng 76.2 - 80.4)
  if (lat >= 8.0 && lat <= 13.6 && lng >= 76.2 && lng <= 80.4) {
    return { lang: "ta", region: "Tamil Nadu", city: "Chennai / Tamil Nadu" };
  }
  // Telangana / Andhra Pradesh (lat 12.5 - 19.9, lng 77.0 - 84.8)
  if (lat >= 12.5 && lat <= 19.9 && lng >= 77.0 && lng <= 84.8) {
    return { lang: "te", region: "Telangana & AP", city: "Hyderabad / Andhra Pradesh" };
  }
  // Maharashtra (lat 15.6 - 22.0, lng 72.6 - 80.9)
  if (lat >= 15.6 && lat <= 22.0 && lng >= 72.6 && lng <= 80.9) {
    return { lang: "mr", region: "Maharashtra", city: "Mumbai / Pune" };
  }
  // Kerala (lat 8.3 - 12.8, lng 74.8 - 77.5)
  if (lat >= 8.3 && lat <= 12.8 && lng >= 74.8 && lng <= 77.5) {
    return { lang: "ml", region: "Kerala", city: "Kochi / Kerala" };
  }
  // West Bengal (lat 21.5 - 27.2, lng 85.8 - 89.9)
  if (lat >= 21.5 && lat <= 27.2 && lng >= 85.8 && lng <= 89.9) {
    return { lang: "bn", region: "West Bengal", city: "Kolkata / West Bengal" };
  }
  // Gujarat (lat 20.1 - 24.7, lng 68.1 - 74.5)
  if (lat >= 20.1 && lat <= 24.7 && lng >= 68.1 && lng <= 74.5) {
    return { lang: "gu", region: "Gujarat", city: "Ahmedabad / Gujarat" };
  }
  // Punjab / Chandigarh (lat 29.5 - 32.5, lng 73.8 - 76.9)
  if (lat >= 29.5 && lat <= 32.5 && lng >= 73.8 && lng <= 76.9) {
    return { lang: "pa", region: "Punjab & Chandigarh", city: "Chandigarh / Punjab" };
  }
  // Odisha (lat 17.7 - 22.5, lng 81.3 - 87.5)
  if (lat >= 17.7 && lat <= 22.5 && lng >= 81.3 && lng <= 87.5) {
    return { lang: "or", region: "Odisha", city: "Bhubaneswar / Odisha" };
  }
  // Assam & North East (lat 24.0 - 28.0, lng 89.5 - 96.0)
  if (lat >= 24.0 && lat <= 28.0 && lng >= 89.5 && lng <= 96.0) {
    return { lang: "as", region: "Assam & North East", city: "Guwahati / Assam" };
  }
  // Default Northern / Central India -> Hindi
  return { lang: "hi", region: "North / Central India", city: "Delhi NCR / India" };
}

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentLanguage, setCurrentLanguageState] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem("jobshield_language_pref");
      if (saved) return saved;
    } catch {}
    return "en"; // Default language is English
  });

  const [displayMode, setDisplayModeState] = useState<"bilingual" | "native_only" | "english_only">(() => {
    try {
      const saved = localStorage.getItem("jobshield_display_mode");
      if (saved === "bilingual" || saved === "native_only" || saved === "english_only") return saved;
    } catch {}
    return "english_only"; // Default to clean English
  });

  const [detectedLocation, setDetectedLocation] = useState<DetectedLocation | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [customLanguages, setCustomLanguages] = useState<WorldLanguage[]>(() => {
    try {
      const saved = localStorage.getItem("jobshield_custom_languages");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const setLanguage = (code: LanguageCode) => {
    setCurrentLanguageState(code);
    try {
      localStorage.setItem("jobshield_language_pref", code);
    } catch {}
    if (code === "en") {
      setDisplayModeState("english_only");
      try {
        localStorage.setItem("jobshield_display_mode", "english_only");
      } catch {}
    } else {
      setDisplayModeState("bilingual");
      try {
        localStorage.setItem("jobshield_display_mode", "bilingual");
      } catch {}
    }
  };

  const setDisplayMode = (mode: "bilingual" | "native_only" | "english_only") => {
    setDisplayModeState(mode);
    try {
      localStorage.setItem("jobshield_display_mode", mode);
    } catch {}
  };

  const availableLanguages = [...ALL_WORLD_LANGUAGES, ...customLanguages];

  const addCustomLanguage = (customLang: WorldLanguage) => {
    setCustomLanguages((prev) => {
      const filtered = prev.filter((l) => l.code !== customLang.code);
      const next = [customLang, ...filtered];
      try {
        localStorage.setItem("jobshield_custom_languages", JSON.stringify(next));
      } catch (err) {
        console.error("Failed to persist custom language", err);
      }
      return next;
    });
    setLanguage(customLang.code);
  };

  // Optional user location detection
  const detectUserLocation = async (autoSwitchLang = false) => {
    setIsDetectingLocation(true);

    try {
      if (typeof window !== "undefined" && "geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            const res = getLanguageFromCoordinates(lat, lng);

            setDetectedLocation({
              city: res.city,
              regionName: res.region,
              country: "India",
              isAutoDetected: true,
              latitude: lat,
              longitude: lng,
            });

            if (autoSwitchLang) {
              setLanguage(res.lang);
            }
            setIsDetectingLocation(false);
          },
          (err) => {
            console.log("Geolocation permission skipped or unavailable, using timezone fallback:", err.message);
            fallbackTimezoneDetection(autoSwitchLang);
          },
          { timeout: 6000 }
        );
      } else {
        fallbackTimezoneDetection(autoSwitchLang);
      }
    } catch (e) {
      fallbackTimezoneDetection(autoSwitchLang);
    }
  };

  const fallbackTimezoneDetection = (autoSwitchLang = false) => {
    try {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      const userLang = navigator.language || "";

      let guessedLang: LanguageCode = "en";
      let regionDesc = "Global Network";

      if (userLang.includes("hi")) {
        guessedLang = "hi";
        regionDesc = "Hindi Region (Delhi / North India)";
      } else if (userLang.includes("kn")) {
        guessedLang = "kn";
        regionDesc = "Karnataka (Bengaluru Hub)";
      } else if (userLang.includes("ta")) {
        guessedLang = "ta";
        regionDesc = "Tamil Nadu (Chennai Hub)";
      } else if (userLang.includes("te")) {
        guessedLang = "te";
        regionDesc = "Telangana & AP (Hyderabad Hub)";
      } else if (userLang.includes("mr")) {
        guessedLang = "mr";
        regionDesc = "Maharashtra (Mumbai / Pune Hub)";
      } else if (userLang.includes("bn")) {
        guessedLang = "bn";
        regionDesc = "West Bengal (Kolkata Hub)";
      } else if (userLang.includes("ml")) {
        guessedLang = "ml";
        regionDesc = "Kerala (Kochi Hub)";
      } else if (userLang.includes("gu")) {
        guessedLang = "gu";
        regionDesc = "Gujarat (Ahmedabad Hub)";
      } else if (tz === "Asia/Kolkata" || tz === "Asia/Calcutta") {
        regionDesc = "Bengaluru, India (IST)";
      }

      setDetectedLocation({
        city: regionDesc,
        regionName: regionDesc,
        country: "Global",
        isAutoDetected: true,
      });

      if (autoSwitchLang && guessedLang !== "en") {
        setLanguage(guessedLang);
      }
    } catch (e) {
      // Keep English default
    } finally {
      setIsDetectingLocation(false);
    }
  };

  useEffect(() => {
    detectUserLocation(false);
  }, []);

  const t = (key: string): string => {
    if (displayMode === "english_only") {
      return TRANSLATIONS.en[key] || key;
    }
    const nativeText = TRANSLATIONS[currentLanguage]?.[key];
    if (nativeText) return nativeText;
    return TRANSLATIONS.en[key] || key;
  };

  const renderText = (key: string, customEnglishFallback?: string): React.ReactNode => {
    const englishText = customEnglishFallback || TRANSLATIONS.en[key] || key;
    const nativeText = TRANSLATIONS[currentLanguage]?.[key] || englishText;

    if (displayMode === "english_only" || currentLanguage === "en") {
      return englishText;
    }

    if (displayMode === "native_only") {
      return nativeText;
    }

    // Bilingual Mode: Render native text with English subtitle / secondary label
    return (
      <span className="inline-flex flex-col">
        <span className="font-semibold text-inherit">{nativeText}</span>
        {nativeText !== englishText && (
          <span className="text-[10px] font-normal text-inherit opacity-80 leading-tight">
            {englishText}
          </span>
        )}
      </span>
    );
  };

  return (
    <LanguageContext.Provider
      value={{
        currentLanguage,
        displayMode,
        detectedLocation,
        isDetectingLocation,
        availableLanguages,
        setLanguage,
        setDisplayMode,
        detectUserLocation,
        addCustomLanguage,
        t,
        renderText,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
};
