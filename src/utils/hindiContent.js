import { hindiArticlesBySlug } from '../constants/hindiArticles';

const specializationHindiMap = {
  general: 'सामान्य चिकित्सक',
  'general physician': 'सामान्य चिकित्सक',
  'general health': 'सामान्य स्वास्थ्य',
  cardiology: 'हृदय रोग विशेषज्ञ',
  cardiologist: 'हृदय रोग विशेषज्ञ',
  dermatology: 'त्वचा रोग विशेषज्ञ',
  dermatologist: 'त्वचा रोग विशेषज्ञ',
  orthopedics: 'हड्डी रोग विशेषज्ञ',
  orthopedic: 'हड्डी रोग विशेषज्ञ',
  pediatrics: 'बाल रोग विशेषज्ञ',
  pediatrician: 'बाल रोग विशेषज्ञ',
  gynecology: 'स्त्री रोग विशेषज्ञ',
  gynecologist: 'स्त्री रोग विशेषज्ञ',
  ent: 'कान, नाक, गला विशेषज्ञ',
  neurology: 'मस्तिष्क एवं नस रोग विशेषज्ञ',
  ophthalmology: 'नेत्र रोग विशेषज्ञ',
  dental: 'दंत चिकित्सक',
  dentist: 'दंत चिकित्सक',
  psychiatry: 'मनोरोग विशेषज्ञ',
  'mental health': 'मानसिक स्वास्थ्य',
  endocrinology: 'मधुमेह एवं हार्मोन विशेषज्ञ',
  nutrition: 'पोषण एवं आहार',
  ayurveda: 'आयुर्वेद चिकित्सक',
};

const cityHindiMap = {
  delhi: 'दिल्ली',
  'new delhi': 'नई दिल्ली',
  mumbai: 'मुंबई',
  bangalore: 'बेंगलुरु',
  bengaluru: 'बेंगलुरु',
  chennai: 'चेन्नई',
  ahmedabad: 'अहमदाबाद',
  hyderabad: 'हैदराबाद',
  jaipur: 'जयपुर',
  chandigarh: 'चंडीगढ़',
  pune: 'पुणे',
  kolkata: 'कोलकाता',
  lucknow: 'लखनऊ',
  patna: 'पटना',
  varanasi: 'वाराणसी',
  kanpur: 'कानपुर',
  bhopal: 'भोपाल',
  indore: 'इंदौर',
  nagpur: 'नागपुर',
  surat: 'सूरत',
  noida: 'नोएडा',
  gurugram: 'गुरुग्राम',
  gurgaon: 'गुड़गांव',
  india: 'भारत',
};

const nameWordHindiMap = {
  dr: 'डॉ.',
  dietitian: 'डायटीशियन',
  amit: 'अमित',
  amitesh: 'अमितेश',
  ananya: 'अनन्या',
  ananth: 'अनंत',
  arvind: 'अरविंद',
  ashok: 'अशोक',
  bhardwaj: 'भारद्वाज',
  deepak: 'दीपक',
  deshmukh: 'देशमुख',
  agarwal: 'अग्रवाल',
  kapoor: 'कपूर',
  kavita: 'कविता',
  kulkarni: 'कुलकर्णी',
  kumar: 'कुमार',
  manish: 'मनीष',
  meera: 'मीरा',
  mehta: 'मेहता',
  nair: 'नायर',
  neha: 'नेहा',
  pooja: 'पूजा',
  priya: 'प्रिया',
  rai: 'राय',
  rajesh: 'राजेश',
  rao: 'राव',
  reddy: 'रेड्डी',
  rinku: 'रिंकू',
  rohan: 'रोहन',
  roy: 'रॉय',
  sameer: 'समीर',
  saxena: 'सक्सेना',
  sen: 'सेन',
  sharma: 'शर्मा',
  singh: 'सिंह',
  singhal: 'सिंघल',
  sneha: 'स्नेहा',
  sunita: 'सुनीता',
  suresh: 'सुरेश',
  swaminathan: 'स्वामीनाथन',
  verma: 'वर्मा',
  vikramaditya: 'विक्रमादित्य',
  yadav: 'यादव',
  aditya: 'आदित्य',
};

const consonantMap = [
  ['ksh', 'क्ष'],
  ['gya', 'ज्ञ'],
  ['sh', 'श'],
  ['chh', 'छ'],
  ['ch', 'च'],
  ['th', 'थ'],
  ['dh', 'ध'],
  ['ph', 'फ'],
  ['bh', 'भ'],
  ['gh', 'घ'],
  ['kh', 'ख'],
  ['jh', 'झ'],
  ['ng', 'ंग'],
  ['k', 'क'],
  ['g', 'ग'],
  ['j', 'ज'],
  ['t', 'त'],
  ['d', 'द'],
  ['n', 'न'],
  ['p', 'प'],
  ['f', 'फ'],
  ['b', 'ब'],
  ['m', 'म'],
  ['y', 'य'],
  ['r', 'र'],
  ['l', 'ल'],
  ['v', 'व'],
  ['w', 'व'],
  ['s', 'स'],
  ['h', 'ह'],
  ['z', 'ज़'],
  ['c', 'क'],
  ['q', 'क'],
  ['x', 'क्स'],
];

const vowelStartMap = [
  ['aa', 'आ'],
  ['ai', 'ऐ'],
  ['au', 'औ'],
  ['ee', 'ई'],
  ['oo', 'ऊ'],
  ['a', 'अ'],
  ['i', 'इ'],
  ['u', 'उ'],
  ['e', 'ए'],
  ['o', 'ओ'],
];

const matraMap = [
  ['aa', 'ा'],
  ['ai', 'ै'],
  ['au', 'ौ'],
  ['ee', 'ी'],
  ['oo', 'ू'],
  ['a', ''],
  ['i', 'ि'],
  ['u', 'ु'],
  ['e', 'े'],
  ['o', 'ो'],
];

function transliterateWordToDevanagari(rawWord) {
  const clean = rawWord.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return rawWord;
  if (nameWordHindiMap[clean]) return nameWordHindiMap[clean];

  let out = '';
  let i = 0;
  let lastWasConsonant = false;

  while (i < clean.length) {
    const slice = clean.slice(i);

    if (!lastWasConsonant) {
      const v = vowelStartMap.find(([pat]) => slice.startsWith(pat));
      if (v) {
        out += v[1];
        i += v[0].length;
        lastWasConsonant = false;
        continue;
      }
    } else {
      const m = matraMap.find(([pat]) => slice.startsWith(pat));
      if (m) {
        out += m[1];
        i += m[0].length;
        lastWasConsonant = false;
        continue;
      }
    }

    const c = consonantMap.find(([pat]) => slice.startsWith(pat));
    if (c) {
      if (lastWasConsonant && i > 0) {
        out += '्';
      }
      out += c[1];
      i += c[0].length;
      lastWasConsonant = true;
      continue;
    }

    out += clean[i];
    i += 1;
    lastWasConsonant = false;
  }

  return out;
}

export function localizePersonName(name, language) {
  if (!name || language !== 'hi') return name || '';
  if (/[\u0900-\u097F]/.test(name)) return name;

  return name
    .replace(/\bDr\.?\s*/gi, 'Dr ')
    .trim()
    .split(/\s+/)
    .map((word) => transliterateWordToDevanagari(word))
    .join(' ');
}

export function localizeSpecialization(spec, language) {
  if (!spec || language !== 'hi') return spec || '';
  const key = String(spec).trim().toLowerCase();
  return specializationHindiMap[key] || spec;
}

export function localizeCity(city, language) {
  if (!city || language !== 'hi') return city || '';
  const key = String(city).trim().toLowerCase();
  return cityHindiMap[key] || transliterateWordToDevanagari(city);
}

export function localizeExperience(exp, language) {
  if (!exp || language !== 'hi') return exp || '';
  return String(exp)
    .replace(/\byears?\b/gi, 'वर्ष')
    .replace(/\byrs?\b/gi, 'वर्ष');
}

const medicineCategoryHindiMap = {
  all: 'सभी',
  allergy: 'एलर्जी',
  'allergy & respiratory': 'एलर्जी और श्वसन',
  antibiotics: 'एंटीबायोटिक्स',
  'cardiac care': 'हृदय देखभाल',
  'cough & cold': 'खांसी और जुकाम',
  diabetes: 'मधुमेह (शुगर)',
  'eye & ear care': 'आंख और कान की देखभाल',
  'fever & pain relief': 'बुखार और दर्द निवारक',
  'gastro care': 'पेट की देखभाल',
  'gastrointestinal & acidity': 'पाचन और एसिडिटी',
  'pain relief': 'दर्द निवारक',
  'vitamins & supplements': 'विटामिन और सप्लीमेंट्स',
};

const medicineFormHindiMap = {
  tablet: 'गोली',
  'chewable tablet': 'चबाने वाली गोली',
  capsule: 'कैप्सूल',
  syrup: 'सिरप',
  drops: 'ड्रॉप्स',
  gel: 'जेल',
  cream: 'क्रीम',
  ointment: 'मरहम',
  powder: 'पाउडर',
  inhaler: 'इन्हेलर',
};

export function localizeMedicineCategory(category, language) {
  if (!category || language !== 'hi') return category || '';
  const key = String(category).trim().toLowerCase();
  return medicineCategoryHindiMap[key] || category;
}

export function localizeMedicineForm(form, language) {
  if (!form || language !== 'hi') return form || '';
  const key = String(form).trim().toLowerCase();
  return medicineFormHindiMap[key] || form;
}

export function localizeMedicineName(name, language) {
  if (!name || language !== 'hi') return name || '';
  return localizePersonName(name, language);
}

const labNameHindiMap = {
  'healthbooster central diagnostic lab': 'हेल्थबूस्टर सेंट्रल डायग्नोस्टिक लैब',
  'navneet health care': 'नवनीत हेल्थ केयर',
  'new life line pharmacy': 'न्यू लाइफ लाइन फार्मेसी',
  'new era path lab deoria': 'न्यू एरा पैथ लैब देवरिया',
  'test lab 1': 'टेस्ट लैब 1',
};

const labWordHindiMap = {
  healthbooster: 'हेल्थबूस्टर',
  central: 'सेंट्रल',
  diagnostic: 'डायग्नोस्टिक',
  diagnostics: 'डायग्नोस्टिक्स',
  lab: 'लैब',
  laboratory: 'प्रयोगशाला',
  health: 'हेल्थ',
  care: 'केयर',
  new: 'न्यू',
  life: 'लाइफ',
  line: 'लाइन',
  pharmacy: 'फार्मेसी',
  era: 'एरा',
  path: 'पैथ',
  pathology: 'पैथोलॉजी',
  center: 'सेंटर',
  centre: 'सेंटर',
  clinic: 'क्लिनिक',
  medical: 'मेडिकल',
  hospital: 'अस्पताल',
  deoria: 'देवरिया',
  navneet: 'नवनीत',
  test: 'टेस्ट',
  city: 'सिटी',
  apollo: 'अपोलो',
  metro: 'मेट्रो',
  jivan: 'जीवन',
  upchar: 'उपचार',
};

export function localizeLabName(name, language) {
  if (!name || language !== 'hi') return name || '';
  if (/[\u0900-\u097F]/.test(name)) return name;

  const exact = labNameHindiMap[String(name).trim().toLowerCase()];
  if (exact) return exact;

  return String(name)
    .trim()
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      if (/^\d+$/.test(lower)) return word;
      if (labWordHindiMap[lower]) return labWordHindiMap[lower];
      if (cityHindiMap[lower]) return cityHindiMap[lower];
      return transliterateWordToDevanagari(word);
    })
    .join(' ');
}

export function localizeDoctor(doctor, language) {
  if (!doctor) return doctor;
  if (language !== 'hi') return doctor;
  return {
    ...doctor,
    name: localizePersonName(doctor.name, language),
    specialization: localizeSpecialization(doctor.specialization, language),
    location: localizeCity(doctor.location, language),
    experience: localizeExperience(doctor.experience, language),
  };
}

export function localizeArticle(article, language) {
  if (!article || language !== 'hi') return article;
  const hi = article.slug ? hindiArticlesBySlug[article.slug] : null;
  if (hi) {
    return {
      ...article,
      title: hi.title,
      category: hi.category,
      readTime: hi.readTime,
      author: hi.author,
      excerpt: hi.excerpt,
      doctorTip: hi.doctorTip,
      content: hi.content,
    };
  }

  return {
    ...article,
    category: localizeSpecialization(article.category, language),
    author: localizePersonName(article.author, language),
    readTime: String(article.readTime || '').replace(/\bmin read\b/gi, 'मिनट पढ़ें'),
  };
}
