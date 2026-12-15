// English texts of the functions added in version 2: wizard, pictures, diary, assistant, family and pillbox.
import type { ReadingKind, ReadingLevel, Symptom } from "../domain/journal.ts";
import type { DayPart } from "../domain/tracking.ts";

export const moreEn = {
  clock: (date: Date) => date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(/\s/g, " "),
  back: "Back",
  next: "Next",
  save: "Save",
  remove: "Delete",
  days: { short: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], long: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] },
  sections: {
    health: { title: "My health", text: "How you are doing and what you write down." },
    more: { title: "More", text: "Tools, family and settings." },
  },
  wizard: {
    step: (n: number, of: number) => `Step ${n} of ${of}`,
    what: { title: "Which medicine is it?", hint: "Type its name", faster: "Or do it faster", scan: "Photo of the box", paste: "Copy the prescription", speak: "Say it out loud" },
    look: {
      title: "What does it look like?", text: "You will recognise it at a glance.", photos: "Official photos", none: "There are no official photos with that name. Use your own photo or a drawing.",
      own: "Take a photo of mine", drawing: "Use a drawing", faces: (code: string) => `Code ${code}`, note: "Photos of products sold in the United States. Yours can look different.", more: "See more photos",
      saved: "Your photo was saved.", failed: "That photo could not be used. Try another one.",
    },
    amount: { title: "How much do you take each time?", less: "Less", more: "More", meal: "With food?", meals: { none: "No matter", before: "Before eating", with: "While eating", after: "After eating" } },
    when: {
      title: "When do you take it?", modes: { times: "At fixed times", hours: "Every few hours", needed: "Only when I need it" },
      moments: { "07:00": "When I wake up", "08:00": "Breakfast", "13:00": "Lunch", "19:00": "Dinner", "22:00": "Bedtime" } as Record<string, string>,
      other: "Another time", addTime: "Add this time", day: "Which days?", every: "Every day", some: "Some days", gap: "Hours between two doses", start: "First dose of the day", max: "At most, how many in one day?",
    },
    until: { title: "For how long?", always: "With no end date", some: "For a number of days", how: "How many days?", stock: "How many do you have at home?", stockText: "Optional. We tell you before you run out." },
    summary: { title: "Is everything right?", change: "Change", changeName: (what: string) => `Change ${what.toLowerCase()}`, rows: { what: "Medicine", look: "Picture", amount: "Amount", when: "Times", until: "Duration" }, photo: "Official photo", own: "Your photo", drawing: "Drawing" },
  },
  plan: {
    times: (times: string) => `At ${times}`,
    hours: (h: number) => `Every ${h} hours`,
    needed: (h: number, max: number) => `Only when needed: every ${h} hours or more, up to ${max} a day`,
    everyDay: "Every day",
    until: (date: string) => `Until ${date}`,
    ongoing: "No end date",
    finished: "Treatment finished",
    meals: { before: "Before eating", with: "While eating", after: "After eating" },
  },
  need: {
    title: "When you need them", take: "Take one now", tooSoon: (time: string) => `Wait until ${time}`, dayLimit: (time: string) => `You reached the limit of the day. The next one, from ${time}.`,
    left: (n: number) => (n === 1 ? "You can take 1 more today" : `You can take ${n} more today`),
  },
  day: { also: "Also today", visit: "Appointment", done: "Done", undone: "Not done" },
  medicine: {
    info: "How I take it", home: "At home", refill: "I bought more", refillText: "How many units did you add?", together: "Can I take them together?", togetherText: "Checks your medicines against their official labels",
    box: "See the box and its label", boxText: "Asks the official library of the United States over the internet. Only the name of the medicine is sent.", boxAsk: "Search now", boxLoading: "Searching…",
    boxNone: "There are no photos for that name.", boxFailed: "It could not be searched. Check your internet and try again.", boxDate: (date: string) => `Label of ${date}`, boxOpen: "Read the full label",
  },
  health: {
    today: "How do you feel today?", levels: ["Very bad", "Bad", "So-so", "Good", "Very good"], symptoms: "Any discomfort?", felt: "Saved. Thank you for telling me.",
    symptom: { dizzy: "Dizziness", headache: "Headache", nausea: "Nausea", tired: "Tiredness", sleepless: "Slept badly", pain: "Pain", swelling: "Swelling", cough: "Cough" } satisfies Record<Symptom, string>,
    measures: "My measurements", add: "Write down", none: "Nothing written yet", progress: "My progress", progressText: "Doses taken and forgotten", visitsNone: "No appointment written",
    kinds: { pressure: "Blood pressure", glucose: "Glucose", weight: "Weight" } satisfies Record<ReadingKind, string>, units: { pressure: "mmHg", glucose: "mg/dL", weight: "kg" } satisfies Record<ReadingKind, string>,
    high: "High number", lowNumber: "Low number", value: "Value", bad: "Check the number: that value is not possible.", saved: "Saved",
    level: { usual: "In the usual range", high: "Above the usual range", low: "Below the usual range", urgent: "Very far from the usual range" } satisfies Record<ReadingLevel, string>,
    urgent: "If you feel unwell, seek medical help now.", talk: "Tell your doctor if it happens again.",
    sources: {
      pressure: "Limits: 140/90, World Health Organization; 180/120, American Heart Association. They are general and do not replace what your doctor told you.",
      glucose: "Limits: 70 and 180 mg/dL, American Diabetes Association. They are general and do not replace what your doctor told you.",
      weight: "Your doctor will tell you which weight is right for you.",
    } satisfies Record<ReadingKind, string>,
    chart: (name: string, n: number, last: string) => `${name}: ${n} measurements. The last one, ${last}.`, history: "All of them", removeOne: (what: string) => `Delete ${what}`,
    compare: (c: number, i: number) => `On the days you took everything, your high number averaged ${c}. On the other days, ${i}.`, compareNote: "It describes your notes; it does not prove a cause.",
  },
  visits: {
    title: "My appointments", text: "We remind you the day before and two hours before.", add: "Add an appointment", who: "Who is it with?", whoHint: "Cardiology, Dr. Ramos", where: "Where?", whereHint: "Hospital, floor, office",
    day: "What day?", hour: "What time?", questions: "What I want to ask", question: "Write a question", addQuestion: "Add question", past: "Past", noName: "Medical appointment", bad: "Choose a day and a time that have not passed.",
  },
  notes: { title: "Other reminders", text: "Anything you do not want to forget.", add: "Add a reminder", what: "What should I remind you of?", whatHint: "Call my daughter", daily: "Every day", none: "Nothing written. You can say: “remind me to call my daughter at 5”." },
  card: {
    title: "Emergency card", text: "What anyone should know if you cannot speak.", edit: "Fill in my card", name: "My full name", blood: "Blood type", allergies: "Allergies", conditions: "Illnesses", contact: "Who to call", phone: "Their phone", call: (name: string) => `Call ${name}`,
    meds: "Medicines I take", qr: "Any camera can read this code, even without internet.", qrLabel: "Code with the emergency card", empty: "Not written", heading: "EMERGENCY",
  },
  family: {
    title: "My family", text: "Send how your day is going to whoever takes care of you.", send: "Send my day", show: "Show the code", hide: "Hide the code", qrLabel: "Code with your day", private: "The day travels inside the link: no server keeps it. It is a photo of this moment and does not update by itself.",
    message: (name: string) => `${name ? `${name}: this` : "This"} is how my medicines are going today:`, viewTitle: (name: string) => (name ? `How ${name} is doing` : "How the day is going"), viewAt: (date: string) => `As of ${date}`, week: (n: number) => `${n} % of the doses of the last 7 days`,
    viewNone: "No doses today.", viewOpen: "Use MediFácil for my medicines", sent: "Ready to send.", copied: "Link copied. Paste it in a message.", manual: "Copy this link:",
  },
  box: {
    title: "Fill my pillbox", text: "Fill the week once, without counting in your head.", take: "First take out", units: (n: number, name: string) => `${n} of ${name}`, missing: (n: number) => `You are ${n} short`, start: "Start filling", done: "Your pillbox is ready", doneText: "Keep it away from children and humidity.",
    of: (n: number, all: number) => `${n} of ${all}`, put: "Put here", ready: "Done, next one", none: "There are no tablets or capsules planned for this week.", part: { morning: "Morning", afternoon: "Afternoon", night: "Night" } satisfies Record<DayPart, string>,
  },
  finder: {
    title: "Which pill is this?", text: "Take a photo of a loose pill and see which ones it looks like.", photo: "Take the photo", again: "Another photo", tips: ["One pill only", "On plain paper", "With good light"], code: "Does it have letters or numbers?", codeHint: "For example: L484", codeText: "It is the surest way to tell them apart.",
    reading: "Looking at the photo…", mine: "Among your medicines", mineYes: "The most alike", mineNo: "Compare it with your photos.", others: "It looks like these", none: "No pill of the list matches. Ask your pharmacist.",
    warning: "Many pills look alike. Never take one only because the app says it looks like it: confirm it with your pharmacist.", more: "See more",
    problem: {
      notFound: "I cannot see a pill. Put it on paper of another colour.", tooSmall: "It is too far away. Bring the camera closer.", cut: "It is cut off. Leave space around it.", several: "There is more than one thing. Leave only one pill.", unclear: "The photo is not clear. Use more light and a plain background.",
    }, use: "Photos: U.S. National Library of Medicine",
  },
  medi: {
    title: "Talk to Medi", short: "Talk", hello: "Press the button and tell me what you need.", press: "Press to speak", listening: "I am listening…", stop: "Done", type: "Or type it here", send: "Send", heard: (text: string) => `“${text}”`,
    examples: "You can say", samples: ["I took my losartan", "Remind me to take ibuprofen every 8 hours for 5 days", "My blood pressure is 130 over 85", "Appointment with the cardiologist on Friday at 3", "Remind me to call my son at 5 pm", "What do I take now?"],
    yes: "Yes, save it", no: "No", change: "Review it first", done: "Done, it was saved.", failed: "It could not be saved. Check the data and try again.", cancelled: "All right, nothing was saved.", didYouMean: "I did not understand well. Did you mean…?", unknown: "I did not understand. Try with one of these phrases.",
    voice: {
      none: "This browser cannot listen. Type what you need and I will answer the same way.", ask: "To turn your voice into text, this device uses the service of its maker, over the internet. MediFácil does not keep the audio.", accept: "I agree, use my voice", reject: "I prefer to type",
      denied: "The microphone is blocked. Allow it in the settings of the browser or phone.", silence: "I did not hear anything. Press and speak near the phone.", error: "The voice could not be read. Try again or type it.", device: "Your voice is turned into text on this device.",
    },
    ask: { hour: "At what time?", day: "What day?", lower: "And the low number?", medicine: "Which medicine?", what: "What should I remind you of?" },
    confirm: {
      dose: (name: string, time: string) => `Do I log ${name}, the ${time} dose, as taken?`, need: (name: string) => `Do I log one dose of ${name} now?`, medicine: (name: string, plan: string) => `Do I add ${name}? ${plan}.`,
      reading: (what: string) => `Do I write down ${what}?`, feeling: (what: string) => `Do I write down that you feel: ${what}?`, visit: (who: string, when: string) => `Do I write down ${who}, ${when}?`, note: (what: string, when: string) => `Do I remind you: ${what}, ${when}?`, daily: (time: string) => `every day at ${time}`,
    },
    say: {
      emergency: "This can be an emergency. Call 106 (SAMU) or 116 (firefighters) now, or go to the nearest hospital.", call: (n: string) => `Call ${n}`,
      nextIs: (name: string, amount: string, when: string) => `Next is ${name}, ${amount}, ${when}.`, now: "now", at: (time: string) => `at ${time}`, tomorrowAt: (time: string) => `tomorrow at ${time}`, nothing: "You have nothing left to take today.", noMeds: "You have no medicines yet. Tell me one and I will add it.",
      today: (n: number, list: string) => `Today you have ${n} doses: ${list}.`, taken: (name: string, time: string) => `Yes. You logged ${name} at ${time}.`, notTaken: (name: string) => `There is no dose of ${name} logged today.`, takenAll: (done: number, all: number) => `Today you have taken ${done} of ${all}.`,
      missed: "Do not double the dose. If little time has passed, you can still log it in Today. If it is almost time for the next one, follow the leaflet or ask your pharmacist.", progress: (n: number) => `In the last 7 days you took ${n} % of your doses.`, noProgress: "There are no doses to count yet.",
      visit: (who: string, when: string) => `Your next appointment is ${who}, ${when}.`, noVisit: "You have no appointment written down.", reading: (what: string, when: string) => `The last one was ${what}, ${when}.`, noReading: "You have no measurements written down.",
      stock: (name: string, days: number) => `You have ${name} for ${days} days.`, noStock: "I do not know how many you have left. Write it in the page of the medicine.", noDose: "I did not find a dose to log now. Look for it in Today.",
      canTake: (name: string, list: string) => `The official labels mention ${name} together with ${list}. Ask your doctor or pharmacist before taking it.`, canTakeNone: (name: string) => `I found no mention between ${name} and your medicines, but that does not prove it is safe. Ask your pharmacist.`, canTakeUnknown: "That one is not in my list, so I cannot check it. Ask your pharmacist.",
      about: (name: string) => `I cannot explain treatments. Your pharmacist or the official label of ${name} can tell you what it is for.`, aboutUnknown: "I cannot explain treatments. Ask your pharmacist.", help: "I can log doses, add medicines, write down your blood pressure, your appointments and reminders, and tell you what comes next.", thanks: "I am here for whatever you need.", tooSoon: (name: string, time: string) => `It is too soon for another ${name}. Wait until ${time}.`,
    },
    intents: { logDose: "I took my medicine", addMedicine: "Add a medicine", reading: "Write down a measurement", visit: "Write down an appointment", note: "Set a reminder", next: "What do I take now?", progress: "How am I doing?", stock: "How many do I have left?", feeling: "Say how I feel" },
  },
  print: { button: "Print or save as PDF", text: "One page with your last 4 weeks, your measurements and your questions.", questions: "Questions for the appointment", readings: "Measurements", range: (n: number, min: string, max: string) => `${n} measurements, from ${min} to ${max}` },
  menu: {
    tools: "Tools", people: "My people", app: "The app", pill: "Photo of a loose pill", report: "Send my progress", reportText: "Text, PDF or clinical file", reminders: "Dose reminders", remindersText: "Second reminder and calendar", look: "Appearance", lookText: "Letter size, colours and language", data: "My data", dataText: "Copy, restore or delete", how: "How it works", howText: "Short video", about: "About", aboutText: "Sources, limits and quality", quality: "See the quality dashboard",
  },
};
export type MoreTexts = typeof moreEn;
