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
  },
  {
    name: '四卡片矩阵 (4 Cards Grid)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">四卡片核心要素矩阵</div>
                    <div class="slide-subtitle">从四个关键象限进行深度剖析</div>
                </div>
                <div class="time-tag">战略规划</div>
            </div>
            <div class="content-body">
                <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; width: 100%;">
                    <div class="card-tile" style="padding: 20px 15px;">
                        <div class="card-icon" style="color: #EA580C; font-size: 20px;"><i class="fa-solid fa-1"></i></div>
                        <div class="card-title" style="font-size: 16px;">战略定位</div>
                        <div class="card-text" style="font-size: 12px; line-height: 1.5;">双击编辑内容，定义核心战略路径与目标。</div>
                    </div>
                    <div class="card-tile accent" style="padding: 20px 15px;">
                        <div class="card-icon" style="font-size: 20px;"><i class="fa-solid fa-2"></i></div>
                        <div class="card-title" style="font-size: 16px;">市场契机</div>
                        <div class="card-text" style="font-size: 12px; line-height: 1.5;">捕捉最核心的差异化优势与增长痛点。</div>
                    </div>
                    <div class="card-tile" style="padding: 20px 15px;">
                        <div class="card-icon" style="color: #EA580C; font-size: 20px;"><i class="fa-solid fa-3"></i></div>
                        <div class="card-title" style="font-size: 16px;">组织保障</div>
                        <div class="card-text" style="font-size: 12px; line-height: 1.5;">敏捷进化团队、机制和日常执行考核。</div>
                    </div>
                    <div class="card-tile" style="padding: 20px 15px;">
                        <div class="card-icon" style="color: #EA580C; font-size: 20px;"><i class="fa-solid fa-4"></i></div>
                        <div class="card-title" style="font-size: 16px;">技术引擎</div>
                        <div class="card-text" style="font-size: 12px; line-height: 1.5;">工业互联网底座和微服务算法中台。</div>
                    </div>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  },
  {
    name: '步骤时间轴 (Timeline)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">项目演进阶段与时间轴</div>
                    <div class="slide-subtitle">关键里程碑推进与成果盘点</div>
                </div>
                <div class="time-tag">Milestones</div>
            </div>
            <div class="content-body" style="flex-direction: column; justify-content: center; gap: 20px;">
                <div style="display: flex; align-items: center; justify-content: space-between; width: 100%; position: relative; padding: 0 40px;">
                    {/* Connecting line */}
                    <div style="position: absolute; top: 30px; left: 80px; right: 80px; height: 4px; background: linear-gradient(90deg, #00204A 0%, #EA580C 100%); z-index: 1;"></div>
                    
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 10; width: 25%;">
                        <div style="width: 60px; height: 60px; border-radius: 50%; background: #00204A; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; border: 4px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.15);">1</div>
                        <div style="font-weight: 700; color: #00204A; font-size: 15px; text-align: center;">阶段一：打通底座</div>
                        <div style="font-size: 12px; color: #64748b; text-align: center; max-width: 180px;">设备联网协议适配，采集高频时序大数据。</div>
                    </div>
                    
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 10; width: 25%;">
                        <div style="width: 60px; height: 60px; border-radius: 50%; background: #EA580C; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; border: 4px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.15);">2</div>
                        <div style="font-weight: 700; color: #EA580C; font-size: 15px; text-align: center;">阶段二：场景攻坚</div>
                        <div style="font-size: 12px; color: #64748b; text-align: center; max-width: 180px;">机理驱动与判别式AI视觉质检模型上线。</div>
                    </div>
                    
                    <div style="display: flex; flex-direction: column; align-items: center; gap: 10px; z-index: 10; width: 25%;">
                        <div style="width: 60px; height: 60px; border-radius: 50%; background: #00204A; color: white; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 18px; border: 4px solid white; box-shadow: 0 4px 10px rgba(0,0,0,0.15);">3</div>
                        <div style="font-weight: 700; color: #00204A; font-size: 15px; text-align: center;">阶段三：生态输出</div>
                        <div style="font-size: 12px; color: #64748b; text-align: center; max-width: 180px;">赋能产业链上下游，低成本规模化复制。</div>
                    </div>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  },
  {
    name: '避坑与复盘 (Pitfall)',
    classes: 'slide',
    styleAttr: '',
    content: `            <div class="slide-header">
                <div>
                    <div class="slide-title">实战复盘与踩坑规避</div>
                    <div class="slide-subtitle">通过失败经验提炼核心技术闭环逻辑</div>
                </div>
                <div class="time-tag">Lessons Learned</div>
            </div>
            <div class="content-body" style="align-items: stretch; gap: 20px;">
                <div style="flex: 1; display: flex; flex-direction: column; justify-content: space-between;">
                    <div class="pitfall-box" style="margin-top: 0; padding: 20px;">
                        <strong style="font-size: 16px;"><i class="fa-solid fa-triangle-exclamation"></i> 极端异常天气下阴影误报深坑</strong><br>
                        上线初期，夏季强日光在厂房内部折射产生剧烈变动的深色阴影，导致 CV 定位边缘算法发生严重漏判。
                    </div>
                    <div style="background: #F0FDF4; border-left: 4px solid #16A34A; padding: 20px; border-radius: 6px; color: #14532D; font-size: 14px; line-height: 1.6;">
                        <strong style="color: #16A34A; font-size: 16px; display: block; margin-bottom: 4px;"><i class="fa-solid fa-circle-check"></i> 修复补丁：数据增强飞轮闭环</strong>
                        智捷实验室紧急重新标定采光并添加阴影增噪图像增强算法，建立每周模型自动捕获灰度样本回流系统。
                    </div>
                </div>
                <div class="ui-mockup" style="width: 380px;">
                    <div class="ui-header"><div class="ui-title"><i class="fa-solid fa-retweet"></i> 异常闭环迭代网</div></div>
                    <div class="ui-canvas" style="flex-direction: column; gap: 6px; font-size: 12px; padding: 10px;">
                        <span style="color: #ea580c; font-weight: 700;">捕获阴影漏检样本</span>
                        <span>➔ 标签自动重标记</span>
                        <span>➔ LangGraph触发夜间自动重训</span>
                        <span style="color: #16A34A; font-weight: 700;">➔ 边缘质检终端静默回滚</span>
                    </div>
                </div>
            </div>
            <div class="slide-footer"><span>智捷数智化创新实验室</span><span>页码：新建 / 19</span></div>`
  },
  {
    name: '大图背景金句 (Big Quote)',
    classes: 'slide',
    styleAttr: "background-image: url('https://images.unsplash.com/photo-1518770660439-4636190af475?w=1280'); background-size: cover; background-position: center;",
    content: `            <div style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 32, 74, 0.45); z-index: 1;"></div>
            <div style="position: relative; z-index: 10; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; text-align: center; color: white; padding: 60px 100px;">
                <div style="background: rgba(15, 20, 35, 0.85); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); border: 1px solid rgba(255,255,255,0.12); padding: 40px; border-radius: 12px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); max-width: 900px;">
                    <div style="font-size: 44px; color: #EA580C; margin-bottom: 20px;"><i class="fa-solid fa-quote-left"></i></div>
                    <h2 style="font-size: 34px; font-weight: 900; line-height: 1.4; margin-bottom: 20px; letter-spacing: 0.5px;">“ 懂工艺的工程师写不出复杂漏洞，<br>懂算法的程序员进不去恶劣车间。”</h2>
                    <div style="font-size: 16px; color: #cbd5e1; font-weight: 600; letter-spacing: 1px;">—— 智捷数智化创新实验室核心格言</div>
                </div>
            </div>
            <div class="slide-footer" style="color: rgba(255,255,255,0.6); border-top: 1px solid rgba(255,255,255,0.12); z-index: 10;"><span>智捷数智化创新实验室</span><span>格言页</span></div>`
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
  slidesCount,
  onNew,
  onOpen,
  onSaveAs,
  currentFileName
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
      <div className="logo-section" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '2px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <i className="fa-solid fa-cubes-stacked"></i>
          <div className="logo-title">PPT Visual Editor</div>
          <div className="logo-badge">HTML v1.0</div>
        </div>
        {currentFileName && (
          <div style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.45)', marginLeft: '22px', maxWidth: '300px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={currentFileName}>
            当前文件: {currentFileName}
          </div>
        )}
      </div>

      {/* File management options */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <button className="btn" onClick={onNew} title="新建 PPT 演示稿">
          <i className="fa-solid fa-file-circle-plus"></i> <span style={{ fontSize: '12px' }}>新建</span>
        </button>
        <button className="btn" onClick={onOpen} title="打开任意本地 PPT HTML 文件">
          <i className="fa-solid fa-folder-open"></i> <span style={{ fontSize: '12px' }}>打开</span>
        </button>
        <button className="btn" onClick={onSaveAs} title="另存演示稿为...">
          <i className="fa-solid fa-file-export"></i> <span style={{ fontSize: '12px' }}>另存为</span>
        </button>
      </div>

      <div style={{ width: '1px', height: '24px', backgroundColor: 'rgba(255,255,255,0.1)', margin: '0 4px' }} />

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
