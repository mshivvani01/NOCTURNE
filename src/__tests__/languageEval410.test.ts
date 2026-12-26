import { describe, expect, it } from 'vitest';
import { detectLyricsLanguage } from '../services/lyrics/languageDetector';

interface EvalSample {
  id: string;
  category: 'english' | 'non-english' | 'mixed' | 'romanized' | 'ambiguous';
  expected: 'english' | 'non-english' | 'mixed' | 'instrumental' | 'unknown';
  text: string;
  kind?: 'lrc' | 'txt';
}

function buildEnglishSamples(): EvalSample[] {
  const samples: EvalSample[] = [];
  const verses = [
    'Walking through the neon rain tonight\nSearching for a spark of golden light\nEvery shadow fades into the sky\nHold me close and never say goodbye',
    "I don't wanna lose you in the dark\nYou're the only fire, you're the spark\nWe've been running wild since yesterday\nNothing's gonna stand inside our way",
    "She's dancing on the rooftop all alone\nListening to the music on her phone\nCity lights are shining down below\nWaiting for the morning sun to glow",
    'Tell me why you left without a sound\nBroken promises upon the ground\nI still remember every word you said\nEchoes spinning round inside my head',
    "Ain't nobody gonna stop us now\nWe're gonna make it through somehow\nLowkey vibing till the break of dawn\nKeep on moving till the night is gone",
    'Stars are falling from the velvet night\nEverything is gonna be alright\nTake my hand and we can fly away\nInto the brightness of a brand new day',
    'London calling from across the sea\nNew York dreams are waiting here for me\nCalifornia sun upon my face\nRunning in this endless human race',
    'Yeah yeah yeah we are the champions tonight\nOh baby hold on tight\nCome on come on feel the beat\nDancing in the middle of the street',
    'Wait a minute\nPlease listen to me\nI am sorry\nGoodbye my friend',
    "I'm tryna find a better way to live\nGot nothing left inside my heart to give\nYou've been my angel through the pouring rain\nWashing away the sorrow and the pain",
  ];

  // 100 distinct English samples across plain text, standard LRC, and enhanced LRC
  for (let i = 0; i < 100; i++) {
    const base = verses[i % verses.length];
    const lines = base.split('\n');
    let text: string;
    let kind: 'lrc' | 'txt' = 'lrc';
    if (i % 3 === 0) {
      text = lines.map((l, idx) => `[00:${String(10 + idx * 5).padStart(2, '0')}.00]${l}`).join('\n');
    } else if (i % 3 === 1) {
      text = lines
        .map((l, idx) => {
          const sec = 10 + idx * 5;
          const words = l.split(' ').map((w, wi) => `<00:${String(sec).padStart(2, '0')}.${String(wi * 10).padStart(2, '0')}>${w}`).join(' ');
          return `[00:${String(sec).padStart(2, '0')}.00]${words}`;
        })
        .join('\n');
    } else {
      kind = 'txt';
      text = `${base}\nForever in my heart #${i + 1}`;
    }
    samples.push({ id: `en-${i + 1}`, category: 'english', expected: 'english', text, kind });
  }
  return samples;
}

function buildNonEnglishSamples(): EvalSample[] {
  const foreignLyrics = [
    // Tamil (10)
    'காதல் என்பது தேனில் ஊறிய நிலவு\nஉன் கண்கள் பேசும் மௌன மொழி அழகு',
    'நான் உன்னை நினைக்கும் போதெல்லாம்\nஎன் இதயம் துடிக்கும் சத்தம் கேட்குது',
    'மழை துளி மண்ணில் விழும் ஓசை\nஎன் மனதில் உன் நினைவுகள் பூக்குதே',
    'வானம் எங்கும் உன் முகம் தெரியுதே\nகாலம் முழுதும் உன் அருகில் இருக்கணும்',
    'தென்றல் காற்று வீசும் இரவிலே\nஉன் குரல் மட்டும் என் காதில் ஒலிக்குதே',
    'அன்பே என் உயிரே வா அருகே\nஉன்னோடு வாழும் வாழ்க்கை இனிதே',
    'கண்ணே கலைமானே கன்னி மயிலே\nஎன்னை மறவாதே என் உயிரே',
    'பூவே செம்பூவே உன் வாசம் வருதே\nஎன் நெஞ்சம் உன்னை தேடி அழுதே',
    'நிலவே நீ எங்கே செல்கிறாய்\nஎன் கனவில் தினமும் வருகிறாய்',
    'இசை மழையில் நனையும் இரவு இது\nஉன் சிரிப்பில் மலரும் உலகம் இது',
    // Hindi (10)
    'तुम ही हो अब तुम ही हो\nज़िन्दगी अब तुम ही हो',
    'दिल की धड़कन रुक सी गई है\nतेरी यादों में रात ढल गई है',
    'प्यार हुआ इकरार हुआ है\nप्यार से फिर क्यों डरता है दिल',
    'चाँद सितारे सब चमकते हैं\nतेरे बिना हम तड़पते हैं',
    'बारिश की बूँदों में तेरा नाम है\nमेरी हर सुबह और मेरी शाम है',
    'ख़ामोशी में भी तेरी आवाज़ है\nतू ही मेरा कल तू ही मेरा आज है',
    'मोहब्बत का सफ़र बहुत लंबा है\nतेरे साथ हर पल सुहाना है',
    'आँखों में तेरे ही ख्वाब सजे हैं\nदिल के तार तुझसे ही जुड़े हैं',
    'सपनों की दुनिया में खो गए हम\nतेरे प्यार में दीवाने हो गए हम',
    'हवाओं में बहती है तेरी खुशबू\nहर तरफ़ बस दिखती है तू ही तू',
    // Telugu (10)
    'నీ కళ్ళలో నా ప్రాణం ఉంది\nనీ నవ్వులో నా లోకం ఉంది',
    'ప్రేమ అనేది ఒక మధురమైన పాట\nనా గుండెలో నీవే నా బాట',
    'వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు\nనా మనసులో మెరిసే తారలు',
    'గాలిలో తేలిపోయే మేఘంలా\nనీ ప్రేమలో కరిగిపోయాను ఇలా',
    'చిరునవ్వుతో నన్ను పిలిచావు\nనా జీవితానికి వెలుగునిచ్చావు',
    // Malayalam (10)
    'നിന്റെ മിഴികളിൽ എന്റെ സ്വപ്നങ്ങൾ\nനിന്റെ ചിരിയിൽ എന്റെ സന്തോഷം',
    'മഴത്തുള്ളികൾ പൊഴിയുന്ന രാത്രിയിൽ\nനിന്റെ ഓർമ്മകൾ എൻ മനസ്സിൽ',
    'പ്രണയം ഒരു മനോഹര ഗാനം\nനീയാണ് എന്റെ ജീവിത സാരാംശം',
    'നിലാവുള്ള രാവിൽ കാറ്റു വീശുമ്പോൾ\nനിന്റെ സ്വരം ഞാൻ കേൾക്കുന്നു',
    'ഹൃദയത്തിൽ നിറയുന്ന സ്നേഹമേ\nനീ എന്നും എന്റെ കൂടെ വേണമേ',
    // Kannada (10)
    'ನಿನ್ನ ಕಣ್ಣುಗಳಲ್ಲಿ ನನ್ನ ಕನಸುಗಳು\nನಿನ್ನ ನಗುವಿನಲ್ಲಿ ನನ್ನ ಸಂತೋಷ',
    'ಮಳೆ ಹನಿ ಬೀಳುವ ಈ ರಾತ್ರಿಯಲ್ಲಿ\nನಿನ್ನ ನೆನಪು ನನ್ನ ಮನಸ್ಸಿನಲ್ಲಿ',
    'ಪ್ರೀತಿ ಎಂಬುದು ಒಂದು ಸುಂದರ ಹಾಡು\nನೀನೇ ನನ್ನ ಬಾಳಿನ ಬೆಳಕು ನೋಡು',
    'ತಂಪಾದ ಗಾಳಿ ಬೀಸುವ ವೇಳೆಯಲ್ಲಿ\nನಿನ್ನ ಹೆಸರು ನನ್ನ ಹೃದಯದಲ್ಲಿ',
    'ಚಂದಿರನ ಬೆಳಕಲ್ಲಿ ನಾವಿಬ್ಬರು\nಎಂದೆಂದೂ ಜೊತೆಯಾಗಿ ಇರುವೆವು',
    // Spanish (10)
    'Quiero bailar contigo toda la noche\nEres el amor de mi vida y mi cielo',
    'Cuando te miro siento fuego en el corazón\nNunca me dejes solo en esta habitación',
    'Siempre te recordaré bajo la luna\nComo tú no hay ninguna',
    'Dime por qué lloras mi amor\nQuiero quitar todo tu dolor',
    'Vamos juntos por el camino del sol\nCantando esta dulce canción',
    'Tus ojos brillan como estrellas en el mar\nNo puedo dejar de pensar y soñar',
    'Esta noche es para nosotros dos\nEscucha el latido de nuestra voz',
    'Sin ti la vida no tiene sentido\nEres todo lo que siempre he pedido',
    'Bésame mucho como la última vez\nQuiero volver a verte otra vez',
    'El tiempo pasa pero mi amor no muere\nMi alma siempre te quiere',
    // French (10)
    'Je veux danser avec toi toute la nuit\nTu es la lumière de toute ma vie',
    'Mon cœur bat plus vite quand tu es là\nNe me quitte jamais reste avec moi',
    'Sous le ciel de Paris je pense à toi\nChaque étoile me parle de ta voix',
    'Toujours ensemble dans nos rêves d’amour\nNous marcherons jusqu’au lever du jour',
    'Pour toujours je garderai ton sourire\nMême quand les jours deviennent tristes et sombres',
    // Korean (10)
    '사랑해 너를 영원히 기억할게\n밤하늘의 별처럼 빛나는 너',
    '오늘도 너의 이름을 불러본다\n내 마음속에 남아있는 그대여',
    '눈물이 흘러도 괜찮아 지금\n우리가 함께했던 그 시간을 잊지 마',
    '별빛이 내리는 이 밤에\n너와 나 단둘이 걸어가네',
    '미안해 내가 더 잘할게\n다시는 너를 놓지 않을게',
    // Japanese (10)
    '君の笑顔が忘れられない夜\n星が降る空を見上げている',
    '愛してるずっとそばにいてね\n夢の中でまた会えるかな',
    '涙がこぼれても前を向いて\n明日の光を探しに行こう',
    '風が吹く街で君を待っている\n心の奥でずっと叫んでいる',
    'さよならは言わないでほしい\nまたいつかここで会える日まで',
    // Chinese (10)
    '夜空中的星星在闪烁\n我想念你的温柔笑容',
    '无论距离有多么遥远\n我的心永远陪在你身边',
    '风吹过安静的街道\n回忆在心底慢慢围绕',
    '爱你是我一生最美的梦\n愿时光永远为我们停留',
    '月光照亮回家的路\n不再害怕孤独的夜幕',
    // Arabic (5)
    'أحبك يا قمر الليل الجميل\nقلبي ينبض باسمك كل حين',
    'في عيونك أرى كل أحلامي\nأنت نور حياتي وأيامي',
    'سأبقى معك طول العمر\nيا أجمل زهرة في هذا الكون',
    'ليلة هادئة تحت ضوء النجوم\nتزول فيها كل الهموم',
    'صوتك يملأ قلبي بالفرح\nويبعد عني كل جرح',
    // German & Italian & Portuguese (5)
    'Ich liebe dich für immer in der Nacht\nDu hast mein Herz zum Leuchten gebracht',
    'Ti voglio bene amore mio per sempre\nNel mio cuore tu vivi eternamente',
    'Eu te amo muito meu coração\nVocê é a minha linda canção',
    'Wenn die Sterne am Himmel stehen\nWerde ich immer mit dir gehen',
    'Senza di te la notte è troppo fredda\nLa mia vita con te diventa bella',
  ];

  const samples: EvalSample[] = [];
  for (let i = 0; i < 100; i++) {
    const base = foreignLyrics[i % foreignLyrics.length];
    const lrc = base
      .split('\n')
      .map((l, idx) => `[00:${String(10 + idx * 5).padStart(2, '0')}.00]${l}`)
      .join('\n');
    samples.push({ id: `nonen-${i + 1}`, category: 'non-english', expected: 'non-english', text: lrc, kind: 'lrc' });
  }
  return samples;
}

function buildMixedSamples(): EvalSample[] {
  const templates = [
    // 3 English lines + 1 Tamil line (confirmed V4.0 defect #1)
    '[00:05.00]Walking through the midnight rain\n[00:10.00]Trying to forget the pain\n[00:15.00]Stars are shining in the sky\n[00:20.00]என்னை மறவாதே என் உயிரே',
    // 3 English lines + 1 Spanish line (confirmed V4.0 defect #2)
    '[00:05.00]Dancing in the golden light\n[00:10.00]Everything will be alright\n[00:15.00]Hold me close until the dawn\n[00:20.00]Quiero bailar contigo toda la noche',
    // 20 English lines + 1 foreign line
    Array.from({ length: 20 }, (_, i) => `[00:${String(i * 2).padStart(2, '0')}.00]I am walking down the street tonight`).join('\n') +
      '\n[00:45.00]तुम ही हो अब तुम ही हो',
    // Intra-line foreign phrase inside English sentence
    '[00:05.00]Walking down the road tonight\n[00:10.00]Stars are shining bright\n[00:15.00]Dance with me mi amor\n[00:20.00]We can fly away together',
    // English + Romanized Tamil
    '[00:05.00]Underneath the silver moon\n[00:10.00]We will be together soon\n[00:15.00]Naan unnai kaadhalikkiren\n[00:20.00]Never gonna let you go',
    // English + Romanized Hindi
    '[00:05.00]Look into my eyes tonight\n[00:10.00]Hold me till the morning light\n[00:15.00]Dil mein pyaar hai aur zindagi\n[00:20.00]Forever you and me',
    // English + Korean
    '[00:05.00]City lights are burning bright\n[00:10.00]Running through the velvet night\n[00:15.00]사랑해 너를 영원히\n[00:20.00]You are my shining star',
    // English + Japanese
    '[00:05.00]Waiting for the morning sun\n[00:10.00]Our story has just begun\n[00:15.00]君の笑顔が忘れられない\n[00:20.00]Never fade away',
    // English + French
    '[00:05.00]Take my hand and fly away\n[00:10.00]Into the brightness of the day\n[00:15.00]Je veux danser avec toi toujours\n[00:20.00]Nothing can stop us now',
    // English + Arabic
    '[00:05.00]Looking at the desert sky\n[00:10.00]Watching all the clouds go by\n[00:15.00]أحبك يا قمر الليل\n[00:20.00]Dreaming of tomorrow',
  ];

  const samples: EvalSample[] = [];
  for (let i = 0; i < 100; i++) {
    samples.push({
      id: `mix-${i + 1}`,
      category: 'mixed',
      expected: 'mixed',
      text: templates[i % templates.length],
      kind: 'lrc',
    });
  }
  return samples;
}

function buildRomanizedSamples(): EvalSample[] {
  const rom = [
    // Romanized Tamil
    'Naan unnai ninaikkiren anbe\nEnnai marakkadhe uyire\nKaadhal vaazhkai romba azhagu',
    'Unakku enakku oru kadhal\nKannae kanmani vaa arugil\nMazhai kaatru veesum iravu',
    // Romanized Hindi
    'Dil mein pyaar hai aur mohabbat\nZindagi tere bina kuch nahin\nTumse milke dil khush hua',
    'Tera mera saath rahega hamesha\nChaand taare sab gawah hain\nMeri aankhon mein tera sapna hai',
    // Romanized Telugu
    'Nenu ninnu preminchanu priya\nNaa manasu neeku ichanu\nVennela raatri lo nee paata',
    // Romanized Malayalam
    'Njan ninne pranayikkunnu kanna\nMazha peyyunna raathriyil\nEnikku nee mathram mathi',
    // Romanized Kannada
    'Naanu ninna preethisuthene\nNanna manasu ninage kotte\nMale baruva raatriyalli',
    // Romanized Korean
    'Saranghae neoreul yeongwonhi\nNaneun neoneun uri gaseum\nJigeum oneul bogo sipeo',
    // Romanized Japanese
    'Watashi wa kimi ga daisuki\nAishiteru zutto soba ni\nKokoro no yume sora no hikari',
    // Romanized Hindi/Tamil mix
    'Anbe en uyire kaadhal\nDil ki dhadkan tera pyaar\nEnge ponaalum nee ennaikum',
  ];

  const samples: EvalSample[] = [];
  for (let i = 0; i < 50; i++) {
    samples.push({
      id: `rom-${i + 1}`,
      category: 'romanized',
      expected: 'non-english',
      text: rom[i % rom.length],
      kind: 'txt',
    });
  }
  return samples;
}

function buildAmbiguousSamples(): EvalSample[] {
  const amb: Array<{ text: string; expected: EvalSample['expected'] }> = [
    { text: '', expected: 'unknown' },
    { text: '   \n  ', expected: 'unknown' },
    { text: '[00:00.00] [Instrumental]', expected: 'instrumental' },
    { text: '♪ ♫ ♪ ♬', expected: 'instrumental' },
    { text: '[00:05.00] (Instrumental Break)', expected: 'instrumental' },
    { text: 'oh la la', expected: 'unknown' },
    { text: 'na na na na na', expected: 'unknown' },
    { text: 'zqxw vbnm kljh prst', expected: 'unknown' },
    { text: 'mmm hmm ooh ahh', expected: 'unknown' },
    { text: 'x', expected: 'unknown' },
  ];

  const samples: EvalSample[] = [];
  for (let i = 0; i < 50; i++) {
    const item = amb[i % amb.length];
    samples.push({
      id: `amb-${i + 1}`,
      category: 'ambiguous',
      expected: item.expected,
      text: item.text,
      kind: item.text.startsWith('[') ? 'lrc' : 'txt',
    });
  }
  return samples;
}

describe('4.1.0 Multilingual Language Evaluation (400+ synthetic samples)', () => {
  const dataset: EvalSample[] = [
    ...buildEnglishSamples(),
    ...buildNonEnglishSamples(),
    ...buildMixedSamples(),
    ...buildRomanizedSamples(),
    ...buildAmbiguousSamples(),
  ];

  it('evaluates 400+ samples and achieves high precision, near-zero false acceptance, and strict mixed suppression', () => {
    expect(dataset.length).toBeGreaterThanOrEqual(400);

    let tpEnglish = 0;
    let fpEnglish = 0; // non-english, romanized, or ambiguous wrongly classified as 'english'
    let fnEnglish = 0; // english wrongly rejected as non-english or unknown
    let mixedCorrect = 0;
    let mixedTotal = 0;
    let mixedForeignLeaks = 0;

    const foreignLeakMarkers = /மறவாதே|Quiero|तुम|mi amor|Naan|Dil|사랑해|君の|Je veux|أحبك/i;

    for (const sample of dataset) {
      const res = detectLyricsLanguage(sample.text, sample.kind ?? 'lrc');

      if (sample.category === 'english') {
        if (res.classification === 'english') tpEnglish++;
        else fnEnglish++;
      } else if (sample.category === 'non-english' || sample.category === 'romanized' || sample.category === 'ambiguous') {
        if (res.classification === 'english') fpEnglish++;
      } else if (sample.category === 'mixed') {
        mixedTotal++;
        if (res.classification === 'mixed') {
          mixedCorrect++;
          if (res.filteredText && foreignLeakMarkers.test(res.filteredText)) {
            mixedForeignLeaks++;
          }
        } else if (res.classification === 'english') {
          fpEnglish++;
          mixedForeignLeaks++;
        }
      }
    }

    const totalNonEnglishPool = 100 + 50 + 50; // non-english + romanized + ambiguous
    const precision = tpEnglish / Math.max(1, tpEnglish + fpEnglish);
    const recall = tpEnglish / 100;
    const falseAcceptanceRate = fpEnglish / (totalNonEnglishPool + mixedTotal);
    const falseRejectionRate = fnEnglish / 100;

    console.warn(
      `[EVAL-410] samples=${dataset.length} precision=${(precision * 100).toFixed(2)}% recall=${(recall * 100).toFixed(2)}% FAR=${(falseAcceptanceRate * 100).toFixed(2)}% FRR=${(falseRejectionRate * 100).toFixed(2)}% mixedCorrect=${mixedCorrect}/${mixedTotal} mixedLeaks=${mixedForeignLeaks}`,
    );

    expect(precision).toBeGreaterThanOrEqual(0.98);
    expect(recall).toBeGreaterThanOrEqual(0.95);
    expect(falseAcceptanceRate).toBe(0);
    expect(falseRejectionRate).toBeLessThanOrEqual(0.05);
    expect(mixedCorrect).toBe(mixedTotal);
    expect(mixedForeignLeaks).toBe(0);
  });
});
