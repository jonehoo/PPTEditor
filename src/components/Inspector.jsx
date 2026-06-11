import React, { useRef, useState, useEffect } from 'react';
import { uploadImage } from '../utils/api.js';

export default function Inspector({
  selectedElement,
  slide,
  onUpdateSlideContent,
  onUpdateSlideData,
  onOpenIconPicker,
  pptFilePath
}) {
  const fileInputRef = useRef(null);
  const [styles, setStyles] = useState({});
  const [elementTag, setElementTag] = useState('');
  
  // Re-sync styles of selected element whenever it changes
  useEffect(() => {
    if (selectedElement) {
      setElementTag(selectedElement.tagName);
      // Read current inline styles
      const inlineStyle = selectedElement.style;
      const computed = window.getComputedStyle(selectedElement);

      setStyles({
        fontSize: inlineStyle.fontSize || computed.fontSize,
        color: rgbToHex(inlineStyle.color || computed.color),
        fontWeight: inlineStyle.fontWeight || computed.fontWeight,
        textAlign: inlineStyle.textAlign || computed.textAlign,
        fontFamily: inlineStyle.fontFamily || computed.fontFamily,
        backgroundColor: rgbToHex(inlineStyle.backgroundColor || computed.backgroundColor),
        borderRadius: inlineStyle.borderRadius || computed.borderRadius,
        width: inlineStyle.width || (selectedElement.style.width ? computed.width : ''),
        height: inlineStyle.height || (selectedElement.style.height ? computed.height : ''),
        padding: inlineStyle.padding || '',
        margin: inlineStyle.margin || '',
        position: inlineStyle.position || computed.position,
        borderWidth: inlineStyle.borderWidth || computed.borderWidth,
        borderStyle: inlineStyle.borderStyle || computed.borderStyle,
        borderColor: rgbToHex(inlineStyle.borderColor || computed.borderColor),
        src: selectedElement.tagName === 'IMG' ? selectedElement.src : ''
      });
    } else {
      setStyles({});
      setElementTag('');
    }
  }, [selectedElement, slide?.content]);

  // Utility to convert rgb(a) color to hex
  function rgbToHex(rgb) {
    if (!rgb || rgb === 'rgba(0, 0, 0, 0)' || rgb === 'transparent') return '#transparent';
    if (rgb.startsWith('#')) return rgb;
    
    const matches = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
    if (!matches) return rgb;

    const r = parseInt(matches[1]).toString(16).padStart(2, '0');
    const g = parseInt(matches[2]).toString(16).padStart(2, '0');
    const b = parseInt(matches[3]).toString(16).padStart(2, '0');
    
    return `#${r}${g}${b}`;
  }

  const updateStyle = (key, value) => {
    if (!selectedElement) return;
    
    if (value === '#transparent' || value === '') {
      selectedElement.style[key] = '';
    } else {
      selectedElement.style[key] = value;
    }
    
    setStyles(prev => ({ ...prev, [key]: value }));
    triggerContentUpdate();
  };

  const updateAttribute = (key, value) => {
    if (!selectedElement) return;
    selectedElement.setAttribute(key, value);
    setStyles(prev => ({ ...prev, [key]: value }));
    triggerContentUpdate();
  };

  const triggerContentUpdate = () => {
    // Find slide element to read full HTML
    let cur = selectedElement;
    while (cur && !cur.classList.contains('slide')) {
      cur = cur.parentElement;
    }
    if (cur) {
      onUpdateSlideContent(cur.innerHTML);
    }
  };

  // Handle local image upload for IMG elements or slide backgrounds
  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64Data = event.target?.result;
      if (!base64Data) return;

      // Upload base64 image to backend uploads API using bridge
      uploadImage(pptFilePath, file.name, base64Data)
      .then(data => {
        if (data.success) {
          if (selectedElement && selectedElement.tagName === 'IMG') {
            selectedElement.src = data.url;
            updateStyle('src', data.url);
          } else {
            // Apply image to slide background
            onUpdateSlideData({
              styleAttr: `background-image: url('${data.url}'); background-size: cover; background-position: center;`
            });
          }
        } else {
          alert('图片上传失败: ' + data.error);
        }
      })
      .catch(err => {
        alert('图片上传出错: ' + err.message);
      });
    };
    reader.readAsDataURL(file);
  };

  // Helper actions for grids, columns, and lists
  const handleAddGridCard = () => {
    if (!selectedElement) return;
    
    // Find closest container that has grid-3 or col-2
    let grid = selectedElement.classList.contains('grid-3') ? selectedElement : selectedElement.closest('.grid-3');
    if (!grid) {
      grid = selectedElement.classList.contains('col-2') ? selectedElement : selectedElement.closest('.col-2');
    }

    if (grid) {
      const isCol2 = grid.classList.contains('col-2');
      const newCard = document.createElement('div');
      
      if (isCol2) {
        newCard.innerHTML = `
          <ul class="list-consulting">
            <li>
              <strong>新列表要点</strong>
              双击这里编辑新列表项的描述内容。
            </li>
          </ul>
        `;
      } else {
        newCard.className = 'card-tile';
        newCard.innerHTML = `
          <div class="card-icon"><i class="fa-solid fa-gear"></i></div>
          <div class="card-title">新卡片标题</div>
          <div class="card-text">双击这里编辑新卡片的描述内容。</div>
        `;
      }
      grid.appendChild(newCard);
      triggerContentUpdate();
    }
  };

  const handleAddListItem = () => {
    if (!selectedElement) return;
    const list = selectedElement.tagName === 'UL' ? selectedElement : selectedElement.closest('.list-consulting');
    if (list) {
      const li = document.createElement('li');
      li.innerHTML = `
        <strong>新加核心点</strong>
        双击编辑要点详细描述。
      `;
      list.appendChild(li);
      triggerContentUpdate();
    }
  };

  const handleAddTableRow = () => {
    if (!selectedElement) return;
    const table = selectedElement.tagName === 'TABLE' ? selectedElement : selectedElement.closest('table');
    if (table) {
      const tbody = table.querySelector('tbody') || table;
      const firstRow = tbody.querySelector('tr');
      const colsCount = firstRow ? firstRow.cells.length : 3;

      const tr = document.createElement('tr');
      for (let i = 0; i < colsCount; i++) {
        const td = document.createElement('td');
        if (i === 0) {
          td.innerHTML = `<strong>新加维度</strong>`;
        } else {
          td.innerText = `双击编辑单元格内容`;
        }
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
      triggerContentUpdate();
    }
  };

  const handleToggleAccentCard = () => {
    if (!selectedElement) return;
    const card = selectedElement.closest('.card-tile');
    if (card) {
      card.classList.toggle('accent');
      triggerContentUpdate();
    }
  };

  // Slide level modifiers
  const handleSlideClassChange = (newClass) => {
    onUpdateSlideData({ classes: newClass });
  };

  const handleClearSlideBackground = () => {
    onUpdateSlideData({ styleAttr: '' });
  };

  const setSlideBgGradient = (gradientCss) => {
    onUpdateSlideData({ styleAttr: `background: ${gradientCss};` });
  };

  const handleSlideFooterChange = (footerIndex, newText) => {
    if (!slide) return;
    // Reconstruct footer by editing the inner DOM of slide
    const slideDom = document.createElement('div');
    slideDom.innerHTML = slide.content || '';
    const footer = slideDom.querySelector('.slide-footer');
    if (footer) {
      const spans = footer.querySelectorAll('span');
      if (spans.length > footerIndex) {
        spans[footerIndex].innerText = newText;
        onUpdateSlideContent(slideDom.innerHTML);
      }
    }
  };

  // Read current slide footer texts
  const getSlideFooterText = (footerIndex) => {
    if (!slide) return '';
    const temp = document.createElement('div');
    temp.innerHTML = slide.content || '';
    const spans = temp.querySelectorAll('.slide-footer span');
    return spans.length > footerIndex ? spans[footerIndex].innerText : '';
  };

  return (
    <div className="inspector">
      {/* Hidden File Input for image uploads */}
      <input 
        type="file" 
        ref={fileInputRef} 
        style={{ display: 'none' }} 
        accept="image/*"
        onChange={handleImageUpload}
      />

      {selectedElement ? (
        <>
          {/* Element Inspector */}
          <div className="inspector-section">
            <div className="inspector-section-title">
              <i className="fa-solid fa-wand-magic-sparkles"></i> 元素属性 ({elementTag})
            </div>

            {/* Quick action buttons for list/grid items */}
            <div style={{ marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {(selectedElement.closest('.grid-3') || selectedElement.closest('.col-2')) && (
                <button className="btn" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={handleAddGridCard}>
                  <i className="fa-solid fa-square-plus"></i> 添加栏/卡片
                </button>
              )}
              {selectedElement.closest('.card-tile') && (
                <button className="btn" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={handleToggleAccentCard}>
                  <i className="fa-solid fa-star"></i> 切换高亮卡片
                </button>
              )}
              {selectedElement.closest('.list-consulting') && (
                <button className="btn" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={handleAddListItem}>
                  <i className="fa-solid fa-list-check"></i> 添加列表点
                </button>
              )}
              {selectedElement.closest('table') && (
                <button className="btn" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={handleAddTableRow}>
                  <i className="fa-solid fa-table-rows"></i> 添加表格行
                </button>
              )}
              {selectedElement.tagName === 'I' && (
                <button className="btn btn-primary" style={{ padding: '6px 10px', fontSize: '11px' }} onClick={() => onOpenIconPicker((newClass) => {
                  selectedElement.className = newClass;
                  triggerContentUpdate();
                })}>
                  <i className="fa-solid fa-icons"></i> 更换图标
                </button>
              )}
            </div>

            {/* Text styling */}
            <div className="input-group">
              <span className="input-label">字体大小</span>
              <select 
                className="input-control"
                value={styles.fontSize || ''}
                onChange={e => updateStyle('fontSize', e.target.value)}
              >
                <option value="">默认</option>
                <option value="12px">12px</option>
                <option value="14px">14px (卡片内容)</option>
                <option value="15px">15px (列表正文)</option>
                <option value="16px">16px (突出内容)</option>
                <option value="18px">18px</option>
                <option value="20px">20px (小标题)</option>
                <option value="22px">22px</option>
                <option value="24px">24px</option>
                <option value="28px">28px</option>
                <option value="34px">34px (幻灯片标题)</option>
                <option value="44px">44px (大章节标题)</option>
                <option value="54px">54px (封面大标题)</option>
                <option value="96px">96px (特大数据字)</option>
              </select>
            </div>

            <div className="input-row">
              <div className="input-group">
                <span className="input-label">文字颜色</span>
                <input 
                  type="color" 
                  className="input-control input-control-color"
                  value={styles.color && styles.color !== '#transparent' ? styles.color : '#000000'}
                  onChange={e => updateStyle('color', e.target.value)}
                />
              </div>
              <div className="input-group">
                <span className="input-label">文字加粗</span>
                <select 
                  className="input-control"
                  value={styles.fontWeight || ''}
                  onChange={e => updateStyle('fontWeight', e.target.value)}
                >
                  <option value="400">常规 (400)</option>
                  <option value="500">中等 (500)</option>
                  <option value="700">粗体 (700)</option>
                  <option value="800">特粗 (800)</option>
                  <option value="900">超粗 (900)</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <span className="input-label">文本对齐</span>
              <div className="btn-group">
                <button className={`btn-group-btn${styles.textAlign === 'left' ? ' active' : ''}`} onClick={() => updateStyle('textAlign', 'left')}>左</button>
                <button className={`btn-group-btn${styles.textAlign === 'center' ? ' active' : ''}`} onClick={() => updateStyle('textAlign', 'center')}>中</button>
                <button className={`btn-group-btn${styles.textAlign === 'right' ? ' active' : ''}`} onClick={() => updateStyle('textAlign', 'right')}>右</button>
                <button className={`btn-group-btn${styles.textAlign === 'justify' ? ' active' : ''}`} onClick={() => updateStyle('textAlign', 'justify')}>散</button>
              </div>
            </div>

            {/* Sizing (Only if absolute/editable width) */}
            {(styles.position === 'absolute' || selectedElement.classList.contains('absolute-element')) && (
              <div className="input-row">
                <div className="input-group">
                  <span className="input-label">宽度 (Width)</span>
                  <input 
                    type="text" 
                    placeholder="如 250px" 
                    className="input-control"
                    value={styles.width || ''}
                    onChange={e => updateStyle('width', e.target.value)}
                  />
                </div>
                <div className="input-group">
                  <span className="input-label">高度 (Height)</span>
                  <input 
                    type="text" 
                    placeholder="如 80px" 
                    className="input-control"
                    value={styles.height || ''}
                    onChange={e => updateStyle('height', e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Background & Borders */}
            <div className="input-row">
              <div className="input-group">
                <span className="input-label">背景颜色</span>
                <input 
                  type="color" 
                  className="input-control input-control-color"
                  value={styles.backgroundColor && styles.backgroundColor !== '#transparent' ? styles.backgroundColor : '#ffffff'}
                  onChange={e => updateStyle('backgroundColor', e.target.value)}
                />
              </div>
              <div className="input-group">
                <span className="input-label">背景透色</span>
                <button className="btn" style={{ padding: '4px 8px', fontSize: '11px', width: '100%', height: '32px' }} onClick={() => updateStyle('backgroundColor', '#transparent')}>
                  无背景色
                </button>
              </div>
            </div>

            <div className="input-row">
              <div className="input-group">
                <span className="input-label">圆角大小</span>
                <input 
                  type="text" 
                  placeholder="如 6px" 
                  className="input-control"
                  value={styles.borderRadius || ''}
                  onChange={e => updateStyle('borderRadius', e.target.value)}
                />
              </div>
              <div className="input-group">
                <span className="input-label">边框大小</span>
                <input 
                  type="text" 
                  placeholder="如 1px" 
                  className="input-control"
                  value={styles.borderWidth || ''}
                  onChange={e => updateStyle('borderWidth', e.target.value)}
                />
              </div>
            </div>

            {/* Image Source */}
            {elementTag === 'IMG' && (
              <div className="input-group" style={{ marginTop: '10px' }}>
                <span className="input-label">图片 URL</span>
                <input 
                  type="text" 
                  className="input-control"
                  value={styles.src || ''}
                  onChange={e => updateAttribute('src', e.target.value)}
                />
                <button 
                  className="btn btn-cyan" 
                  style={{ width: '100%', marginTop: '8px', fontSize: '12px' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <i className="fa-solid fa-cloud-arrow-up"></i> 本地上传替换图片
                </button>
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Slide Inspector */}
          {slide && (
            <div className="inspector-section">
              <div className="inspector-section-title">
                <i className="fa-solid fa-file-powerpoint"></i> 页面设置
              </div>

              {/* Slide Template Type switcher */}
              <div className="input-group">
                <span className="input-label">页面排版风格 (Classes)</span>
                <select 
                  className="input-control"
                  value={slide.classes || ''}
                  onChange={e => handleSlideClassChange(e.target.value)}
                >
                  <option value="slide">标准页面风格 (白底橘蓝)</option>
                  <option value="slide cover-slide">封面风格 (深蓝渐变)</option>
                  <option value="slide section-slide">过渡风格 (纯深蓝背景)</option>
                </select>
              </div>

              {/* Custom backgrounds & gradients */}
              <div className="input-group">
                <span className="input-label">自定义页面背景</span>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '8px' }}>
                  <button className="btn" style={{ fontSize: '11px', padding: '6px' }} onClick={() => setSlideBgGradient('linear-gradient(135deg, #00204A 0%, #001025 100%)')}>
                    深蓝渐变
                  </button>
                  <button className="btn" style={{ fontSize: '11px', padding: '6px' }} onClick={() => setSlideBgGradient('linear-gradient(135deg, #0f172a 0%, #1e293b 100%)')}>
                    纯暗渐变
                  </button>
                  <button className="btn" style={{ fontSize: '11px', padding: '6px' }} onClick={() => setSlideBgGradient('#FFFFFF')}>
                    纯白背景
                  </button>
                  <button className="btn" style={{ fontSize: '11px', padding: '6px' }} onClick={handleClearSlideBackground}>
                    默认主题色
                  </button>
                </div>
                <button 
                  className="btn btn-cyan" 
                  style={{ width: '100%', fontSize: '12px' }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <i className="fa-solid fa-image"></i> 设置背景底图
                </button>
              </div>

              {/* Footer editing */}
              {slide.content && slide.content.includes('slide-footer') && (
                <div style={{ marginTop: '20px', paddingTop: '15px', borderTop: '1px solid var(--border-light)' }}>
                  <span className="input-label" style={{ fontWeight: '700', color: 'var(--text-secondary)' }}>
                    页脚修饰内容
                  </span>
                  
                  <div className="input-group">
                    <span className="input-label">左侧署名</span>
                    <input 
                      type="text" 
                      className="input-control"
                      value={getSlideFooterText(0)}
                      onChange={e => handleSlideFooterChange(0, e.target.value)}
                    />
                  </div>
                  <div className="input-group">
                    <span className="input-label">右侧页码</span>
                    <input 
                      type="text" 
                      className="input-control"
                      value={getSlideFooterText(1)}
                      onChange={e => handleSlideFooterChange(1, e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
