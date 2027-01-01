"use client";

import React, { useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  placeholder?: string;
  onSearch: (query: string) => void;
  defaultValue?: string;
  buttonText?: string;
  className?: string;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  placeholder = "Search government services or schemes...",
  onSearch,
  defaultValue = "",
  buttonText = "Search",
  className,
}) => {
  const [val, setVal] = useState(defaultValue);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(val.trim());
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "flex flex-col sm:flex-row items-stretch sm:items-center bg-white p-1.5 sm:p-2 rounded-2xl shadow-md border border-slate-200 transition-all focus-within:ring-2 focus-within:ring-secondary/50",
        className
      )}
    >
      <div className="flex items-center flex-1 px-4 py-2 min-h-[48px]">
        <Search className="w-5 h-5 text-slate-500 mr-3 shrink-0" aria-hidden="true" />
        <input
          type="text"
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full text-[#172B4D] placeholder-slate-400 text-base outline-none bg-transparent"
        />
      </div>
      <Button
        type="submit"
        variant="secondary"
        size="lg"
        className="mt-2 sm:mt-0 rounded-xl px-7 font-bold shrink-0 shadow-sm"
      >
        {buttonText}
      </Button>
    </form>
  );
};
