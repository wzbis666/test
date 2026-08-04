import React from 'react';

interface Props { children: React.ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: '100vh', padding: 24,
          fontFamily: '"Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif',
          color: '#151C2A', background: '#F7F8FB', textAlign: 'center',
        }}>
          <img src="/proya-logo.png" alt="PROYA 珀莱雅" style={{ height: 42, width: 'auto', marginBottom: 24 }} />
          <h2 style={{ fontSize: 18, marginBottom: 8 }}>出了点问题</h2>
          <p style={{ fontSize: 14, color: '#4C5A6E', marginBottom: 20, maxWidth: 320 }}>
            {this.state.error?.message || '应用遇到了意外错误'}
          </p>
          <button
            onClick={() => { this.setState({ hasError: false, error: null }); window.location.reload(); }}
            style={{
              minHeight: 44, padding: '10px 24px', borderRadius: 6, border: 'none',
              background: '#12368B', color: '#FFFFFF', fontSize: 14,
              fontWeight: 600, cursor: 'pointer',
            }}
          >
            重新加载
          </button>
          <p style={{ fontSize: 11, color: '#6C7788', marginTop: 16 }}>
            如果问题持续出现，请尝试清除浏览器数据
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
