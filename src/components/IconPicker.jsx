import React, { useState } from 'react';

const POPULAR_ICONS = [
  // Technology & Industry
  { class: 'fa-solid fa-microchip', name: '芯片' },
  { class: 'fa-solid fa-gear', name: '齿轮' },
  { class: 'fa-solid fa-gears', name: '系统' },
  { class: 'fa-solid fa-compass-drafting', name: '规划' },
  { class: 'fa-solid fa-chart-line', name: '折线图' },
  { class: 'fa-solid fa-chart-bar', name: '柱状图' },
  { class: 'fa-solid fa-chart-pie', name: '饼图' },
  { class: 'fa-solid fa-circle-nodes', name: '数据湖' },
  { class: 'fa-solid fa-diagram-project', name: '知识图谱' },
  { class: 'fa-solid fa-diagram-nested', name: '工作流' },
  { class: 'fa-solid fa-network-wired', name: '工业网' },
  { class: 'fa-solid fa-database', name: '数据库' },
  
  // Tools & Actions
  { class: 'fa-solid fa-magnifying-glass-chart', name: '可观测' },
  { class: 'fa-solid fa-wave-square', name: '频谱' },
  { class: 'fa-solid fa-sliders', name: '开发' },
  { class: 'fa-solid fa-shield-halved', name: '管理' },
  { class: 'fa-solid fa-crosshairs', name: '视觉定位' },
  { class: 'fa-solid fa-graduation-cap', name: '训练' },
  { class: 'fa-solid fa-user-tie', name: '演讲人' },
  { class: 'fa-solid fa-clock', name: '时间' },
  { class: 'fa-solid fa-calendar-days', name: '日期' },
  { class: 'fa-solid fa-box-archive', name: '模型库' },
  { class: 'fa-solid fa-check-double', name: '人在回路' },
  { class: 'fa-solid fa-triangle-exclamation', name: '预警' },
  { class: 'fa-solid fa-fire', name: '热力预测' },
  { class: 'fa-solid fa-bolt', name: '振动' },
  { class: 'fa-solid fa-circle-check', name: '成功' }
];

export default function IconPicker({ isOpen, onClose, onSelect }) {
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const filteredIcons = POPULAR_ICONS.filter(icon => 
    icon.name.includes(search) || icon.class.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">
            <i className="fa-solid fa-icons" style={{marginRight: 8, color: '#ea580c'}}></i>
            选择图标
          </div>
          <button className="modal-close" onClick={onClose}>
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>
        <div className="modal-body">
          <input 
            type="text" 
            placeholder="搜索图标名称..." 
            className="input-control icon-search-input"
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
          <div className="icons-grid">
            {filteredIcons.map(icon => (
              <div 
                key={icon.class} 
                className="icon-item"
                onClick={() => {
                  onSelect(icon.class);
                  onClose();
                }}
              >
                <i className={icon.class}></i>
                <span>{icon.name}</span>
              </div>
            ))}
            {filteredIcons.length === 0 && (
              <div style={{gridColumn: 'span 6', textAlign: 'center', color: '#64748b', padding: 20}}>
                没有找到匹配的图标
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
