import React, { useState, useEffect, useRef } from 'react';
import Toolbar from './components/Toolbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Stage from './components/Stage.jsx';
import Inspector from './components/Inspector.jsx';
import IconPicker from './components/IconPicker.jsx';
import { parsePPT, serializePPT } from './utils/domParser.js';

export default function App() {
  const [pptData, setPptData] = useState(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [selectedElement, setSelectedElement] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [scale, setScale] = useState(1);

  // Undo / Redo History Stack
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  // Presentation Play Mode
  const [playMode, setPlayMode] = useState(false);
  const [playIndex, setPlayIndex] = useState(0);

  // Icon Picker
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const [iconPickerCallback, setIconPickerCallback] = useState(null);

  const workspaceRef = useRef(null);

  // Fetch PPT file on mount
  useEffect(() => {
    fetch('/api/ppt')
      .then(res => {
        if (!res.ok) throw new Error('读取 PPT 失败');
        return res.json();
      })
      .then(data => {
        const parsed = parsePPT(data.html);
        setPptData(parsed);
        setHistory([parsed]);
        setHistoryIndex(0);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load PPT:', err);
        setLoading(false);
      });
  }, []);

  // Inject slide-specific styles into document head
  useEffect(() => {
    if (!pptData || !pptData.styles) return;

    let styleTag = document.getElementById('ppt-custom-styles');
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = 'ppt-custom-styles';
      document.head.appendChild(styleTag);
    }
    
    // Clean/redirect body styling to avoid affecting the editor shell
    const cleanStyles = pptData.styles
      .replace(/body\s*{/g, '.slide {')
      .replace(/html\s*,\s*body\s*{/g, '.slide {');

    styleTag.innerHTML = cleanStyles;

    return () => {
      const tag = document.getElementById('ppt-custom-styles');
      if (tag) tag.remove();
    };
  }, [pptData?.styles]);


  // Compute Stage Scaling factor dynamically
  useEffect(() => {
    const handleResize = () => {
      if (!workspaceRef.current) return;
      const rect = workspaceRef.current.getBoundingClientRect();
      const pad = 80;
      const targetW = rect.width - pad;
      const targetH = rect.height - pad;
      
      const scaleX = targetW / 1280;
      const scaleY = targetH / 720;
      setScale(Math.min(scaleX, scaleY, 1));
    };

    const resizeObserver = new ResizeObserver(handleResize);
    if (workspaceRef.current) {
      resizeObserver.observe(workspaceRef.current);
    }
    
    window.addEventListener('resize', handleResize);
    // Trigger initial calculation
    setTimeout(handleResize, 100);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [loading, playMode]);

  // Sync keyboard shortcuts (Ctrl+Z, Ctrl+Y, Save: Ctrl+S)
  useEffect(() => {
    const handleShortcuts = (e) => {
      if (playMode) return;

      const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const ctrlKey = isMac ? e.metaKey : e.ctrlKey;

      if (ctrlKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (ctrlKey && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };

    window.addEventListener('keydown', handleShortcuts);
    return () => window.removeEventListener('keydown', handleShortcuts);
  }, [pptData, history, historyIndex]);

  // Presenter key events (ArrowLeft/ArrowRight, Space, Esc)
  useEffect(() => {
    if (!playMode || !pptData) return;

    const handlePresenterKeys = (e) => {
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (playIndex < pptData.slides.length - 1) {
          setPlayIndex(prev => prev + 1);
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'Backspace') {
        e.preventDefault();
        if (playIndex > 0) {
          setPlayIndex(prev => prev - 1);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        setPlayMode(false);
      }
    };

    window.addEventListener('keydown', handlePresenterKeys);
    return () => window.removeEventListener('keydown', handlePresenterKeys);
  }, [playMode, playIndex, pptData]);

  const updatePptState = (newData) => {
    const nextHistory = history.slice(0, historyIndex + 1);
    nextHistory.push(newData);
    
    // Limit stack size to 50
    if (nextHistory.length > 50) {
      nextHistory.shift();
    }
    
    setHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setPptData(newData);
  };

  // 1. Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setPptData(history[prevIdx]);
      setSelectedElement(null);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setPptData(history[nextIdx]);
      setSelectedElement(null);
    }
  };

  // 2. Save
  const handleSave = () => {
    if (!pptData) return;
    setSaving(true);
    const serialized = serializePPT(pptData);
    
    fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ html: serialized })
    })
    .then(res => res.json())
    .then(data => {
      setSaving(false);
      if (data.success) {
        alert('保存成功！备份已自动存为 .html.bak 文件。');
      } else {
        alert('保存失败: ' + data.error);
      }
    })
    .catch(err => {
      setSaving(false);
      alert('保存发生错误: ' + err.message);
    });
  };

  // 3. Add Slide
  const handleAddSlide = (newSlideFields) => {
    if (!pptData) return;
    const newSlides = [...pptData.slides];
    const newSlide = {
      id: `slide_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      classes: newSlideFields.classes,
      styleAttr: newSlideFields.styleAttr,
      content: newSlideFields.content
    };

    // Insert right after current active slide
    const insertIdx = activeSlideIndex + 1;
    newSlides.splice(insertIdx, 0, newSlide);

    const newData = { ...pptData, slides: newSlides };
    updatePptState(newData);
    setActiveSlideIndex(insertIdx);
  };

  // 4. Duplicate Slide
  const handleDuplicateSlide = (index) => {
    if (!pptData) return;
    const newSlides = [...pptData.slides];
    const slideToCopy = newSlides[index];
    const duplicatedSlide = {
      ...slideToCopy,
      id: `slide_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`
    };

    newSlides.splice(index + 1, 0, duplicatedSlide);
    const newData = { ...pptData, slides: newSlides };
    updatePptState(newData);
    setActiveSlideIndex(index + 1);
  };

  // 5. Delete Slide
  const handleDeleteSlide = (index) => {
    if (!pptData) return;
    if (pptData.slides.length <= 1) {
      alert('演示稿必须包含至少一页幻灯片！');
      return;
    }

    if (window.confirm(`确定要删除第 ${index + 1} 页幻灯片吗？`)) {
      const newSlides = [...pptData.slides];
      newSlides.splice(index, 1);
      
      const newData = { ...pptData, slides: newSlides };
      updatePptState(newData);
      
      // Adjust active slide index
      const newActiveIdx = Math.max(0, index - 1);
      setActiveSlideIndex(newActiveIdx);
      setSelectedElement(null);
    }
  };

  // 6. Reorder Slides
  const handleReorderSlides = (fromIdx, toIdx) => {
    if (!pptData) return;
    const newSlides = [...pptData.slides];
    const [moved] = newSlides.splice(fromIdx, 1);
    newSlides.splice(toIdx, 0, moved);

    const newData = { ...pptData, slides: newSlides };
    updatePptState(newData);
    setActiveSlideIndex(toIdx);
  };

  // 7. Update active slide content (HTML/elements changes)
  const handleUpdateSlideContent = (newContent) => {
    if (!pptData) return;
    const newSlides = [...pptData.slides];
    newSlides[activeSlideIndex] = {
      ...newSlides[activeSlideIndex],
      content: newContent
    };

    const newData = { ...pptData, slides: newSlides };
    updatePptState(newData);
  };

  // 8. Update slide header metadata / class styling / backgrounds
  const handleUpdateSlideData = (updatedFields) => {
    if (!pptData) return;
    const newSlides = [...pptData.slides];
    newSlides[activeSlideIndex] = {
      ...newSlides[activeSlideIndex],
      ...updatedFields
    };

    const newData = { ...pptData, slides: newSlides };
    updatePptState(newData);
  };

  // 9. Insert Absolutely Positioned Elements
  const handleInsertElement = (type) => {
    if (!pptData || !pptData.slides[activeSlideIndex]) return;
    
    // Read current slide content in temporary DOM to inject new element
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = pptData.slides[activeSlideIndex].content;
    
    let newElHtml = '';
    if (type === 'text') {
      newElHtml = `
        <div class="absolute-element" style="position: absolute; left: 100px; top: 100px; width: 250px; height: 80px; z-index: 100; font-size: 18px; color: #00204A; font-weight: bold; padding: 10px;">
          新建文本框，双击编辑内容
        </div>
      `;
    } else if (type === 'shape') {
      newElHtml = `
        <div class="absolute-element" style="position: absolute; left: 150px; top: 150px; width: 220px; height: 120px; z-index: 99; background-color: #FFF3E8; border: 1px solid #FED7AA; border-radius: 6px; padding: 10px; font-size: 14px; color: #EA580C;">
          新建矩形框，可在此打字
        </div>
      `;
    } else if (type === 'image') {
      const url = prompt('请输入插入图片 URL (例如 https://...):', 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=500');
      if (url === null) return;
      newElHtml = `
        <img class="absolute-element" src="${url}" style="position: absolute; left: 200px; top: 200px; width: 300px; height: 200px; z-index: 98; object-fit: cover; border-radius: 4px;" />
      `;
    }

    tempDiv.innerHTML += newElHtml;
    handleUpdateSlideContent(tempDiv.innerHTML);
  };

  // 10. Play slideshow
  const handlePlayPresentation = () => {
    setPlayIndex(activeSlideIndex);
    setPlayMode(true);
    
    // Request fullscreen automatically on documentElement
    try {
      document.documentElement.requestFullscreen();
    } catch (e) {
      console.warn("Fullscreen request denied", e);
    }
  };

  // 11. Icon Picker proxy
  const handleOpenIconPicker = (callback) => {
    setIconPickerCallback(() => callback);
    setIsIconPickerOpen(true);
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw',
        backgroundColor: '#070a13', color: '#94a3b8', alignItems: 'center', justifyContent: 'center'
      }}>
        <i className="fa-solid fa-circle-notch fa-spin" style={{ fontSize: '48px', color: '#ea580c', marginBottom: '16px' }}></i>
        <div style={{ fontSize: '16px', fontWeight: 'bold' }}>正在解析 PPT 幻灯片...</div>
      </div>
    );
  }

  const activeSlide = pptData.slides[activeSlideIndex];

  // Full-screen presentation view
  if (playMode) {
    const playSlide = pptData.slides[playIndex];
    // Scale presentation based on screen width/height
    const playScale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);

    return (
      <div 
        style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: '#000000', zIndex: 99999, display: 'flex',
          alignItems: 'center', justifyContent: 'center', overflow: 'hidden', cursor: 'none'
        }}
        onClick={() => {
          if (playIndex < pptData.slides.length - 1) {
            setPlayIndex(prev => prev + 1);
          } else {
            setPlayMode(false);
          }
        }}
      >
        <div 
          className={playSlide.classes}
          style={{
            width: '1280px',
            height: '720px',
            transform: `scale(${playScale})`,
            position: 'absolute',
            left: '50%',
            top: '50%',
            marginLeft: '-640px',
            marginTop: '-360px',
            pointerEvents: 'none',
            background: playSlide.styleAttr ? undefined : 'white'
          }}
          dangerouslySetInnerHTML={{ __html: playSlide.content }}
        />
        
        {/* Floating escape panel */}
        <div 
          style={{
            position: 'absolute', bottom: '20px', right: '30px',
            backgroundColor: 'rgba(0,0,0,0.75)', color: 'white', padding: '6px 14px',
            borderRadius: '20px', fontSize: '11px', pointerEvents: 'auto', display: 'flex', gap: '10px'
          }}
          onClick={e => e.stopPropagation()}
        >
          <span>{playIndex + 1} / {pptData.slides.length}</span>
          <button 
            style={{ background: 'none', border: 'none', color: '#ea580c', cursor: 'pointer', fontWeight: 'bold' }}
            onClick={() => setPlayMode(false)}
          >
            退出 (Esc)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-container">
      {/* Top Toolbar */}
      <Toolbar 
        onSave={handleSave}
        saving={saving}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onAddSlide={handleAddSlide}
        onInsertElement={handleInsertElement}
        onPlay={handlePlayPresentation}
        slidesCount={pptData.slides.length}
      />

      {/* Main Workspace Panels */}
      <div className="app-body">
        {/* Slide thumbnails list */}
        <Sidebar 
          slides={pptData.slides}
          activeIndex={activeSlideIndex}
          onChangeActiveIndex={setActiveSlideIndex}
          onDuplicateSlide={handleDuplicateSlide}
          onDeleteSlide={handleDeleteSlide}
          onReorderSlides={handleReorderSlides}
        />

        {/* Scaled stage visual canvas */}
        <div ref={workspaceRef} style={{ flex: 1, height: '100%', display: 'flex', overflow: 'hidden' }}>
          <Stage 
            slide={activeSlide}
            scale={scale}
            selectedElement={selectedElement}
            onSelectElement={setSelectedElement}
            onUpdateSlideContent={handleUpdateSlideContent}
            onOpenIconPicker={handleOpenIconPicker}
          />
        </div>

        {/* Styles inspector */}
        <Inspector 
          selectedElement={selectedElement}
          slide={activeSlide}
          onUpdateSlideContent={handleUpdateSlideContent}
          onUpdateSlideData={handleUpdateSlideData}
          onOpenIconPicker={handleOpenIconPicker}
        />
      </div>

      {/* Icon Picker Modal */}
      <IconPicker 
        isOpen={isIconPickerOpen}
        onClose={() => setIsIconPickerOpen(false)}
        onSelect={(iconClass) => {
          if (iconPickerCallback) iconPickerCallback(iconClass);
        }}
      />
    </div>
  );
}
