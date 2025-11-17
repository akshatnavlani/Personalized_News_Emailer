/**
 * Manual test script to verify RSS service with real feeds
 * Run with: node src/backend/src/scripts/testRssFetch.js
 */

const RSSService = require('../services/rssService');

const testRSSService = async () => {
  console.log('🚀 Testing RSS Service with Hindustan Times feeds...\n');

  const rssService = new RSSService();

  try {
    // Test 1: Fetch single category
    console.log('📰 Test 1: Fetching Business news (5 articles)...');
    const businessNews = await rssService.fetchArticlesByCategory('business', 5);
    
    if (businessNews.success) {
      console.log(`✅ Success! Fetched ${businessNews.articles.length} articles`);
      console.log(`   Feed Title: ${businessNews.feedTitle}`);
      console.log(`   First Article: "${businessNews.articles[0].title}"`);
      console.log(`   Published: ${businessNews.articles[0].pubDate}\n`);
    } else {
      console.log(`❌ Failed: ${businessNews.error}\n`);
    }

    // Test 2: Fetch multiple categories
    console.log('📰 Test 2: Fetching multiple categories (sports, tech)...');
    const multiNews = await rssService.fetchMultipleCategories(['sports', 'technology'], 3);
    
    if (multiNews.success) {
      console.log(`✅ Success! Fetched from ${Object.keys(multiNews.results).length} categories`);
      Object.keys(multiNews.results).forEach(cat => {
        const count = multiNews.results[cat].articles.length;
        console.log(`   - ${cat}: ${count} articles`);
      });
      console.log('');
    } else {
      console.log(`❌ Failed\n`);
    }

    // Test 3: Get feed metadata
    console.log('📰 Test 3: Getting Entertainment feed metadata...');
    const metadata = await rssService.getFeedMetadata('entertainment');
    
    if (metadata.success) {
      console.log('✅ Success!');
      console.log(`   Title: ${metadata.title}`);
      console.log(`   Link: ${metadata.link}`);
      console.log(`   Last Build: ${metadata.lastBuildDate || 'N/A'}\n`);
    } else {
      console.log(`❌ Failed: ${metadata.error}\n`);
    }

    // Test 4: Invalid category
    console.log('📰 Test 4: Testing error handling (invalid category)...');
    const invalid = await rssService.fetchArticlesByCategory('invalid', 5);
    
    if (!invalid.success) {
      console.log(`✅ Error handled correctly: ${invalid.error}\n`);
    } else {
      console.log(`❌ Should have failed but didn't\n`);
    }

    console.log('🎉 All tests completed!');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }
};

// Run tests
testRSSService();
