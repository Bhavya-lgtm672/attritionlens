import React, { useRef } from 'react';
import { Upload } from 'lucide-react';

interface HeaderProps {
  onFileSelected: (file: File) => void;
  isUploading: boolean;
}

export const Header: React.FC<HeaderProps> = ({ onFileSelected, isUploading }) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleTrigger = () => {
    fileInputRef.current?.click();
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileSelected(file);
      e.target.value = '';
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#overview"
          className="text-lg font-bold tracking-tight text-[#0F5C5C] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
        >
          AttritionLens
        </a>

        <nav
          aria-label="Dashboard sections"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#overview"
            className="hover:text-[#0F5C5C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Overview
          </a>
          <a
            href="#story-desk"
            className="hover:text-[#0F5C5C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Story Desk
          </a>
          <a
            href="#charts"
            className="hover:text-[#0F5C5C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Charts
          </a>
          <a
            href="#strong-performers"
            className="hover:text-[#0F5C5C] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Strong Performers
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleChange}
            className="hidden"
            aria-label="Upload employee Excel or CSV dataset"
          />
          <button
            type="button"
            onClick={handleTrigger}
            disabled={isUploading}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-sm font-medium text-white bg-[#0F5C5C] hover:bg-[#0A4242] active:bg-[#083535] disabled:opacity-60 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5C5C]"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{isUploading ? 'Reading file...' : 'Upload data'}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
