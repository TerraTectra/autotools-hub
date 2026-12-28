//script.js
  // Script to handle theme toggling, navigation highlighting, metrics and tool functionality

const hubStorage = {
  getItem(key) { try { return window.localStorage.getItem(key); } catch { return null; } },
  setItem(key, value) { try { window.localStorage.setItem(key, String(value)); } catch {} }
};

// Initialize the attribute before custom.js attaches its single theme handler.
const initialTheme = hubStorage.getItem('theme');
if (!document.documentElement.getAttribute('data-theme')) {
  document.documentElement.setAttribute('data-theme', initialTheme === 'light' ? 'light' : 'dark');
}

// Optional metric counter stored in localStorage
function incrementMetric(key) {
  const current = parseInt(hubStorage.getItem(key) || '0', 10);
  hubStorage.setItem(key, current + 1);
}

window.addEventListener('DOMContentLoaded', () => {
  // Highlight current nav link
  const navLinks = document.querySelectorAll('nav a');
  // Determine current page name (default to index.html for root).
  // Strip query parameters to ensure matching links like about.html?v=1
  const fullPath = window.location.pathname.split('/').pop() || 'index.html';
  const page = fullPath.split('?')[0];
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === page) {
      link.classList.add('active');
    }
  });

  // Only known non-sensitive pages are enabled until their inputs are separately reviewed.
  const allowedPages = new Set(['color.html','palette.html','convert.html','lorem.html','quote.html','jokes.html','guess.html']);
  const reviewedJson = page === 'json.html' && document.querySelector('meta[name="tectra-sensitive-mode"][content="local-no-replay"]') !== null &&
    document.getElementById('json-in')?.classList.contains('ym-disable-keys') &&
    document.getElementById('json-out')?.classList.contains('ym-disable-keys');
  if (!allowedPages.has(page) && !reviewedJson) return;

  // Image compression functionality
  const imgInput = document.getElementById('img-in');
  if (imgInput) {
    const imgQuality = document.getElementById('img-q');
    const imgGo = document.getElementById('img-go');
    const imgCanvas = document.getElementById('img-cv');
    const imgDownload = document.getElementById('img-dl');
        imgGo.addEventListener('click', () => {
          incrementMetric('imgCompressUses');
      const file = imgInput.files[0];
      if (!file) { alert('Выберите изображение'); return; }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          imgCanvas.width = img.width;
          imgCanvas.height = img.height;
          const ctx = imgCanvas.getContext('2d');
          ctx.drawImage(img, 0, 0);
          imgCanvas.classList.remove('hidden');
          imgCanvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            imgDownload.href = url;
            imgDownload.classList.remove('hidden');
          }, 'image/webp', parseFloat(imgQuality.value));
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // PDF merge functionality
  const pdfInput = document.getElementById('pdf-in');
  if (pdfInput) {
    const pdfGo = document.getElementById('pdf-go');
    const pdfDownload = document.getElementById('pdf-dl');
        pdfGo.addEventListener('click', async () => {
          incrementMetric('pdfMergeUses');
      const files = pdfInput.files;
      if (!files.length) { alert('Выберите PDF'); return; }
      const mergedPdf = await PDFLib.PDFDocument.create();
      for (let file of files) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFLib.PDFDocument.load(arrayBuffer);
        const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        pages.forEach(p => mergedPdf.addPage(p));
      }
      const buf = await mergedPdf.save();
      const blob = new Blob([buf], { type: 'application/pdf' });
      pdfDownload.href = URL.createObjectURL(blob);
      pdfDownload.classList.remove('hidden');
    });
  }

  // QR generator functionality
  const qrText = document.getElementById('qr-text');
  if (qrText) {
    const qrGo = document.getElementById('qr-go');
    const qrCanvas = document.getElementById('qr-canvas');
        qrGo.addEventListener('click', () => {
          incrementMetric('qrGenerateUses');
      const text = qrText.value.trim();
      if (!text) { alert('Введите текст'); return; }
      QRCode.toCanvas(qrCanvas, text, { width: 256, margin: 1 }, (err) => {
        if (err) alert('Ошибка генерации QR');
      });
    });
  }

  // Color converter functionality
  const colorPicker = document.getElementById('color-picker');
  if (colorPicker) {
    const colorHex = document.getElementById('color-hex');
    const colorRgb = document.getElementById('color-rgb');
    const updateColor = () => {
      const hex = colorPicker.value;
      colorHex.textContent = hex;
      const bigint = parseInt(hex.substring(1), 16);
      const r = (bigint >> 16) & 255;
      const g = (bigint >> 8) & 255;
      const b = bigint & 255;
      colorRgb.textContent = `rgb(${r}, ${g}, ${b})`;
    };
    updateColor();
        colorPicker.addEventListener('input', () => {
          incrementMetric('colorConvertUses');
          updateColor();
        });
  }

  // Random quote functionality
  const quoteBtn = document.getElementById('quote-go');
  if (quoteBtn) {
    const quoteOut = document.getElementById('quote-out');
    // Список вдохновляющих цитат. Можно расширить при необходимости.
    const quotes = [
      'Не бойтесь совершенства — вам его не достичь. (Сальвадор Дали)',
      'Самое трудное — решить действовать. Остальное — только упорство. (Амелия Эрхарт)',
      'Успех — это способность идти от поражения к поражению, не теряя энтузиазма. (Уинстон Черчилль)',
      'Мы становимся тем, о чём думаем. (Наполеон Хилл)',
      'Секрет продвижения вперёд заключается в том, чтобы начать. (Марка Твен)',
      'Лучший способ предсказать будущее — создать его самому. (Питер Друкер)' ,
      'Дорога возникает под шагами идущего. (Франц Кафка)'
    ];
    quoteBtn.addEventListener('click', () => {
      incrementMetric('quoteUses');
      const idx = Math.floor(Math.random() * quotes.length);
      quoteOut.textContent = quotes[idx];
    });
  }

  // Hash calculator functionality
  const hashText = document.getElementById('hash-text');
  if (hashText) {
    const hashGo = document.getElementById('hash-go');
    const hashOut = document.getElementById('hash-out');
    hashGo.addEventListener('click', async () => {
      const text = hashText.value;
      const enc = new TextEncoder();
      const data = enc.encode(text);
      const digest = await crypto.subtle.digest('SHA-256', data);
      hashOut.textContent = Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
    });
  }

  // Base64 converter functionality
  const b64Input = document.getElementById('b64-input');
  if (b64Input) {
    const b64Encode = document.getElementById('b64-encode');
    const b64Decode = document.getElementById('b64-decode');
    const b64Out = document.getElementById('b64-out');
    b64Encode.addEventListener('click', () => {
      try {
        b64Out.value = btoa(b64Input.value);
      } catch (err) {
        alert('Невозможно закодировать: ' + err.message);
      }
    });
    b64Decode.addEventListener('click', () => {
      try {
        b64Out.value = atob(b64Input.value);
      } catch (err) {
        alert('Невозможно декодировать: ' + err.message);
      }
    });
  }

  // Unit converter functionality
  const convType = document.getElementById('conv-type');
  if (convType) {
    const convValue = document.getElementById('conv-value');
    const convFrom = document.getElementById('conv-from');
    const convTo = document.getElementById('conv-to');
    const convOut = document.getElementById('conv-out');
    const convGo = document.getElementById('conv-go');
    const lengthUnits = ['m','km','mi'];
    const weightUnits = ['kg','lb','g'];
    const tempUnits = ['C','F','K'];
    const updateOptions = () => {
      let units;
      if (convType.value === 'length') units = lengthUnits;
      else if (convType.value === 'weight') units = weightUnits;
      else units = tempUnits;
      convFrom.innerHTML = '';
      convTo.innerHTML = '';
      units.forEach(u => {
        const o1 = document.createElement('option');
        o1.value = u;
        o1.textContent = u;
        convFrom.appendChild(o1);
        const o2 = document.createElement('option');
        o2.value = u;
        o2.textContent = u;
        convTo.appendChild(o2);
      });
    };
    updateOptions();
    convType.addEventListener('change', updateOptions);
    const convertVal = (val, from, to) => {
      let v = val;
      if (convType.value === 'length') {
        // to metres
        if (from === 'km') v *= 1000;
        else if (from === 'mi') v *= 1609.34;
        // convert to target
        if (to === 'km') v /= 1000;
        else if (to === 'mi') v /= 1609.34;
      } else if (convType.value === 'weight') {
        // to kg
        if (from === 'g') v /= 1000;
        else if (from === 'lb') v *= 0.453592;
        // convert to target
        if (to === 'g') v *= 1000;
        else if (to === 'lb') v /= 0.453592;
      } else {
        // temp: convert to Celsius
        if (from === 'F') v = (v - 32) * 5/9;
        else if (from === 'K') v = v - 273.15;
        // convert from Celsius to target
        if (to === 'F') v = v * 9/5 + 32;
        else if (to === 'K') v = v + 273.15;
      }
      return v;
    };
    convGo.addEventListener('click', () => {
      const val = parseFloat(convValue.value);
      if (isNaN(val)) { alert('Введите корректное число'); return; }
      const from = convFrom.value;
      const to = convTo.value;
      const res = convertVal(val, from, to);
      convOut.textContent = res.toFixed(4);
    });
  }

  // Color palette generator
  const paletteGo = document.getElementById('palette-go');
  if (paletteGo) {
    const paletteContainer = document.getElementById('palette-container');
    paletteGo.addEventListener('click', () => {
      paletteContainer.innerHTML = '';
      for (let i = 0; i < 5; i++) {
        const color = '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6,'0');
        const swatch = document.createElement('div');
        swatch.className = 'palette-swatch';
        swatch.style.backgroundColor = color;
        swatch.textContent = color;
        swatch.title = 'Нажмите, чтобы скопировать';
        swatch.addEventListener('click', async () => {
          try {
            if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') throw new Error('Clipboard unavailable');
            await navigator.clipboard.writeText(color);
            swatch.textContent = 'Скопировано';
            setTimeout(() => { swatch.textContent = color; }, 1500);
          } catch { alert('Копирование недоступно. HEX-код: ' + color); }
        });
        paletteContainer.appendChild(swatch);
      }
    });
  }

  // Date difference calculator
  const dateFrom = document.getElementById('date-from');
  if (dateFrom) {
    const dateTo = document.getElementById('date-to');
    const dateGo = document.getElementById('date-go');
    const dateOut = document.getElementById('date-out');
    dateGo.addEventListener('click', () => {
      if (!dateFrom.value || !dateTo.value) {
        alert('Выберите обе даты');
        return;
      }
      const fromDate = new Date(dateFrom.value);
      const toDate = new Date(dateTo.value);
      const diffMs = Math.abs(toDate - fromDate);
      const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
      dateOut.textContent = `Разница: ${diffDays} дней`;
    });
  }

  // Lorem Ipsum generator functionality
  const loremBtn = document.getElementById('lorem-go');
  if (loremBtn) {
    const loremCount = document.getElementById('lorem-count');
    const loremOut = document.getElementById('lorem-out');
    // Базовый текст-рыба для генерации Lorem Ipsum. Можно расширить по желанию.
    const loremSample =
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nulla facilisi. Vivamus eget mauris eu justo tincidunt tempor. Cras dictum, nibh sed semper feugiat, quam mi egestas mauris, nec convallis tortor felis quis arcu.';
    loremBtn.addEventListener('click', () => {
      const count = Number(loremCount.value);
      if (!Number.isInteger(count) || count < 1 || count > 10) { loremOut.value = ''; alert('Укажите от 1 до 10 абзацев.'); return; }
      let paragraphs = [];
      for (let i = 0; i < count; i++) {
        paragraphs.push(loremSample);
      }
      loremOut.value = paragraphs.join('\n\n');
    });
  }

  // JSON formatter functionality
  const jsonIn = document.getElementById('json-in');
  if (jsonIn) {
    const jsonGo = document.getElementById('json-go');
    const jsonOut = document.getElementById('json-out');
    jsonGo.addEventListener('click', () => {
      try {
        const parsed = JSON.parse(jsonIn.value);
        jsonOut.value = JSON.stringify(parsed, null, 2);
      } catch (err) {
        alert('Ошибка разбора JSON: ' + err.message);
      }
    });
  }

      // BMI calculator functionality
      const bmiWeight = document.getElementById('bmi-weight');
      if (bmiWeight) {
        const bmiHeight = document.getElementById('bmi-height');
        const bmiGo = document.getElementById('bmi-go');
        const bmiOut = document.getElementById('bmi-out');
        bmiGo.addEventListener('click', () => {
          const weight = parseFloat(bmiWeight.value);
          const height = parseFloat(bmiHeight.value);
          if (!weight || !height) {
            alert('Введите массу и рост');
            return;
          }
          const hM = height / 100;
          const bmi = weight / (hM * hM);
          let category = '';
          if (bmi < 18.5) category = 'Недостаточный вес';
          else if (bmi < 25) category = 'Норма';
          else if (bmi < 30) category = 'Избыточный вес';
          else category = 'Ожирение';
          bmiOut.textContent = `BMI: ${bmi.toFixed(2)} (${category})`;
        });
      }

      // Jokes functionality
      const jokeBtn = document.getElementById('joke-go');
      if (jokeBtn) {
        const jokeOut = document.getElementById('joke-out');
        const jokes = [
          'Почему программисты путают Хэллоуин и Рождество? Потому что 31 Oct = 25 Dec.',
          'К битам подходит байт и говорит: «Останешься за старшего?» – «Извините, я сегодня не по знаку».',
          '«Сейчас я играю музыку в стиле хип-хоп» – сказал программист и стал писать код, качаясь головой.',
          'Нужно ли вам тестировать свой код? Только если вы не хотите, чтобы пользователи стали вашими тестировщиками.',
          'Как называется программист без девушки? Бэкендер.',
          'Девять женщин не могут родить одного ребёнка за месяц. Но девять программистов могут родить один баг за минуту.',
          'Баг – это не ошибка, это неожиданный побочный эффект предусмотренной функциональности.'
        ];
        jokeBtn.addEventListener('click', () => {
          const idx = Math.floor(Math.random() * jokes.length);
          jokeOut.textContent = jokes[idx];
        });
      }

      // Guess the number game functionality
      const guessInput = document.getElementById('guess-input');
      if (guessInput) {
        let secret = Math.floor(Math.random() * 100) + 1;
        const guessBtn = document.getElementById('guess-go');
        const guessOut = document.getElementById('guess-result');
        const resetBtn = document.getElementById('guess-reset');
        const doGuess = () => {
          const guess = Number(guessInput.value);
          if (!Number.isInteger(guess) || guess < 1 || guess > 100) {
            alert('Число должно быть от 1 до 100');
            return;
          }
          if (guess === secret) {
            guessOut.textContent = 'Верно! Вы угадали число.';
          } else if (guess < secret) {
            guessOut.textContent = 'Слишком мало!';
          } else {
            guessOut.textContent = 'Слишком много!';
          }
        };
        guessBtn.addEventListener('click', doGuess);
        if (resetBtn) {
          resetBtn.addEventListener('click', () => {
            secret = Math.floor(Math.random() * 100) + 1;
            guessInput.value = '';
            guessOut.textContent = '';
          });
        }
      }

      // Search functionality on the index page
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        const cards = Array.from(document.querySelectorAll('.card'));
        searchInput.addEventListener('input', () => {
          // Increment search usage metric
          incrementMetric('searchUses');
          const query = searchInput.value.toLowerCase();
          cards.forEach(card => {
            const text = card.textContent.toLowerCase();
            if (text.includes(query)) {
              card.classList.remove('hidden');
            } else {
              card.classList.add('hidden');
            }
          });
        });
      }

  // Voice search functionality using Web Speech API
  const voiceBtn = document.getElementById('voice-btn');
  if (voiceBtn && searchInput) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.lang = 'ru-RU';
      // Start recognition on button click
      voiceBtn.addEventListener('click', () => {
        // Count voice search usage
        incrementMetric('voiceSearchUses');
        try {
          recognition.start();
        } catch (e) {
          console.error(e);
        }
      });
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        searchInput.value = transcript;
        searchInput.dispatchEvent(new Event('input'));
      };
      recognition.onerror = (event) => {
        console.warn('Voice recognition error:', event.error);
      };
    } else {
      voiceBtn.disabled = true;
      voiceBtn.title = 'Голосовой поиск не поддерживается в этом браузере';
    }
  }

  // Poll functionality on the index page
  const pollVoteBtn = document.getElementById('poll-vote');
  if (pollVoteBtn) {
    const pollResultsDiv = document.getElementById('poll-results');
    const pollOptions = document.querySelectorAll('input[name="poll"]');
    const loadVotes = () => {
      let votes;
      try {
        votes = JSON.parse(hubStorage.getItem('poll-votes'));
      } catch {
        votes = null;
      }
      if (!votes) votes = {};
      if (typeof votes.news !== 'number') votes.news = 0;
      if (typeof votes.weather !== 'number') votes.weather = 0;
      if (typeof votes.currency !== 'number') votes.currency = 0;
      return votes;
    };
    const renderVotes = () => {
      const votes = loadVotes();
      const total = votes.news + votes.weather + votes.currency || 1;
      pollResultsDiv.innerHTML = '';
      const items = [
        { key: 'news', label: 'Новости' },
        { key: 'weather', label: 'Погода' },
        { key: 'currency', label: 'Калькулятор валют' }
      ];
      items.forEach(item => {
        const container = document.createElement('div');
        container.style.marginBottom = '0.5rem';
        const label = document.createElement('div');
        label.textContent = `${item.label}: ${votes[item.key]}`;
        const bar = document.createElement('div');
        bar.className = 'poll-bar';
        bar.style.width = (votes[item.key] / total * 100) + '%';
        container.appendChild(label);
        container.appendChild(bar);
        pollResultsDiv.appendChild(container);
      });
      pollResultsDiv.classList.remove('hidden');
    };
    // initial render
    renderVotes();
    pollVoteBtn.addEventListener('click', () => {
      let selected = null;
      pollOptions.forEach(opt => {
        if (opt.checked) selected = opt.value;
      });
      if (!selected) {
        alert('Выберите вариант');
        return;
      }
      const votes = loadVotes();
      votes[selected] = (votes[selected] || 0) + 1;
      hubStorage.setItem('poll-votes', JSON.stringify(votes));
      renderVotes();
    });
  }

  // Subscribe functionality: open email client with mailto
  const subscribeBtn = document.getElementById('subscribe-btn');
  if (subscribeBtn) {
    const emailInput = document.getElementById('subscribe-email');
    subscribeBtn.addEventListener('click', () => {
      const email = emailInput.value.trim();
      if (!email) {
        alert('Введите email');
        return;
      }
      const subject = encodeURIComponent('Подписка на обновления AutoTools Hub');
      const body = encodeURIComponent('Здравствуйте! Пожалуйста, добавьте меня в список рассылки. Мой email: ' + email);
      // Используем mailto для открытия почтового клиента; замените адрес на актуальный
      window.location.href = 'mailto:autotools@example.com?subject=' + subject + '&body=' + body;
    });
  }

  // Apply fade-in animation to cards when they come into view
  const cardElements = document.querySelectorAll('.card');
  cardElements.forEach(card => {
    card.classList.add('fade-in');
  });
  const fadeObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('show');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  cardElements.forEach(card => fadeObserver.observe(card));

  // Parallax effect for hero background
  const heroSection = document.querySelector('.hero');
  if (heroSection) {
    window.addEventListener('scroll', () => {
      // Adjust the vertical background position based on scroll; slower movement for parallax
      const offset = window.scrollY * 0.3;
      heroSection.style.backgroundPosition = `center ${-offset}px`;
    });
  }

  // Quiz functionality
  const quizForm = document.getElementById('quiz-form');
  if (quizForm) {
    const quizSubmit = document.getElementById('quiz-submit');
    const quizResult = document.getElementById('quiz-result');
    quizSubmit.addEventListener('click', () => {
      // Collect selected values
      const q1 = quizForm.elements['q1'].value;
      const q2 = quizForm.elements['q2'].value;
      const q3 = quizForm.elements['q3'].value;
      let resultMessage = '';
      // Simple logic: suggest a category or tool based on answers
      if (q1 === 'compress' || q3 === 'data') {
        resultMessage = 'Вы любите оптимизировать файлы! Попробуйте наш инструмент сжатия изображений.';
      } else if (q1 === 'qr' || q3 === 'code') {
        resultMessage = 'Вы тяготеете к кодированию. Генератор QR-кодов и хэшей вам точно понравится!';
      } else if (q1 === 'datecalc' || q3 === 'health') {
        resultMessage = 'Вас привлекают расчёты и здоровье. Оцените калькуляторы дат и BMI.';
      } else {
        resultMessage = 'Спасибо за участие! Исследуйте все наши инструменты и найдите свой любимый.';
      }
      if (q2 === 'dark') {
        resultMessage += ' Кажется, вы поклонник тёмной темы — переключите её в правом верхнем углу!';
      }
      quizResult.textContent = resultMessage;
      quizResult.classList.remove('hidden');
    });
  }

  
});
// Register service worker for offline caching and PWA support
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js', { scope: './' }).catch(err => {
    console.error('Service Worker registration failed:', err);
  });
}
