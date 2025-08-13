const form = document.getElementById('buyForm');
const result = document.getElementById('result');
const qrcodeDiv = document.getElementById('qrcode');
const pixcode = document.getElementById('pixcode');
const copyBtn = document.getElementById('copyBtn');
const statusP = document.getElementById('status');

// Elementos do preview de taxas
const feePreview = document.getElementById('feePreview');
const requestedAmount = document.getElementById('requestedAmount');
const fixedFee = document.getElementById('fixedFee');
const percentFee = document.getElementById('percentFee');
const totalAmount = document.getElementById('totalAmount');
const satoshisAmount = document.getElementById('satoshisAmount');
const amountInfo = document.getElementById('amountInfo');
const addressInfo = document.getElementById('addressInfo');

// Elementos do recibo
const receiptAmount = document.getElementById('receiptAmount');
const receiptSatoshis = document.getElementById('receiptSatoshis');

// Elementos da cotação
const bitcoinPriceElement = document.getElementById('bitcoinPrice');
const priceTimerElement = document.getElementById('priceTimer');
const priceStatusElement = document.getElementById('priceStatus');

let depositId = null;
let pollInterval = null;
let priceUpdateInterval = null;
let priceLocked = false;
let lockedPrice = 0;

// Preço do Bitcoin em Reais (você pode atualizar isso ou buscar de uma API)
let bitcoinPriceBRL = 350000; // R$ 350.000,00 por BTC

// Função para buscar preço atual do Bitcoin
async function fetchBitcoinPrice() {
  if (priceLocked) {
    return; // Não atualiza se o preço estiver travado
  }
  
  try {
    updatePriceStatus('⏳ Atualizando cotação...', 'loading');
    
    const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=brl');
    const data = await response.json();
    
    if (data.bitcoin && data.bitcoin.brl) {
      bitcoinPriceBRL = data.bitcoin.brl;
      updatePriceDisplay();
      updatePriceStatus('✅ Cotação atualizada', 'success');
    } else {
      throw new Error('Dados inválidos da API');
    }
  } catch (error) {
    console.log('Erro ao buscar preço, usando valor padrão:', bitcoinPriceBRL);
    updatePriceStatus('⚠️ Erro na cotação, usando valor padrão', 'error');
  }
}

// Função para atualizar display do preço
function updatePriceDisplay() {
  const formattedPrice = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2
  }).format(bitcoinPriceBRL);
  
  bitcoinPriceElement.textContent = formattedPrice;
}

// Função para atualizar status do preço
function updatePriceStatus(message, type) {
  const statusText = priceStatusElement.querySelector('.status-text');
  statusText.textContent = message;
  
  // Remove classes anteriores
  priceStatusElement.classList.remove('loading', 'success', 'error', 'locked');
  
  // Adiciona classe atual
  if (type) {
    priceStatusElement.classList.add(type);
  }
}

// Função para atualizar timer
function updatePriceTimer() {
  if (priceLocked) {
    priceTimerElement.textContent = '🔒 TRAVADO';
    return;
  }
  
  const now = new Date();
  const nextUpdate = new Date(now.getTime() + (5 * 60 * 1000)); // 5 minutos
  const timeDiff = nextUpdate - now;
  
  if (timeDiff <= 0) {
    priceTimerElement.textContent = '00:00';
    fetchBitcoinPrice();
    return;
  }
  
  const minutes = Math.floor(timeDiff / (1000 * 60));
  const seconds = Math.floor((timeDiff % (1000 * 60)) / 1000);
  
  priceTimerElement.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

// Função para travar preço
function lockPrice() {
  if (!priceLocked) {
    priceLocked = true;
    lockedPrice = bitcoinPriceBRL;
    updatePriceStatus('🔒 Preço travado para esta transação', 'locked');
    priceTimerElement.textContent = '🔒 TRAVADO';
    
    // Para o timer de atualização
    if (priceUpdateInterval) {
      clearInterval(priceUpdateInterval);
    }
  }
}

// Função para destravar preço
function unlockPrice() {
  priceLocked = false;
  lockedPrice = 0;
  updatePriceStatus('✅ Cotação ativa', 'success');
  
  // Reinicia o timer de atualização
  startPriceTimer();
}

// Função para iniciar timer de preço
function startPriceTimer() {
  // Atualiza timer a cada segundo
  if (priceUpdateInterval) {
    clearInterval(priceUpdateInterval);
  }
  
  priceUpdateInterval = setInterval(() => {
    updatePriceTimer();
  }, 1000);
  
  // Atualiza timer imediatamente
  updatePriceTimer();
}

// Função para validar endereço Bitcoin
function validateBitcoinAddress(address) {
  // Remove espaços e quebras de linha
  address = address.trim();
  
  // Verifica se começa com prefixos válidos
  const validPrefixes = ['bc1', '1', '3'];
  const hasValidPrefix = validPrefixes.some(prefix => address.startsWith(prefix));
  
  if (!hasValidPrefix) {
    return { valid: false, error: 'Endereço Bitcoin deve começar com bc1, 1 ou 3' };
  }
  
  // Validação específica por tipo de endereço
  if (address.startsWith('bc1')) {
    // Endereços SegWit (bech32)
    if (address.length < 42 || address.length > 90) {
      return { valid: false, error: 'Endereço SegWit deve ter entre 42 e 90 caracteres' };
    }
    // Validação de caracteres bech32
    const bech32Chars = /^bc1[a-z0-9]{39,87}$/;
    if (!bech32Chars.test(address)) {
      return { valid: false, error: 'Endereço SegWit contém caracteres inválidos' };
    }
  } else if (address.startsWith('1')) {
    // Endereços P2PKH (legacy)
    if (address.length < 26 || address.length > 35) {
      return { valid: false, error: 'Endereço P2PKH deve ter entre 26 e 35 caracteres' };
    }
    // Validação de caracteres base58
    const base58Chars = /^1[a-km-zA-HJ-NP-Z1-9]{25,33}$/;
    if (!base58Chars.test(address)) {
      return { valid: false, error: 'Endereço P2PKH contém caracteres inválidos' };
    }
  } else if (address.startsWith('3')) {
    // Endereços P2SH
    if (address.length < 26 || address.length > 35) {
      return { valid: false, error: 'Endereço P2SH deve ter entre 26 e 35 caracteres' };
    }
    // Validação de caracteres base58
    const base58Chars = /^3[a-km-zA-HJ-NP-Z1-9]{25,33}$/;
    if (!base58Chars.test(address)) {
      return { valid: false, error: 'Endereço P2SH contém caracteres inválidos' };
    }
  }
  
  return { valid: true, type: 'bitcoin' };
}

// Função para validar fatura Lightning
function validateLightningInvoice(invoice) {
  // Remove espaços e quebras de linha
  invoice = invoice.trim();
  
  // Verifica se começa com prefixos válidos
  const validPrefixes = ['lnbc', 'lntb', 'lnbcrt'];
  const hasValidPrefix = validPrefixes.some(prefix => invoice.startsWith(prefix));
  
  if (!hasValidPrefix) {
    return { valid: false, error: 'Fatura Lightning deve começar com lnbc, lntb ou lnbcrt' };
  }
  
  // Validação de comprimento por tipo de rede
  if (invoice.startsWith('lnbc')) {
    // Mainnet
    if (invoice.length < 100 || invoice.length > 2000) {
      return { valid: false, error: 'Fatura Lightning mainnet deve ter entre 100 e 2000 caracteres' };
    }
  } else if (invoice.startsWith('lntb')) {
    // Testnet
    if (invoice.length < 100 || invoice.length > 2000) {
      return { valid: false, error: 'Fatura Lightning testnet deve ter entre 100 e 2000 caracteres' };
    }
  } else if (invoice.startsWith('lnbcrt')) {
    // Regtest
    if (invoice.length < 100 || invoice.length > 2000) {
      return { valid: false, error: 'Fatura Lightning regtest deve ter entre 100 e 2000 caracteres' };
    }
  }
  
  // Validação de caracteres válidos (base58 e base32)
  const validChars = /^[ln][a-zA-Z0-9]{99,1999}$/;
  if (!validChars.test(invoice)) {
    return { valid: false, error: 'Fatura Lightning contém caracteres inválidos' };
  }
  
  // Verifica se contém pelo menos um '1' (separador de campos)
  if (!invoice.includes('1')) {
    return { valid: false, error: 'Fatura Lightning deve conter campos separados por "1"' };
  }
  
  return { valid: true, type: 'lightning' };
}

// Função para validar endereço baseado na rede selecionada
function validateAddress(address, asset) {
  if (!address || address.trim() === '') {
    return { valid: false, error: 'Endereço é obrigatório' };
  }
  
  if (asset === 'lightning') {
    return validateLightningInvoice(address);
  } else if (asset === 'onchain') {
    return validateBitcoinAddress(address);
  }
  
  return { valid: false, error: 'Rede não reconhecida' };
}

// Função para calcular satoshis
function calculateSatoshis(amountBRL) {
  // 1 BTC = 100.000.000 sats
  // 1 sat = 1/100.000.000 BTC
  const btcAmount = amountBRL / bitcoinPriceBRL;
  const satoshis = Math.floor(btcAmount * 100000000);
  return satoshis;
}

// Função para calcular taxas
function calculateFees(amount, asset) {
  const fixedFee = 2.00;
  const percentRate = 0.015; // 1.5%
  const percentFee = amount * percentRate;
  const total = amount + fixedFee + percentFee;
  
  return {
    fixedFee,
    percentFee: Math.round(percentFee * 100) / 100,
    total: Math.round(total * 100) / 100
  };
}

// Função para atualizar preview de taxas
function updateFeePreview() {
  const amount = parseFloat(form.amount.value) || 0;
  const asset = form.asset.value;
  const address = form.address.value.trim();
  
  // Validação de limites
  const minAmount = asset === 'lightning' ? 10 : 100;
  const maxAmount = 6000;
  
  // Validação de endereço
  const addressValidation = validateAddress(address, asset);
  
  if (amount > 0) {
    // Trava o preço quando o usuário digita um valor válido
    if (!priceLocked) {
      lockPrice();
    }
    
    if (amount < minAmount) {
      amountInfo.textContent = `❌ Valor mínimo para ${asset === 'lightning' ? 'Lightning' : 'OnChain'}: R$ ${minAmount},00`;
      amountInfo.style.color = '#ff6b6b';
      feePreview.style.display = 'none';
      return;
    } else if (amount > maxAmount) {
      amountInfo.textContent = `❌ Valor máximo permitido: R$ ${maxAmount},00`;
      amountInfo.style.color = '#ff6b6b';
      feePreview.style.display = 'none';
      return;
    } else {
      amountInfo.textContent = `✅ Valor válido para ${asset === 'lightning' ? 'Lightning' : 'OnChain'}`;
      amountInfo.style.color = '#4CAF50';
      
      const fees = calculateFees(amount, asset);
      const satoshis = calculateSatoshis(amount);
      
      requestedAmount.textContent = `R$ ${amount.toFixed(2)}`;
      fixedFee.textContent = `R$ ${fees.fixedFee.toFixed(2)}`;
      percentFee.textContent = `R$ ${fees.percentFee.toFixed(2)}`;
      totalAmount.textContent = `R$ ${fees.total.toFixed(2)}`;
      satoshisAmount.textContent = `${satoshis.toLocaleString()} sats`;
      
      feePreview.style.display = 'block';
    }
  } else {
    amountInfo.textContent = '';
    feePreview.style.display = 'none';
    
    // Destrava o preço se o campo estiver vazio
    if (priceLocked) {
      unlockPrice();
    }
  }
  
  // Atualizar validação de endereço
  updateAddressValidation(addressValidation);
}

// Função para limpar endereço
function cleanAddress(address) {
  return address
    .trim()
    .replace(/\s+/g, '') // Remove espaços
    .replace(/[^\w\-\.]/g, ''); // Remove caracteres especiais exceto letras, números, hífen e ponto
}

// Função para atualizar validação de endereço
function updateAddressValidation(validation) {
  if (!validation.valid) {
    if (validation.error === 'Endereço é obrigatório') {
      addressInfo.textContent = '';
      return;
    }
    addressInfo.textContent = `❌ ${validation.error}`;
    addressInfo.style.color = '#ff6b6b';
  } else {
    const typeText = validation.type === 'lightning' ? 'Fatura Lightning' : 'Endereço Bitcoin';
    addressInfo.textContent = `✅ ${typeText} válido`;
    addressInfo.style.color = '#4CAF50';
  }
}

// Inicializar sistema de cotação
async function initializePriceSystem() {
  await fetchBitcoinPrice();
  updatePriceDisplay();
  startPriceTimer();
}

// Inicializar preço do Bitcoin
initializePriceSystem();

// Função para resetar formulário
function resetForm() {
  form.reset();
  result.style.display = 'none';
  feePreview.style.display = 'none';
  amountInfo.textContent = '';
  unlockPrice();
}

// Event listeners para atualização em tempo real
form.amount.addEventListener('input', updateFeePreview);
form.asset.addEventListener('change', updateFeePreview);
form.address.addEventListener('input', updateFeePreview);

// Limpar endereço automaticamente
form.address.addEventListener('blur', function() {
  const cleanedAddress = cleanAddress(this.value);
  if (cleanedAddress !== this.value) {
    this.value = cleanedAddress;
    updateFeePreview();
  }
});

// Adicionar botão de reset (opcional)
const resetBtn = document.createElement('button');
resetBtn.type = 'button';
resetBtn.textContent = '🔄 Novo Cálculo';
resetBtn.className = 'reset-btn';
resetBtn.onclick = resetForm;
form.appendChild(resetBtn);

form.onsubmit = async (e) => {
  e.preventDefault();
  result.style.display = 'none';
  qrcodeDiv.innerHTML = '';
  pixcode.textContent = '';
  statusP.textContent = '';
  copyBtn.style.display = 'none';
  if (pollInterval) clearInterval(pollInterval);
  
  // Garante que o preço esteja travado para a transação
  if (!priceLocked) {
    lockPrice();
  }

  const amount = parseFloat(form.amount.value);
  const address = form.address.value.trim();
  const asset = form.asset.value;

  // Validação baseada na rede selecionada
  const minAmount = asset === 'lightning' ? 10 : 100;
  const maxAmount = 6000;
  
  if (isNaN(amount) || amount < minAmount || amount > maxAmount) {
    alert(`Valor deve ser entre R$ ${minAmount},00 e R$ ${maxAmount},00 para ${asset === 'lightning' ? 'Lightning' : 'OnChain'}`);
    return;
  }
  // Validação de endereço
  const addressValidation = validateAddress(address, asset);
  if (!addressValidation.valid) {
    alert(`Erro no endereço: ${addressValidation.error}`);
    return;
  }

  // Chama backend para criar depósito
  try {
    const depRes = await fetch('/api/deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, address, asset })
    });
    const depData = await depRes.json();
    if (!depData || !depData.response || !depData.response.qrCopyPaste || !depData.response.id) {
      throw new Error(depData.error || 'Erro ao criar depósito');
    }
    depositId = depData.response.id;
    // Gera QR Code
    const qrRes = await fetch('/api/qrcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pix: depData.response.qrCopyPaste })
    });
    const qrData = await qrRes.json();
         qrcodeDiv.innerHTML = `<img src="${qrData.qr}" alt="QR Code Pix">`;
     pixcode.textContent = depData.response.qrCopyPaste;
     copyBtn.style.display = 'inline-block';
     result.style.display = 'block';
     statusP.textContent = 'Aguardando pagamento Pix...';
     
     // Atualizar recibo com informações de satoshis
     const satoshis = calculateSatoshis(amount);
     receiptAmount.textContent = `R$ ${amount.toFixed(2)}`;
     receiptSatoshis.textContent = `${satoshis.toLocaleString()} sats`;
     
     // Poll status
     pollInterval = setInterval(checkStatus, 5000);
  } catch (err) {
    alert('Erro: ' + (err.message || err));
  }
};

copyBtn.onclick = () => {
  navigator.clipboard.writeText(pixcode.textContent);
  copyBtn.textContent = '✅ Copiado!';
  copyBtn.style.background = '#4CAF50';
  setTimeout(() => {
    copyBtn.textContent = '📋 Copiar';
    copyBtn.style.background = '#4CAF50';
  }, 2000);
};

async function checkStatus() {
  if (!depositId) return;
  try {
    const res = await fetch(`/api/deposit/${depositId}`);
    const data = await res.json();
    const statusDot = document.querySelector('.status-dot');
    
    if (data.status === 'completed') {
      statusP.textContent = '✅ Pagamento confirmado! BTC/DePix será enviado em instantes.';
      statusDot.style.background = '#4CAF50';
      clearInterval(pollInterval);
    } else if (data.status === 'expired') {
      statusP.textContent = '❌ Depósito expirado. Tente novamente.';
      statusDot.style.background = '#ff6b6b';
      clearInterval(pollInterval);
    } else if (data.status === 'pending') {
      statusP.textContent = '⏳ Aguardando pagamento Pix...';
      statusDot.style.background = '#ffb300';
    } else {
      statusP.textContent = '❓ Status: ' + (data.status || 'desconhecido');
      statusDot.style.background = '#ff6b6b';
    }
  } catch (err) {
    statusP.textContent = '❌ Erro ao consultar status.';
    document.querySelector('.status-dot').style.background = '#ff6b6b';
  }
} 