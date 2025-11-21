// popup.js - Side Panel Compatible Version
const inputEl = document.getElementById("stock-input");
const analyzeBtn = document.getElementById("analyze-btn");
const btnText = analyzeBtn.querySelector(".btn-text");
const statusEl = document.getElementById("status");
const statusIcon = document.getElementById("status-icon");
const resultEl = document.getElementById("raw-markdown");
const emptyState = document.querySelector(".empty-state");
const quickBtns = document.querySelectorAll(".quick-btn");
const pickerEl = document.getElementById("stock-picker");
const pickerToggle = document.getElementById("stock-picker-toggle");
const pickerSearch = document.getElementById("stock-picker-search");
const pickerOptions = document.getElementById("stock-picker-options");
const pickerEmpty = document.getElementById("stock-picker-empty");
const pickerValue = document.getElementById("stock-picker-value");
const aiToggleSwitch = document.getElementById("ai-toggle-switch");
const toggleStatus = document.getElementById("toggle-status");

const stockDirectory = [
  { symbol: "BANKBARODA", name: "Bank of Baroda (NSE)" },
  { symbol: "TCS", name: "Tata Consultancy Services (NSE)" },
  { symbol: "RELIANCE", name: "Reliance Industries (NSE)" },
  { symbol: "INFY", name: "Infosys Ltd (NSE)" },
  { symbol: "HDFCBANK", name: "HDFC Bank (NSE)" },
  { symbol: "ICICIBANK", name: "ICICI Bank (NSE)" },
  { symbol: "SBIN", name: "State Bank of India (NSE)" },
  { symbol: "KOTAKBANK", name: "Kotak Mahindra Bank (NSE)" },
  { symbol: "AXISBANK", name: "Axis Bank (NSE)" },
  { symbol: "ITC", name: "ITC Ltd (NSE)" },
  { symbol: "LT", name: "Larsen & Toubro (NSE)" },
  { symbol: "ADANIENT", name: "Adani Enterprises (NSE)" },
  { symbol: "ADANIPORTS", name: "Adani Ports (NSE)" },
  { symbol: "ADANIGREEN", name: "Adani Green (NSE)" },
  { symbol: "BAJFINANCE", name: "Bajaj Finance (NSE)" },
  { symbol: "BAJAJFINSV", name: "Bajaj Finserv (NSE)" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel (NSE)" },
  { symbol: "SUNPHARMA", name: "Sun Pharma (NSE)" },
  { symbol: "WIPRO", name: "Wipro Ltd (NSE)" },
  { symbol: "HCLTECH", name: "HCL Technologies (NSE)" },
  { symbol: "TECHM", name: "Tech Mahindra (NSE)" },
  { symbol: "TITAN", name: "Titan Company (NSE)" },
  { symbol: "MARUTI", name: "Maruti Suzuki (NSE)" },
  { symbol: "M&M", name: "Mahindra & Mahindra (NSE)" },
  { symbol: "ULTRACEMCO", name: "UltraTech Cement (NSE)" },
  { symbol: "SHREECEM", name: "Shree Cement (NSE)" },
  { symbol: "JSWSTEEL", name: "JSW Steel (NSE)" },
  { symbol: "TATASTEEL", name: "Tata Steel (NSE)" },
  { symbol: "HINDALCO", name: "Hindalco Industries (NSE)" },
  { symbol: "ONGC", name: "Oil & Natural Gas Corp (NSE)" },
  { symbol: "COALINDIA", name: "Coal India (NSE)" },
  { symbol: "POWERGRID", name: "Power Grid Corp (NSE)" },
  { symbol: "NTPC", name: "NTPC Ltd (NSE)" },
  { symbol: "HEROMOTOCO", name: "Hero MotoCorp (NSE)" },
  { symbol: "EICHERMOT", name: "Eicher Motors (NSE)" },
  { symbol: "BAJAJ-AUTO", name: "Bajaj Auto (NSE)" },
  { symbol: "BRITANNIA", name: "Britannia Industries (NSE)" },
  { symbol: "NESTLEIND", name: "Nestlé India (NSE)" },
  { symbol: "APOLLOHOSP", name: "Apollo Hospitals (NSE)" },
  { symbol: "DIVISLAB", name: "Divi's Laboratories (NSE)" },
  { symbol: "CIPLA", name: "Cipla Ltd (NSE)" },
  { symbol: "DRREDDY", name: "Dr. Reddy's Labs (NSE)" },
  { symbol: "ASIANPAINT", name: "Asian Paints (NSE)" },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever (NSE)" },
  { symbol: "TATAMOTORS", name: "Tata Motors (NSE)" },
  { symbol: "UPL", name: "UPL Ltd (NSE)" },
  { symbol: "INDUSINDBK", name: "IndusInd Bank (NSE)" },
  { symbol: "BAJAJHLDNG", name: "Bajaj Holdings (NSE)" },
  { symbol: "ICICIPRULI", name: "ICICI Prudential (NSE)" },
  { symbol: "SBICARD", name: "SBI Cards & Payment (NSE)" },
  { symbol: "IRCTC", name: "IRCTC (NSE)" },
  { symbol: "DMART", name: "Avenue Supermarts (NSE)" },
  { symbol: "PAYTM", name: "One 97 Communications (NSE)" },
  { symbol: "ZOMATO", name: "Zomato Ltd (NSE)" },
  { symbol: "NYKAA", name: "FSN E-Commerce (NSE)" },
  { symbol: "POLYCAB", name: "Polycab India (NSE)" },
  { symbol: "AAPL", name: "Apple Inc. (NASDAQ)" },
  { symbol: "MSFT", name: "Microsoft Corp (NASDAQ)" },
  { symbol: "GOOGL", name: "Alphabet Inc. (NASDAQ)" },
  { symbol: "AMZN", name: "Amazon.com Inc. (NASDAQ)" },
  { symbol: "TSLA", name: "Tesla Inc. (NASDAQ)" },
  { symbol: "META", name: "Meta Platforms (NASDAQ)" },
  { symbol: "NVDA", name: "NVIDIA Corp (NASDAQ)" },
  { symbol: "NFLX", name: "Netflix Inc. (NASDAQ)" },
  { symbol: "JPM", name: "JPMorgan Chase (NYSE)" },
  { symbol: "V", name: "Visa Inc. (NYSE)" },
  { symbol: "MA", name: "Mastercard Inc. (NYSE)" },
  { symbol: "BAC", name: "Bank of America (NYSE)" },
  { symbol: "DIS", name: "Walt Disney Co. (NYSE)" },
  { symbol: "NKE", name: "Nike Inc. (NYSE)" },
  { symbol: "KO", name: "Coca-Cola Co. (NYSE)" },
  { symbol: "PEP", name: "PepsiCo Inc. (NASDAQ)" },
  { symbol: "WMT", name: "Walmart Inc. (NYSE)" },
  { symbol: "MCD", name: "McDonald's Corp (NYSE)" }
];

let filteredStocks = [...stockDirectory];
let pickerOpen = false;
setPickerDisplay("");

function setPickerDisplay(symbol) {
  if (!pickerValue) return;
  if (symbol) {
    pickerValue.textContent = symbol;
    pickerValue.classList.remove("rs-picker-placeholder");
    pickerValue.classList.add("rs-picker-value");
  } else {
    pickerValue.textContent = "Select a stock from the catalogue";
    pickerValue.classList.add("rs-picker-placeholder");
    pickerValue.classList.remove("rs-picker-value");
  }
}

function renderStockOptions(list = filteredStocks) {
  if (!pickerOptions) return;
  pickerOptions.innerHTML = "";

  if (!list.length) {
    pickerOptions.style.display = "none";
    if (pickerEmpty) pickerEmpty.style.display = "block";
    return;
  }

  pickerOptions.style.display = "flex";
  if (pickerEmpty) pickerEmpty.style.display = "none";

  list.forEach((item) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "rs-picker-option";
    option.setAttribute("role", "option");
    option.setAttribute("data-symbol", item.symbol);
    if ((inputEl.value || "").trim().toUpperCase() === item.symbol) {
      option.classList.add("active");
    }
    option.innerHTML = `
      <span class="rs-picker-option-symbol">${item.symbol}</span>
      <span class="rs-picker-option-name">${item.name}</span>
    `;
    option.addEventListener("click", () => {
      selectStockFromPicker(item.symbol);
    });
    pickerOptions.appendChild(option);
  });
}

function openPicker() {
  if (!pickerEl) return;
  pickerEl.classList.add("open");
  pickerOpen = true;
  pickerToggle?.setAttribute("aria-expanded", "true");
  pickerSearch?.focus();
}

function closePicker() {
  if (!pickerEl) return;
  pickerEl.classList.remove("open");
  pickerOpen = false;
  pickerToggle?.setAttribute("aria-expanded", "false");
}

function togglePicker() {
  if (pickerOpen) {
    closePicker();
  } else {
    openPicker();
  }
}

function selectStockFromPicker(symbol) {
  if (!symbol) return;
  inputEl.value = symbol;
  setPickerDisplay(symbol);
  closePicker();
  setActiveQuick(null);
  renderStockOptions(filteredStocks);
}

function filterStocks(term) {
  const query = term.trim().toUpperCase();
  if (!query) {
    filteredStocks = [...stockDirectory];
  } else {
    filteredStocks = stockDirectory.filter(
      (item) =>
        item.symbol.toUpperCase().includes(query) ||
        item.name.toUpperCase().includes(query)
    );
  }
  renderStockOptions(filteredStocks);
}

renderStockOptions(stockDirectory);

pickerToggle?.addEventListener("click", () => togglePicker());

pickerSearch?.addEventListener("input", (event) => {
  filterStocks(event.target.value);
});

document.addEventListener("click", (event) => {
  if (!pickerEl?.contains(event.target) && pickerOpen) {
    closePicker();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && pickerOpen) {
    closePicker();
  }
});

// ✅ Open side panel when needed
async function openSidePanel() {
  try {
    if (chrome.sidePanel) {
      await chrome.sidePanel.open({ 
        windowId: chrome.windows.WINDOW_ID_CURRENT 
      });
      console.log('[popup] Side panel opened successfully');
    }
  } catch (err) {
    console.log('[popup] Side panel not available:', err.message);
  }
}

function setLoading(isLoading, message = "") {
  analyzeBtn.disabled = isLoading;
  if (isLoading) {
    analyzeBtn.classList.add("loading");
    btnText.style.opacity = "0";
  } else {
    analyzeBtn.classList.remove("loading");
    btnText.style.opacity = "1";
  }
  
  statusEl.textContent = message;
  
  if (isLoading) {
    statusIcon.textContent = "⏳";
    statusIcon.className = "status-icon status-loading";
  }
}

function displayError(message) {
  statusEl.textContent = message;
  statusIcon.textContent = "❌";
  statusIcon.className = "status-icon status-error";
  resultEl.textContent = "";
  if (emptyState) emptyState.style.display = "flex";
}

function displaySuccess(stock) {
  // ✅ Use chrome.storage instead of localStorage
  chrome.storage.local.set({ lastSymbol: stock }, () => {
    if (chrome.runtime.lastError) {
      console.warn('[popup] could not save lastSymbol:', chrome.runtime.lastError);
    } else {
      console.log('[popup] Saved lastSymbol:', stock);
    }
  });
  
  statusEl.textContent = `Analysis complete • ${stock}`;
  statusIcon.textContent = "✅";
  statusIcon.className = "status-icon status-success";
}

// AI Toggle Switch Management
function updateToggleUI(isEnabled) {
  if (isEnabled) {
    aiToggleSwitch.classList.add("active");
    aiToggleSwitch.setAttribute("aria-checked", "true");
    toggleStatus.textContent = "AI Analysis (ON)";
  } else {
    aiToggleSwitch.classList.remove("active");
    aiToggleSwitch.setAttribute("aria-checked", "false");
    toggleStatus.textContent = "Mathematical Model (OFF)";
  }
}

function toggleAIMode() {
  chrome.storage.local.get(['useAI'], (result) => {
    const currentState = result.useAI !== false; // default to true if not set
    const newState = !currentState;
    chrome.storage.local.set({ useAI: newState }, () => {
      updateToggleUI(newState);
      console.log('[popup] AI mode toggled to:', newState);
    });
  });
}

// Load toggle state on init
chrome.storage.local.get(['useAI'], (result) => {
  const useAI = result.useAI !== false; // default to true
  updateToggleUI(useAI);
});

// Toggle switch event listeners
aiToggleSwitch.addEventListener("click", toggleAIMode);
aiToggleSwitch.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    toggleAIMode();
  }
});

function analyzeStock(symbol) {
  // 🔍 Debug logs
  console.log('[popup] analyzeStock RAW symbol =', symbol);
  console.log('[popup] type =', typeof symbol);
  console.log('[popup] raw length =', symbol ? symbol.length : 'null/undefined');

  // Trim + uppercase version use karein
  const cleaned = (symbol || "").trim().toUpperCase();
  console.log('[popup] CLEANED symbol =', cleaned);
  console.log('[popup] cleaned length =', cleaned.length);

  if (!cleaned) {
    displayError("Please enter a stock symbol");
    return;
  }

  if (cleaned.length > 20) {
    displayError("Stock symbol is too long");
    return;
  }

  resultEl.textContent = "";
  if (emptyState) emptyState.style.display = "none";
  
  // Get AI mode state
  chrome.storage.local.get(['useAI'], (result) => {
    const useAI = result.useAI !== false; // default to true
    const loadingMsg = useAI 
      ? "Fetching market data & running AI analysis..." 
      : "Fetching market data & computing mathematical model...";
    setLoading(true, loadingMsg);

    // ✅ Open side panel before analysis
    openSidePanel();

    try {
      chrome.runtime.sendMessage(
        { type: "ANALYZE_STOCK", symbol: cleaned, useAI: useAI },  // 🔁 yaha cleaned + useAI bhej rahe hain
        (response) => {
        setLoading(false, "");

        if (chrome.runtime.lastError) {
          console.error('[popup] runtime.lastError', chrome.runtime.lastError);
          displayError(chrome.runtime.lastError.message || 'Runtime error communicating with background');
          return;
        }

        if (!response) {
          displayError("No response. Check if extension is loaded properly");
          return;
        }

        if (response.error) {
          console.error('[popup] response.error =', response.error);
          displayError(response.error);
          return;
        }

        if (!response.markdown) {
          console.error('[popup] No markdown in response', response);
          displayError("No analysis result received");
          return;
        }

        const stockName = response.stockData?.stock || cleaned;
        displaySuccess(stockName);
        resultEl.textContent = response.markdown;
        resultEl.classList.add("fade-in");
      }
      );
    } catch (err) {
      setLoading(false, "");
      console.error('[popup] sendMessage failed', err);
      displayError('Failed to send message to background: ' + (err.message || err));
    }
    });
}

// ✅ Analyze button click
analyzeBtn.addEventListener("click", () => {
  analyzeStock(inputEl.value);
});

// ✅ Enter key press
inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    analyzeStock(inputEl.value);
  }
});

function setActiveQuick(btn) {
  quickBtns.forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

// ✅ Quick action buttons
quickBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const symbol = btn.getAttribute("data-symbol");
    inputEl.value = symbol;
    setPickerDisplay(symbol);
    renderStockOptions(filteredStocks);
    setActiveQuick(btn);
    analyzeStock(symbol);
  });
});

// ✅ Load and apply default/last-used symbol using chrome.storage
chrome.storage.local.get(['lastSymbol'], (result) => {
  const last = result.lastSymbol;
  const defaultSymbol = last && last.trim().length ? last.trim() : 'TCS';
  inputEl.value = defaultSymbol;
  setPickerDisplay(defaultSymbol);
  renderStockOptions(filteredStocks);
  const matching = Array.from(quickBtns).find(b => b.getAttribute('data-symbol') === defaultSymbol);
  if (matching) setActiveQuick(matching);
  console.log('[popup] default symbol set to', defaultSymbol);
});

inputEl.focus();