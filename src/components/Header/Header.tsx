import { useRef } from 'react';
import { useAppContext } from '../../context/useAppContext';
import { formatDisplay, navigateDate, parseDate, today } from '../../utils/date';
import { TAG_CONFIG } from '../../types';
import type { ViewType, TagColor } from '../../types';
import Icon from '../Icon';
import styles from './Header.module.css';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onCreate: () => void;
}

export default function Header({ theme, onToggleTheme, onExport, onImport, onCreate }: HeaderProps) {
  const { state, dispatch } = useAppContext();
  const currentDate = parseDate(state.currentDate);
  const fileRef = useRef<HTMLInputElement>(null);

  const goToday = () => dispatch({ type: 'SET_DATE', payload: today() });
  const goPrev = () =>
    dispatch({ type: 'SET_DATE', payload: navigateDate(state.currentDate, state.currentView, -1) });
  const goNext = () =>
    dispatch({ type: 'SET_DATE', payload: navigateDate(state.currentDate, state.currentView, 1) });

  const switchView = (view: ViewType) => dispatch({ type: 'SET_VIEW', payload: view });

  const views: ViewType[] = ['day', 'week', 'month'];
  const viewLabels: Record<ViewType, string> = { day: '日', week: '周', month: '月' };
  const viewAriaLabels: Record<ViewType, string> = { day: '日视图', week: '周视图', month: '月视图' };
  const previousLabels: Record<ViewType, string> = { day: '前一天', week: '前一周', month: '上个月' };
  const nextLabels: Record<ViewType, string> = { day: '后一天', week: '后一周', month: '下个月' };
  const hasFilter = Boolean(state.searchQuery) || state.filterTag !== 'all';

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onImport(file);
    e.target.value = '';
  };

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <h1 className={styles.logo}>
          <img src="/proya-logo.png" alt="PROYA 珀莱雅" className={styles.logoImg} />
          <span className={styles.brandCopy}>
            <span className={styles.logoText}>日程工作台</span>
            <span className={styles.brandCaption}>TIME LAB / DAILY FLOW</span>
          </span>
        </h1>
      </div>

      <nav className={styles.center} aria-label="日期导航">
        <button className={styles.navBtn} onClick={goPrev} aria-label={previousLabels[state.currentView]}>
          <Icon name="chevron-left" size={18} />
        </button>
        <button className={styles.todayBtn} onClick={goToday}>今天</button>
        <button className={styles.dateDisplay} onClick={goToday} aria-label="返回今天">
          {formatDisplay(currentDate)}
        </button>
        <button className={styles.navBtn} onClick={goNext} aria-label={nextLabels[state.currentView]}>
          <Icon name="chevron-right" size={18} />
        </button>
      </nav>

      <div className={styles.right}>
        <div className={`${styles.searchWrap} ${hasFilter ? styles.searchActive : ''}`}>
          <Icon name="search" size={15} className={styles.searchIcon} />
          <input
            data-search
            className={styles.searchInput}
            type="text"
            aria-label="搜索日程"
            placeholder="搜索日程"
            value={state.searchQuery}
            onChange={(e) => dispatch({ type: 'SET_SEARCH', payload: e.target.value })}
          />
          {state.searchQuery && (
            <button className={styles.clearSearch} onClick={() => dispatch({ type: 'SET_SEARCH', payload: '' })} aria-label="清除搜索">
              <Icon name="x" size={12} />
            </button>
          )}
        </div>
        <div className={`${styles.filterWrap} ${state.filterTag !== 'all' ? styles.filterActive : ''}`}>
          <Icon name="sliders-horizontal" size={14} />
          <select
            className={styles.filterSelect}
            value={state.filterTag}
            aria-label="按标签筛选"
            onChange={(e) => dispatch({ type: 'SET_FILTER_TAG', payload: e.target.value as TagColor | 'all' })}
          >
            <option value="all">全部标签</option>
            {(Object.entries(TAG_CONFIG) as [TagColor, typeof TAG_CONFIG[TagColor]][]).map(([k, cfg]) => (
              <option key={k} value={k}>{cfg.label}</option>
            ))}
          </select>
        </div>
        <div className={styles.viewSwitcher}>
          {views.map((v) => (
            <button
              key={v}
              className={`${styles.viewBtn} ${state.currentView === v ? styles.active : ''}`}
              onClick={() => switchView(v)}
              aria-pressed={state.currentView === v}
              aria-label={viewAriaLabels[v]}
            >
              {viewLabels[v]}
            </button>
          ))}
        </div>
        <button className={styles.createBtn} onClick={onCreate} aria-label="新建日程">
          <Icon name="calendar-plus" size={17} />
          <span>新建日程</span>
        </button>
        <div className={styles.actions}>
          <button className={styles.iconBtn} onClick={onToggleTheme} title={theme === 'light' ? '暗黑模式' : '浅色模式'} aria-label={theme === 'light' ? '切换到暗黑模式' : '切换到浅色模式'}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={17} />
          </button>
          <button className={`${styles.iconBtn} ${styles.secondaryAction}`} onClick={onExport} title="导出数据" aria-label="导出日程数据">
            <Icon name="download" size={17} />
          </button>
          <button className={`${styles.iconBtn} ${styles.secondaryAction}`} onClick={() => fileRef.current?.click()} title="导入数据" aria-label="导入日程数据">
            <Icon name="upload" size={17} />
          </button>
          <input ref={fileRef} type="file" accept=".json" className={styles.fileInput} onChange={handleImport} />
        </div>
      </div>
    </header>
  );
}
