import React, { useState } from 'react';

const SLIDE_TEMPLATES = [
  {
    name: '封面页 (Cover)',
    classes: 'slide cover-slide',
    styleAttr: '',
    content: `            <div class="cover-badge">e-works 2026 第十六届中国汽车行业智能制造论坛 · 重庆</div>
            <h1 class="cover-title">新演示标题：<span>高亮词</span></h1>
            <div class="cover-subtitle">三种技术范式 × 原生架构 × 组织进化</div>
            <div class="cover-meta">
                <div class="item"><i class="fa-solid fa-user-tie"></i> <strong>演讲人：</strong>智捷数智化创新实验室 · CIO团队</div>
                <div class="item"><i class="fa-solid fa-clock"></i> <strong>时长节奏：</strong>20分钟精炼实战</div>
                <div class="item"><i class="fa-solid fa-calendar-days"></i> 2026.06.08</div>
            </div>`
  },
  {
    name: '过渡页 (Transition)',
    classes: 'slide section-slide',
    styleAttr: '',
    content: `            <div class="section-num">TRANSITION</div>
            <div class="section-name">转折 · 新章节标题</div>
            <div class="section-desc">双击这里编辑过渡页的详细描述文字，引导听众过渡到下一个主题的详细讲解。本章节将重点介绍落地的实践场景。</div>`
  },
  {
    name: '标准两栏 (2 Columns)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">两栏内容对比与界面展示</div>
                    <div class="slide-subtitle">双击修改本页主要副标题</div>
                </div>
                <div class="time-tag">1:30-2:30</div>
            </div>
            <div class="content-body">
                <div class="col-2">
                    <div>
                        <ul class="list-consulting">
                            <li>
                                <strong>第一核心要点</strong>
                                双击这里编辑详细内容。可以用列表方式展示咨询建议或方案细节。
                            </li>
                            <li>
                                <strong>第二核心要点</strong>
                                双击这里编辑详细内容。介绍如何解决实际生产痛点。
                            </li>
                        </ul>
                    </div>
                    <div class="ui-mockup">
                        <div class="ui-header"><div class="ui-title"><i class="fa-solid fa-timeline"></i> 图表/系统界面展示</div></div>
                        <div class="ui-canvas" style="flex-direction: column; gap:10px; padding:20px;">
                            <div style="font-weight:700; color:#00204A;">可视化数据展示</div>
                            <div style="font-size:12px; line-height:1.6; text-align: center;">双击修改或者替换为其他图标。结合列表分析更加直观。</div>
                        </div>
                        <div class="ui-badge-container">
                            <div class="ui-mini-badge orange">标签 A</div>
                            <div class="ui-mini-badge">标签 B</div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  },
  {
    name: '三卡片卡 (3 Cards)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">三卡片大纲架构标题</div>
                    <div class="slide-subtitle">关于以下三个核心维度的简要描述</div>
                </div>
                <div class="time-tag">3:00-4:00</div>
            </div>
            <div class="content-body">
                <div class="grid-3">
                    <div class="card-tile">
                        <div class="card-icon"><i class="fa-solid fa-compass-drafting"></i></div>
                        <div class="card-title">1. 第一个要素</div>
                        <div class="card-text">双击这里编辑这一卡片的详细描述，介绍核心特征和实践经验。</div>
                    </div>
                    <div class="card-tile accent">
                        <div class="card-icon"><i class="fa-solid fa-microchip"></i></div>
                        <div class="card-title">2. 第二个要素 (高亮)</div>
                        <div class="card-text">双击这里编辑高亮卡片的详细描述，通过强调卡片吸引读者注意力。</div>
                    </div>
                    <div class="card-tile">
                        <div class="card-icon"><i class="fa-solid fa-database"></i></div>
                        <div class="card-title">3. 第三个要素</div>
                        <div class="card-text">双击这里编辑这一卡片的详细描述，介绍底层支撑或技术底座。</div>
                    </div>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  },
  {
    name: '量化数据表 (Table)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">量化对比数据表格</div>
                    <div class="slide-subtitle">多维度指标与增效成果对比表</div>
                </div>
                <div class="time-tag">8:00-9:30</div>
            </div>
            <div class="content-body">
                <div class="table-wrapper">
                    <table class="consulting-table">
                        <thead>
                            <tr>
                                <th style="width:25%;">对比维度</th>
                                <th style="width:50%;">方案与具体实施细节</th>
                                <th style="width:30%;">量化增效成果</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td><strong>维度名称 1</strong></td>
                                <td>双击编辑具体内容，描述该维度的实施机制。</td>
                                <td>指标提升 <strong>15%</strong></td>
                            </tr>
                            <tr>
                                <td><strong>维度名称 2</strong></td>
                                <td>双击编辑具体内容，描述该维度的实施机制。</td>
                                <td>成本降低 <strong>20%</strong></td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  },
  {
    name: '大数字看板 (Big Number)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">关键指标大数字看板</div>
                    <div class="slide-subtitle">突出显示核心量化战果</div>
                </div>
                <div class="time-tag">5:00-6:30</div>
            </div>
            <div class="content-body" style="flex-direction:column; justify-content:center;">
                <div class="stat-container">
                    <div>
                        <div class="stat-number">42%</div>
                        <div class="stat-label">综合效率提升比例</div>
                    </div>
                    <div class="stat-right-text">
                        <strong>数据前言与背景介绍：</strong><br>
                        双击这里编辑详细的解释文本。在这里您可以描述为什么这个数字如此关键，它是如何通过机理模型、数据治理和精益运营达成的，以及在实际应用中带来了哪些突破。
                    </div>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  }
];

export default function Toolbar({
  onSave,
  saving,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onAddSlide,
  onInsertElement,
  onPlay,
  slidesCount
}) {
  const [showTemplates, setShowTemplates] = useState(false);

  const handleAddSlideSelect = (template) => {
    onAddSlide({
      classes: template.classes,
      styleAttr: template.styleAttr,
      content: template.content
    });
    setShowTemplates(false);
  };

  return (
    <div className="editor-header">
      {/* Logo & Info */}
      <div className="logo-section">
        <i className="fa-solid fa-cubes-stacked"></i>
        <div className="logo-title">PPT Visual Editor</div>
        <div className="logo-badge">HTML v1.0</div>
      </div>

      {/* Slide & Element Insert Controls */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {/* Add Slide Dropdown */}
        <div style={{ position: 'relative' }}>
          <button 
            className="btn btn-primary"
            onClick={() => setShowTemplates(!showTemplates)}
          >
            <i className="fa-solid fa-plus"></i> 新幻灯片
          </button>
          
          {showTemplates && (
            <>
              <div 
                style={{
                  position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 998
                }}
                onClick={() => setShowTemplates(false)}
              />
              <div 
                style={{
                  position: 'absolute', top: 'calc(100% + 6px)', left: 0,
                  backgroundColor: '#0f1424', border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: '6px', width: '220px', zIndex: 999,
                  boxShadow: '0 10px 25px rgba(0,0,0,0.5)', overflow: 'hidden'
                }}
              >
                {SLIDE_TEMPLATES.map((tmpl, idx) => (
                  <div 
                    key={idx}
                    style={{
                      padding: '10px 16px', fontSize: '13px', cursor: 'pointer',
                      borderBottom: idx === SLIDE_TEMPLATES.length - 1 ? 'none' : '1px solid rgba(255,255,255,0.06)',
                      transition: 'background 0.15s'
                    }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.06)'}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                    onClick={() => handleAddSlideSelect(tmpl)}
                  >
                    {tmpl.name}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div style={{ width: '1px', height: '24px', backgroundColor: 'rgba(255,255,255,0.1)', margin: '0 6px' }} />

        {/* Insert Absolute Elements */}
        <button className="btn" onClick={() => onInsertElement('text')}>
          <i className="fa-solid fa-font"></i> 文本框
        </button>
        <button className="btn" onClick={() => onInsertElement('shape')}>
          <i className="fa-solid fa-shapes"></i> 矩形框
        </button>
        <button className="btn" onClick={() => onInsertElement('image')}>
          <i className="fa-solid fa-image"></i> 插入图片
        </button>
      </div>

      {/* Undo/Redo & Save & Preview */}
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
        {/* Undo / Redo */}
        <button 
          className="btn btn-icon" 
          onClick={onUndo} 
          disabled={!canUndo}
          title="撤销 (Ctrl+Z)"
        >
          <i className="fa-solid fa-arrow-rotate-left"></i>
        </button>
        <button 
          className="btn btn-icon" 
          onClick={onRedo} 
          disabled={!canRedo}
          title="重做 (Ctrl+Y)"
        >
          <i className="fa-solid fa-arrow-rotate-right"></i>
        </button>

        <div style={{ width: '1px', height: '24px', backgroundColor: 'rgba(255,255,255,0.1)', margin: '0 6px' }} />

        {/* Save button */}
        <button 
          className="btn btn-cyan" 
          onClick={onSave}
          disabled={saving}
          title="保存修改至HTML文件"
        >
          {saving ? (
            <>
              <i className="fa-solid fa-circle-notch fa-spin"></i> 保存中...
            </>
          ) : (
            <>
              <i className="fa-solid fa-floppy-disk"></i> 保存修改
            </>
          )}
        </button>

        {/* Present/Play button */}
        <button 
          className="btn btn-primary" 
          onClick={onPlay}
          title="全屏放映 PPT (F)"
        >
          <i className="fa-solid fa-play"></i> 播放演示
        </button>
      </div>
    </div>
  );
}
