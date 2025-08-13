const axios = require('axios');
require('dotenv').config();

const API_TOKEN = process.env.PIX2DEPIX_TOKEN || 'COLE_SEU_TOKEN_AQUI';
const API_BASE = 'https://depix.eulen.app/api/';

axios.get(API_BASE + 'ping', {
  headers: {
    Authorization: `Bearer ${API_TOKEN}`,
  },
})
.then(res => {
  console.log('Ping OK:', res.data);
})
.catch(err => {
  if (err.response) {
    console.error('Ping erro:', err.response.data);
  } else {
    console.error('Ping erro:', err.message);
  }
}); 