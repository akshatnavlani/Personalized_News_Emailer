// Keyword suggestions based on news categories
export const CATEGORY_KEYWORDS = {
  business: [
    'startup', 'economy', 'market', 'stock', 'investment',
    'trade', 'commerce', 'finance', 'corporate', 'entrepreneur',
    'merger', 'acquisition', 'IPO', 'revenue', 'profit'
  ],
  technology: [
    'AI', 'machine learning', 'software', 'hardware', 'innovation',
    'blockchain', 'cybersecurity', 'cloud', 'mobile', 'automation',
    'robotics', 'IoT', 'data', '5G', 'quantum computing'
  ],
  sports: [
    'cricket', 'football', 'tournament', 'championship', 'player',
    'match', 'league', 'Olympics', 'world cup', 'athlete',
    'training', 'coach', 'team', 'stadium', 'medal'
  ],
  entertainment: [
    'movie', 'music', 'celebrity', 'album', 'film',
    'concert', 'award', 'actor', 'singer', 'show',
    'streaming', 'theater', 'director', 'premiere', 'festival'
  ],
  lifestyle: [
    'health', 'fitness', 'wellness', 'fashion', 'travel',
    'food', 'recipe', 'beauty', 'home', 'relationship',
    'diet', 'exercise', 'meditation', 'style', 'decor'
  ],
  india: [
    'Delhi', 'Mumbai', 'politics', 'election', 'government',
    'policy', 'minister', 'parliament', 'state', 'national',
    'budget', 'infrastructure', 'development', 'reform', 'law'
  ],
  world: [
    'international', 'UN', 'treaty', 'diplomat', 'summit',
    'global', 'foreign policy', 'conflict', 'peace', 'alliance',
    'Europe', 'Asia', 'America', 'Africa', 'climate'
  ],
  cricket: [
    'IPL', 'test match', 'ODI', 'T20', 'batsman',
    'bowler', 'wicket', 'century', 'series', 'Virat Kohli',
    'MS Dhoni', 'Sachin', 'BCCI', 'World Cup', 'ashes'
  ],
  education: [
    'university', 'exam', 'student', 'admission', 'scholarship',
    'research', 'degree', 'college', 'learning', 'curriculum',
    'teacher', 'online education', 'skill', 'training', 'career'
  ],
  opinion: [
    'editorial', 'analysis', 'commentary', 'debate', 'perspective',
    'viewpoint', 'discussion', 'critique', 'column', 'expert',
    'policy', 'issue', 'trend', 'insight', 'review'
  ],
  cities: [
    'urban', 'infrastructure', 'transport', 'metro', 'development',
    'civic', 'municipal', 'traffic', 'pollution', 'housing',
    'smart city', 'planning', 'local', 'neighborhood', 'community'
  ],
  astrology: [
    'horoscope', 'zodiac', 'prediction', 'planet', 'star',
    'fortune', 'birth chart', 'compatibility', 'moon', 'sun',
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo'
  ]
};

/**
 * Get keyword suggestions based on selected categories
 * @param {string[]} selectedCategories - Array of selected category names
 * @param {number} maxSuggestions - Maximum number of suggestions to return
 * @returns {string[]} Array of suggested keywords
 */
export const getKeywordSuggestions = (selectedCategories, maxSuggestions = 8) => {
  if (!selectedCategories || selectedCategories.length === 0) {
    return [];
  }

  // Collect all keywords from selected categories
  const allKeywords = selectedCategories.reduce((acc, category) => {
    const categoryLower = category.toLowerCase();
    if (CATEGORY_KEYWORDS[categoryLower]) {
      return [...acc, ...CATEGORY_KEYWORDS[categoryLower]];
    }
    return acc;
  }, []);

  // Remove duplicates and shuffle
  const uniqueKeywords = [...new Set(allKeywords)];
  
  // Shuffle array for variety
  const shuffled = uniqueKeywords.sort(() => Math.random() - 0.5);
  
  // Return limited number of suggestions
  return shuffled.slice(0, maxSuggestions);
};

/**
 * Get all available keywords for a specific category
 * @param {string} category - Category name
 * @returns {string[]} Array of keywords for the category
 */
export const getCategoryKeywords = (category) => {
  const categoryLower = category.toLowerCase();
  return CATEGORY_KEYWORDS[categoryLower] || [];
};

/**
 * Validate a keyword
 * @param {string} keyword - Keyword to validate
 * @param {string[]} existingKeywords - Array of existing keywords
 * @param {number} maxLength - Maximum length per keyword
 * @returns {{valid: boolean, error?: string, keyword?: string}}
 */
export const validateKeyword = (keyword, existingKeywords = [], maxLength = 50) => {
  const trimmed = keyword.trim();
  
  if (!trimmed) {
    return { valid: false, error: 'Keyword cannot be empty' };
  }
  
  if (trimmed.length > maxLength) {
    return { valid: false, error: `Keyword must be ${maxLength} characters or less` };
  }
  
  if (existingKeywords.some(k => k.toLowerCase() === trimmed.toLowerCase())) {
    return { valid: false, error: 'This keyword already exists' };
  }
  
  return { valid: true, keyword: trimmed };
};

export default {
  CATEGORY_KEYWORDS,
  getKeywordSuggestions,
  getCategoryKeywords,
  validateKeyword
};
