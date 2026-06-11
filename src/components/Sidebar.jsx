import React, { useState } from 'react';

export default function Sidebar({
  slides,
  activeIndex,
  onChangeActiveIndex,
  onDuplicateSlide,
  onDeleteSlide,
  onReorderSlides
}) {
  const [draggedIdx, setDraggedIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [dropPosition, setDropPosition] = useState(null); // 'top' or 'bottom'

  const handleDragStart = (e, index) => {
    setDraggedIdx(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, index) => {
    e.preventDefault();
    setDragOverIdx(index);
    
    // Determine whether cursor is closer to top or bottom of the element
    const rect = e.currentTarget.getBoundingClientRect();
    const relativeY = e.clientY - rect.top;
    const isTop = relativeY < rect.height / 2;
    setDropPosition(isTop ? 'top' : 'bottom');
  };

  const handleDrop = (e, index) => {
    e.preventDefault();
    if (draggedIdx === null) return;
    
    let targetIndex = index;
    // Adjust target index based on drop position relative to element center
    if (draggedIdx < index && dropPosition === 'top') {
      targetIndex = index - 1;
    } else if (draggedIdx > index && dropPosition === 'bottom') {
      targetIndex = index + 1;
    }
    
    if (draggedIdx !== targetIndex) {
      onReorderSlides(draggedIdx, targetIndex);
    }
    
    setDraggedIdx(null);
    setDragOverIdx(null);
    setDropPosition(null);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
    setDropPosition(null);
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <span className="sidebar-title">幻灯片大纲 ({slides.length})</span>
      </div>
      
      <div className="slides-list">
        {slides.map((slide, index) => {
          const isActive = index === activeIndex;
          const isDragOver = index === dragOverIdx && index !== draggedIdx;
          
          let dragOverClass = '';
          if (isDragOver) {
            dragOverClass = dropPosition === 'top' ? ' drag-over-top' : ' drag-over-bottom';
          }

          // Scale factor: width is 220px, slide standard width is 1280px.
          // Scale = 220 / 1280 = 0.171875
          const scale = 220 / 1280;

          return (
            <div
              key={slide.id}
              className={`thumbnail-wrapper${isActive ? ' active' : ''}${dragOverClass}`}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              onClick={() => onChangeActiveIndex(index)}
              style={{ opacity: draggedIdx === index ? 0.4 : 1 }}
            >
              {/* Thumbnail header (index + actions) */}
              <div className="thumbnail-header">
                <span className="thumbnail-index">{String(index + 1).padStart(2, '0')}</span>
                <div className="thumbnail-actions" onClick={(e) => e.stopPropagation()}>
                  <button 
                    className="thumbnail-action-btn"
                    title="复制幻灯片"
                    onClick={() => onDuplicateSlide(index)}
                  >
                    <i className="fa-solid fa-copy"></i>
                  </button>
                  <button 
                    className="thumbnail-action-btn delete"
                    title="删除幻灯片"
                    onClick={() => onDeleteSlide(index)}
                  >
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                </div>
              </div>

              {/* Thumbnail slide preview */}
              <div className="thumbnail-container">
                <div 
                  className="thumbnail-preview"
                  style={{
                    transform: `scale(${scale})`,
                    // We need to inject the background style from the slide itself if any
                  }}
                >
                  {/* Incorporate slide styling classes and inject content */}
                  <div 
                    className={slide.classes}
                    style={{
                      width: '1280px',
                      height: '720px',
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      opacity: 1,
                      pointerEvents: 'none',
                      transform: 'none',
                      // Inject custom styles if present
                    }}
                    dangerouslySetInnerHTML={{ __html: slide.content }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
