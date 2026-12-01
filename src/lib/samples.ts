export interface SampleCase {
  id: string;
  label: string;
  languageTag: string;
  badgeColor: "amber" | "rose" | "emerald";
  transcript: string;
  contextNote: string;
}

export const SAMPLE_CASES: SampleCase[] = [
  {
    id: "hinglish-fever",
    label: "Hinglish: 3-Day Fever + BP Meds",
    languageTag: "Hinglish • Prompt Review",
    badgeColor: "amber",
    transcript:
      "Doctor sahab, pichle teen din se shaam ko bukhar aa raha hai, raat ko thand bhi lagti hai aur kal se pet mein halka dard aur kamzori lag rahi hai. Main subah BP ki goli Telma 40 roz leta hoon, lekin kal raat se kuch khaya nahi hai.",
    contextNote: "Simulated OPD intake (Notice: drug allergies & exact temperature are omitted).",
  },
  {
    id: "hindi-redflag",
    label: "Hindi: Chest Tightness Red Flag",
    languageTag: "Hindi • Urgent Review",
    badgeColor: "rose",
    transcript:
      "डॉक्टर साहब, आज सुबह से सीने के बीच में भारीपन और जकड़न महसूस हो रही है, और थोड़ा चलने पर भी सांस फूल रही है। पसीना भी आ रहा है। मुझे पहले से शुगर की बीमारी है।",
    contextNote: "Simulated acute red-flag intake for urgent triage demonstration.",
  },
  {
    id: "english-pediatric",
    label: "English: Mild Cough & Sore Throat",
    languageTag: "English • Routine",
    badgeColor: "emerald",
    transcript:
      "Hi doctor, my 8-year-old son has had a dry cough and mild sore throat since yesterday evening. No high fever, he is drinking water normally and playing, and he has no known allergies. We gave him warm water and honey last night.",
    contextNote: "Simulated routine pediatric intake with allergy status stated.",
  },
];
