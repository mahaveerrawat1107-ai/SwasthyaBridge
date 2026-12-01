export type AppLang = "en" | "hi";

export interface Translations {
  brandName: string;
  brandSubtitle: string;
  liveDemoBadge: string;
  poweredBy: string;
  languageLabel: string;
  nav: {
    intake: string;
    handoff: string;
    samples: string;
    guide: string;
  };
  intake: {
    title: string;
    subtitle: string;
    trySamplesLink: string;
    notesLabel: string;
    notesPlaceholder: string;
    photoLabel: string;
    photoAttach: string;
    submitBtn: string;
    submittingBtn: string;
    errorEmpty: string;
    loadedSamplePrefix: string;
  };
  recorder: {
    title: string;
    subtitle: string;
    startBtn: string;
    rerecordBtn: string;
    stopBtn: string;
    clearBtn: string;
    micUnsupported: string;
    micDenied: string;
  };
  samples: {
    title: string;
    subtitle: string;
    demoBadge: string;
    loadAndRunBtn: string;
    loadOnlyBtn: string;
  };
  handoff: {
    loadingTitle: string;
    loadingDesc: string;
    emptyBadge: string;
    emptyTitle: string;
    emptyDesc: string;
    goToIntakeBtn: string;
    goToSamplesBtn: string;
    doctorTab: string;
    patientTab: string;
    chiefComplaint: string;
    timeline: string;
    symptoms: string;
    noneStated: string;
    medsHistory: string;
    noneMentioned: string;
    allergies: string;
    missingInfoTitle: string;
    followupTitle: string;
    audioNotesLabel: string;
    patientVerifyTitle: string;
    patientVerifyHint: string;
    copyBtn: string;
    copiedBtn: string;
    newPatientBtn: string;
    invalidIntakeTitle: string;
    invalidIntakeFallback: string;
    urgency: {
      routine: string;
      prompt_review: string;
      urgent_review: string;
    };
  };
  guide: {
    title: string;
    subtitle: string;
    cards: {
      title: string;
      desc: string;
    }[];
    guardrailsTitle: string;
    guardrails: string[];
  };
}

export const TRANSLATIONS: Record<AppLang, Translations> = {
  en: {
    brandName: "SwasthyaBridge",
    brandSubtitle: "Non-Diagnostic Clinical Intake",
    liveDemoBadge: "Live Demo",
    poweredBy: "Powered by Gemini API",
    languageLabel: "App Language",
    nav: {
      intake: "Intake",
      handoff: "Handoff",
      samples: "Samples",
      guide: "Safety & AI",
    },
    intake: {
      title: "Patient Intake Studio",
      subtitle: "Record voice in Hindi, Hinglish, or English—or attach a prescription photo.",
      trySamplesLink: "Want a quick test? Try Sample OPD Cases →",
      notesLabel: "Patient Statement / Additional Notes (Optional)",
      notesPlaceholder: "Type or edit patient statement in Hindi, Hinglish, or English...",
      photoLabel: "Prescription / Report Photo (Optional)",
      photoAttach: "Attach prescription or lab report (JPEG / PNG)",
      submitBtn: "Generate Doctor Handoff",
      submittingBtn: "Generating Structured Handoff...",
      errorEmpty: "Please record voice, enter patient notes, or choose a sample case.",
      loadedSamplePrefix: "Loaded sample:",
    },
    recorder: {
      title: "Voice Input (Hindi / Hinglish / English)",
      subtitle: "Speak naturally up to 60 seconds. Raw audio goes directly to Gemini.",
      startBtn: "Start Recording",
      rerecordBtn: "Re-record Voice",
      stopBtn: "Stop Recording",
      clearBtn: "Clear Audio",
      micUnsupported: "Microphone recording is not supported in this browser. Use Samples or text input.",
      micDenied: "Microphone permission denied. You can still type notes or use Sample OPD Cases.",
    },
    samples: {
      title: "Sample OPD Cases",
      subtitle: "Simulated patient statements (clearly labeled Demo Data) for instant live Gemini testing.",
      demoBadge: "Sample Demo Data",
      loadAndRunBtn: "Run with Gemini",
      loadOnlyBtn: "Load into Intake",
    },
    handoff: {
      loadingTitle: "Synthesizing Clinical Handoff...",
      loadingDesc: "Gemini is processing multilingual input, structuring the timeline, and checking for missing details.",
      emptyBadge: "Doctor Handoff View",
      emptyTitle: "No Handoff Generated Yet",
      emptyDesc: "Record a patient voice note in Intake or run one of the Sample OPD Cases to see the structured handoff here.",
      goToIntakeBtn: "Go to Patient Intake",
      goToSamplesBtn: "Try a Sample Case",
      doctorTab: "Doctor Handoff (English)",
      patientTab: "Patient Recap",
      chiefComplaint: "Chief Complaint",
      timeline: "Symptom Timeline",
      symptoms: "Reported Symptoms",
      noneStated: "None explicitly stated",
      medsHistory: "Medications & History",
      noneMentioned: "None mentioned",
      allergies: "Allergies",
      missingInfoTitle: "Missing Information — Ask Patient",
      followupTitle: "Suggested Follow-Up Questions",
      audioNotesLabel: "Audio / Clarity Notes:",
      patientVerifyTitle: "Patient Verification Summary",
      patientVerifyHint: "Please confirm with the doctor or nurse if anything needs to be corrected or added.",
      copyBtn: "Copy Doctor Note",
      copiedBtn: "Copied!",
      newPatientBtn: "New Patient",
      invalidIntakeTitle: "Limited or Non-Clinical Input Detected",
      invalidIntakeFallback: "Please provide symptom or health intake details.",
      urgency: {
        routine: "Routine Review",
        prompt_review: "Prompt Review",
        urgent_review: "Urgent Review",
      },
    },
    guide: {
      title: "Safety Guardrails & Gemini Architecture",
      subtitle: "How SwasthyaBridge keeps clinical intake fast, structured, and strictly non-diagnostic.",
      cards: [
        {
          title: "1. Native Multimodal Audio",
          desc: "Browser audio goes directly to Gemini without a separate speech-to-text service, preserving Hindi, Hinglish, and English context.",
        },
        {
          title: "2. Strict JSON + Zod Validation",
          desc: "Every response is enforced via Gemini responseSchema and validated on the server with Zod before rendering.",
        },
        {
          title: "3. Missing-Info Detector",
          desc: "Instead of guessing allergies or timelines, Gemini explicitly flags omitted details for the human doctor to ask.",
        },
        {
          title: "4. Zero Diagnosis Guarantee",
          desc: "System Instructions strictly forbid diagnosing diseases or prescribing medicines—empowering clinicians, never replacing them.",
        },
      ],
      guardrailsTitle: "Active Clinical Safety Rules",
      guardrails: [
        "Never diagnoses diseases, conditions, or syndromes.",
        "Never prescribes, recommends, or adjusts medications.",
        "Separates observed patient statements from follow-up questions.",
        "Flags unclear audio or blurry prescriptions instead of hallucinating.",
      ],
    },
  },
  hi: {
    brandName: "SwasthyaBridge",
    brandSubtitle: "Non-Diagnostic Clinical Intake",
    liveDemoBadge: "Live डेमो",
    poweredBy: "Gemini API द्वारा संचालित",
    languageLabel: "ऐप भाषा",
    nav: {
      intake: "मरीज़ Intake",
      handoff: "डॉक्टर Handoff",
      samples: "Sample केस",
      guide: "सुरक्षा और AI",
    },
    intake: {
      title: "Patient Intake स्टूडियो",
      subtitle: "हिंदी, Hinglish या English में बोलें—या पुरानी पर्ची (Prescription) की फोटो जोड़ें।",
      trySamplesLink: "जल्दी टेस्ट करना है? Sample OPD केस देखें →",
      notesLabel: "मरीज़ का बयान / अतिरिक्त नोट्स (Optional)",
      notesPlaceholder: "हिंदी, Hinglish या English में लक्षण लिखें या एडिट करें...",
      photoLabel: "पुरानी पर्ची / रिपोर्ट की फोटो (Optional)",
      photoAttach: "Prescription या Lab Report की फोटो चुनें (JPEG / PNG)",
      submitBtn: "डॉक्टर Handoff बनाएं",
      submittingBtn: "Handoff तैयार हो रहा है...",
      errorEmpty: "कृपया आवाज़ रिकॉर्ड करें, नोट्स लिखें, या कोई Sample केस चुनें।",
      loadedSamplePrefix: "लोड किया गया Sample:",
    },
    recorder: {
      title: "Voice रिकॉर्डिंग (हिंदी / Hinglish / English)",
      subtitle: "60 सेकंड तक आराम से बोलें। ऑडियो सीधे Gemini API को भेजा जाता है।",
      startBtn: "रिकॉर्डिंग शुरू करें",
      rerecordBtn: "दोबारा रिकॉर्ड करें",
      stopBtn: "रिकॉर्डिंग रोकें",
      clearBtn: "ऑडियो हटाएं",
      micUnsupported: "इस ब्राउज़र में माइक सपोर्ट नहीं है। कृपया Sample केस या टेक्स्ट का उपयोग करें।",
      micDenied: "माइक की अनुमति नहीं मिली। आप अभी भी टेक्स्ट लिख सकते हैं या Sample केस चला सकते हैं।",
    },
    samples: {
      title: "Sample OPD केस",
      subtitle: "तुरंत लाइव Gemini टेस्टिंग के लिए तैयार मरीज़ उदाहरण (Demo Data)।",
      demoBadge: "Sample Demo डेटा",
      loadAndRunBtn: "Gemini से चलाएं",
      loadOnlyBtn: "Intake में लोड करें",
    },
    handoff: {
      loadingTitle: "Clinical Handoff तैयार हो रहा है...",
      loadingDesc: "Gemini आपकी भाषा समझकर लक्षणों की टाइमलाइन और ज़रूरी सवाल तैयार कर रहा है।",
      emptyBadge: "डॉक्टर Handoff व्यू",
      emptyTitle: "अभी कोई Handoff तैयार नहीं है",
      emptyDesc: "स्ट्रक्चर्ड रिपोर्ट देखने के लिए Intake में आवाज़ रिकॉर्ड करें या कोई Sample OPD केस चलाएं।",
      goToIntakeBtn: "Patient Intake पर जाएं",
      goToSamplesBtn: "Sample केस चलाएं",
      doctorTab: "डॉक्टर Handoff (English)",
      patientTab: "मरीज़ Recap",
      chiefComplaint: "मुख्य समस्या (Chief Complaint)",
      timeline: "लक्षणों की टाइमलाइन",
      symptoms: "बताए गए लक्षण",
      noneStated: "स्पष्ट रूप से नहीं बताया गया",
      medsHistory: "दवाइयाँ और पिछला इतिहास",
      noneMentioned: "कोई उल्लेख नहीं",
      allergies: "एलर्जी (Allergies)",
      missingInfoTitle: "अधूरी जानकारी — मरीज़ से पूछें",
      followupTitle: "डॉक्टर के लिए फॉलो-अप सवाल",
      audioNotesLabel: "ऑडियो / स्पष्टता नोट्स:",
      patientVerifyTitle: "मरीज़ के लिए आसान सारांश",
      patientVerifyHint: "कृपया डॉक्टर या नर्स को बताएं कि क्या सारी जानकारी सही लिखी गई है।",
      copyBtn: "Doctor Note कॉपी करें",
      copiedBtn: "कॉपी हो गया!",
      newPatientBtn: "नया मरीज़",
      invalidIntakeTitle: "स्वास्थ्य से जुड़ी जानकारी कम या अस्पष्ट है",
      invalidIntakeFallback: "कृपया लक्षणों या स्वास्थ्य से जुड़ी जानकारी दें।",
      urgency: {
        routine: "Routine (सामान्य)",
        prompt_review: "Prompt Review (शीघ्र जांच)",
        urgent_review: "Urgent Review (तुरंत जांच)",
      },
    },
    guide: {
      title: "सुरक्षा नियम और Gemini AI आर्किटेक्चर",
      subtitle: "SwasthyaBridge कैसे तेज़, सुरक्षित और बिना डायग्नोसिस के Clinical Intake तैयार करता है।",
      cards: [
        {
          title: "1. Native Multimodal Audio",
          desc: "ब्राउज़र का ऑडियो बिना किसी अलग Speech-to-Text टूल के सीधे Gemini को जाता है, जिससे हिंदी और Hinglish बिल्कुल सही समझ आती है।",
        },
        {
          title: "2. Strict JSON + Zod Validation",
          desc: "हर आउटपुट Gemini responseSchema और सर्वर-साइड Zod से वेरिफाई होता है ताकि UI कभी क्रैश न हो।",
        },
        {
          title: "3. Missing-Info अलर्ट",
          desc: "अंदाज़ा लगाने के बजाय Gemini साफ बताता है कि मरीज़ ने एलर्जी या दवाइयों के बारे में क्या नहीं बताया।",
        },
        {
          title: "4. Zero Diagnosis गारंटी",
          desc: "System Instructions सख्ती से किसी भी बीमारी की पहचान या दवाई लिखने से रोकते हैं—यह सिर्फ डॉक्टर की मदद के लिए है।",
        },
      ],
      guardrailsTitle: "सक्रिय क्लिनिकल सुरक्षा नियम",
      guardrails: [
        "कभी किसी बीमारी का Diagnosis नहीं करता।",
        "कभी कोई दवाई या इलाज नहीं सुझाता।",
        "मरीज़ के बताए तथ्यों और डॉक्टर के सवालों को अलग रखता है।",
        "अस्पष्ट ऑडियो या धुंधली पर्ची होने पर साफ चेतावनी देता है।",
      ],
    },
  },
};
