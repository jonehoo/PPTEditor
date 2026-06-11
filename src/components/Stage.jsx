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
    if (slideRef.current) {
      slideRef.current.innerHTML = slide.content;
      setRect(null);
    }
  }, [slide.id, slide.content]);

  // Update bounding box rect when selection changes or on slide layout updates
  useEffect(() => {
    updateSelectionRect();
  }, [selectedElement, scale, slide.content]);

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

  // Any selected element that is not the slide itself is selectable and editable
  const isSelectableElement = selectedElement && selectedElement !== slideRef.current;
  const isAbsoluteElement = selectedElement && 
    (window.getComputedStyle(selectedElement).position === 'absolute' || selectedElement.classList.contains('absolute-element'));

  return (
    <div className="workspace">
      {/* 16:9 Canvas Stage */}
      <div 
        className="stage-wrapper"
        style={{ transform: `scale(${scale})` }}
      >
        <div 
          ref={slideRef}
          className={slide.classes}
          style={{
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

      {/* Workspace hints */}
      <div className="keyboard-hints">
        <span><kbd>双击</kbd> 编辑文本/图标</span>
        {isSelectableElement && (
          <>
            <span><kbd>拖拽“移动”标签</kbd> 移动</span>
            <span><kbd>小圆点</kbd> 拉伸大小</span>
            <span><kbd>←↑↓→</kbd> 微调</span>
            <span><kbd>Delete</kbd> 删除</span>
          </>
        )}
      </div>
    </div>
  );
}

