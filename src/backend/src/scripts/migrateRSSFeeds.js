// Load environment variables first
require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });

const fs = require('fs');
const path = require('path');
const NewsSourceService = require('../services/newsSourceService');
const { initializeFirebase } = require('../config/firebase');

/**
 * RSS Feed Migration Script
 * Parses New_RSS_Sources.txt and seeds all sources to Firestore
 * Also migrates existing Hindustan Times sources
 */

// Category mapping to normalize different source categories
const CATEGORY_MAPPING = {
  // Business & Economy
  'business': 'business',
  'economy': 'business',
  'banking and finance': 'business',
  'companies': 'business',
  'commodities': 'business',
  'market': 'business',
  'budget': 'business',
  'aviation': 'business',
  'insurance': 'business',
  'personal finance': 'business',
  'smart stocks': 'business',

  // Technology
  'technology': 'technology',
  'tech news technology': 'technology',
  'artificial intelligence': 'technology',
  'gadgets': 'technology',
  'laptops': 'technology',
  'mobile tabs': 'technology',
  'science': 'technology',
  'tech reviews': 'technology',
  'techook': 'technology',
  'social': 'technology',
  'gaming': 'technology',

  // Sports
  'sports': 'sports',
  'cricket': 'cricket',
  'football': 'sports',
  'hockey': 'sports',
  'tennis': 'sports',
  'badminton': 'sports',
  'basketball': 'sports',
  'chess': 'sports',
  'golf': 'sports',
  'motor sport': 'sports',
  'athletics': 'sports',
  'motorsport': 'sports',
  'races': 'sports',
  'sport others': 'sports',
  'cricket world cup': 'cricket',
  't20 world cup': 'cricket',
  'ipl': 'cricket',
  'asian games': 'sports',
  'commonwealth games': 'sports',
  'olympics': 'sports',
  'pro kabaddi league': 'sports',
  'english premier league': 'sports',
  'fifa': 'sports',

  // Entertainment
  'entertainment': 'entertainment',
  'bollywood': 'entertainment',
  'hollywood': 'entertainment',
  'television': 'entertainment',
  'music': 'entertainment',
  'movies': 'entertainment',
  'web series': 'entertainment',
  'bigg boss': 'entertainment',
  'regional': 'entertainment',
  'tamil': 'entertainment',
  'telugu': 'entertainment',
  'malayalam entertainment': 'entertainment',
  'english movie review': 'entertainment',
  'movie review': 'entertainment',
  'box office collection': 'entertainment',
  'entertainment others': 'entertainment',
  'opinion entertainment': 'entertainment',
  'art': 'entertainment',
  'dance': 'entertainment',
  'reviews': 'entertainment',
  'theatre': 'entertainment',

  // Lifestyle
  'lifestyle': 'lifestyle',
  'life style': 'lifestyle',
  'fashion': 'lifestyle',
  'fitness': 'lifestyle',
  'food': 'lifestyle',
  'food wine': 'lifestyle',
  'travel': 'lifestyle',
  'auto travel': 'lifestyle',
  'motoring': 'lifestyle',
  'health': 'lifestyle',
  'health wellness': 'lifestyle',
  'health fitness': 'lifestyle',
  'sponsored health': 'lifestyle',
  'feelings': 'lifestyle',
  'pets animals': 'lifestyle',
  'workplace': 'lifestyle',
  'homes and gardens': 'lifestyle',
  'luxury': 'lifestyle',
  'nutrition': 'lifestyle',
  'art and culture': 'lifestyle',
  'destination of the week': 'lifestyle',
  'astrology': 'astrology',
  'horoscope': 'astrology',
  'numerology': 'astrology',

  // News & Politics
  'india': 'india',
  'world': 'world',
  'news': 'india',
  'national': 'india',
  'international': 'world',
  'politics': 'india',
  'political pulse': 'india',
  'elections': 'india',
  'governance': 'india',

  // Opinion & Analysis
  'opinion': 'opinion',
  'editorials': 'opinion',
  'columns': 'opinion',
  'idea exchange': 'opinion',
  '40 years ago': 'opinion',
  'delhi confidential': 'opinion',
  'fine reading': 'opinion',
  'express exclusive': 'opinion',
  'express sunday eye': 'opinion',
  'long reads': 'opinion',

  // Education & Jobs
  'education': 'education',
  'exams': 'education',
  'festivals': 'education',
  'jobs': 'education',
  'bank jobs': 'education',
  'defence jobs': 'education',
  'railway jobs': 'education',
  'upsc current affairs': 'education',
  'upsc essentials': 'education',

  // Cities
  'cities': 'cities',
  'delhi': 'cities',
  'mumbai': 'cities',
  'bangalore': 'cities',
  'chennai': 'cities',
  'kolkata': 'cities',
  'hyderabad': 'cities',
  'ahmedabad': 'cities',
  'pune': 'cities',
  'chandigarh': 'cities',
  'lucknow': 'cities',
  'jaipur': 'cities',
  'surat': 'cities',
  'bengaluru': 'cities',
  'kochi': 'cities',
  'coimbatore': 'cities',
  'kozhikode': 'cities',
  'thiruvananthapuram': 'cities',
  'vijayawada': 'cities',
  'madurai': 'cities',
  'amritsar': 'cities',
  'baroda': 'cities',
  'bhopal': 'cities',
  'bhubaneswar': 'cities',
  'gandhinagar': 'cities',
  'goa': 'cities',
  'guwahati': 'cities',
  'jalandhar': 'cities',
  'jammu': 'cities',
  'ludhiana': 'cities',
  'mangaluru': 'cities',
  'mysuru': 'cities',
  'nagpur': 'cities',
  'nashik': 'cities',
  'navi mumbai': 'cities',
  'panchkula': 'cities',
  'patna': 'cities',
  'patiala': 'cities',
  'puducherry': 'cities',
  'rajkot': 'cities',
  'sas nagar mohali': 'cities',
  'shimla': 'cities',
  'srinagar': 'cities',
  'thane': 'cities',
  'tiruchirapalli': 'cities',

  // States
  'andhra pradesh': 'india',
  'karnataka': 'india',
  'kerala': 'india',
  'tamil nadu': 'india',
  'telangana': 'india',
  'gujarat': 'india',
  'punjab': 'india',
  'jharkhand': 'india',
  'maharashtra': 'india',
  'haryana': 'india',
  'chhattisgarh': 'india',
  'bihar': 'india',
  'uttar pradesh': 'india',
  'madhya pradesh': 'india',
  'rajasthan': 'india',
  'himachal': 'india',
  'new delhi': 'india',
  'north east india': 'india',
  'arunachal pradesh': 'india',
  'assam': 'india',
  'manipur': 'india',
  'meghalaya': 'india',
  'mizoram': 'india',
  'nagaland': 'india',
  'tripura': 'india',

  // World Regions
  'bangladesh': 'world',
  'pakistan': 'world',
  'climate change': 'world',

  // Miscellaneous
  'explained': 'opinion',
  'explained climate': 'world',
  'explained culture': 'lifestyle',
  'explained economics': 'business',
  'explained global': 'world',
  'explained health': 'lifestyle',
  'explained law': 'india',
  'explained sci tech': 'technology',
  'explained sports': 'sports',
  'everyday explainers': 'opinion',
  'good news': 'india',
  'trending': 'entertainment',
  'trending globally': 'entertainment',
  'trending in india': 'entertainment',
  'top 10 listing': 'entertainment',
  'books and literature': 'lifestyle',
  'utility': 'lifestyle',
  'happy life': 'lifestyle',
  'tech - auto': 'technology',
  'women': 'lifestyle',
  'jobs & education': 'education',
  'auto': 'lifestyle',
  'db original': 'india',
  'jeevan mantra': 'lifestyle',
  'magazine': 'entertainment',
  'fake news expose': 'india',
  'research': 'technology',
  'evergreen': 'lifestyle',
  'weather': 'world',
  'what is': 'education',
  'when is': 'education',
  'who is': 'education',
  'how to': 'education',
  'live news': 'india',
  'news briefs': 'india',
  'news today': 'india',
  'states': 'india'
};

/**
 * Parse Hindustan Times sources
 */
function parseHindustanTimes() {
  const sources = [
    { name: 'Business', url: 'https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml', category: 'business' },
    { name: 'Technology', url: 'https://www.hindustantimes.com/feeds/rss/technology/rssfeed.xml', category: 'technology' },
    { name: 'Sports', url: 'https://www.hindustantimes.com/feeds/rss/sports/rssfeed.xml', category: 'sports' },
    { name: 'Entertainment', url: 'https://www.hindustantimes.com/feeds/rss/entertainment/rssfeed.xml', category: 'entertainment' },
    { name: 'Lifestyle', url: 'https://www.hindustantimes.com/feeds/rss/lifestyle/rssfeed.xml', category: 'lifestyle' },
    { name: 'India News', url: 'https://www.hindustantimes.com/feeds/rss/india-news/rssfeed.xml', category: 'india' },
    { name: 'World News', url: 'https://www.hindustantimes.com/feeds/rss/world-news/rssfeed.xml', category: 'world' },
    { name: 'Cricket', url: 'https://www.hindustantimes.com/feeds/rss/cricket/rssfeed.xml', category: 'cricket' },
    { name: 'Education', url: 'https://www.hindustantimes.com/feeds/rss/education/rssfeed.xml', category: 'education' },
    { name: 'Opinion', url: 'https://www.hindustantimes.com/feeds/rss/opinion/rssfeed.xml', category: 'opinion' },
    { name: 'Cities', url: 'https://www.hindustantimes.com/feeds/rss/cities/rssfeed.xml', category: 'cities' },
    { name: 'Astrology', url: 'https://www.hindustantimes.com/feeds/rss/astrology/rssfeed.xml', category: 'astrology' }
  ];

  return sources.map(s => ({
    ...s,
    source: 'hindustan_times',
    enabled: true
  }));
}

/**
 * Parse New_RSS_Sources.txt file
 */
function parseNewRSSSources() {
  const filePath = path.join(__dirname, '../../../../New_RSS_Sources.txt');
  const content = fs.readFileSync(filePath, 'utf-8');
  
  const sources = [];
  const lines = content.split('\n');
  
  let currentProvider = '';
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Detect provider headers
    if (trimmed.includes('Indian Express:')) {
      currentProvider = 'indian_express';
      continue;
    } else if (trimmed.includes('Dainik Bhaskar:')) {
      currentProvider = 'dainik_bhaskar';
      continue;
    } else if (trimmed.includes('The Hindu:')) {
      currentProvider = 'the_hindu';
      continue;
    }
    
    // Parse RSS feed lines (format: "Name \t URL" or "Name    URL")
    const parts = trimmed.split(/\t+|\s{2,}/);
    if (parts.length >= 2) {
      const name = parts[0].trim();
      const url = parts[parts.length - 1].trim();
      
      // Skip invalid URLs
      if (!url.startsWith('http')) continue;
      
      // Map to category
      const nameLower = name.toLowerCase();
      const category = CATEGORY_MAPPING[nameLower] || 'india'; // Default to 'india' if not mapped
      
      sources.push({
        name,
        url,
        category,
        source: currentProvider,
        enabled: true
      });
    }
  }
  
  return sources;
}

/**
 * Main migration function
 */
async function migrate() {
  try {
    console.log('🚀 Starting RSS Feed Migration...\n');
    
    // Initialize Firebase
    initializeFirebase();
    
    // Create service instance
    const newsSourceService = new NewsSourceService();
    
    // Parse all sources
    console.log('📝 Parsing RSS sources...');
    const hindustanSources = parseHindustanTimes();
    const newSources = parseNewRSSSources();
    const allSources = [...hindustanSources, ...newSources];
    
    console.log(`✅ Parsed ${allSources.length} sources:`);
    console.log(`   - Hindustan Times: ${hindustanSources.length}`);
    console.log(`   - Indian Express: ${newSources.filter(s => s.source === 'indian_express').length}`);
    console.log(`   - Dainik Bhaskar: ${newSources.filter(s => s.source === 'dainik_bhaskar').length}`);
    console.log(`   - The Hindu: ${newSources.filter(s => s.source === 'the_hindu').length}`);
    
    // Get unique categories
    const categories = [...new Set(allSources.map(s => s.category))].sort();
    console.log(`\n📂 Unique categories (${categories.length}): ${categories.join(', ')}`);
    
    // Seed to Firestore
    console.log('\n💾 Seeding sources to Firestore...');
    const result = await newsSourceService.seedSources(allSources, false);
    
    console.log('\n✅ Migration completed:');
    console.log(`   - Added: ${result.added}`);
    console.log(`   - Skipped (duplicates): ${result.skipped}`);
    console.log(`   - Errors: ${result.errors}`);
    console.log(`   - Total: ${result.total}`);
    
    // Get statistics
    const stats = await newsSourceService.getStatistics();
    console.log('\n📊 Final Statistics:');
    console.log(`   - Total Sources: ${stats.total}`);
    console.log(`   - Enabled: ${stats.enabled}`);
    console.log(`   - Categories: ${stats.categories}`);
    console.log(`   - Providers: ${stats.providers}`);
    
    console.log('\n🎉 Migration successful!');
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration if executed directly
if (require.main === module) {
  migrate();
}

module.exports = {
  parseHindustanTimes,
  parseNewRSSSources,
  CATEGORY_MAPPING,
  migrate
};
