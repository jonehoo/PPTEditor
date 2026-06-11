/**
 * Parses the raw HTML PPT file into structured components.
 * @param {string} htmlString - The raw HTML content.
 * @returns {object} The parsed presentation data.
 */
export function parsePPT(htmlString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlString, 'text/html');

  // 1. Extract Title
  const title = doc.querySelector('title')?.innerText || 'HTML PPT Presentation';

  // 2. Extract Head Elements (excluding title and styles)
  const headElements = [];
  doc.head.childNodes.forEach(node => {
    if (node.nodeName !== 'TITLE' && node.nodeName !== 'STYLE') {
      headElements.push(node.outerHTML || node.textContent);
    }
  });
  const head = headElements.filter(Boolean).join('\n    ');

  // 3. Extract Styles
  const styles = doc.querySelector('style')?.innerHTML || '';

  // 4. Extract Slides
  const slides = [];
  const slideElements = doc.querySelectorAll('.slide');
  slideElements.forEach((el, index) => {
    // Clone and remove the 'active' class for standard storage
    const clone = el.cloneNode(true);
    clone.classList.remove('active');
    
    slides.push({
      id: `slide_${Date.now()}_${index}_${Math.random().toString(36).substr(2, 5)}`,
      classes: clone.className || 'slide',
      content: clone.innerHTML,
      styleAttr: clone.getAttribute('style') || ''
    });
  });

  // 5. Extract Controls (if any, to preserve structure)
  const controlsEl = doc.querySelector('.controls');
  const controls = controlsEl ? controlsEl.outerHTML : '';

  // 6. Extract Scripts
  const scriptElements = doc.querySelectorAll('script');
  const scripts = [];
  scriptElements.forEach(script => {
    scripts.push(script.outerHTML);
  });
  const scriptContent = scripts.join('\n\n    ');

  return {
    title,
    head,
    styles,
    slides,
    controls,
    scripts: scriptContent
  };
}

/**
 * Serializes the presentation state back into a single HTML file string.
 * @param {object} presentationData - The presentation components.
 * @returns {string} The full HTML document string.
 */
export function serializePPT({ title, head, styles, slides, controls, scripts }) {
  // Reconstruct slides HTML. The first slide gets the 'active' class.
  const slidesHTML = slides.map((slide, index) => {
    const activeClass = index === 0 ? ' active' : '';
    const classes = slide.classes.includes('active') 
      ? slide.classes 
      : `${slide.classes}${activeClass}`;
    
    const styleAttr = slide.styleAttr ? ` style="${slide.styleAttr}"` : '';
    return `        <div class="${classes}"${styleAttr}>\n${slide.content}\n        </div>`;
  }).join('\n\n');

  // Fallback default controls if not found
  const finalControls = controls || `    <div class="controls">
        <button id="prevBtn" title="上一页"><i class="fa-solid fa-chevron-left"></i></button>
        <div class="page-indicator" id="pageIndicator">1 / ${slides.length}</div>
        <button id="nextBtn" title="下一页"><i class="fa-solid fa-chevron-right"></i></button>
        <button id="fullscreenBtn" title="全屏演示"><i class="fa-solid fa-expand"></i></button>
        <div class="hotkey-hint">快捷键: ←/→ 翻页 | F 键全屏演示 | 点击幻灯片空白处翻页</div>
    </div>`;

  // Fallback default script if not found
  const finalScripts = scripts || `    <script>
        // Slides navigation and auto-scaling script
        const slides = document.querySelectorAll('.slide');
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        const fullscreenBtn = document.getElementById('fullscreenBtn');
        const pageIndicator = document.getElementById('pageIndicator');
        const stage = document.getElementById('stage');
        let currentIndex = 0;

        function updateSlides() {
            slides.forEach((slide, index) => {
                if(index === currentIndex) {
                    slide.classList.add('active');
                } else {
                    slide.classList.remove('active');
                }
            });
            if (pageIndicator) pageIndicator.innerText = \`\${currentIndex + 1} / \${slides.length}\`;
        }

        function nextSlide() {
            if (currentIndex < slides.length - 1) {
                currentIndex++;
                updateSlides();
            }
        }

        function prevSlide() {
            if (currentIndex > 0) {
                currentIndex--;
                updateSlides();
            }
        }

        function autoScale() {
            const targetWidth = 1280;
            const targetHeight = 720;
            const scale = Math.min(window.innerWidth / targetWidth, window.innerHeight / targetHeight);
            slides.forEach(slide => {
                slide.style.transform = \`scale(\${scale})\`;
            });
        }

        function toggleFullscreen() {
            if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().then(() => {
                    if (fullscreenBtn) fullscreenBtn.innerHTML = '<i class="fa-solid fa-compress"></i>';
                }).catch(err => console.error(err));
            } else {
                document.exitFullscreen();
                if (fullscreenBtn) fullscreenBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
            }
        }

        document.addEventListener('fullscreenchange', () => {
            if (!document.fullscreenElement && fullscreenBtn) {
                fullscreenBtn.innerHTML = '<i class="fa-solid fa-expand"></i>';
            }
        });

        if (prevBtn) prevBtn.addEventListener('click', (e) => { e.stopPropagation(); prevSlide(); });
        if (nextBtn) nextBtn.addEventListener('click', (e) => { e.stopPropagation(); nextSlide(); });
        if (fullscreenBtn) fullscreenBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFullscreen(); });
        if (stage) stage.addEventListener('click', nextSlide);

        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                nextSlide();
            } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
                e.preventDefault();
                prevSlide();
            } else if (e.key.toLowerCase() === 'f') {
                e.preventDefault();
                toggleFullscreen();
            }
        });

        window.addEventListener('resize', autoScale);
        autoScale();
        updateSlides();
    </script>`;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">
    <title>${title}</title>
    ${head}
    
    <style>
${styles}
    </style>
</head>
<body>

    <div class="stage" id="stage">
        
${slidesHTML}

    </div>

${finalControls}

${finalScripts}
</body>
</html>`;
}
