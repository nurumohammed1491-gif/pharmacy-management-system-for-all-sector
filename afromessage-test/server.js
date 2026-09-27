const express = require('express');
const axios = require('axios');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors()); // ከ Frontend ጥያቄ ሲመጣ እንዳይከለክል

const AFROMESSAGE_API_KEY = 'eyJhbGciOiJIUzI1NiJ9.eyJpZGVudGlmaWVyIjoiQTV0Q0VDWFRhSFBvQmdETE9KTXZRYXRvM1VwR1NGYzMiLCJleHAiOjE5NDQxNDk2NTcsImlhdCI6MTc4NjM4MzI1NywianRpIjoiMjg3MmEwNTEtYzg4Zi00OWU4LTk4NDktM2M1Njk1NGJkZGU5In0.368lrnqIz8YNlzP1U7AwgWN1hdqYIEZVCulQNsr-7yg';

// SMS ለመላክ የሚጠቅም API Endpoint
app.post('/api/send-sms', async (req, res) => {
  const { phone, message } = req.body;

  if (!phone || !message) {
    return res.status(400).json({ error: 'ስልክ ቁጥር እና መልእክት ማስገባት ያስፈልጋል!' });
  }

  try {
    const response = await axios.get('https://api.afromessage.com/api/send', {
      headers: {
        'Authorization': `Bearer ${AFROMESSAGE_API_KEY}`
      },
      params: {
        to: phone,
        message: message
      }
    });

    if (response.data.acknowledge === 'success') {
      res.json({ success: true, response: response.data.response });
    } else {
      res.status(400).json({ success: false, error: response.data.response });
    }
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.response ? error.response.data : error.message 
    });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
