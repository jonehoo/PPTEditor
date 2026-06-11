import React, { useState, useEffect, useRef } from 'react';
import Toolbar from './components/Toolbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Stage from './components/Stage.jsx';
import Inspector from './components/Inspector.jsx';
import IconPicker from './components/IconPicker.jsx';
import { parsePPT, serializePPT } from './utils/domParser.js';
import { getPpt, savePpt } from './utils/api.js';

// Load Tauri APIs dynamically
const isTauri = !!window.__TAURI_INTERNALS__;
let openDialog, saveDialog, message, ask, getCurrentWindow;
if (isTauri) {
  // We'll import these dynamically or lazily when needed, or directly from the plugins.
  // Note: tauri-plugin-dialog exports are at: @tauri-apps/plugin-dialog
}

export default function App() {
  const [pptData, setPptData] = useState(null);
  const [pptFilePath, setPptFilePath] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  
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

  // Fetch initial PPT file on mount
  useEffect(() => {
    loadPptFile(null); // Load default
  }, []);

  const loadPptFile = (filePath) => {
    setLoading(true);
    getPpt(filePath)
      .then(data => {
        const parsed = parsePPT(data.html);
        setPptData(parsed);
        setHistory([parsed]);
        setHistoryIndex(0);
        setPptFilePath(data.filePath || '');
        setIsDirty(false);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to load PPT:', err);
        setLoading(false);
        if (filePath) {
          alert('打开文件失败: ' + err.message);
        }
      });
  };

  // Prevent loss of work when closing window in Tauri
  useEffect(() => {
    if (!isTauri) return;

    let unlistenFn = null;
    let active = true;

    async function setupCloseListener() {
      const { getCurrentWindow } = await import('@tauri-apps/api/window');
      const { ask } = await import('@tauri-apps/plugin-dialog');
      
      const appWindow = getCurrentWindow();
      const unlisten = await appWindow.onCloseRequested(async (event) => {
        // Need to check isDirty via ref or direct state. Since this effect runs when isDirty changes, we can reference it.
        if (isDirty) {
          event.preventDefault(); // Prevent closing
          const confirmClose = await ask('当前演示稿有未保存的修改，确定要直接退出吗？\n(未保存的修改将会丢失)', {
            title: '提示',
            kind: 'warning',
            okLabel: '直接退出',
            cancelLabel: '取消'
          });
          if (confirmClose) {
            appWindow.destroy(); // Force exit
          }
        }
      });

      if (active) {
        unlistenFn = unlisten;
      } else {
        // If already unmounted during resolution, call unlisten straightaway
        unlisten();
      }
    }

    setupCloseListener();

    return () => {
      active = false;
      if (unlistenFn) {
        unlistenFn();
      }
    };
  }, [isDirty]);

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

    const handleCustomZoom = (e) => {
      if (e.detail && typeof e.detail.scale === 'number') {
        setScale(e.detail.scale);
      }
    };

    const resizeObserver = new ResizeObserver(handleResize);
    if (workspaceRef.current) {
      resizeObserver.observe(workspaceRef.current);
    }
    
    window.addEventListener('resize', handleResize);
    window.addEventListener('ppt-editor-zoom', handleCustomZoom);
    window.addEventListener('ppt-editor-zoom-fit', handleResize);
    // Trigger initial calculation
    setTimeout(handleResize, 100);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('ppt-editor-zoom', handleCustomZoom);
      window.removeEventListener('ppt-editor-zoom-fit', handleResize);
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
  }, [pptData, history, historyIndex, pptFilePath]);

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
    setIsDirty(true);
  };

  // 1. Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIdx = historyIndex - 1;
      setHistoryIndex(prevIdx);
      setPptData(history[prevIdx]);
      setSelectedElement(null);
      setIsDirty(true);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setPptData(history[nextIdx]);
      setSelectedElement(null);
      setIsDirty(true);
    }
  };

  // 2. Save
  const handleSave = () => {
    if (!pptData) return;
    if (!pptFilePath) {
      handleSaveAs();
      return;
    }

    setSaving(true);
    const serialized = serializePPT(pptData);
    
    savePpt(pptFilePath, serialized)
    .then(data => {
      setSaving(false);
      if (data.success) {
        setIsDirty(false);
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

  // 2.2 New PPT file
  const handleNew = async () => {
    if (isDirty) {
      const confirmDiscard = window.confirm('当前演示稿有未保存的修改，确定要丢弃并新建吗？');
      if (!confirmDiscard) return;
    }

    const defaultContent = {
      styles: `
        /* 核心全局复位，打造纯净单页全屏环境 */
        * { box-sizing: border-box; margin: 0; padding: 0; }
        .slide {
            width: 1280px; height: 720px; background-color: #FFFFFF; position: absolute; overflow: hidden;
            display: flex; flex-direction: column; padding: 50px 80px 60px 80px; border-radius: 4px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5); opacity: 0; pointer-events: none;
            transition: opacity 0.35s ease-in-out; z-index: 1;
        }
        /* 激活状态的单页 */
        .slide.active { opacity: 1; pointer-events: auto; z-index: 10; }
        /* 咨询风格统一底部装饰线 */
        .slide::after {
            content: ''; position: absolute; bottom: 0; left: 0; width: 100%; height: 6px;
            background: linear-gradient(90deg, #00204A 0%, #EA580C 100%);
        }
        /* 统一标准页眉 */
        .slide-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; border-left: 6px solid #EA580C; padding-left: 15px; }
        .slide-title { font-size: 34px; font-weight: 800; color: #00204A; line-height: 1.2; }
        .slide-subtitle { font-size: 15px; color: #64748B; margin-top: 4px; }
        .time-tag { background: #FFF3E8; color: #C2410C; font-size: 12px; font-weight: 700; padding: 3px 10px; border-radius: 20px; border: 1px solid #FED7AA; }
        /* 统一标准页脚 */
        .slide-footer {
            position: absolute; bottom: 20px; left: 80px; right: 80px; display: flex;
            justify-content: space-between; font-size: 12px; color: #94A3B8; border-top: 1px solid #E2E8F0; padding-top: 10px;
        }
        .content-body { flex: 1; display: flex; gap: 40px; align-items: center; width: 100%; overflow: hidden; }
        /* --- 封面页专属样式 --- */
        .cover-slide { background: linear-gradient(135deg, #00204A 0%, #001025 100%); color: #FFFFFF; justify-content: center; align-items: flex-start; padding: 80px 100px; }
        .cover-slide::after { display: none; }
        .cover-badge { background-color: #EA580C; color: white; padding: 6px 16px; font-size: 13px; font-weight: 700; border-radius: 4px; margin-bottom: 25px; letter-spacing: 1px; }
        .cover-title { font-size: 54px; font-weight: 900; line-height: 1.25; margin-bottom: 20px; letter-spacing: -0.5px; }
        .cover-title span { color: #EA580C; }
        .cover-subtitle { font-size: 22px; color: #94A3B8; font-weight: 400; margin-bottom: 70px; border-left: 4px solid #EA580C; padding-left: 15px; }
        .cover-meta { display: flex; gap: 50px; font-size: 14px; color: #CBD5E1; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 25px; width: 100%; }
        .cover-meta .item i { margin-right: 8px; color: #EA580C; }
        /* --- 目录/章过渡页样式 --- */
        .section-slide { background-color: #00204A; color: white; justify-content: center; align-items: flex-start; padding: 100px; }
        .section-slide::after { background: #EA580C; }
        .section-num { font-size: 64px; font-weight: 800; color: #EA580C; opacity: 0.9; line-height: 1; font-family: 'Inter'; }
        .section-name { font-size: 44px; font-weight: 800; margin-top: 15px; color: #FFFFFF; }
        .section-desc { font-size: 18px; color: #94A3B8; margin-top: 20px; max-width: 800px; line-height: 1.6; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px; }
        /* --- 咨询风格标准通用组件 --- */
        /* 1. 块状三卡片布局 */
        .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 25px; width: 100%; }
        .card-tile { background: #F8FAFC; border-top: 4px solid #00204A; padding: 30px 25px; border-radius: 6px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.03); }
        .card-tile.accent { border-top-color: #EA580C; background: #FFF7ED; }
        .card-icon { font-size: 28px; color: #EA580C; margin-bottom: 15px; }
        .card-title { font-size: 20px; font-weight: 700; color: #00204A; margin-bottom: 10px; }
        .card-text { font-size: 14px; color: #475569; line-height: 1.6; }
        /* 2. 左右两栏布列 */
        .col-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; width: 100%; }
        .list-consulting { list-style: none; }
        .list-consulting li { position: relative; padding-left: 28px; margin-bottom: 18px; font-size: 15px; color: #334155; line-height: 1.5; }
        .list-consulting li::before { content: "\\f058"; font-family: "Font Awesome 6 Free"; font-weight: 900; position: absolute; left: 0; top: 2px; color: #EA580C; font-size: 16px; }
        .list-consulting strong { color: #00204A; font-size: 16px; display: block; margin-bottom: 4px; }
        /* 3. 数据高亮大数字卡片 */
        .stat-container { display: flex; align-items: center; gap: 50px; width: 100%; background: #F8FAFC; padding: 35px; border-radius: 8px; border-left: 6px solid #EA580C; }
        .stat-number { font-size: 96px; font-weight: 800; color: #EA580C; line-height: 1; font-family: 'Inter'; }
        .stat-label { font-size: 14px; color: #64748B; margin-top: 5px; font-weight: 600; text-align: center; }
        .stat-right-text { font-size: 16px; line-height: 1.6; color: #334155; }
        /* 4. 专业工业型数据表 */
        .table-wrapper { width: 100%; overflow: hidden; border-radius: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.04); }
        .consulting-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 14px; }
        .consulting-table th { background-color: #00204A; color: white; padding: 14px 18px; font-weight: 600; }
        .consulting-table td { padding: 14px 18px; border-bottom: 1px solid #E2E8F0; color: #334155; background: #FFF; line-height: 1.5; }
        .consulting-table tr:nth-child(even) td { background: #F8FAFC; }
        .consulting-table strong { color: #00204A; }
      `,
      slides: [
        {
          id: `slide_${Date.now()}`,
          classes: 'slide cover-slide',
          styleAttr: '',
          content: `
            <div class="cover-badge">e-works 2026 第十六届中国汽车行业智能制造论坛</div>
            <h1 class="cover-title">新建演示标题：<span>核心高亮词</span></h1>
            <div class="cover-subtitle">在这里输入您的副标题或技术范式</div>
            <div class="cover-meta">
              <div class="item"><i class="fa-solid fa-user-tie"></i> <strong>演讲人：</strong>未命名团队</div>
              <div class="item"><i class="fa-solid fa-calendar-days"></i> 2026.06.11</div>
            </div>
          `
        }
      ]
    };

    setPptData(defaultContent);
    setHistory([defaultContent]);
    setHistoryIndex(0);
    setPptFilePath(''); // Save As will be requested upon save
    setIsDirty(true);
    setActiveSlideIndex(0);
    setSelectedElement(null);
  };

  // 2.3 Open existing PPT HTML file
  const handleOpen = async () => {
    if (isDirty) {
      const confirmDiscard = window.confirm('当前演示稿有未保存的修改，确定要丢弃并打开新文件吗？');
      if (!confirmDiscard) return;
    }

    if (isTauri) {
      try {
        const { open } = await import('@tauri-apps/plugin-dialog');
        const selected = await open({
          multiple: false,
          filters: [{
            name: 'HTML 演示文稿',
            extensions: ['html', 'htm']
          }]
        });

        if (selected) {
          loadPptFile(selected);
        }
      } catch (err) {
        console.error('Failed to open file dialog:', err);
        alert('打开文件选择器失败');
      }
    } else {
      alert('非桌面端环境暂不支持浏览本地文件，请在桌面上启动程序。');
    }
  };

  // 2.4 Save As handler
  const handleSaveAs = async () => {
    if (!pptData) return;

    if (isTauri) {
      try {
        const { save } = await import('@tauri-apps/plugin-dialog');
        const selected = await save({
          filters: [{
            name: 'HTML 演示文稿',
            extensions: ['html']
          }],
          defaultPath: pptFilePath || '未命名演示稿.html'
        });

        if (selected) {
          setSaving(true);
          const serialized = serializePPT(pptData);
          savePpt(selected, serialized)
            .then(data => {
              setSaving(false);
              if (data.success) {
                setPptFilePath(selected);
                setIsDirty(false);
                alert('另存为成功！');
              } else {
                alert('保存失败: ' + data.error);
              }
            })
            .catch(err => {
              setSaving(false);
              alert('保存发生错误: ' + err.message);
            });
        }
      } catch (err) {
        console.error('Failed to open save dialog:', err);
        alert('调起保存对话框失败');
      }
    } else {
      alert('非桌面端环境暂不支持另存为，请在桌面上启动程序。');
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

  if (!pptData) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', height: '100vh', width: '100vw',
        backgroundColor: '#070a13', color: '#94a3b8', alignItems: 'center', justifyContent: 'center', gap: '16px'
      }}>
        <i className="fa-solid fa-triangle-exclamation" style={{ fontSize: '48px', color: '#ea580c' }}></i>
        <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#f1f5f9' }}>无法加载 PPT 文件</div>
        <div style={{ fontSize: '14px', color: '#64748b', textAlign: 'center', maxWidth: '420px', lineHeight: '1.6' }}>
          请确保 <code style={{ color: '#ea580c' }}>需要被编辑得ppt.html</code> 存在于程序目录下，
          然后点击重新加载。（在浏览器中直接访问需同时运行 <code style={{ color: '#ea580c' }}>node server.js</code>）
        </div>
        <button
          onClick={() => window.location.reload()}
          style={{ marginTop: '8px', padding: '10px 28px', background: '#ea580c', border: 'none', borderRadius: '8px', color: 'white', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold' }}
        >
          重新加载
        </button>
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
        onNew={handleNew}
        onOpen={handleOpen}
        onSaveAs={handleSaveAs}
        currentFileName={pptFilePath ? pptFilePath.substring(pptFilePath.lastIndexOf('/') + 1) : '新建幻灯片 (未保存)'}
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
          pptFilePath={pptFilePath}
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
