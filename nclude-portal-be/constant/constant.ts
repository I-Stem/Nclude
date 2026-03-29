export const textLocalUri = "https://api.textlocal.in/send/?";

export const sms = {
  sender: "ISTEM",
  message: "This is your message",
};

export const newsSources = {
  eng: [
    "Hindustan Times",
    "The Times of India",
    "The Indian Express",
    "India Today",
  ],
  hin: ["News18 India", "hindi", "दैनिक जागरण (Dainik Jagran)"],
};

// export const newsCategory = [
//    "All",
//    "Headlines",
//    "Arts_and_Entertainment",
//    "Business",
//    "Environment",
//    "Politics",
//    "Technology",
//    "Health",
//    "Science",
//    "Sports",
// ]

export const newsCategory: any = {
  "Hindustan Times": [
    "business",
    "cities",
    "cricket",
    "entertainment",
    "htcity",
    "lifestyle",
    "education",
    "world-news",
    "trending",
    "india-news",
    "ht-insight",
    "editors-pick",
    "astrology",
    "technology",
    "real-estate",
    "sports",
    "misc",
  ],
  "The Times of India": [
    "city",
    "tv",
    "entertainment",
    "sports",
    "technology",
    "toi-plus",
    "world",
    "life-style",
    "travel",
    "blogs",
    "business",
    "auto",
    "india",
    "education",
    // "science",
    "astrology",
    "religion",
    "spotlight",
    "etimes",
    "misc",
  ],
  "The Indian Express": [
    "lifestyle",
    "trending",
    "cities",
    "sports",
    "opinion",
    "india",
    "entertainment",
    "business",
    "technology",
    "political-pulse",
    "jobs",
    "explained",
    "health-wellness",
    "upsc-current-affairs",
    "education",
    "horoscope",
    // "long-reads",
    "world",
    "north-east-india",
    "live-news",
    "weather",
    "misc",
  ],
  "India Today": [
    "sports",
    "science",
    "india",
    "movies",
    "technology",
    "education-today",
    "business",
    "world",
    "trending-news",
    // "impact-feature",
    "auto",
    "information",
    "elections",
    "music",
    // "opinion",
    "horoscopes",
    "lifestyle",
    "television",
    "health",
    "misc",
  ],
  'News18 India': [
    'uttar-pradesh',
    'bihar',
    'cricket',
    'business',
    'madhya-pradesh',
    'ajab-gajab',
    'uttarakhand',
    'lifestyle',
    'dharm',
    'jharkhand',
    'agriculture',
    'astro',
    'chhattisgarh',
    'himachal-pradesh',
    'entertainment',
    'career',
    'rajasthan',
    'world',
    'nation',
    'haryana',
    'maharashtra',
    'knowledge',
    'misc'
  ],
  'hindi': [
    'gk',
    'trending',
    'entertainment',
    'states',
    'sports',
    'news',
    'web-stories',
    'lifestyle',
    'technology',
    'elections',
    'education',
    'utility-news',
    'astro',
    'business',
    'auto',
    'misc'
  ],
  'दैनिक जागरण (Dainik Jagran)': [
    'jharkhand',     
    'bihar',
    'uttarakhand',   
    'delhi',
    'spiritual',     
    'entertainment',
    'world',         
    'himachal-pradesh',
    'uttar-pradesh', 
    'automobile',
    'punjab',        
    'politics',
    'cricket',       
    'madhya-pradesh',
    'maharashtra',   
    'news',
    'rajasthan',     
    'jammu-and-kashmir',
    'lifestyle',     
    'haryana',
    'khana-khazana', 
    'gujarat',
    'business',
    'misc'
  ]
};

export const newsCategoryMap = {
  Arts_and_Entertainment: "news/Arts_and_Entertainment",
  Business: "news/Business",
  Environment: "news/Environment",
  Politics: "news/Politics",
  Technology: "news/Technology",
  Health: "news/Health",
  Science: "news/Science",
  Sports: "news/Sports",
};

export const routeMap: any = {
  //auth,
  "/api/auth/login": "login",
  "/api/auth/otpLogin": "login",
  "/api/auth/ivrLogin": "login",

  //Accessibility Conversion
  "/api/accessibility/convertMedia": "convertMediaToAccessableFormat",
  "/api/accessibility/convertDocument": "convertDocumentToAccessableFormat",

  //ChatBots
  "/api/infoAccess/askJobCoach": "jobCoach",
  "/api/infoAccess/askInfoBot": "infoAccessBot",

  //Books
  "/api/user/getBooks": "books",
  "/api/user/getBooksByCat": "books",
  "/api/user/getBooksByLang": "books",
  "/api/user/saveBook": "books",
  "/api/user/requestFormat": "books",
  "/api/user/getSavedBooks": "books",
  "/api/user/getMp3Zip": "books",

  //IVR
  "api/ivr/playAudioFile/:bookId": "IVR",
  "api/ivr/playPreviousAudio/:bookId" : "IVR",

  //Jobs
  "/api/jobs/allJobs": "jobs",
  "/api/jobs/allJobs/recommended": "jobs",

  //News
  "/api/news/get-latest-news": "accessibleNews",
  
};

export const newsSourceMap: any = {
  "The Hindu": "thehindu.com",
  "Hindusthan Times": "hindustantimes.com",
  "The Times of India": "timesofindia.indiatimes.com",
  "Indian Express": "indianexpress.com",
  "India Today": "indiatoday.in",
};

// secret.ts
export let cachedSecret: any = null;  // Variable is defined here
export let cachedFrontendSecret: any = null;  // Variable is defined here

export function setGlobalSecret(secret: any) {
  cachedSecret = secret;
}

// export function getGlobalSecret() {
//   return cachedSecret;
// }

export function setGlobalFrontendSecret(secret: any) {
  cachedFrontendSecret = secret;
}

// export function getGlobalFrontendSecret() {
//   return cachedFrontendSecret;
// }