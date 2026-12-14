import { pickLocalized, type LocaleCode } from '@tataouine/shared';
import { HeroBanner } from './HeroBanner';
import { QuickAccessGrid } from './QuickAccessGrid';
import { NewsAndAgendaSplit } from './NewsAndAgendaSplit';
import { PresentationKpiSection } from './PresentationKpiSection';
import { DocumentsShowcaseSection } from './DocumentsShowcaseSection';
import { OnlineServicesSection } from './OnlineServicesSection';
import { SpacesAndMobileBanner } from './SpacesAndMobileBanner';

export function CmsBlockRenderer({
  locale,
  blocks,
  news = [],
  agenda = [],
  documents = [],
}: {
  locale: LocaleCode;
  blocks: any[];
  news?: any[];
  agenda?: any[];
  documents?: any[];
}) {
  return (
    <>
      {blocks
        .filter((b) => b.isVisible !== false)
        .map((block) => {
          const content = block.contentJson || {};
          switch (block.type) {
            case 'HERO_BANNER':
              return <HeroBanner key={block.id} locale={locale} content={content} />;
            case 'QUICK_ACCESS_GRID':
              return <QuickAccessGrid key={block.id} locale={locale} content={content} />;
            case 'NEWS_AGENDA_SPLIT':
              return (
                <NewsAndAgendaSplit
                  key={block.id}
                  locale={locale}
                  content={content}
                  news={news}
                  agenda={agenda}
                />
              );
            case 'KPI_PRESENTATION':
              return <PresentationKpiSection key={block.id} locale={locale} content={content} />;
            case 'DOCS_SHOWCASE':
              return (
                <DocumentsShowcaseSection
                  key={block.id}
                  locale={locale}
                  content={content}
                  documents={documents}
                />
              );
            case 'ONLINE_SERVICES':
              return <OnlineServicesSection key={block.id} locale={locale} content={content} />;
            case 'SPACES_MOBILE_BANNER':
              return <SpacesAndMobileBanner key={block.id} locale={locale} content={content} />;
            case 'RICH_TEXT': {
              const rawBody = pickLocalized(content.body, locale);
              const hasHtml = /<[a-z][\s\S]*>/i.test(rawBody);
              const alignCls =
                block.settingsJson?.textAlign === 'center'
                  ? 'text-center'
                  : block.settingsJson?.textAlign === 'end'
                  ? 'text-end'
                  : 'text-start';
              return (
                <div key={block.id} className={`bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4 ${alignCls}`}>
                  {content.title && (
                    <h2 className="text-xl font-extrabold text-[#02346D]">
                      {pickLocalized(content.title, locale)}
                    </h2>
                  )}
                  {hasHtml ? (
                    <div
                      className="prose prose-slate max-w-none text-sm sm:text-base text-slate-700 leading-relaxed [&_a]:text-[#0E57CC] [&_a]:underline"
                      dangerouslySetInnerHTML={{ __html: rawBody }}
                    />
                  ) : (
                    <div className="prose prose-slate max-w-none whitespace-pre-line text-sm sm:text-base text-slate-700 leading-relaxed">
                      {rawBody}
                    </div>
                  )}
                </div>
              );
            }
            case 'DATA_TABLE': {
              const rows = Array.isArray(content.rows) ? content.rows : [];
              return (
                <div key={block.id} className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/80 shadow-xs space-y-4 overflow-x-auto">
                  {content.title && (
                    <h2 className="text-xl font-extrabold text-[#02346D]">
                      {pickLocalized(content.title, locale)}
                    </h2>
                  )}
                  <table className="w-full text-sm text-start border-collapse">
                    <thead>
                      <tr className="bg-[#02346D] text-white">
                        {(content.columns || []).map((col: any, i: number) => (
                          <th key={i} className="px-4 py-3 text-start font-bold">
                            {pickLocalized(col, locale)}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((row: any[], rIdx: number) => (
                        <tr key={rIdx} className="border-b border-slate-100 even:bg-[#EBF1FC]/40">
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-4 py-3 text-slate-700 font-medium">
                              {pickLocalized(cell, locale)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            }
            default:
              return null;
          }
        })}
    </>
  );
}
