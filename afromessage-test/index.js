const axios = require('axios');

// API Key-ውን በ ' ' ( single quotes) ውስጥ መሆን አለበት
const API_KEY = 'eyJhbGciOiJIUzI1NiJ9.eyJpZGVudGlmaWVyIjoiQTV0Q0VDWFRhSFBvQmdETE9KTXZRYXRvM1VwR1NGYzMiLCJleHAiOjE5NDQxNDk2NTcsImlhdCI6MTc4NjM4MzI1NywianRpIjoiMjg3MmEwNTEtYzg4Zi00OWU4LTk4NDktM2M1Njk1NGJkZGU5In0.368lrnqIz8YNlzP1U7AwgWN1hdqYIEZVCulQNsr-7yg'; 

const PHONE_NUMBER = '0930318928'; // መልእክት የሚላክለት ስልክ ቁጥር እዚህ ያስገቡ
const MESSAGE = 'ሰላም! ይህ ከ AfroMessage የተላከ የሙከራ መልእክት ነው።';

async function sendSMS() {
  try {
    const response = await axios.get('https://api.afromessage.com/api/send', {
      headers: {
        'Authorization': `Bearer ${API_KEY}`
      },
      params: {
        to: PHONE_NUMBER,
        message: MESSAGE
      }
    });

    console.log('ምላሽ (Response):', response.data);
  } catch (error) {
    console.error('ስህተት አለ:', error.response ? error.response.data : error.message);
  }
}

sendSMS();

