// Backend Express para Citrus Crypto
const express = require('express');
const axios = require('axios');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const QRCode = require('qrcode');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configuração do token da API Pix2DePix
const API_TOKEN = 'eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9.eyJhbGciOiJSUzI1NiIsImVudiI6InByb2QiLCJleHAiOjE3NTc2MTIwMjksImlhdCI6MTc1NTAyMDAyOSwianRpIjoiMmI5N2M2NzU4NWFkIiwic2NvcGUiOlsiZGVwb3NpdCIsIndpdGhkcmF3Il0sInN1YiI6Im9yYW5nZXAycCIsInR5cCI6IkpXVCJ9.GE6nO5wH9WQT9ooPk606tCMO4A-Xq3JyL5x5vy0L0LwGVq46IJCVkVa27zUMB4vCw_Z_bFQiCrU6hE5zdeuGSZEYE9zqxCOMliJGrQpYJTplIg0evLCJ6axcBih2_vkMGq__GSP-bDkTg3R2N_JSI3LKNP2NVRYxZd0S4MFiIo5aewi75MEhJ5WMTIA7S6h--TxiKFIzIat2Fo9D91Muo19n9O1XqTFSgSnLWrcHiVTsVx6t339jd8lUFilAbJA45CuN4VHGhoTpl9uOUMA_IsSCQVsHnB4PhNnzgzm9e8nxJlF_6KQyzIFz4vU6guSYQpBWVVk8CLKlCuBt2l--lY1yUl-qRqZ0fKzLslENWojBrg3VrDhzq5dWu1XzrkYOOqLe2qr3-T6ZFWpzCX06nztJicOAJYVxSKmezPk1rZ562gQXzw-chFZRa_XcGnEBpH9ortkpWWMTI_S9w8LP66qf7NoxpmWeBgwpfFYlPMgeX2wyR-t_KVu2duv4ecG1zuOvZHYb67HJwo3JVENyxEnw-qKRjQ6H6Fp_tg5ITKAUHwiNqY-rWRC_FfaJpAMs6gc_e_D5S3VopRmsEs8OuPxHEf1p0efXr9Eu-Db6jPw52l6a1rRtwhl9FXHZkREQ392DaiNkz0pHb4k06vnYPwATqirIBO1OVR9PpyLjvWI';
const API_BASE = 'https://depix.eulen.app/api/';

// Endpoint para criar depósito (Pix ➔ DePix)
app.post('/api/deposit', async (req, res) => {
  try {
    let { amount, address, asset } = req.body;
    asset = asset || 'lightning';
    amount = parseFloat(amount);
    // Log para depuração
    console.log('Recebido:', { amount, address, asset });
    // Validação e cálculo de taxas
    let min = 10, percent = 0;
    if (asset === 'lightning') {
      min = 10;
      percent = 0.015; // 1.5% para Lightning
    } else if (asset === 'onchain') {
      min = 100;
      percent = 0.015; // 1.5% para OnChain
    } else {
      return res.status(400).json({ error: 'Rede inválida' });
    }
    if (isNaN(amount) || amount < min || amount > 6000) {
      return res.status(400).json({ error: `Valor deve ser entre R$ ${min},00 e R$ 6.000,00` });
    }
    // Calcular valor final com taxas
    const taxaFixa = 2;
    const taxaPercentual = amount * percent;
    const total = Math.round((amount + taxaFixa + taxaPercentual) * 100) / 100;
    // Criar depósito Pix2DePix
    const requestData = {
      amountInCents: Math.round(total * 100),
      address: address,
      asset: asset,
    };
    
    console.log('Enviando para API:', requestData);
    console.log('Token usado:', API_TOKEN.substring(0, 50) + '...');
    
    const response = await axios.post(
      API_BASE + 'deposit',
      requestData,
      {
        headers: {
          Authorization: `Bearer ${API_TOKEN}`,
          'Content-Type': 'application/json',
        },
      }
    );
    // Retornar info para frontend
    res.json({
      ...response.data,
      valor_cliente: amount,
      taxa_fixa: taxaFixa,
      taxa_percentual: taxaPercentual,
      total,
      rede: asset,
      address_cliente: address
    });
  } catch (error) {
    console.error('Erro ao criar depósito:');
    console.error('error:', error);
    if (error.response) {
      console.error('error.response.data:', error.response.data);
      console.error('error.response.status:', error.response.status);
      console.error('error.response.headers:', error.response.headers);
    }
    if (error.request) {
      console.error('error.request:', error.request);
    }
    if (error.message) {
      console.error('error.message:', error.message);
    }
    res.status(500).json({ error: 'Erro ao criar depósito', details: error.message || error });
  }
});

// Endpoint para consultar status do depósito
app.get('/api/deposit/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const response = await axios.get(API_BASE + 'deposit/' + id, {
      headers: {
        Authorization: `Bearer ${API_TOKEN}`,
      },
    });
    res.json(response.data);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao consultar status', details: error.message });
  }
});

// Endpoint para gerar QR Code Pix (texto)
app.post('/api/qrcode', async (req, res) => {
  try {
    const { pix } = req.body;
    const qr = await QRCode.toDataURL(pix);
    res.json({ qr });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao gerar QR Code', details: error.message });
  }
});

// Servir frontend (index.html) para qualquer rota que não seja de API
app.get(/^\/(?!api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Citrus Crypto rodando em http://localhost:${PORT}`);
}); 