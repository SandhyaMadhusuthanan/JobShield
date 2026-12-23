export interface WorldLanguage {
  code: string;
  name: string;
  nativeName: string;
  region: string;
  flag: string;
  category: "indian" | "asia" | "europe" | "mideast" | "africa" | "americas" | "oceania" | "international";
  popular?: boolean;
}

export const ALL_WORLD_LANGUAGES: WorldLanguage[] = [
  // ==========================================
  // 0. GLOBAL / DEFAULT
  // ==========================================
  { code: "en", name: "English", nativeName: "English (Global / US / UK)", region: "Global / Worldwide (Default)", flag: "🌐", category: "international", popular: true },

  // ==========================================
  // 1. SOUTH ASIA & INDIAN SUBCONTINENT (28+)
  // ==========================================
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", region: "Karnataka (Bengaluru, Mysuru, Hubballi)", flag: "🟡🔴", category: "indian", popular: true },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", region: "Delhi, UP, MP, Bihar, Rajasthan, Haryana", flag: "🇮🇳", category: "indian", popular: true },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", region: "Tamil Nadu, Puducherry, Sri Lanka, Singapore", flag: "🚩", category: "indian", popular: true },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", region: "Telangana & Andhra Pradesh (Hyderabad, Vizag)", flag: "✨", category: "indian", popular: true },
  { code: "mr", name: "Marathi", nativeName: "मराठी", region: "Maharashtra (Mumbai, Pune, Nagpur)", flag: "🧡", category: "indian", popular: true },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", region: "West Bengal, Tripura, Bangladesh (Kolkata, Dhaka)", flag: "🟢", category: "indian", popular: true },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", region: "Kerala, Lakshadweep (Kochi, Trivandrum)", flag: "🌴", category: "indian", popular: true },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", region: "Gujarat, Daman & Diu (Ahmedabad, Surat)", flag: "🦚", category: "indian", popular: true },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", region: "Punjab, Chandigarh, Delhi NCR, Lahore", flag: "🌾", category: "indian", popular: true },
  { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", region: "Odisha (Bhubaneswar, Cuttack)", flag: "☀️", category: "indian", popular: true },
  { code: "as", name: "Assamese", nativeName: "অসমীয়া", region: "Assam & North East (Guwahati)", flag: "🍃", category: "indian", popular: true },
  { code: "ur", name: "Urdu", nativeName: "اردو", region: "Pan-India, Telangana, UP, Pakistan", flag: "🌙", category: "indian", popular: true },
  { code: "sa", name: "Sanskrit", nativeName: "संस्कृतम्", region: "Classical Pan-India", flag: "🕉️", category: "indian" },
  { code: "kok", name: "Konkani", nativeName: "कोंकणी / Konknni", region: "Goa, Coastal Karnataka, Maharashtra", flag: "🏖️", category: "indian" },
  { code: "mai", name: "Maithili", nativeName: "मैथिली", region: "Bihar (Mithila) & Nepal", flag: "🪷", category: "indian" },
  { code: "doi", name: "Dogri", nativeName: "डोगरी", region: "Jammu & Kashmir, Himachal Pradesh", flag: "🏔️", category: "indian" },
  { code: "ks", name: "Kashmiri", nativeName: "कॉशुर / کٲشُر", region: "Jammu & Kashmir (Srinagar)", flag: "🍂", category: "indian" },
  { code: "sd", name: "Sindhi", nativeName: "سنڌي / सिन्धी", region: "Sindh, Gujarat, Maharashtra, Rajasthan", flag: "🐪", category: "indian" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली", region: "Nepal, Sikkim, Darjeeling, Uttarakhand", flag: "🇳🇵", category: "indian" },
  { code: "sat", name: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", region: "Jharkhand, Odisha, West Bengal, Bihar", flag: "🏹", category: "indian" },
  { code: "brx", name: "Bodo", nativeName: "बर'", region: "Assam (Bodoland), Meghalaya", flag: "🎋", category: "indian" },
  { code: "mni", name: "Manipuri (Meitei)", nativeName: "ꯃꯤꯇꯩꯂꯣꯟ / মণিপুরী", region: "Manipur, Assam, Tripura", flag: "🌺", category: "indian" },
  { code: "tcy", name: "Tulu", nativeName: "ತುಳು", region: "Tulunadu (Mangaluru, Udupi, Kasaragod)", flag: "🥥", category: "indian" },
  { code: "kfa", name: "Kodava", nativeName: "ಕೊಡವ ತಕ್ಕ್", region: "Kodagu (Coorg), Karnataka", flag: "☕", category: "indian" },
  { code: "si", name: "Sinhala", nativeName: "සිංහල", region: "Sri Lanka (Colombo, Kandy)", flag: "🇱🇰", category: "indian" },
  { code: "dv", name: "Dhivehi", nativeName: "ދިވެހި", region: "Maldives (Male)", flag: "🇲🇻", category: "indian" },
  { code: "dz", name: "Dzongkha", nativeName: "རྫོང་ཁ", region: "Bhutan (Thimphu)", flag: "🇧🇹", category: "indian" },

  // ==========================================
  // 2. EAST & SOUTHEAST ASIA (20+)
  // ==========================================
  { code: "zh-CN", name: "Chinese (Simplified)", nativeName: "简体中文", region: "China, Singapore", flag: "🇨🇳", category: "asia", popular: true },
  { code: "zh-TW", name: "Chinese (Traditional)", nativeName: "繁體中文", region: "Taiwan, Hong Kong", flag: "🇹🇼", category: "asia", popular: true },
  { code: "yue", name: "Cantonese", nativeName: "廣東話", region: "Hong Kong, Macau, Guangdong", flag: "🇭🇰", category: "asia" },
  { code: "ja", name: "Japanese", nativeName: "日本語", region: "Japan (Tokyo, Osaka)", flag: "🇯🇵", category: "asia", popular: true },
  { code: "ko", name: "Korean", nativeName: "한국어", region: "South Korea, North Korea (Seoul)", flag: "🇰🇷", category: "asia", popular: true },
  { code: "vi", name: "Vietnamese", nativeName: "Tiếng Việt", region: "Vietnam (Hanoi, Ho Chi Minh City)", flag: "🇻🇳", category: "asia", popular: true },
  { code: "th", name: "Thai", nativeName: "ไทย", region: "Thailand (Bangkok)", flag: "🇹🇭", category: "asia", popular: true },
  { code: "id", name: "Indonesian", nativeName: "Bahasa Indonesia", region: "Indonesia (Jakarta, Bali)", flag: "🇮🇩", category: "asia", popular: true },
  { code: "ms", name: "Malay", nativeName: "Bahasa Melayu", region: "Malaysia, Brunei, Singapore (Kuala Lumpur)", flag: "🇲🇾", category: "asia", popular: true },
  { code: "tl", name: "Tagalog (Filipino)", nativeName: "Wikang Filipino", region: "Philippines (Manila, Cebu)", flag: "🇵🇭", category: "asia", popular: true },
  { code: "my", name: "Burmese", nativeName: "မြန်မာဘာသာ", region: "Myanmar (Yangon, Mandalay)", flag: "🇲🇲", category: "asia" },
  { code: "km", name: "Khmer", nativeName: "ភាសាខ្មែរ", region: "Cambodia (Phnom Penh)", flag: "🇰🇭", category: "asia" },
  { code: "lo", name: "Lao", nativeName: "ພາສາລາວ", region: "Laos (Vientiane)", flag: "🇱🇦", category: "asia" },
  { code: "mn", name: "Mongolian", nativeName: "Монгол хэл", region: "Mongolia (Ulaanbaatar), Inner Mongolia", flag: "🇲🇳", category: "asia" },
  { code: "bo", name: "Tibetan", nativeName: "བོད་སྐད", region: "Tibet, Ladakh, Dharamshala", flag: "🏔️", category: "asia" },
  { code: "jv", name: "Javanese", nativeName: "Basa Jawa", region: "Java, Indonesia", flag: "🌋", category: "asia" },
  { code: "su", name: "Sundanese", nativeName: "Basa Sunda", region: "West Java, Indonesia", flag: "🌄", category: "asia" },
  { code: "ceb", name: "Cebuano", nativeName: "Binisaya", region: "Visayas & Mindanao, Philippines", flag: "🌊", category: "asia" },
  { code: "ilo", name: "Ilocano", nativeName: "Pagsasao nga Ilokano", region: "Northern Luzon, Philippines", flag: "🇵🇭", category: "asia" },

  // ==========================================
  // 3. EUROPE (32+)
  // ==========================================
  { code: "en", name: "English", nativeName: "English", region: "Global / UK / USA / India / Australia", flag: "🌐", category: "international", popular: true },
  { code: "es", name: "Spanish", nativeName: "Español", region: "Spain, Mexico, Latin America, USA", flag: "🇪🇸", category: "europe", popular: true },
  { code: "fr", name: "French", nativeName: "Français", region: "France, Canada, Belgium, Switzerland, Africa", flag: "🇫🇷", category: "europe", popular: true },
  { code: "de", name: "German", nativeName: "Deutsch", region: "Germany, Austria, Switzerland", flag: "🇩🇪", category: "europe", popular: true },
  { code: "it", name: "Italian", nativeName: "Italiano", region: "Italy, Switzerland, San Marino", flag: "🇮🇹", category: "europe", popular: true },
  { code: "pt", name: "Portuguese", nativeName: "Português", region: "Portugal, Brazil, Angola, Mozambique", flag: "🇵🇹", category: "europe", popular: true },
  { code: "ru", name: "Russian", nativeName: "Русский", region: "Russia, Belarus, Kazakhstan, Kyrgyzstan", flag: "🇷🇺", category: "europe", popular: true },
  { code: "uk", name: "Ukrainian", nativeName: "Українська", region: "Ukraine (Kyiv, Lviv)", flag: "🇺🇦", category: "europe", popular: true },
  { code: "pl", name: "Polish", nativeName: "Polski", region: "Poland (Warsaw, Krakow)", flag: "🇵🇱", category: "europe", popular: true },
  { code: "nl", name: "Dutch", nativeName: "Nederlands", region: "Netherlands, Belgium (Flanders), Suriname", flag: "🇳🇱", category: "europe", popular: true },
  { code: "sv", name: "Swedish", nativeName: "Svenska", region: "Sweden, Finland (Stockholm)", flag: "🇸🇪", category: "europe" },
  { code: "no", name: "Norwegian", nativeName: "Norsk", region: "Norway (Oslo, Bergen)", flag: "🇳🇴", category: "europe" },
  { code: "da", name: "Danish", nativeName: "Dansk", region: "Denmark (Copenhagen)", flag: "🇩🇰", category: "europe" },
  { code: "fi", name: "Finnish", nativeName: "Suomi", region: "Finland (Helsinki)", flag: "🇫🇮", category: "europe" },
  { code: "el", name: "Greek", nativeName: "Ελληνικά", region: "Greece, Cyprus (Athens)", flag: "🇬🇷", category: "europe" },
  { code: "cs", name: "Czech", nativeName: "Čeština", region: "Czech Republic (Prague)", flag: "🇨🇿", category: "europe" },
  { code: "hu", name: "Hungarian", nativeName: "Magyar", region: "Hungary (Budapest)", flag: "🇭🇺", category: "europe" },
  { code: "ro", name: "Romanian", nativeName: "Română", region: "Romania, Moldova (Bucharest)", flag: "🇷🇴", category: "europe" },
  { code: "bg", name: "Bulgarian", nativeName: "Български", region: "Bulgaria (Sofia)", flag: "🇧🇬", category: "europe" },
  { code: "sr", name: "Serbian", nativeName: "Српски / Srpski", region: "Serbia, Bosnia, Montenegro", flag: "🇷🇸", category: "europe" },
  { code: "hr", name: "Croatian", nativeName: "Hrvatski", region: "Croatia (Zagreb, Split)", flag: "🇭🇷", category: "europe" },
  { code: "bs", name: "Bosnian", nativeName: "Bosanski", region: "Bosnia and Herzegovina (Sarajevo)", flag: "🇧🇦", category: "europe" },
  { code: "sk", name: "Slovak", nativeName: "Slovenčina", region: "Slovakia (Bratislava)", flag: "🇸🇰", category: "europe" },
  { code: "sl", name: "Slovenian", nativeName: "Slovenščina", region: "Slovenia (Ljubljana)", flag: "🇸🇮", category: "europe" },
  { code: "sq", name: "Albanian", nativeName: "Shqip", region: "Albania, Kosovo, North Macedonia", flag: "🇦🇱", category: "europe" },
  { code: "lt", name: "Lithuanian", nativeName: "Lietuvių", region: "Lithuania (Vilnius)", flag: "🇱🇹", category: "europe" },
  { code: "lv", name: "Latvian", nativeName: "Latviešu", region: "Latvia (Riga)", flag: "🇱🇻", category: "europe" },
  { code: "et", name: "Estonian", nativeName: "Eesti", region: "Estonia (Tallinn)", flag: "🇪🇪", category: "europe" },
  { code: "ga", name: "Irish (Gaeilge)", nativeName: "Gaeilge", region: "Ireland (Dublin, Galway)", flag: "🇮🇪", category: "europe" },
  { code: "cy", name: "Welsh", nativeName: "Cymraeg", region: "Wales, UK (Cardiff)", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿", category: "europe" },
  { code: "gd", name: "Scottish Gaelic", nativeName: "Gàidhlig", region: "Scotland, UK (Edinburgh, Highlands)", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿", category: "europe" },
  { code: "eu", name: "Basque", nativeName: "Euskara", region: "Basque Country, Spain & France", flag: "🛡️", category: "europe" },
  { code: "ca", name: "Catalan", nativeName: "Català", region: "Catalonia, Valencia, Balearic Islands", flag: "🏰", category: "europe" },
  { code: "gl", name: "Galician", nativeName: "Galego", region: "Galicia, Spain (Santiago de Compostela)", flag: "⛵", category: "europe" },
  { code: "is", name: "Icelandic", nativeName: "Íslenska", region: "Iceland (Reykjavik)", flag: "🇮🇸", category: "europe" },
  { code: "mt", name: "Maltese", nativeName: "Malti", region: "Malta (Valletta)", flag: "🇲🇹", category: "europe" },
  { code: "be", name: "Belarusian", nativeName: "Беларуская", region: "Belarus (Minsk)", flag: "🇧🇾", category: "europe" },
  { code: "mk", name: "Macedonian", nativeName: "Македонски", region: "North Macedonia (Skopje)", flag: "🇲🇰", category: "europe" },

  // ==========================================
  // 4. MIDDLE EAST & CENTRAL ASIA (15+)
  // ==========================================
  { code: "ar", name: "Arabic (Standard)", nativeName: "العربية", region: "UAE, Saudi Arabia, Egypt, Gulf, MENA", flag: "🇸🇦", category: "mideast", popular: true },
  { code: "ar-EG", name: "Arabic (Egyptian)", nativeName: "العربية المصرية", region: "Egypt (Cairo, Alexandria)", flag: "🇪🇬", category: "mideast" },
  { code: "ar-SA", name: "Arabic (Gulf)", nativeName: "العربية الخليجية", region: "Saudi Arabia, UAE, Qatar, Kuwait, Bahrain", flag: "🇦🇪", category: "mideast" },
  { code: "fa", name: "Persian (Farsi)", nativeName: "فارسی", region: "Iran, Afghanistan, Tajikistan (Tehran)", flag: "🇮🇷", category: "mideast", popular: true },
  { code: "tr", name: "Turkish", nativeName: "Türkçe", region: "Turkey, Northern Cyprus, Germany (Istanbul)", flag: "🇹🇷", category: "mideast", popular: true },
  { code: "he", name: "Hebrew", nativeName: "עברית", region: "Israel (Tel Aviv, Jerusalem)", flag: "🇮🇱", category: "mideast", popular: true },
  { code: "ku", name: "Kurdish", nativeName: "Kurdî / کوردی", region: "Kurdistan, Iraq, Turkey, Syria, Iran", flag: "☀️", category: "mideast" },
  { code: "kk", name: "Kazakh", nativeName: "Қазақ тілі", region: "Kazakhstan (Astana, Almaty)", flag: "🇰🇿", category: "mideast" },
  { code: "uz", name: "Uzbek", nativeName: "Oʻzbekcha / Ўзбекча", region: "Uzbekistan (Tashkent)", flag: "🇺🇿", category: "mideast" },
  { code: "az", name: "Azerbaijani", nativeName: "Azərbaycan dili", region: "Azerbaijan, Iran (Baku)", flag: "🇦🇿", category: "mideast" },
  { code: "tk", name: "Turkmen", nativeName: "Türkmençe", region: "Turkmenistan (Ashgabat)", flag: "🇹🇲", category: "mideast" },
  { code: "ky", name: "Kyrgyz", nativeName: "Кыргызча", region: "Kyrgyzstan (Bishkek)", flag: "🇰🇬", category: "mideast" },
  { code: "tg", name: "Tajik", nativeName: "Тоҷикӣ", region: "Tajikistan (Dushanbe)", flag: "🇹🇯", category: "mideast" },
  { code: "hy", name: "Armenian", nativeName: "Հայերեն", region: "Armenia (Yerevan)", flag: "🇦🇲", category: "mideast" },
  { code: "ka", name: "Georgian", nativeName: "ქართული", region: "Georgia (Tbilisi)", flag: "🇬🇪", category: "mideast" },
  { code: "ps", name: "Pashto", nativeName: "پښتو", region: "Afghanistan, Pakistan (Kabul, Peshawar)", flag: "🇦🇫", category: "mideast" },

  // ==========================================
  // 5. AFRICA (20+)
  // ==========================================
  { code: "sw", name: "Swahili", nativeName: "Kiswahili", region: "Kenya, Tanzania, Uganda, Rwanda, Congo", flag: "🇰🇪", category: "africa", popular: true },
  { code: "yo", name: "Yoruba", nativeName: "Èdè Yorùbá", region: "Nigeria, Benin, Togo (Lagos)", flag: "🇳🇬", category: "africa", popular: true },
  { code: "ig", name: "Igbo", nativeName: "Asụsụ Igbo", region: "Nigeria (Enugu, Owerri)", flag: "🇳🇬", category: "africa", popular: true },
  { code: "ha", name: "Hausa", nativeName: "Harshen Hausa", region: "Nigeria, Niger, Ghana, Chad (Kano)", flag: "🇳🇬", category: "africa", popular: true },
  { code: "am", name: "Amharic", nativeName: "አማርኛ", region: "Ethiopia (Addis Ababa)", flag: "🇪🇹", category: "africa", popular: true },
  { code: "om", name: "Oromo", nativeName: "Afaan Oromoo", region: "Ethiopia, Kenya", flag: "🇪🇹", category: "africa" },
  { code: "so", name: "Somali", nativeName: "Af-Soomaali", region: "Somalia, Somaliland, Djibouti, Kenya", flag: "🇸🇴", category: "africa" },
  { code: "zu", name: "Zulu", nativeName: "isiZulu", region: "South Africa (Johannesburg, Durban)", flag: "🇿🇦", category: "africa", popular: true },
  { code: "xh", name: "Xhosa", nativeName: "isiXhosa", region: "South Africa (Cape Town, Eastern Cape)", flag: "🇿🇦", category: "africa" },
  { code: "af", name: "Afrikaans", nativeName: "Afrikaans", region: "South Africa, Namibia (Pretoria, Windhoek)", flag: "🇿🇦", category: "africa" },
  { code: "sn", name: "Shona", nativeName: "chiShona", region: "Zimbabwe, Mozambique (Harare)", flag: "🇿🇼", category: "africa" },
  { code: "ti", name: "Tigrinya", nativeName: "ትግርኛ", region: "Eritrea, Ethiopia (Asmara)", flag: "🇪🇷", category: "africa" },
  { code: "tw", name: "Twi (Akan)", nativeName: "Twi", region: "Ghana (Accra, Kumasi)", flag: "🇬🇭", category: "africa" },
  { code: "wo", name: "Wolof", nativeName: "Wolof", region: "Senegal, The Gambia, Mauritania (Dakar)", flag: "🇸🇳", category: "africa" },
  { code: "ln", name: "Lingala", nativeName: "Lingála", region: "DR Congo, Republic of the Congo (Kinshasa)", flag: "🇨🇩", category: "africa" },
  { code: "mg", name: "Malagasy", nativeName: "Malagasy", region: "Madagascar (Antananarivo)", flag: "🇲🇬", category: "africa" },
  { code: "st", name: "Sesotho", nativeName: "Sesotho", region: "Lesotho, South Africa (Maseru)", flag: "🇱🇸", category: "africa" },
  { code: "tn", name: "Setswana", nativeName: "Setswana", region: "Botswana, South Africa (Gaborone)", flag: "🇧🇼", category: "africa" },
  { code: "rw", name: "Kinyarwanda", nativeName: "Ikinyarwanda", region: "Rwanda, Uganda (Kigali)", flag: "🇷🇼", category: "africa" },
  { code: "bm", name: "Bambara", nativeName: "Bamanankan", region: "Mali, Burkina Faso, Ivory Coast (Bamako)", flag: "🇲🇱", category: "africa" },
  { code: "ff", name: "Fula (Fulani)", nativeName: "Fulfulde", region: "West and Central Africa (Guinea, Senegal, Nigeria)", flag: "🌍", category: "africa" },

  // ==========================================
  // 6. AMERICAS & INDIGENOUS (14+)
  // ==========================================
  { code: "pt-BR", name: "Portuguese (Brazil)", nativeName: "Português do Brasil", region: "Brazil (São Paulo, Rio de Janeiro)", flag: "🇧🇷", category: "americas", popular: true },
  { code: "es-419", name: "Spanish (Latin America)", nativeName: "Español Latinoamericano", region: "Mexico, Colombia, Argentina, Peru, Chile", flag: "🇲🇽", category: "americas", popular: true },
  { code: "ht", name: "Haitian Creole", nativeName: "Kreyòl Ayisyen", region: "Haiti, Caribbean, Florida (Port-au-Prince)", flag: "🇭🇹", category: "americas" },
  { code: "qu", name: "Quechua", nativeName: "Runasimi", region: "Peru, Bolivia, Ecuador, Andes (Cusco)", flag: "🏔️", category: "americas" },
  { code: "gn", name: "Guarani", nativeName: "Avañe'ẽ", region: "Paraguay, Northern Argentina, Bolivia", flag: "🇵🇾", category: "americas" },
  { code: "ay", name: "Aymara", nativeName: "Aymar aru", region: "Bolivia, Peru, Chile (La Paz)", flag: "🇧🇴", category: "americas" },
  { code: "nah", name: "Nahuatl", nativeName: "Nāhuatl", region: "Central Mexico", flag: "🇲🇽", category: "americas" },
  { code: "myn", name: "Maya", nativeName: "Maya T'àan", region: "Yucatan, Guatemala, Belize", flag: "🏛️", category: "americas" },
  { code: "iu", name: "Inuktitut", nativeName: "ᐃᓄᒃᑎᑐᑦ", region: "Nunavut, Northern Canada, Arctic", flag: "❄️", category: "americas" },
  { code: "nv", name: "Navajo", nativeName: "Diné bizaad", region: "Southwestern USA (Arizona, New Mexico)", flag: "🏜️", category: "americas" },
  { code: "haw", name: "Hawaiian", nativeName: "ʻŌlelo Hawaiʻi", region: "Hawaii, USA (Honolulu)", flag: "🌺", category: "americas" },

  // ==========================================
  // 7. OCEANIA & PACIFIC (8+)
  // ==========================================
  { code: "sm", name: "Samoan", nativeName: "Gagana Sāmoa", region: "Samoa, American Samoa (Apia)", flag: "🇼🇸", category: "oceania" },
  { code: "to", name: "Tongan", nativeName: "Lea Faka-Tonga", region: "Tonga (Nuku'alofa)", flag: "🇹🇴", category: "oceania" },
  { code: "fj", name: "Fijian", nativeName: "Na Vosa Vakaviti", region: "Fiji (Suva)", flag: "🇫🇯", category: "oceania" },
  { code: "mi", name: "Maori", nativeName: "Te Reo Māori", region: "New Zealand / Aotearoa (Auckland)", flag: "🇳🇿", category: "oceania" },
  { code: "tpi", name: "Tok Pisin", nativeName: "Tok Pisin", region: "Papua New Guinea (Port Moresby)", flag: "🇵🇬", category: "oceania" },
  { code: "bi", name: "Bislama", nativeName: "Bislama", region: "Vanuatu (Port Vila)", flag: "🇻🇺", category: "oceania" },
  { code: "ty", name: "Tahitian", nativeName: "Reo Tahiti", region: "French Polynesia (Papeete)", flag: "🇵🇫", category: "oceania" },
  { code: "ch", name: "Chamorro", nativeName: "Fino' Chamoru", region: "Guam, Northern Mariana Islands", flag: "🇬🇺", category: "oceania" },

  // ==========================================
  // 8. INTERNATIONAL & CLASSICAL
  // ==========================================
  { code: "eo", name: "Esperanto", nativeName: "Esperanto", region: "International Auxiliary", flag: "💚", category: "international" },
  { code: "la", name: "Latin", nativeName: "Latina", region: "Classical / Vatican City", flag: "🏛️", category: "international" },
  { code: "ia", name: "Interlingua", nativeName: "Interlingua", region: "International Auxiliary", flag: "🌐", category: "international" },
];
