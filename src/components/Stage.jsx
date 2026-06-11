import React, { useEffect, useRef, useState } from 'react';

export default function Stage({
  slide,
  scale,
  selectedElement,
  onSelectElement,
  onUpdateSlideContent,
  onOpenIconPicker
}) {
  const slideRef = useRef(null);
  const [rect, setRect] = useState(null);
  const [isEditingText, setIsEditingText] = useState(false);

  // Mount slide content and re-sync selection outline
  useEffect(() => {
    if (slideRef.current && slide) {
      slideRef.current.innerHTML = slide.content || '';
      setRect(null);
    }
  }, [slide?.id, slide?.content]);

  // Update bounding box rect when selection changes or on slide layout updates
  useEffect(() => {
    updateSelectionRect();
  }, [selectedElement, scale, slide?.content]);

  const updateSelectionRect = () => {
    if (!selectedElement || !slideRef.current) {
      setRect(null);
      return;
    }

    try {
      const elRect = selectedElement.getBoundingClientRect();
      const slideRect = slideRef.current.getBoundingClientRect();

      setRect({
        left: (elRect.left - slideRect.left) / scale,
        top: (elRect.top - slideRect.top) / scale,
        width: elRect.width / scale,
        height: elRect.height / scale
      });
    } catch (e) {
      setRect(null);
    }
  };

  const getEditableTarget = (el) => {
    let cur = el;
    while (cur && cur !== slideRef.current) {
      if (
        cur.tagName === 'I' ||
        cur.tagName === 'IMG' ||
        cur.tagName === 'TD' ||
        cur.tagName === 'TH' ||
        cur.tagName === 'LI' ||
        cur.classList.contains('card-tile') ||
        cur.classList.contains('ui-mockup') ||
        cur.classList.contains('stat-container') ||
        cur.classList.contains('cover-badge') ||
        cur.classList.contains('cover-title') ||
        cur.classList.contains('cover-subtitle') ||
        cur.classList.contains('slide-title') ||
        cur.classList.contains('slide-subtitle') ||
        cur.classList.contains('time-tag') ||
        cur.classList.contains('slide-footer') ||
        cur.classList.contains('absolute-element') ||
        cur.style.position === 'absolute'
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
    return el;
  };

  const handleStageClick = (e) => {
    // If currently editing text, let the user click inside
    if (isEditingText && selectedElement && selectedElement.contains(e.target)) {
      return;
    }

    // Stop editing if click outside
    if (isEditingText && selectedElement && !selectedElement.contains(e.target)) {
      stopTextEditing();
    }

    const target = getEditableTarget(e.target);
    if (target === slideRef.current) {
      onSelectElement(null);
    } else {
      e.stopPropagation();
      onSelectElement(target);
      
      // If it is an icon (i tag), double clicking is not needed, user can open icon picker
      if (target.tagName === 'I') {
        // We will allow icon picking on click/double click
      }
    }
  };

  const handleStageDoubleClick = (e) => {
    e.stopPropagation();
    const target = getEditableTarget(e.target);
    onSelectElement(target);

    if (target.tagName === 'I') {
      onOpenIconPicker((newIconClass) => {
        target.className = newIconClass;
        saveSlideContent();
      });
      return;
    }

    if (target.tagName === 'IMG') {
      // Trigger image selector
      const newUrl = prompt('请输入图片 URL 或使用右侧属性面板上传图片:', target.src);
      if (newUrl !== null) {
        target.src = newUrl;
        saveSlideContent();
      }
      return;
    }

    // Make text element contenteditable
    enterTextEditing(target);
  };

  const enterTextEditing = (target) => {
    setIsEditingText(true);
    target.contentEditable = 'true';
    target.focus();
    
    // Select all text
    const range = document.createRange();
    range.selectNodeContents(target);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);

    target.onblur = () => {
      stopTextEditing(target);
    };

    target.onkeydown = (e) => {
      // Enter (without Shift) in headers/tags finishes editing
      if (e.key === 'Enter' && !e.shiftKey && 
          (target.tagName.startsWith('H') || target.classList.contains('cover-badge') || target.classList.contains('time-tag'))) {
        e.preventDefault();
        target.blur();
      }
    };
  };

  const stopTextEditing = (target = selectedElement) => {
    if (!target) return;
    target.contentEditable = 'false';
    setIsEditingText(false);
    saveSlideContent();
  };

  const saveSlideContent = () => {
    if (slideRef.current) {
      onUpdateSlideContent(slideRef.current.innerHTML);
    }
  };

  // Convert a flow element to absolute positioning in-place without changing its visual layout
  const ensureElementIsAbsolute = (el) => {
    if (!el || !slideRef.current) return;

    const isAbsolute = window.getComputedStyle(el).position === 'absolute' || el.classList.contains('absolute-element');
    if (isAbsolute) return;

    try {
      const elRect = el.getBoundingClientRect();
      const slideRect = slideRef.current.getBoundingClientRect();

      const left = (elRect.left - slideRect.left) / scale;
      const top = (elRect.top - slideRect.top) / scale;
      const width = elRect.width / scale;
      const height = elRect.height / scale;

      el.style.position = 'absolute';
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
      el.style.width = `${width}px`;
      el.style.height = `${height}px`;
      el.style.margin = '0px'; // Clear margins to prevent offsets
      el.classList.add('absolute-element');

      // Update selection bounding box immediately
      updateSelectionRect();
    } catch (e) {
      console.error('Failed to convert element to absolute:', e);
    }
  };

  // Custom mouse Drag & Resize handlers
  const handleDragStart = (e) => {
    if (!selectedElement || !rect) return;

    e.preventDefault();
    e.stopPropagation();

    ensureElementIsAbsolute(selectedElement);

    const startX = e.clientX;
    const startY = e.clientY;
    
    const startLeft = parseFloat(selectedElement.style.left) || rect.left;
    const startTop = parseFloat(selectedElement.style.top) || rect.top;

    const handleMouseMove = (moveEvent) => {
      const deltaX = (moveEvent.clientX - startX) / scale;
      const deltaY = (moveEvent.clientY - startY) / scale;
      
      selectedElement.style.left = `${startLeft + deltaX}px`;
      selectedElement.style.top = `${startTop + deltaY}px`;
      
      updateSelectionRect();
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      saveSlideContent();
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleResizeStart = (e, handle) => {
    if (!selectedElement || !rect) return;

    e.preventDefault();
    e.stopPropagation();

    ensureElementIsAbsolute(selectedElement);

    const startX = e.clientX;
    const startY = e.clientY;

    const startLeft = parseFloat(selectedElement.style.left) || rect.left;
    const startTop = parseFloat(selectedElement.style.top) || rect.top;
    const startWidth = parseFloat(selectedElement.style.width) || rect.width;
    const startHeight = parseFloat(selectedElement.style.height) || rect.height;

    const handleMouseMove = (moveEvent) => {
      const deltaX = (moveEvent.clientX - startX) / scale;
      const deltaY = (moveEvent.clientY - startY) / scale;

      let newLeft = startLeft;
      let newTop = startTop;
      let newWidth = startWidth;
      let newHeight = startHeight;

      if (handle.includes('e')) {
        newWidth = Math.max(20, startWidth + deltaX);
      }
      if (handle.includes('s')) {
        newHeight = Math.max(20, startHeight + deltaY);
      }
      if (handle.includes('w')) {
        const potentialWidth = startWidth - deltaX;
        if (potentialWidth > 20) {
          newWidth = potentialWidth;
          newLeft = startLeft + deltaX;
        }
      }
      if (handle.includes('n')) {
        const potentialHeight = startHeight - deltaY;
        if (potentialHeight > 20) {
          newHeight = potentialHeight;
          newTop = startTop + deltaY;
        }
      }

      selectedElement.style.left = `${newLeft}px`;
      selectedElement.style.top = `${newTop}px`;
      selectedElement.style.width = `${newWidth}px`;
      selectedElement.style.height = `${newHeight}px`;

      updateSelectionRect();
    };

    const handleMouseUp = () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      saveSlideContent();
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Right-click Context Menu State
  const [contextMenu, setContextMenu] = useState(null);
  // Floating Text Toolbar State
  const [textToolbar, setTextToolbar] = useState(null);

  // Monitor Text Selection
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
        setTextToolbar(null);
        return;
      }

      // Check if selected element is editable
      let node = selection.anchorNode;
      if (node && node.nodeType === 3) {
        node = node.parentNode;
      }
      
      if (!node || !node.closest || !node.closest('[contenteditable="true"]')) {
        setTextToolbar(null);
        return;
      }

      // Calculate selection coordinates to place the toolbar
      try {
        const range = selection.getRangeAt(0);
        const clientRects = range.getClientRects();
        if (clientRects.length > 0) {
          const rect = clientRects[0];
          const workspaceEl = document.querySelector('.workspace');
          if (workspaceEl) {
            const workspaceRect = workspaceEl.getBoundingClientRect();
            // Positioning relative to workspace container
            setTextToolbar({
              left: rect.left + rect.width / 2 - workspaceRect.left,
              top: rect.top - workspaceRect.top,
            });
          }
        }
      } catch (err) {
        console.error('Failed to locate selection:', err);
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  // Hide context menu on global click
  useEffect(() => {
    const handleGlobalClick = () => {
      if (contextMenu) setContextMenu(null);
    };
    window.addEventListener('click', handleGlobalClick);
    return () => window.removeEventListener('click', handleGlobalClick);
  }, [contextMenu]);

  // Context Menu Actions
  const handleContextMenu = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const target = getEditableTarget(e.target);
    onSelectElement(target === slideRef.current ? null : target);

    setContextMenu({
      x: e.clientX,
      y: e.clientY,
      target: target === slideRef.current ? null : target
    });
  };

  const executeCommand = (command, value = null) => {
    document.execCommand(command, false, value);
    saveSlideContent();
  };

  const handleContextAction = (action) => {
    if (!selectedElement) return;

    if (action === 'delete') {
      selectedElement.remove();
      onSelectElement(null);
      saveSlideContent();
    } else if (action === 'absolute') {
      ensureElementIsAbsolute(selectedElement);
      saveSlideContent();
    } else if (action === 'bring_to_front') {
      selectedElement.style.zIndex = '999';
      saveSlideContent();
    } else if (action === 'send_to_back') {
      selectedElement.style.zIndex = '1';
      saveSlideContent();
    } else if (action === 'move_up') {
      const currentZ = parseInt(selectedElement.style.zIndex) || 10;
      selectedElement.style.zIndex = (currentZ + 1).toString();
      saveSlideContent();
    } else if (action === 'move_down') {
      const currentZ = parseInt(selectedElement.style.zIndex) || 10;
      selectedElement.style.zIndex = Math.max(1, currentZ - 1).toString();
      saveSlideContent();
    } else if (action === 'align_left') {
      ensureElementIsAbsolute(selectedElement);
      selectedElement.style.left = '40px';
      updateSelectionRect();
      saveSlideContent();
    } else if (action === 'align_center') {
      ensureElementIsAbsolute(selectedElement);
      const width = selectedElement.offsetWidth || 300;
      selectedElement.style.left = `${640 - width / 2}px`;
      updateSelectionRect();
      saveSlideContent();
    } else if (action === 'align_right') {
      ensureElementIsAbsolute(selectedElement);
      const width = selectedElement.offsetWidth || 300;
      selectedElement.style.left = `${1240 - width}px`;
      updateSelectionRect();
      saveSlideContent();
    }

    setContextMenu(null);
  };

  // Keyboard controls (e.g. Delete key to remove element, Arrow keys to nudge)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!selectedElement || isEditingText) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        selectedElement.remove();
        onSelectElement(null);
        saveSlideContent();
      }

      // Nudge elements with arrow keys (automatically convert to absolute first)
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        ensureElementIsAbsolute(selectedElement);
        const nudge = e.shiftKey ? 10 : 1;
        const left = parseFloat(selectedElement.style.left) || rect.left;
        const top = parseFloat(selectedElement.style.top) || rect.top;

        if (e.key === 'ArrowUp') selectedElement.style.top = `${top - nudge}px`;
        if (e.key === 'ArrowDown') selectedElement.style.top = `${top + nudge}px`;
        if (e.key === 'ArrowLeft') selectedElement.style.left = `${left - nudge}px`;
        if (e.key === 'ArrowRight') selectedElement.style.left = `${left + nudge}px`;

        updateSelectionRect();
        saveSlideContent();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [selectedElement, rect, isEditingText]);

  // Support Ctrl + mouse wheel zoom
  useEffect(() => {
    const workspaceEl = document.querySelector('.workspace');
    if (!workspaceEl) return;

    const handleWheel = (e) => {
      // Check if Ctrl key is pressed
      if (e.ctrlKey) {
        e.preventDefault();
        e.stopPropagation();

        const zoomFactor = 0.05;
        let nextScale = scale;
        if (e.deltaY < 0) {
          // Zoom In
          nextScale = Math.min(3.0, scale + zoomFactor);
        } else {
          // Zoom Out
          nextScale = Math.max(0.15, scale - zoomFactor);
        }

        // We need to trigger dynamic scaling back to parent App
        // Since we don't have setScale prop directly, we'll implement a custom event or check if we can pass setScale.
        // Let's call a custom window event to notify App, or we can check if App component listens.
        // To be extremely clean and robust, we can dispatch a custom event:
        const event = new CustomEvent('ppt-editor-zoom', { detail: { scale: nextScale } });
        window.dispatchEvent(event);
      }
    };

    workspaceEl.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      workspaceEl.removeEventListener('wheel', handleWheel);
    };
  }, [scale]);

  const handleResetZoom = () => {
    // Dispatch auto-fit event or custom reset zoom event
    const event = new CustomEvent('ppt-editor-zoom-fit');
    window.dispatchEvent(event);
  };

  // Any selected element that is not the slide itself is selectable and editable
  const isSelectableElement = selectedElement && selectedElement !== slideRef.current;
  const isAbsoluteElement = selectedElement && 
    (window.getComputedStyle(selectedElement).position === 'absolute' || selectedElement.classList.contains('absolute-element'));

  const isWebPage = slide?.classes?.includes('normal-web-page');

  return (
    <div className="workspace" onContextMenu={handleContextMenu}>
      {/* 16:9 Canvas Stage */}
      <div 
        className="stage-wrapper"
        style={isWebPage ? {} : { transform: `scale(${scale})` }}
      >
        <div 
          ref={slideRef}
          className={slide?.classes || 'slide'}
          style={isWebPage ? {
            width: '100%',
            height: '100%',
            position: 'relative',
            opacity: 1,
            pointerEvents: 'auto',
          } : {
            width: '1280px',
            height: '720px',
            position: 'absolute',
            left: 0,
            top: 0,
            opacity: 1,
            pointerEvents: 'auto',
            transform: 'none',
          }}
          onClick={handleStageClick}
          onDoubleClick={handleStageDoubleClick}
        />

        {/* Selection Indicator & Resize Handles Overlay */}
        {rect && (
          <div 
            style={{
              position: 'absolute',
              left: rect.left,
              top: rect.top,
              width: rect.width,
              height: rect.height,
              border: isAbsoluteElement ? '2px dashed #ea580c' : '2px solid #ea580c',
              pointerEvents: 'none',
              zIndex: 999
            }}
          >
            {/* Absolute positioning move handle */}
            {isSelectableElement && (
              <div 
                style={{
                  position: 'absolute',
                  top: -24,
                  left: 0,
                  backgroundColor: '#ea580c',
                  color: 'white',
                  fontSize: '10px',
                  fontWeight: 'bold',
                  padding: '2px 6px',
                  borderRadius: '3px',
                  cursor: 'move',
                  pointerEvents: 'auto',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
                onMouseDown={handleDragStart}
              >
                <i className="fa-solid fa-arrows-up-down-left-right"></i> 移动
              </div>
            )}

            {/* Resize Handles */}
            {isSelectableElement && (
              <>
                <div className="resize-handle resize-handle-nw" onMouseDown={(e) => handleResizeStart(e, 'nw')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-n" onMouseDown={(e) => handleResizeStart(e, 'n')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-ne" onMouseDown={(e) => handleResizeStart(e, 'ne')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-e" onMouseDown={(e) => handleResizeStart(e, 'e')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-se" onMouseDown={(e) => handleResizeStart(e, 'se')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-s" onMouseDown={(e) => handleResizeStart(e, 's')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-sw" onMouseDown={(e) => handleResizeStart(e, 'sw')} style={{ pointerEvents: 'auto' }} />
                <div className="resize-handle resize-handle-w" onMouseDown={(e) => handleResizeStart(e, 'w')} style={{ pointerEvents: 'auto' }} />
              </>
            )}
          </div>
        )}
      </div>

      {/* Floating Formatting Toolbar */}
      {textToolbar && (
        <div 
          className="floating-text-toolbar"
          style={{
            left: `${textToolbar.left}px`,
            top: `${textToolbar.top}px`
          }}
          onMouseDown={(e) => e.preventDefault()} // Avoid losing editor focus
        >
          <button className="floating-bar-btn" onClick={() => executeCommand('bold')} title="加粗 (Ctrl+B)">
            <i className="fa-solid fa-bold"></i>
          </button>
          <button className="floating-bar-btn" onClick={() => executeCommand('italic')} title="斜体 (Ctrl+I)">
            <i className="fa-solid fa-italic"></i>
          </button>
          <button className="floating-bar-btn" onClick={() => executeCommand('underline')} title="下划线">
            <i className="fa-solid fa-underline"></i>
          </button>
          
          <div className="floating-bar-divider" />

          {/* FontSize Selection */}
          <select 
            className="floating-bar-select" 
            onChange={(e) => executeCommand('fontSize', e.target.value)} 
            defaultValue="3"
            title="选择字号大小"
          >
            <option value="1">小 (10px)</option>
            <option value="2">中下 (13px)</option>
            <option value="3">中等 (16px)</option>
            <option value="4">中上 (18px)</option>
            <option value="5">大 (24px)</option>
            <option value="6">超大 (32px)</option>
            <option value="7">极粗 (48px)</option>
          </select>

          <div className="floating-bar-divider" />

          {/* Color Selection */}
          <input 
            type="color" 
            className="floating-bar-color" 
            onChange={(e) => executeCommand('foreColor', e.target.value)}
            defaultValue="#ea580c"
            title="选择文本颜色"
          />
        </div>
      )}

      {/* Right-click Context Menu */}
      {contextMenu && (
        <div 
          className="context-menu"
          style={{
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {contextMenu.target ? (
            <>
              <div className="context-menu-item" onClick={() => handleContextAction('absolute')}>
                <i className="fa-solid fa-vector-square"></i> 启用自由拖拽
              </div>
              <div className="context-menu-divider" />
              <div className="context-menu-item" onClick={() => handleContextAction('bring_to_front')}>
                <i className="fa-solid fa-layer-group"></i> 置于顶层
              </div>
              <div className="context-menu-item" onClick={() => handleContextAction('send_to_back')}>
                <i className="fa-solid fa-layer-group fa-flip-vertical"></i> 置于底层
              </div>
              <div className="context-menu-item" onClick={() => handleContextAction('move_up')}>
                <i className="fa-solid fa-angle-up"></i> 上移一层
              </div>
              <div className="context-menu-item" onClick={() => handleContextAction('move_down')}>
                <i className="fa-solid fa-angle-down"></i> 下移一层
              </div>
              <div className="context-menu-divider" />
              <div className="context-menu-item" onClick={() => handleContextAction('align_left')}>
                <i className="fa-solid fa-align-left"></i> 左侧对齐
              </div>
              <div className="context-menu-item" onClick={() => handleContextAction('align_center')}>
                <i className="fa-solid fa-align-center"></i> 居中对齐
              </div>
              <div className="context-menu-item" onClick={() => handleContextAction('align_right')}>
                <i className="fa-solid fa-align-right"></i> 右侧对齐
              </div>
              <div className="context-menu-divider" />
              <div className="context-menu-item danger" onClick={() => handleContextAction('delete')}>
                <i className="fa-solid fa-trash-can"></i> 删除元素
              </div>
            </>
          ) : (
            <div style={{ padding: '8px 16px', fontSize: '11px', color: 'var(--text-muted)' }}>
              未选中任何可编辑元素
            </div>
          )}
        </div>
      )}

      {/* Workspace hints */}
      <div className="keyboard-hints">
        <span><kbd>Ctrl + 滚轮</kbd> 缩放舞台 ({Math.round(scale * 100)}%)</span>
        <button 
          onClick={handleResetZoom}
          style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.12)',
            color: 'white',
            borderRadius: '4px',
            padding: '1px 6px',
            fontSize: '10px',
            cursor: 'pointer',
            marginLeft: '4px'
          }}
          title="重置画布比例，使其完美自适应窗口大小"
        >
          自适应
        </button>
        <span style={{ borderLeft: '1px solid #475569', paddingLeft: '12px' }}><kbd>右键</kbd> 菜单</span>
        <span><kbd>双击</kbd> 编辑</span>
        {isSelectableElement && (
          <>
            <span><kbd>拖拽移动</kbd></span>
            <span><kbd>小圆点</kbd> 拉伸</span>
            <span><kbd>Delete</kbd> 删除</span>
          </>
        )}
      </div>
    </div>
  );
}

