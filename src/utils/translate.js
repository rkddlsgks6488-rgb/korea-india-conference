/**
 * Translates text between Korean and English using free browser-accessible endpoints.
 */
export async function translateText(text, targetLang = 'en') {
  if (!text || !text.trim()) return '';
  const hasKorean = /[ㄱ-ㅎ|ㅏ-ㅣ|가-힣]/.test(text);
  const tl = targetLang === 'ko' ? 'ko' : hasKorean ? 'en' : 'ko';
  const sl = hasKorean ? 'ko' : 'en';

  // Primary: Google Translate free client=gtx endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${sl}&tl=${tl}&dt=t&q=${encodeURIComponent(text)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = data[0].map((part) => part[0]).join('');
        if (translated) return translated;
      }
    }
  } catch {
    // Fallback below
  }

  // Fallback: MyMemory API
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${sl}|${tl}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data?.responseData?.translatedText) {
        return data.responseData.translatedText;
      }
    }
  } catch {
    // ignore
  }

  throw new Error('Translation unavailable');
}
