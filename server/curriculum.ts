export interface Exercise {
  id: string;
  type: 'SPEAK_SENTENCE' | 'TRANSLATE_HINGLISH' | 'LISTEN_REPEAT' | 'FILL_BLANK' | 'REORDER_SENTENCE';
  prompt: string; // The exercise prompt
  promptHinglish: string; // Roman Hindi prompt explanation
  targetSentence: string; // Correct English answer
  options?: string[]; // Multiple choice options or scrambled words
  phoneticGuide?: string; // Roman Hindi phonetic breakdown
  grammarTip?: string; // Why this is correct in Hinglish
  audioHint?: string; // Target audio transcript
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  titleHinglish: string;
  description: string;
  descriptionHinglish: string;
  xpReward: number;
  order: number;
  exercises: Exercise[];
}

export interface Unit {
  id: string;
  title: string;
  titleHinglish: string;
  description: string;
  descriptionHinglish: string;
  badge: string;
  order: number;
  lessons: Lesson[];
}

export const CURRICULUM_DATA: Unit[] = [
  {
    id: 'unit-1',
    title: 'Foundations & Everyday Greetings',
    titleHinglish: 'Basics Aur Rozmarra Ki Greetings',
    description: 'Master first impressions, confident self-introductions, and basic small talk.',
    descriptionHinglish: 'Confident self-introduction aur pehli baatcheet seekhein bina kisi jhijhak ke.',
    badge: 'bamboo_sprout',
    order: 1,
    lessons: [
      {
        id: 'u1-l1',
        unitId: 'unit-1',
        title: 'Confident Introductions',
        titleHinglish: 'Apna Parichay Confidence Se Dein',
        description: 'How to introduce yourself professionally and casually.',
        descriptionHinglish: 'Apna introduction kaise karein bina "Myself Rohan" bole.',
        xpReward: 20,
        order: 1,
        exercises: [
          {
            id: 'ex-1-1',
            type: 'SPEAK_SENTENCE',
            prompt: 'Say hello and introduce yourself clearly:',
            promptHinglish: 'Pura sentence mic button dabakar boliye:',
            targetSentence: 'Hello, my name is Rohan and I am delighted to meet you.',
            phoneticGuide: 'He-lo, my neym iz Ro-han and aay am di-lai-ted to meet yu.',
            grammarTip: 'Common mistake: Kabhi "Myself Rohan" mat boliye, hamesha "My name is Rohan" ya "I am Rohan" use karein!',
          },
          {
            id: 'ex-1-2',
            type: 'TRANSLATE_HINGLISH',
            prompt: 'Translate to English: "Main aapse milkar bohot khush hua."',
            promptHinglish: 'Neeche diye options mein se correct English chunein:',
            targetSentence: 'I am very pleased to meet you.',
            options: [
              'I am very pleased to meet you.',
              'I am very happy for meeting you.',
              'Myself happy to meet with you.',
              'Me glad in meeting you.',
            ],
            grammarTip: '"Pleased to meet you" bohot polite aur natural lagta hai professional baatcheet mein.',
          },
          {
            id: 'ex-1-3',
            type: 'REORDER_SENTENCE',
            prompt: 'Rearrange words to make a polite inquiry:',
            promptHinglish: 'Words ko sahi order mein tap karein:',
            targetSentence: 'How has your day been so far?',
            options: ['How', 'been', 'day', 'has', 'your', 'so', 'far?'],
            grammarTip: '"How has your day been so far?" ka matlab hai: "Abhi tak aapka din kaisa raha?"',
          },
          {
            id: 'ex-1-4',
            type: 'FILL_BLANK',
            prompt: 'Where are you currently ___ ?',
            promptHinglish: 'Blank mein sahi word bhariye:',
            targetSentence: 'based',
            options: ['based', 'put-up', 'situated', 'staying-at'],
            grammarTip: 'Professional English mein "Where do you put up?" bolne ke bajaye "Where are you based?" ya "Where do you live?" bolte hain.',
          },
        ],
      },
      {
        id: 'u1-l2',
        unitId: 'unit-1',
        title: 'Fixing Common Hinglish Mistakes',
        titleHinglish: 'Aam Hinglish Galtiyan Sudhaarein',
        description: 'Eliminate awkward phrasing like "revert back" and "prepone".',
        descriptionHinglish: 'Woh galtiyan jo hum roz bolte hain par native English mein ajeeb lagti hain.',
        xpReward: 25,
        order: 2,
        exercises: [
          {
            id: 'ex-2-1',
            type: 'FILL_BLANK',
            prompt: 'Please ___ to this email by tomorrow evening.',
            promptHinglish: '"Revert back" redundant hai. Sahi option chunein:',
            targetSentence: 'reply',
            options: ['reply', 'revert back', 'answer back', 'repeat'],
            grammarTip: '"Revert" ka matlab pehle se hi return hota hai, isliye "revert back" galat hai. Simply "reply" ya "revert" kahein.',
          },
          {
            id: 'ex-2-2',
            type: 'SPEAK_SENTENCE',
            prompt: 'Practice saying complete agreement naturally:',
            promptHinglish: '"I am agree" ke badle yeh natural sentence boliye:',
            targetSentence: 'I completely agree with your perspective.',
            phoneticGuide: 'Aay kum-pleet-ly uh-gree with yor per-spec-tiv.',
            grammarTip: 'Kabhi "I am agree" mat kahein! "Agree" ek verb hai, isliye seedha "I agree" ya "I agree with you" bole.',
          },
          {
            id: 'ex-2-3',
            type: 'TRANSLATE_HINGLISH',
            prompt: 'Translate: "Kya hum meeting ko thoda jaldi reschedule kar sakte hain?"',
            promptHinglish: '"Prepone" ke bajaye natural global phrasing use karein:',
            targetSentence: 'Can we move the meeting to an earlier time?',
            options: [
              'Can we move the meeting to an earlier time?',
              'Can we prepone the meeting right now?',
              'Can we take meeting earlier before?',
              'Can we push the meeting backward?',
            ],
            grammarTip: '"Prepone" Indian English word hai par international corporate world mein "move forward" ya "move to an earlier time" prefer kiya jata hai.',
          },
        ],
      },
    ],
  },
  {
    id: 'unit-2',
    title: 'Workplace & Interview Fluency',
    titleHinglish: 'Office Aur Job Interview Mein Fluency',
    description: 'Ace corporate calls, interviews, updates, and presentations.',
    descriptionHinglish: 'Job interviews aur meetings mein bina darr ke English mein baat karein.',
    badge: 'golden_bamboo',
    order: 2,
    lessons: [
      {
        id: 'u2-l1',
        unitId: 'unit-2',
        title: 'Answering: "Tell Me About Yourself"',
        titleHinglish: 'Interview Ka Pehla Question Kaise Handle Karein',
        description: 'Structured 3-part framework for job interviews.',
        descriptionHinglish: 'Past, Present aur Future goal ko smoothly connect karna seekhein.',
        xpReward: 30,
        order: 1,
        exercises: [
          {
            id: 'ex-3-1',
            type: 'SPEAK_SENTENCE',
            prompt: 'Deliver this professional opening sentence:',
            promptHinglish: 'Mic on karke saaf aawaz mein pronounce karein:',
            targetSentence: 'I have over three years of experience building modern web applications.',
            phoneticGuide: 'Aay hav oh-ver three yeerz of ex-peer-ee-yens bil-ding mo-dern web ap-li-kay-shuns.',
            grammarTip: '"I am having 3 years experience" mat kahiye. Hamesha "I have 3 years of experience" use karein.',
          },
          {
            id: 'ex-3-2',
            type: 'FILL_BLANK',
            prompt: 'In my previous role, I was responsible ___ managing client escalations.',
            promptHinglish: 'Sahi preposition select karein:',
            targetSentence: 'for',
            options: ['for', 'to', 'of', 'in'],
            grammarTip: '"Responsible" ke baad hamesha preposition "for" aur verb+ing aata hai (Responsible for managing).',
          },
          {
            id: 'ex-3-3',
            type: 'REORDER_SENTENCE',
            prompt: 'Arrange the sentence showing career ambition:',
            promptHinglish: 'Words tap karke correct order banayein:',
            targetSentence: 'I am eager to contribute to your team.',
            options: ['I', 'am', 'eager', 'to', 'contribute', 'to', 'your', 'team.'],
            grammarTip: '"I am eager to contribute" ka arth hai: Main aapki team mein apna behtareen yogdaan dene ke liye utsuk hoon.',
          },
        ],
      },
      {
        id: 'u2-l2',
        unitId: 'unit-2',
        title: 'Polite Disagreements & Asking Questions',
        titleHinglish: 'Meetings Mein Politely Disagree Kaise Karein',
        description: 'How to sound constructive without being defensive.',
        descriptionHinglish: 'Bina rude lage apna point of view rakhna seekhein.',
        xpReward: 25,
        order: 2,
        exercises: [
          {
            id: 'ex-4-1',
            type: 'TRANSLATE_HINGLISH',
            prompt: 'Translate: "Main aapki baat samajh raha hoon, lekin ek doosra angle bhi hai."',
            promptHinglish: 'Diplomatic English phrase chunein:',
            targetSentence: 'I see your point, however there is another perspective to consider.',
            options: [
              'I see your point, however there is another perspective to consider.',
              'You are wrong because I have second angle.',
              'I understand you but my thinking is different.',
              'No you cannot say that because another point.',
            ],
            grammarTip: '"I see your point, however..." se samne wale ko respect milti hai aur aapka counter-argument professional lagta hai.',
          },
          {
            id: 'ex-4-2',
            type: 'SPEAK_SENTENCE',
            prompt: 'Speak this constructive suggestion:',
            promptHinglish: 'Smooth rhythm aur natural pauses ke saath boliye:',
            targetSentence: 'Could you please elaborate on that idea a bit more?',
            phoneticGuide: 'Kud yu pleez ee-lab-o-rayt on dat aay-dee-uh uh bit mor?',
            grammarTip: '"What you said?" bolne ke bajaye "Could you elaborate?" bolne se aapka executive presence badhta hai.',
          },
        ],
      },
    ],
  },
  {
    id: 'unit-3',
    title: 'Real-Life Social & Travel Scenarios',
    titleHinglish: 'Restaurant, Shopping Aur Travel Conversations',
    description: 'Ordering food, asking for bill, polite requests, and small talk.',
    descriptionHinglish: 'Café mein order karna, cab book karna aur travel mein baat karna.',
    badge: 'silver_trophy',
    order: 3,
    lessons: [
      {
        id: 'u3-l1',
        unitId: 'unit-3',
        title: 'Ordering at a Café or Restaurant',
        titleHinglish: 'Café Aur Restaurant Mein Ordering',
        description: 'Order food with confidence like a native speaker.',
        descriptionHinglish: 'Bina hesitate kiye waiter se politely baat karein.',
        xpReward: 20,
        order: 1,
        exercises: [
          {
            id: 'ex-5-1',
            type: 'SPEAK_SENTENCE',
            prompt: 'Politely order a beverage:',
            promptHinglish: 'Natural smile aur tone ke saath bolkar practice karein:',
            targetSentence: 'Could I please get an iced latte with oat milk?',
            phoneticGuide: 'Kud aay pleez get an ayst lah-tay with oht milk?',
            grammarTip: '"Give me coffee" bolna blunt lagta hai. Hamesha "Could I please get..." ya "I would like to have..." use karein.',
          },
          {
            id: 'ex-5-2',
            type: 'FILL_BLANK',
            prompt: 'Could we please have the ___, whenever you get a chance?',
            promptHinglish: 'Bill mangne ka polite tareeqa:',
            targetSentence: 'bill',
            options: ['bill', 'check-receipt', 'money-paper', 'final-price'],
            grammarTip: '"Whenever you get a chance" ek polite softener phrase hai jo request ko extra courteous banata hai.',
          },
        ],
      },
    ],
  },
];

