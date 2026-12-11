import React from 'react';
import { AttritionStory } from '../types/employee';

interface StoryPanelProps {
  story: AttritionStory;
}

export const StoryPanel: React.FC<StoryPanelProps> = ({ story }) => {
  return (
    <section
      id="story-desk"
      aria-labelledby="story-desk-heading"
      className="bg-[#F6FAFA] border border-[#CFE0DF] rounded-xl p-6 sm:p-8 scroll-mt-20"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-5 border-b border-[#D8E7E6]">
        <div>
          <p className="text-xs font-semibold text-[#0F5C5C]">Executive Story Desk</p>
          <h2
            id="story-desk-heading"
            className="mt-1.5 text-xl sm:text-2xl font-bold text-slate-900 leading-snug text-balance max-w-4xl"
          >
            {story.headline}
          </h2>
        </div>
      </div>

      {/* Context */}
      <div className="py-5 border-b border-[#D8E7E6]">
        <h3 className="text-xs font-semibold text-slate-500 mb-1.5">Context</h3>
        <p className="text-[15px] text-slate-700 leading-relaxed max-w-4xl">{story.context}</p>
      </div>

      {/* Insights */}
      {story.insights.length > 0 && (
        <div className="py-5 border-b border-[#D8E7E6]">
          <h3 className="text-xs font-semibold text-slate-500 mb-3.5">Key insights</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
            {story.insights.map((item) => (
              <div key={item.label}>
                <h4 className="text-sm font-semibold text-slate-900 mb-1">{item.label}</h4>
                <p className="text-sm text-slate-700 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recommended Actions */}
      {story.actions.length > 0 && (
        <div className="pt-5">
          <h3 className="text-xs font-semibold text-slate-500 mb-3.5">
            Recommended HR actions — what to do first
          </h3>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {story.actions.map((action, idx) => (
              <div
                key={action.title}
                className="bg-white border border-[#D8E7E6] rounded-lg p-4 sm:p-5 flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[#0F5C5C]">
                    0{idx + 1}.
                  </span>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900 leading-snug">
                    {action.title}
                  </h4>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {action.rationale}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-xs font-medium text-[#0F5C5C] leading-snug">
                    {action.successMeasure}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
