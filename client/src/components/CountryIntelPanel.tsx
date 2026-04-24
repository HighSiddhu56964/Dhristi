import { useState, useEffect } from 'react';

interface CountryIntelPanelProps {
  countryCode: string;
  countryName: string;
  onClose: () => void;
}

interface NewsArticle {
  title: string;
  description: string;
  source: string;
  url: string;
  image?: string;
  publishedAt: string;
}

export default function CountryIntelPanel({ countryCode, countryName, onClose }: CountryIntelPanelProps) {
  const [summaryData, setSummaryData] = useState<{ summary: string; imageUrl: string } | null>(null);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [loadingNews, setLoadingNews] = useState(true);

  useEffect(() => {
    setSummaryData(null);
    setNews([]);
    setLoadingSummary(true);
    setLoadingNews(true);

    // Fetch Summary & Banner Image
    fetch(`/api/country/${countryCode}/summary?name=${encodeURIComponent(countryName)}`)
      .then(r => r.json())
      .then(data => { setSummaryData(data); setLoadingSummary(false); })
      .catch(() => setLoadingSummary(false));

    // Fetch Mult-Source News (GNews + Fallbacks)
    fetch(`/api/country/${countryCode}/news?name=${encodeURIComponent(countryName)}`)
      .then(r => r.json())
      .then(data => { setNews(data.articles || []); setLoadingNews(false); })
      .catch(() => setLoadingNews(false));
  }, [countryCode, countryName]);

  const bgImage = summaryData?.imageUrl 
    ? `linear-gradient(to bottom, rgba(0,0,0,0.2) 0%, rgba(10,10,10,1) 100%), url("${summaryData.imageUrl}")` 
    : 'linear-gradient(to bottom, rgba(0,255,65,0.05) 0%, rgba(10,10,10,1) 100%)';

  return (
    <div className="country-intel-panel">
      {/* Dynamic Country Image Header */}
      <div 
        className="cip-banner-image"
        style={{
          width: '100%',
          height: '180px',
          backgroundImage: bgImage,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          position: 'relative'
        }}
      >
        <button className="cip-close" onClick={onClose} style={{
          position: 'absolute', top: '15px', right: '15px',
          background: 'rgba(0,0,0,0.5)', border: '1px solid var(--green)', color: 'var(--green)',
          width: '28px', height: '28px', borderRadius: '50%', cursor: 'pointer', zIndex: 10
        }}>✕</button>
        <div className="cip-header-left" style={{ position: 'absolute', bottom: '15px', left: '20px' }}>
          <div className="cip-name-wrap">
            <h2 className="cip-name" style={{ fontSize: '24px', margin: '0 0 4px 0', textShadow: '0 2px 4px rgba(0,0,0,0.8)' }}>
              {countryName} <span style={{ opacity: 0.5, fontSize: '14px' }}>{countryCode}</span>
            </h2>
            <span className="cip-subtitle" style={{ textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>
              Strategic Intelligence Overview
            </span>
          </div>
        </div>
      </div>

      <div className="cip-body">
        {/* Summary Section */}
        <div className="cip-section" style={{ borderBottom: '1px solid rgba(0, 255, 65, 0.1)', background: 'rgba(0, 255, 65, 0.02)' }}>
          {loadingSummary ? (
            <div className="cip-loading small" style={{ margin: '16px 0' }}>
              <div className="spinner-sm" />
              <span>COMPILING SUMMARY...</span>
            </div>
          ) : (
            <div className="cip-summary" style={{ fontSize: '14px', lineHeight: '1.6', color: '#e0e0e0', padding: '12px 0' }}>
              {summaryData?.summary || `Information regarding ${countryName} is currently being classified.`}
            </div>
          )}
        </div>

        {/* News Section */}
        <div className="cip-section cip-news-section" style={{ flex: 1, overflowY: 'auto' }}>
          <span className="cip-section-title">LATEST INTELLIGENCE REPORTS</span>
          {loadingNews ? (
            <div className="cip-loading small" style={{ marginTop: '24px' }}>
              <div className="spinner-sm" />
              <span>GATHERING MULTI-SOURCE PRESS FEEDS...</span>
            </div>
          ) : news.length > 0 ? (
            <div className="cip-news-list">
              {news.map((article, i) => (
                <a
                  key={i}
                  href={article.url || '#'}
                  target={article.url !== '#' ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  className="cip-news-item"
                >
                  <div className="cip-news-content">
                    <span className="cip-news-source">{article.source}</span>
                    <span className="cip-news-title">{article.title}</span>
                    {article.description && (
                      <span className="cip-news-desc" style={{ fontSize: '10px', color: '#888', marginTop: '2px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                        {article.description}
                      </span>
                    )}
                    <span className="cip-news-time" style={{ marginTop: '4px' }}>
                      {new Date(article.publishedAt).toLocaleDateString()}
                    </span>
                  </div>
                </a>
              ))}
            </div>
          ) : (
            <div className="cip-no-news">Intelligence feeds are currently silent.</div>
          )}
        </div>
      </div>
    </div>
  );
}
